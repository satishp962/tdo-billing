import {NextRequest,NextResponse} from 'next/server';
import {SESSION_COOKIE,validSession} from './lib/auth';
export async function proxy(req:NextRequest){
const path=req.nextUrl.pathname;
if(path==='/login'||path.startsWith('/api/auth/'))return NextResponse.next();
if(await validSession(req.cookies.get(SESSION_COOKIE)?.value))return NextResponse.next();
if(path.startsWith('/api/'))return NextResponse.json({error:'Please sign in.'},{status:401});
return NextResponse.redirect(new URL('/login',req.url));
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
