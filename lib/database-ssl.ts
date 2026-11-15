import {existsSync,readFileSync} from 'node:fs';
import {X509Certificate} from 'node:crypto';
import path from 'node:path';
/** Verify the pooler certificate against Supabase's dashboard-provided CA. */
export function databaseSsl(){
 const file=process.env.SUPABASE_DB_CA_PATH||path.join(process.cwd(),'supabase','prod-ca-2021.crt');
 if(!existsSync(file)){if(process.env.SUPABASE_DB_CA_PATH)throw Error('The configured database CA certificate is missing.');return {rejectUnauthorized:true as const};}
 const ca=readFileSync(file,'utf8');const certificate=new X509Certificate(ca);if(!certificate.ca||Date.parse(certificate.validTo)<Date.now())throw Error('The database CA certificate is invalid or expired.');return {rejectUnauthorized:true as const,ca};
}
