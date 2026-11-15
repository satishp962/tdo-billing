import type {InvoiceHeader,Settings} from './gst';
export const defaultInvoiceHeader:InvoiceHeader={logo:'/invoice/tdo-logo.png',agencyName:'Top Detective Organisation',tagline:'EXPERT IN INDUSTRIAL SECURITY, BANKS, COMMERCIAL COMPLEX, ETC.',address:'Regd.off-113, Corner Point, Vapi – Daman road, Dabhel Daman – 396210 (U.T.).',phones:'9228221828, 8460287104',email:'topdetective@rediffmail.com'};
export function invoiceHeader(settings:Settings):InvoiceHeader{return {...defaultInvoiceHeader,...settings.invoiceHeader};}
export function validateInvoiceHeader(value:unknown):InvoiceHeader{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Enter invoice header details.');
 const header={} as InvoiceHeader;
 for(const key of Object.keys(defaultInvoiceHeader) as (keyof InvoiceHeader)[]){const text=(value as Record<string,unknown>)[key];const max=key==='logo'?1400000:key==='address'?500:key==='tagline'?200:key==='agencyName'?150:150;if(typeof text!=='string'||text.length>max)throw Error(`Invalid invoice header ${key}.`);header[key]=text.trim();}
 if(!header.agencyName)throw Error('Invoice agency name is required.');
 if(header.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(header.email))throw Error('Enter a valid invoice contact email.');
 if(header.logo&&header.logo!==defaultInvoiceHeader.logo){
  const match=header.logo.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match)throw Error('Upload a PNG, JPG or WebP logo (maximum 1 MB).');
  let bytes:string;try{bytes=atob(match[2]);}catch{throw Error('Invalid logo image.');}
  const valid=match[1]==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n'):match[1]==='jpeg'?bytes.startsWith('\xff\xd8\xff'):bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
  if(!valid||bytes.length>1048576)throw Error('Upload a valid PNG, JPG or WebP logo (maximum 1 MB).');
 }
 return header;
}
