import '@fontsource-variable/geist';
import './globals.css';
import {TooltipProvider} from '@/components/ui/tooltip';
export const metadata={title:'Sentinel · Security agency management',description:'Clients, security deployments, billing and GST in one simple workspace.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><TooltipProvider>{children}</TooltipProvider></body></html>}
