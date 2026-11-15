import {test} from 'node:test';
import assert from 'node:assert/strict';
import {invoiceList} from '../lib/invoice-list.ts';
import type {Invoice} from '../lib/gst.ts';
const base:Invoice={id:'',number:'',clientId:'c',date:'2026-11-30',due:'2026-12-10',description:'Security',quantity:1,rate:100,gstRate:18,rcm:false,paid:0,status:'issued'};
const invoices=[{...base,id:'nov',number:'H002/2026-2027'},{...base,id:'dec',number:'H004/2026-2027',date:'2026-12-31',status:'draft' as const},{...base,id:'jan',number:'H010/2026-2027',date:'2027-01-31'}];
test('default invoice list includes every month and both drafts and issued invoices',()=>{assert.deepEqual(invoiceList(invoices).map(i=>i.id),['jan','dec','nov']);assert.equal(invoiceList(invoices).length,3)});
test('explicit month filter limits by bill date and leaves source order unchanged',()=>{const before=JSON.stringify(invoices);assert.deepEqual(invoiceList(invoices,'2026-12').map(i=>i.id),['dec']);assert.deepEqual(invoiceList(invoices,'2025-11'),[]);assert.equal(JSON.stringify(invoices),before)});
