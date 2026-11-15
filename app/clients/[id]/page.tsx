import {ClientDetails} from '@/components/client-details';
export default async function ClientPage({params}:{params:Promise<{id:string}>}){return <ClientDetails id={(await params).id}/>}
