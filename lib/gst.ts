import {serviceAmounts} from './invoice.ts';
export type Client = {id:string;name:string;gstin:string;state:string;contact:string;email:string;site:string;guards:number};
export type InvoiceLine = {description:string;sac:string;quantity:number;rate:number};
export type Invoice = {id:string;number:string;clientId:string;date:string;due:string;description:string;quantity:number;rate:number;gstRate:number;rcm:boolean;paid:number;status:'draft'|'issued';periodStart?:string;periodEnd?:string;serviceChargeRate?:number;sac?:string;bankDetails?:string;bankAccount?:BankAccount;billingAddress?:string;lineItems?:InvoiceLine[];clientSnapshot?:Client;batchId?:string;invoiceFooter?:InvoiceFooter};
export type BankAccount = {bankName:string;accountHolder:string;accountNumber:string;ifsc:string;branch:string};
export type InvoiceFooter = {itcNumber:string;gstin:string;paymentTerms:string;declaration:string;signatory:string;designation:string};
export type InvoiceHeader = {logo:string;agencyName:string;tagline:string;address:string;phones:string;email:string};
export type InvoiceNumberFormat = {pattern:string;padding:number;startAt?:number;startMonth?:string;reset:'monthly'|'yearly'|'financialYear'|'continuous'};
export type Settings = {name:string;gstin:string;state:string;address:string;email:string;bank:string;bankAccount?:BankAccount;invoiceFooter?:InvoiceFooter;invoiceHeader?:InvoiceHeader;invoiceNumberFormat?:InvoiceNumberFormat};
export type InvoiceBatch = {id:string;month:string;invoiceIds:string[];createdAt:string};
export type Store = {invoiceBatches?:InvoiceBatch[];invoiceSequences?:Record<string,number>;clients:Client[];invoices:Invoice[];settings:Settings};
export const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
export function taxJurisdiction(client:Client,s:Settings){
 const destination=validGstin(client.gstin)?client.gstin.slice(0,2):client.state;
 const supplier=validGstin(s.gstin)?s.gstin.slice(0,2):s.state;
 return {destination,supplier,interstate:destination!==supplier,union:['04','26','31','35','38','97'].includes(supplier)};
}
export function amounts(i:Invoice,client:Client,s:Settings){client=i.clientSnapshot||client;const {base,service}=serviceAmounts(i);const taxable=round(base+service),tax=round(taxable*i.gstRate/100),inter=taxJurisdiction(client,s).interstate;return {taxable,cgst:inter?0:round(tax/2),sgst:inter?0:round(tax/2),igst:inter?tax:0,tax,total:round(taxable+(i.rcm?0:tax))};}
export const validGstin=(v:string)=>/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v);
export function periodInvoices(s:Store,period:string){return s.invoices.filter(i=>i.status==='issued'&&i.date.startsWith(period));}
export function gstReport(s:Store,period:string,type:string){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw Error('Choose a valid return month.');
 if(!validGstin(s.settings.gstin))throw Error('Enter your agency GSTIN in Settings before exporting.');
 const invoices=periodInvoices(s,period);const fp=period.slice(5)+period.slice(0,4);
 const rows=invoices.map(i=>{const c=i.clientSnapshot||s.clients.find(c=>c.id===i.clientId);if(!c)throw Error('Invoice client is missing.');if(c.gstin&&!validGstin(c.gstin))throw Error(`Invalid GSTIN for ${c.name}`);return {i,c,a:amounts(i,c,s.settings)};});
 if(type==='gstr1'){
 const b2b:any[]=[];const b2cs:any[]=[];
 for(const {i,c,a} of rows){const jurisdiction=taxJurisdiction(c,s.settings);const pos=jurisdiction.destination;if(!c.gstin){if(i.rcm)throw Error('Reverse charge requires a registered client.');if(jurisdiction.interstate&&a.total>100000)throw Error('Interstate B2C above ₹1 lakh requires B2CL reporting; use the official offline utility.');let row=b2cs.find(x=>x.pos===pos&&x.rt===i.gstRate);if(!row){row={sply_ty:jurisdiction.interstate?'INTER':'INTRA',typ:'OE',pos,rt:i.gstRate,txval:0,iamt:0,camt:0,samt:0,csamt:0};b2cs.push(row);}row.txval=round(row.txval+a.taxable);row.iamt=round(row.iamt+a.igst);row.camt=round(row.camt+a.cgst);row.samt=round(row.samt+a.sgst);continue;}let group=b2b.find(x=>x.ctin===c.gstin);if(!group){group={ctin:c.gstin,inv:[]};b2b.push(group);}group.inv.push({inum:i.number,idt:i.date.split('-').reverse().join('-'),val:round(a.taxable+a.tax),pos,rchrg:i.rcm?'Y':'N',inv_typ:'R',itms:[{num:1,itm_det:{rt:i.gstRate,txval:a.taxable,iamt:a.igst,camt:a.cgst,samt:a.sgst,csamt:0}}]});}
 return {gstin:s.settings.gstin,fp,b2b,b2cs};
 }
 const forward=rows.filter(r=>!r.i.rcm);const total=(key:'taxable'|'cgst'|'sgst'|'igst')=>round(forward.reduce((sum,r)=>sum+r.a[key],0));
 return {gstin:s.settings.gstin,ret_period:fp,sup_details:{osup_det:{txval:total('taxable'),iamt:total('igst'),camt:total('cgst'),samt:total('sgst'),csamt:0}},review_required:true,note:'Sales working paper only. Complete ITC, inward RCM, exempt supplies, interest and other applicable tables in the current GSTN utility before generating upload JSON.'};
}
