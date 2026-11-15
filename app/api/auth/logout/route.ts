import {sameOrigin} from '@/lib/auth';
import {NextResponse} from 'next/server';
import {SESSION_COOKIE} from '@/lib/auth';
export async function POST(req:Request){if(!sameOrigin(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});const r=NextResponse.json({ok:true});r.cookies.set(SESSION_COOKIE,'',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:0,path:'/'});return r;}
