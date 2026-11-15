import type {Store,Settings,InvoiceNumberFormat} from './gst';
import {billingPeriod} from './invoice.ts';
type NumberStore=Pick<Store,'invoices'|'invoiceSequences'>&{settings?:Settings};
export const defaultInvoiceNumberFormat:InvoiceNumberFormat={pattern:'INV-{YYYY}{MM}-{SEQ}',padding:3,reset:'monthly'};
const tokens=/\{(YYYY|YY|MM|FYFULL|FY|SEQ)\}/g;
function parts(month:string){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Choose a valid invoice billing month.');const year=Number(month.slice(0,4)),fy=Number(month.slice(5))>=4?year:year-1;return {YYYY:month.slice(0,4),YY:month.slice(2,4),MM:month.slice(5),FY:`${fy}-${String(fy+1).slice(-2)}`,FYFULL:`${fy}-${fy+1}`,fy};}
export function formatInvoiceNumber(format:InvoiceNumberFormat,month:string,sequence:number){const date=parts(month);return format.pattern.replace(tokens,(_,key)=>key==='SEQ'?String(sequence).padStart(format.padding,'0'):date[key]);}
export function validateInvoiceNumberFormat(value:unknown):InvoiceNumberFormat{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Enter an invoice number format.');const p=value as Record<string,unknown>;
 if(typeof p.pattern!=='string'||p.pattern.length>100)throw Error('Enter a valid invoice number pattern.');const pattern=p.pattern.trim(),padding=Number(p.padding),reset=p.reset as InvoiceNumberFormat['reset'];
 const startAt=p.startAt===undefined?1:Number(p.startAt),startMonth=p.startMonth as string|undefined;
 if(!Number.isSafeInteger(startAt)||startAt<1)throw Error('Starting sequence number must be a positive whole number.');
 if(startMonth!==undefined){if(typeof startMonth!=='string')throw Error('Choose a valid starting billing month.');parts(startMonth);}
 if(startAt>1&&!startMonth)throw Error('Choose the billing month for the starting sequence number.');
 if(!Number.isInteger(padding)||padding<1||padding>6)throw Error('Sequence length must be between 1 and 6 digits.');
 if(!['monthly','yearly','financialYear','continuous'].includes(reset))throw Error('Choose when the invoice sequence restarts.');
 if((pattern.match(/\{SEQ\}/g)||[]).length!==1||!/^[A-Za-z0-9/-]*$/.test(pattern.replace(tokens,'')))throw Error('Use letters, numbers, /, - and supported tokens, with {SEQ} exactly once.');
 const hasYear=['{YYYY}','{YY}','{FY}','{FYFULL}'].some(token=>pattern.includes(token));
 if(reset==='monthly'&&(!hasYear||!pattern.includes('{MM}')))throw Error('Monthly numbering needs a year token and {MM}.');
 if(reset==='yearly'&&!['{YYYY}','{YY}'].some(token=>pattern.includes(token)))throw Error('Yearly numbering needs {YYYY} or {YY}.');
 if(reset==='financialYear'&&!['{FY}','{FYFULL}'].some(token=>pattern.includes(token)))throw Error('Financial-year numbering needs {FY} or {FYFULL}.');
 const format={pattern,padding,reset,startAt,...(startMonth?{startMonth}:{})};if(formatInvoiceNumber(format,startMonth||'2026-11',startAt).length>16)throw Error('The formatted number must fit within 16 characters. Shorten the pattern or sequence length.');return format;
}
export function invoiceNumberFormat(settings?:Settings):InvoiceNumberFormat{return settings?.invoiceNumberFormat?validateInvoiceNumberFormat(settings.invoiceNumberFormat):{...defaultInvoiceNumberFormat};}
function periodKey(format:InvoiceNumberFormat,month:string){const date=parts(month);return format.reset==='monthly'?month:format.reset==='yearly'?`year:${date.YYYY}`:format.reset==='financialYear'?`fy:${date.fy}`:'continuous';}
function matchingSequence(format:InvoiceNumberFormat,month:string,number:string){const [before,after]=format.pattern.split('{SEQ}');const escape=(part:string)=>formatInvoiceNumber({...format,pattern:part},month,1).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const match=number.match(new RegExp('^'+escape(before)+'(\\d+)'+escape(after)+'$'));return match?Number(match[1]):0;}
/** One server-reserved sequence for single, bulk and duplicated invoices. */
export function nextInvoiceNumber(store:NumberStore,month:string,reserve=false){
 const format=invoiceNumberFormat(store.settings),key=periodKey(format,month);let last=store.invoiceSequences?.[key]??0;
 if(!Number.isSafeInteger(last)||last<0)throw Error('Invalid invoice number sequence.');
 if(format.startMonth&&periodKey(format,format.startMonth)===key)last=Math.max(last,(format.startAt??1)-1);
 for(const invoice of store.invoices){last=Math.max(last,matchingSequence(format,month,invoice.number));const invoiceMonth=billingPeriod(invoice).start.slice(0,7);if(periodKey(format,invoiceMonth)===key)last=Math.max(last,matchingSequence(format,invoiceMonth,invoice.number));}
 const used=new Set(store.invoices.map(i=>i.number));let next=last,number:string;
 do{next++;number=formatInvoiceNumber(format,month,next);if(!Number.isSafeInteger(next)||number.length>16)throw Error('Invoice number sequence is full for this period.');}while(used.has(number));
 if(reserve)store.invoiceSequences={...store.invoiceSequences,[key]:next};return number;
}
/** Tentative numbers never advance the saved sequence. */
export function previewInvoiceNumbers(store:NumberStore,month:string,ids:string[]){const numbering={invoices:store.invoices,settings:store.settings,invoiceSequences:{...store.invoiceSequences}};return Object.fromEntries(ids.map(id=>[id,nextInvoiceNumber(numbering,month,true)]));}
