import {nextInvoiceNumber} from './invoice-number.ts';
import type {Store,Invoice} from './gst';
import {billingPeriod,invoiceLines,validDate} from './invoice.ts';
import {invoiceFooter,validateInvoiceFooter} from './invoice-footer.ts';
import {validateBankAccount,formatBankAccount} from './bank.ts';
export function monthPeriod(month:string){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Choose a valid billing month.');return {start:month+'-01',end:month+'-'+new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate()};}
export function monthlyInvoice(store:Store,clientId:string,month:string){return store.invoices.find(i=>i.clientId===clientId&&billingPeriod(i).start.slice(0,7)===month);}
export function latestTemplate(store:Store,clientId:string,month:string){return store.invoices.filter(i=>i.clientId===clientId&&billingPeriod(i).start.slice(0,7)<month).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))[0];}
export function bulkDraft(store:Store,clientId:string,month:string,date:string,due:string):Invoice{
 const client=store.clients.find(c=>c.id===clientId);if(!client)throw Error('Client not found.');const period=monthPeriod(month),source=latestTemplate(store,clientId,month);
 const invoice:Invoice=source?structuredClone(source):{id:'',number:'',clientId,date,due,description:'Security charges',quantity:client.guards||1,rate:0,gstRate:18,rcm:false,paid:0,status:'draft',serviceChargeRate:0,sac:'998525'};
 const lineItems=structuredClone(invoiceLines(invoice));if(!source||/^Security charges for the month(?: of .*)?$/i.test(lineItems[0].description))lineItems[0].description='Security services';const description=lineItems[0].description;
 return {...invoice,id:'bulk-'+clientId,number:nextInvoiceNumber(store,month),clientId,date,due,periodStart:period.start,periodEnd:period.end,status:'draft',paid:0,description,lineItems,clientSnapshot:{...client},billingAddress:source?.billingAddress??client.site,bankDetails:source?.bankDetails??store.settings.bank,invoiceFooter:invoiceFooter(store.settings,source?.invoiceFooter)};
}
export function createBulkInvoices(store:Store,input:unknown):string[]{
 if(!input||typeof input!=='object')throw Error('Choose invoices to create.');const p=input as {month:string;invoices:Invoice[]};const period=monthPeriod(p.month);
 if(!Array.isArray(p.invoices)||!p.invoices.length||p.invoices.length>500)throw Error('Select between 1 and 500 clients.');
 const batchId=crypto.randomUUID();const clients=new Set<string>(),numbering={invoices:store.invoices,settings:store.settings,invoiceSequences:{...store.invoiceSequences}};
 const created=p.invoices.map(draft=>{
  if(!draft||typeof draft!=='object')throw Error('Invalid invoice.');const client=store.clients.find(c=>c.id===draft.clientId);if(!client)throw Error('Client not found. Refresh the list.');
  if(clients.has(client.id))throw Error('Select each client only once.');clients.add(client.id);
  if(monthlyInvoice(store,client.id,p.month))throw Error(`${client.name} already has an invoice for this billing month. Refresh the list.`);
  if(!validDate(draft.date)||!validDate(draft.due)||draft.due<draft.date)throw Error(`${client.name}: check the bill date and payment due date.`);
  const lines=invoiceLines(draft);if(!Array.isArray(lines)||!lines.length||lines.length>50||lines.some(l=>!l||typeof l.description!=='string'||!l.description.trim()||l.description.length>5000||typeof l.sac!=='string'||!/^\d{6}$/.test(l.sac)||!Number.isFinite(l.quantity)||l.quantity<=0||!Number.isFinite(l.rate)||l.rate<0||l.quantity*l.rate>99999999999))throw Error(`${client.name}: check descriptions, SAC, quantities and rates.`);
  if(![0,5,12,18,28].includes(draft.gstRate)||typeof draft.rcm!=='boolean'||draft.rcm&&!client.gstin)throw Error(`${client.name}: check GST and reverse-charge details.`);
  if(draft.serviceChargeRate!==undefined&&(!Number.isFinite(draft.serviceChargeRate)||draft.serviceChargeRate<0||draft.serviceChargeRate>100))throw Error(`${client.name}: service charge must be between 0 and 100%.`);
  if(draft.billingAddress!==undefined&&(typeof draft.billingAddress!=='string'||draft.billingAddress.length>1000))throw Error('Invoice address is too long.');
  if(draft.bankDetails!==undefined&&(typeof draft.bankDetails!=='string'||draft.bankDetails.length>2000))throw Error('Invalid bank details.');
  const bankAccount=draft.bankAccount===undefined?undefined:validateBankAccount(draft.bankAccount),footer=validateInvoiceFooter(draft.invoiceFooter??invoiceFooter(store.settings));
  const number=nextInvoiceNumber(numbering,p.month,true);
  return {id:crypto.randomUUID(),batchId,number,clientId:client.id,clientSnapshot:{...client},date:draft.date,due:draft.due,periodStart:period.start,periodEnd:period.end,lineItems:structuredClone(lines),description:lines[0].description,sac:lines[0].sac,quantity:lines[0].quantity,rate:lines[0].rate,gstRate:draft.gstRate,rcm:draft.rcm,serviceChargeRate:draft.serviceChargeRate??0,billingAddress:draft.billingAddress??client.site,bankAccount,bankDetails:bankAccount?formatBankAccount(bankAccount):draft.bankDetails??store.settings.bank,invoiceFooter:footer,status:'draft' as const,paid:0};
 });
 // Commit the whole batch only after every selected invoice passes validation.
 store.invoices.push(...created);store.invoiceBatches=[...(store.invoiceBatches??[]),{id:batchId,month:p.month,invoiceIds:created.map(i=>i.id),createdAt:new Date().toISOString()}];store.invoiceSequences=numbering.invoiceSequences;return created.map(i=>i.id);
}
