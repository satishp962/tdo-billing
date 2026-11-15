import {InvoiceRoute} from '@/components/invoice-route';
export default async function NewInvoice({searchParams}:{searchParams:Promise<{client?:string}>}){return <InvoiceRoute initialClientId={(await searchParams).client}/>}
