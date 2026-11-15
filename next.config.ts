import type {NextConfig} from 'next';
const config:NextConfig={outputFileTracingIncludes:{'/api/**':['./supabase/migrations/*.sql','./supabase/*.crt']}};
export default config;
