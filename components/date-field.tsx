'use client';
import {useEffect,useRef,useState} from 'react';
import {format,parseISO} from 'date-fns';
import {CalendarIcon} from 'lucide-react';
import {Calendar} from '@/components/ui/calendar';
import {Button} from '@/components/ui/button';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import {Label} from '@/components/ui/label';
export function DateField({name,label,defaultValue,onValueChange,disabled=false}:{disabled?:boolean;name:string;label:string;defaultValue:string;onValueChange?:(value:string)=>void}){
 const [date,setDate]=useState<Date>(()=>parseISO(defaultValue)),[open,setOpen]=useState(false),[container,setContainer]=useState<HTMLElement|null>(null);
 const wrapper=useRef<HTMLDivElement>(null);
 useEffect(()=>{setDate(parseISO(defaultValue))},[defaultValue]);
 useEffect(()=>{setContainer(wrapper.current?.closest<HTMLElement>('[role="dialog"]')||null)},[]);
 return <div className="date-field" ref={wrapper}><Label htmlFor={`date-${name}`}>{label}</Label><input type="hidden" name={name} value={format(date,'yyyy-MM-dd')}/><Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button type="button" disabled={disabled} id={`date-${name}`} variant="outline" className="date-field-trigger" aria-label={`${label}: ${format(date,'d MMM yyyy')}`}><span>{format(date,'dd MMM yyyy')}</span><CalendarIcon aria-hidden="true" size={18}/></Button></PopoverTrigger><PopoverContent align="start" className="invoice-date-popup" container={container||undefined}><Calendar captionLayout="dropdown" startMonth={new Date(2000,0)} endMonth={new Date(2100,11)} mode="single" required selected={date} defaultMonth={date} onSelect={value=>{setDate(value);onValueChange?.(format(value,'yyyy-MM-dd'));setOpen(false)}} aria-label={`Choose ${label.toLowerCase()}`}/></PopoverContent></Popover></div>;
}
