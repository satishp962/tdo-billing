import {test} from 'node:test';
import assert from 'node:assert/strict';
import {taxJurisdiction,type Client,type Settings} from '../lib/gst.ts';
const client:Client={id:'c',name:'Client',gstin:'26ABCDE1234F1Z5',state:'29',contact:'',email:'',site:'',guards:1};
const settings:Settings={name:'Agency',gstin:'26ABCDE1234F1Z5',state:'29',address:'',email:'',bank:''};
test('same-UT GSTIN selects UTGST even if stored states are stale',()=>assert.deepEqual(taxJurisdiction(client,settings),{destination:'26',supplier:'26',interstate:false,union:true}));
test('Delhi, Puducherry and Jammu Kashmir use SGST',()=>{for(const code of ['07','34','01'])assert.equal(taxJurisdiction({...client,gstin:code+'ABCDE1234F1Z5'},{...settings,gstin:code+'ABCDE1234F1Z5'}).union,false)});
test('unregistered client falls back to configured place of supply',()=>assert.equal(taxJurisdiction({...client,gstin:'',state:'27'},settings).interstate,true));
