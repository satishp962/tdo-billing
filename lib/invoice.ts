import type {Invoice} from './gst';
export function billingPeriod(i:Invoice){return {start:i.periodStart||i.date.slice(0,7)+'-01',end:i.periodEnd||`${i.date.slice(0,7)}-${new Date(Number(i.date.slice(0,4)),Number(i.date.slice(5,7)),0).getDate()}`};}
export function invoiceLines(i:Invoice){return i.lineItems?.length?i.lineItems:[{description:i.description,sac:i.sac||'998525',quantity:i.quantity,rate:i.rate}];}
export function serviceAmounts(i:Invoice){const base=invoiceLines(i).reduce((sum,line)=>sum+Math.round((line.quantity*line.rate+Number.EPSILON)*100)/100,0);return {base:Math.round((base+Number.EPSILON)*100)/100,service:Math.round((base*(i.serviceChargeRate||0)/100+Number.EPSILON)*100)/100};}
const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function words(n:number):string{if(n<20)return ones[n];if(n<100)return [tens[Math.floor(n/10)],ones[n%10]].filter(Boolean).join(' ');for(const [value,label] of [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[100,'Hundred']] as const){if(n>=value)return [words(Math.floor(n/value)),label,words(n%value)].filter(Boolean).join(' ');}return '';}
export function amountInWords(value:number){if(!Number.isFinite(value)||value<0||value>999999999999.99)return '—';const paise=Math.round((value+Number.EPSILON)*100),rupees=Math.floor(paise/100),fraction=paise%100;return `${words(rupees)||'Zero'} Rupees${fraction?' and '+words(fraction)+' Paise':''} Only`;}
export function billDate(value:string){return value?.split('-').reverse().join('-')||'—';}
export function validDate(value:unknown):value is string{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const parsed=new Date(value+'T12:00:00Z');return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===value;}
