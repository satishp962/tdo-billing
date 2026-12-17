/** Print one invoice or a batch, each fitted onto its own A4 page. */
export async function printInvoice(){const invoice=document.querySelector<HTMLElement>('.invoice-paper');if(invoice)try{await printInvoicePages([invoice])}catch(e){window.alert(e instanceof Error?e.message:'Unable to prepare invoice for printing.')}}
export async function printInvoicePages(invoices:HTMLElement[]){
 if(!invoices.length)return;
 const frame=document.createElement('iframe');frame.title='Invoice print document';frame.style.cssText='position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';document.body.appendChild(frame);
 try{
 const doc=frame.contentDocument!,win=frame.contentWindow!;doc.open();doc.write('<!doctype html><html lang="en"><head><title>Invoices</title></head><body><div id="invoice-print-root"></div></body></html>');doc.close();
 const base=doc.createElement('base');base.href=document.baseURI;doc.head.appendChild(base);
 const loaded=Array.from(document.querySelectorAll('style,link[rel="stylesheet"]')).map(node=>new Promise<void>((resolve,reject)=>{const copy=node.cloneNode(true) as HTMLElement;if(copy.tagName==='LINK'){copy.onload=()=>resolve();copy.onerror=()=>reject(Error('Unable to load print styles.'));doc.head.appendChild(copy);}else{doc.head.appendChild(copy);resolve();}}));
 const css=doc.createElement('style');css.textContent=`
 @page{size:A4 portrait;margin:10mm}
 html,body{margin:0!important;padding:0!important;width:190mm!important;height:auto!important;min-height:0!important;background:white!important;overflow:visible!important}
 #invoice-print-root{width:190mm;height:auto}
 .invoice-print-page{display:block;position:relative;width:190mm;height:277mm;overflow:hidden;break-after:page;page-break-after:always;break-inside:avoid}
 .invoice-print-page:last-child{break-after:auto;page-break-after:auto}
 #invoice-print-root .invoice-paper{display:block!important;visibility:visible!important;position:absolute!important;left:0!important;top:0!important;width:190mm!important;min-width:190mm!important;max-width:190mm!important;height:auto!important;min-height:0!important;margin:0!important;padding:4mm!important;aspect-ratio:auto!important;transform-origin:top left;box-sizing:border-box;break-inside:avoid;box-shadow:none!important}
 #invoice-print-root .invoice-paper *{visibility:visible!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}
 #invoice-print-root .tdo-letterhead{display:grid!important}
 `;doc.head.appendChild(css);
 const root=doc.getElementById('invoice-print-root')!;
 const pages=invoices.map(invoice=>{const page=doc.createElement('section');page.className='invoice-print-page';const paper=invoice.cloneNode(true) as HTMLElement;paper.style.transform='';page.appendChild(paper);root.appendChild(page);return {page,paper};});
 await Promise.all(loaded);await doc.fonts.ready;await Promise.all(Array.from(root.querySelectorAll('img')).map(img=>img.decode()));
 const fitPages=()=>{for(const {page,paper} of pages){
 paper.style.transform='';
 const details=Array.from(paper.querySelectorAll<HTMLElement>('.description-box')).at(-1);
 if(details){details.style.minHeight='';const spare=Math.max(0,page.clientHeight-2-paper.getBoundingClientRect().height);details.style.minHeight=`${details.getBoundingClientRect().height+spare}px`;}
 const scale=Math.min(1,(page.clientHeight-2)/Math.max(paper.scrollHeight,paper.getBoundingClientRect().height),(page.clientWidth-2)/Math.max(paper.scrollWidth,paper.getBoundingClientRect().width));paper.style.transform=`scale(${scale})`;
 }};
 fitPages();win.addEventListener('beforeprint',fitPages);
 win.addEventListener('afterprint',()=>frame.remove(),{once:true});win.focus();win.print();
 }catch(error){frame.remove();throw error;}
}
