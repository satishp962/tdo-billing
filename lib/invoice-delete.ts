import type {Store} from './gst';

export function deleteDraftInvoice(store:Store,id:unknown){
  if(typeof id!=='string'||!id)throw Error('Select a valid invoice.');
  const index=store.invoices.findIndex(invoice=>invoice.id===id);
  if(index<0)throw Error('Invoice not found.');
  const invoice=store.invoices[index];
  if(invoice.status!=='draft')throw Error('Only draft invoices can be deleted.');
  if(invoice.paid!==0)throw Error('Invoices with payments cannot be deleted.');
  store.invoices.splice(index,1);
}
