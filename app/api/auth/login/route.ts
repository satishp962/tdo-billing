import {sameOrigin} from '@/lib/auth';
import {NextResponse} from 'next/server';
import {createSession,equal,SESSION_COOKIE} from '@/lib/auth';
const failures=new Map<string,{count:number;reset:number}>();
export async function POST(req:Request){
if(!sameOrigin(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});
const now=Date.now(),id='agency';let attempt=failures.get(id);if(attempt&&attempt.reset<now){failures.delete(id);attempt=undefined;}if(attempt&&attempt.count>=10)return NextResponse.json({error:'Too many attempts. Try again in 15 minutes.'},{status:429});
try{const {password,demo}=await req.json();const configured=process.env.APP_PASSWORD;
if(!configured&&process.env.NODE_ENV==='production'&&process.env.ALLOW_LOCAL_PREVIEW!=='true')return NextResponse.json({error:'Login is not configured. Set APP_PASSWORD on the server.'},{status:503});
if(configured?typeof password!=='string'||!await equal(password,configured):demo!==true){failures.set(id,{count:(attempt?.count||0)+1,reset:attempt?.reset||now+15*60000});return NextResponse.json({error:'Incorrect password.'},{status:401});}
failures.delete(id);const response=NextResponse.json({ok:true});response.cookies.set(SESSION_COOKIE,await createSession(),{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:8*3600,path:'/'});return response;
}catch{return NextResponse.json({error:'Unable to sign in. Please try again.'},{status:400});}}
