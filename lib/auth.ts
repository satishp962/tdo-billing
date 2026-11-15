export const SESSION_COOKIE='sentinel_session';
const dev=()=>process.env.NODE_ENV!=='production'||process.env.ALLOW_LOCAL_PREVIEW==='true';
export function authConfigured(){return !!process.env.APP_PASSWORD;}
function secret(){const key=process.env.APP_PASSWORD;if(key)return key;if(dev())return 'sentinel-local-preview-only';throw Error('Set APP_PASSWORD before using production login.');}
async function signature(value:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret()),{name:'HMAC',hash:'SHA-256'},false,['sign']);const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');}
export async function equal(a:string,b:string){const digest=async(v:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));const x=await digest(a),y=await digest(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}
export async function createSession(){const payload=`${Date.now()+8*3600000}.${crypto.randomUUID()}`;return `${payload}.${await signature(payload)}`;}
export async function validSession(value?:string){if(!value)return false;try{const [expires,nonce,sig,...extra]=value.split('.');if(extra.length||!nonce||!sig||Number(expires)<=Date.now()||Number(expires)>Date.now()+8*3600000+1000)return false;return equal(sig,await signature(`${expires}.${nonce}`));}catch{return false;}}

export function sameOrigin(req:Request){try{const origin=new URL(req.headers.get('origin')||'');return ['http:','https:'].includes(origin.protocol)&&origin.host===req.headers.get('host');}catch{return false;}}
