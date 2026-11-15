import {nextInvoiceNumber} from './invoice-number.ts';
import {billingPeriod} from './invoice.ts';
import {invoiceFooter} from './invoice-footer.ts';
import type {Store} from './gst';

export function duplicateInvoice(store:Store,id:unknown){
  if(typeof id!=='string'||!id)throw Error('Select a valid invoice.');
  const source=store.invoices.find(invoice=>invoice.id===id);
  if(!source)throw Error('Invoice not found.');
  const client=store.clients.find(client=>client.id===source.clientId);
  if(!client)throw Error('Invoice client not found.');
  const number=nextInvoiceNumber(store,billingPeriod(source).start.slice(0,7),true);
  const invoice={...structuredClone(source),id:crypto.randomUUID(),batchId:undefined,number,status:'draft' as const,paid:0,invoiceFooter:invoiceFooter(store.settings,source.invoiceFooter),
    clientSnapshot:structuredClone(source.clientSnapshot??client),
    billingAddress:source.billingAddress??client.site,
    bankDetails:source.bankDetails??store.settings.bank};
  store.invoices.push(invoice);
  return invoice;
}
