import type {InvoiceFooter,Settings} from './gst';
export const defaultInvoiceFooter:InvoiceFooter={itcNumber:'ANDPP1373P',gstin:'26ANDPP1373P1ZJ',paymentTerms:'Note: PAYMENT PAY BY WITHIN  10 DAYS FROM DATE OF BILLING.',declaration:'E.& O.E.',signatory:'For TOP DETECTIVE ORGANISATION',designation:'Accountant'};
export function invoiceFooter(settings:Settings,override?:InvoiceFooter):InvoiceFooter{return {...defaultInvoiceFooter,...settings.invoiceFooter,...override};}
export function validateInvoiceFooter(value:unknown):InvoiceFooter{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Enter invoice footer details.');
 const footer={} as InvoiceFooter;
 for(const key of Object.keys(defaultInvoiceFooter) as (keyof InvoiceFooter)[]){const text=(value as Record<string,unknown>)[key];const max=key==='paymentTerms'?300:100;if(typeof text!=='string'||text.length>max)throw Error(`Footer ${key} must be text, up to ${max} characters.`);footer[key]=text.trim();}
 footer.gstin=footer.gstin.toUpperCase();footer.itcNumber=footer.itcNumber.toUpperCase();
 if(footer.gstin&&!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(footer.gstin))throw Error('Enter a valid footer GSTIN or leave it blank.');
 return footer;
}
