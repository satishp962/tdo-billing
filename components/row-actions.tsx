'use client';
import Link from 'next/link';
import {DropdownMenu} from 'radix-ui';
import {Ellipsis, type LucideIcon} from 'lucide-react';
import {Button} from '@/components/ui/button';
type Action={label:string;icon:LucideIcon;href?:string;onSelect?:()=>void;disabled?:boolean};
export function RowActions({label,actions,disabled=false}:{label:string;actions:Action[];disabled?:boolean}){
 return <DropdownMenu.Root><DropdownMenu.Trigger asChild><Button variant="ghost" size="icon" className="row-actions-trigger" disabled={disabled} aria-label={label} onClick={e=>e.stopPropagation()}><Ellipsis size={17}/></Button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="row-actions-menu" align="end" sideOffset={5} onClick={e=>e.stopPropagation()} aria-label={label}>{actions.map(action=>{const Icon=action.icon;return <DropdownMenu.Item key={action.label} className="row-actions-item" disabled={action.disabled} asChild={!!action.href} onSelect={action.onSelect}>{action.href?<Link href={action.href}><Icon size={15}/>{action.label}</Link>:<><Icon size={15}/>{action.label}</>}</DropdownMenu.Item>})}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
}
