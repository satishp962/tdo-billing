import {databaseSsl} from './database-ssl.ts';
import postgres from 'postgres';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import type {Store,Invoice,Client} from './gst';

type SqlClient=ReturnType<typeof postgres>;
type Row=Record<string,any>;
export type BillingStoreOptions={client?:SqlClient;schema?:string};
const globalPool=globalThis as typeof globalThis&{tdoBillingSql?:SqlClient;tdoBillingDbUrl?:string};
function sqlClient(){
 const url=process.env.SUPABASE_DB_URL;if(!url)throw Error('The database connection is not configured.');
 const ssl=databaseSsl(),poolKey=url+'|'+('ca' in ssl?ssl.ca:'system-ca');
 if(globalPool.tdoBillingSql&&globalPool.tdoBillingDbUrl===poolKey)return globalPool.tdoBillingSql;
 if(globalPool.tdoBillingSql)void globalPool.tdoBillingSql.end({timeout:1}).catch(()=>{});globalPool.tdoBillingDbUrl=poolKey;
 globalPool.tdoBillingSql=postgres(url,{ssl,prepare:false,max:5,idle_timeout:20,connect_timeout:10,onnotice:()=>{}});return globalPool.tdoBillingSql;
}
const optionalColumns={periodStart:'period_start',periodEnd:'period_end',serviceChargeRate:'service_charge_rate',sac:'sac',bankDetails:'bank_details',billingAddress:'billing_address',batchId:'batch_id'} as const;
const jsonColumns={bankAccount:'bank_account',clientSnapshot:'client_snapshot',invoiceFooter:'invoice_footer'} as const;
const json=(value:unknown)=>typeof value==='string'?JSON.parse(value):value;
function emptyStore():Store{return {settings:{name:'Sentinel Security Services',gstin:'',state:'29',address:'Bengaluru, Karnataka',email:'accounts@sentinel.in',bank:''},clients:[],invoices:[]};}
function session(sql:any,schema:string){return {async query(text:string,values:unknown[]=[]):Promise<Row[]>{let n=0;const query=text.replaceAll('tdo_billing.',`"${schema}".`).replace(/\?/g,()=>'$'+(++n));return Array.from(values.length?await sql.unsafe(query,values as any[]):await sql.unsafe(query).simple());}};}
type Session=ReturnType<typeof session>;
async function meta(db:Session,key:string,value:string){await db.query('INSERT INTO tdo_billing.metadata(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',[key,value]);}
async function readSnapshot(db:Session):Promise<Store>{
 const [settings]=await db.query('SELECT data FROM tdo_billing.settings WHERE id=1');if(!settings)throw Error('Database settings are missing.');
 const clients=await db.query('SELECT id,name,gstin,state,contact,email,site,guards FROM tdo_billing.clients ORDER BY position') as Client[];
 const allLines=await db.query('SELECT invoice_id,description,sac,quantity,rate FROM tdo_billing.invoice_lines ORDER BY invoice_id,position'),lines=new Map<string,any[]>();for(const row of allLines){const list=lines.get(row.invoice_id)??[];list.push({description:row.description,sac:row.sac,quantity:row.quantity,rate:row.rate});lines.set(row.invoice_id,list);}
 const invoices=(await db.query('SELECT * FROM tdo_billing.invoices ORDER BY position')).map(row=>{const invoice:Invoice={id:row.id,number:row.number,clientId:row.client_id,date:row.date,due:row.due,description:row.description,quantity:row.quantity,rate:row.rate,gstRate:row.gst_rate,rcm:row.rcm===1,paid:row.paid,status:row.status};for(const [key,column] of Object.entries(optionalColumns))if(row[column]!==null)(invoice as any)[key]=row[column];for(const [key,column] of Object.entries(jsonColumns))if(row[column]!==null)(invoice as any)[key]=json(row[column]);if(row.line_items_present===1)invoice.lineItems=lines.get(invoice.id)??[];return invoice;});
 const store:Store={settings:json(settings.data),clients,invoices},flags=Object.fromEntries((await db.query('SELECT key,value FROM tdo_billing.metadata')).map(row=>[row.key,row.value]));
 if(flags.has_sequences==='1')store.invoiceSequences=Object.fromEntries((await db.query('SELECT period,last_number FROM tdo_billing.invoice_sequences')).map(row=>[row.period,Number(row.last_number)]));
 if(flags.has_batches==='1'){const members=await db.query('SELECT * FROM tdo_billing.batch_members ORDER BY batch_id,position');store.invoiceBatches=(await db.query('SELECT * FROM tdo_billing.invoice_batches ORDER BY position')).map(row=>({id:row.id,month:row.month,createdAt:row.created_at,invoiceIds:members.filter(member=>member.batch_id===row.id).map(member=>member.invoice_id)}));}
 return store;
}
async function writeSnapshot(db:Session,store:Store){
 if(!store||!Array.isArray(store.clients)||!Array.isArray(store.invoices)||!store.settings)throw Error('Invalid agency data.');
 await db.query('DELETE FROM tdo_billing.invoice_lines; DELETE FROM tdo_billing.invoices; DELETE FROM tdo_billing.clients; DELETE FROM tdo_billing.batch_members; DELETE FROM tdo_billing.invoice_batches; DELETE FROM tdo_billing.invoice_sequences;');
 await db.query('INSERT INTO tdo_billing.settings(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',[store.settings]);
 for(const [n,c] of store.clients.entries())await db.query('INSERT INTO tdo_billing.clients(id,position,name,gstin,state,contact,email,site,guards) VALUES(?,?,?,?,?,?,?,?,?)',[c.id,n,c.name,c.gstin,c.state,c.contact,c.email,c.site,c.guards]);
 const insert='INSERT INTO tdo_billing.invoices(id,position,number,client_id,date,due,description,quantity,rate,gst_rate,rcm,paid,status,period_start,period_end,service_charge_rate,sac,bank_details,bank_account,billing_address,client_snapshot,invoice_footer,batch_id,line_items_present) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
 for(const [n,i] of store.invoices.entries()){
 await db.query(insert,[i.id,n,i.number,i.clientId,i.date,i.due,i.description,i.quantity,i.rate,i.gstRate,i.rcm?1:0,i.paid,i.status,i.periodStart??null,i.periodEnd??null,i.serviceChargeRate??null,i.sac??null,i.bankDetails??null,i.bankAccount??null,i.billingAddress??null,i.clientSnapshot??null,i.invoiceFooter??null,i.batchId??null,i.lineItems===undefined?0:1]);
 for(const [index,line] of (i.lineItems??[]).entries())await db.query('INSERT INTO tdo_billing.invoice_lines(invoice_id,position,description,sac,quantity,rate) VALUES(?,?,?,?,?,?)',[i.id,index,line.description,line.sac,line.quantity,line.rate]);}
 for(const [period,last] of Object.entries(store.invoiceSequences??{}))await db.query('INSERT INTO tdo_billing.invoice_sequences(period,last_number) VALUES(?,?)',[period,last]);
 for(const [n,batch] of (store.invoiceBatches??[]).entries()){await db.query('INSERT INTO tdo_billing.invoice_batches(id,position,month,created_at) VALUES(?,?,?,?)',[batch.id,n,batch.month,batch.createdAt]);for(const [index,id] of batch.invoiceIds.entries())await db.query('INSERT INTO tdo_billing.batch_members(batch_id,position,invoice_id) VALUES(?,?,?)',[batch.id,index,id]);}
 await meta(db,'has_sequences',store.invoiceSequences===undefined?'0':'1');await meta(db,'has_batches',store.invoiceBatches===undefined?'0':'1');
}
/** Transactions + a database-scoped lock preserve atomic batches and numbering across app instances. */
export function createStore(options:BillingStoreOptions={}){
 const schema=options.schema??'tdo_billing';if(!/^[a-z][a-z0-9_]{0,62}$/.test(schema))throw Error('Invalid database schema.');
 let ready:Promise<void>|undefined;
 const client=()=>options.client??sqlClient();
 function initialize(){if(!ready){ready=client().begin(async tx=>{const db=session(tx,schema);await db.query("SET LOCAL lock_timeout='20s'");await db.query('SELECT pg_advisory_xact_lock(hashtext(?))',[schema]);const ddl=readFileSync(path.join(process.cwd(),'supabase','migrations','001_billing.sql'),'utf8').replaceAll('tdo_billing',schema);await db.query(ddl);const [initialized]=await db.query("SELECT value FROM tdo_billing.metadata WHERE key='initialized'");const [version]=await db.query("SELECT value FROM tdo_billing.metadata WHERE key='schema_version'");if(version&&version.value!=='1')throw Error('The database requires a newer application version.');if(!initialized){await writeSnapshot(db,emptyStore());await meta(db,'initialized','1');await meta(db,'schema_version','1');}}).then(()=>{},e=>{ready=undefined;throw e;});}return ready;}
 async function readStore():Promise<Store>{await initialize();return client().begin('isolation level repeatable read read only',tx=>readSnapshot(session(tx,schema))) as Promise<Store>;}
 async function mutate(fn:(store:Store)=>void):Promise<Store>{await initialize();return client().begin(async tx=>{const db=session(tx,schema);await db.query("SET LOCAL lock_timeout='20s'");await db.query('SELECT pg_advisory_xact_lock(hashtext(?))',[schema]);const store=await readSnapshot(db),result:unknown=fn(store);if(result&&typeof (result as {then?:unknown}).then==='function')throw Error('Database mutation callbacks must be synchronous.');await writeSnapshot(db,store);return store;}) as Promise<Store>;}
 return {readStore,mutate,initialize};
}
const store=createStore();export const readStore=store.readStore;export const mutate=store.mutate;
