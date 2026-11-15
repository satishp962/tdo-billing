import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {InvoiceDocument} from '@/components/invoice-document';
import {printInvoicePages} from '@/lib/print-invoice';
import type {Store,Invoice} from '@/lib/gst';
export async function printInvoiceBatch(store:Store,invoices:Invoice[]){
 const host=document.createElement('div');host.setAttribute('aria-hidden','true');host.style.cssText='position:fixed;left:-10000px;top:0;width:794px;pointer-events:none';document.body.appendChild(host);const root=createRoot(host);
 try{flushSync(()=>root.render(<>{invoices.map(invoice=><InvoiceDocument key={invoice.id} store={store} invoice={invoice}/>)}</>));await document.fonts.ready;await Promise.all(Array.from(host.querySelectorAll('img')).map(img=>img.decode()));await printInvoicePages(Array.from(host.querySelectorAll<HTMLElement>('.invoice-paper')))}finally{root.unmount();host.remove()}
}
