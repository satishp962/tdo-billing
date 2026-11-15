import type {Invoice} from './gst';
/** Omit month for the complete invoice list; status and search filters are separate. */
export function invoiceList(invoices:Invoice[],month?:string){return invoices.filter(invoice=>!month||invoice.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date)||b.number.localeCompare(a.number,undefined,{numeric:true}));}
