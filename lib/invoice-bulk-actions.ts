import type {Store} from './gst';
export function bulkInvoiceAction(store:Store,input:unknown){
 if(!input||typeof input!=='object')throw Error('Select invoices first.');const p=input as {operation:string;ids:unknown[]};
 if(!['issue','delete'].includes(p.operation))throw Error('Choose a valid bulk action.');
 if(!Array.isArray(p.ids)||!p.ids.length||p.ids.length>500||p.ids.some(id=>typeof id!=='string'||!id)||new Set(p.ids).size!==p.ids.length)throw Error('Select between 1 and 500 different invoices.');
 const invoices=p.ids.map(id=>{const invoice=store.invoices.find(i=>i.id===id);if(!invoice)throw Error('An invoice no longer exists. Refresh the list.');if(invoice.status!=='draft'||invoice.paid!==0)throw Error('Only draft invoices without payments can be issued or deleted in bulk. Refresh your selection.');return invoice;});
 if(p.operation==='issue')invoices.forEach(invoice=>{invoice.status='issued'});
 else {const ids=new Set(p.ids);store.invoices=store.invoices.filter(invoice=>!ids.has(invoice.id));}
 return invoices.length;
}
