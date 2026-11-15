import {readStore} from '../../../lib/store';
import {gstReport} from '../../../lib/gst';
export async function GET(req:Request){try{const u=new URL(req.url),type=u.searchParams.get('type')||'gstr1',period=u.searchParams.get('period')||'';if(!['gstr1','gstr3b'].includes(type))throw Error('Invalid report');return Response.json(gstReport(await readStore(),period,type),{headers:{'Content-Disposition':`attachment; filename="${type}-${period}${type==='gstr3b'?'-working-paper':''}.json"`}});}catch(e:any){return Response.json({error:e.message},{status:400});}}
