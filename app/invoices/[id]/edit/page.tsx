import {InvoiceRoute} from '@/components/invoice-route';
export default async function EditInvoice({params}:{params:Promise<{id:string}>}){const {id}=await params;return <InvoiceRoute id={id} edit/>}
