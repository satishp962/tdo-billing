import {test} from 'node:test';
import assert from 'node:assert/strict';
import {updateClient,deleteClient} from '../lib/client-edit.ts';
import {amounts,type Store,type Client} from '../lib/gst.ts';
const client:Client={id:'c',name:'Old name',gstin:'',state:'29',contact:'Contact',email:'old@example.com',site:'Old address',guards:3};
function fixture():Store{return {settings:{name:'Agency',gstin:'',state:'29',address:'',email:'',bank:''},clients:[{...client}],invoices:[{id:'i',clientId:'c',number:'INV1',date:'2026-11-01',due:'2026-11-10',description:'Guard',quantity:1,rate:100,gstRate:18,status:'issued',rcm:false,paid:0,billingAddress:'Invoice-only address'}]}}
test('edit updates client but preserves invoice address and historic tax jurisdiction',()=>{const s=fixture();updateClient(s,'c',{...client,name:'New name',site:'New address',gstin:'27ABCDE1234F1Z5',guards:5});assert.equal(s.clients[0].name,'New name');assert.equal(s.clients[0].state,'27');assert.equal(s.invoices[0].billingAddress,'Invoice-only address');assert.equal(s.invoices[0].clientSnapshot?.site,'Old address');assert.equal(amounts(s.invoices[0],s.clients[0],s.settings).igst,0);assert.equal(amounts(s.invoices[0],s.clients[0],s.settings).cgst,9)});
test('invalid edits leave client and invoices unchanged',()=>{const s=fixture(),before=JSON.stringify(s);assert.throws(()=>updateClient(s,'c',{...client,guards:-1}),/Guards/);assert.equal(JSON.stringify(s),before);assert.throws(()=>updateClient(s,'missing',client),/not found/)});

test('client deletion is blocked for every invoice status without modifying data',()=>{for(const status of ['draft','issued'] as const){const s=fixture();s.invoices[0].status=status;const before=JSON.stringify(s);assert.throws(()=>deleteClient(s,'c'),/invoices/);assert.equal(JSON.stringify(s),before)}});
test('only invoice-free clients are deleted',()=>{const s=fixture();s.clients.push({...client,id:'unused'});deleteClient(s,'unused');assert.deepEqual(s.clients.map(c=>c.id),['c']);assert.equal(s.invoices.length,1);assert.throws(()=>deleteClient(s,'missing'),/not found/);assert.throws(()=>deleteClient(s,null),/valid client/)});
