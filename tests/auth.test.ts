import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSession,validSession,equal,sameOrigin} from '../lib/auth.ts';
test('session accepts a valid signature and rejects tampering',async()=>{process.env.APP_PASSWORD='test-only-password';const session=await createSession();assert.equal(await validSession(session),true);assert.equal(await validSession(session+'x'),false);assert.equal(await validSession('1.nonce.signature'),false);assert.equal(await validSession(),false);process.env.APP_PASSWORD='rotated-password';assert.equal(await validSession(session),false);delete process.env.APP_PASSWORD;});
test('password equality checks both values',async()=>{assert.equal(await equal('abc','abc'),true);assert.equal(await equal('abc','abcd'),false)});

test("login origin must match the browser host",()=>{assert.equal(sameOrigin(new Request("http://0.0.0.0:3000/api/auth/login",{headers:{host:"localhost:3000",origin:"http://localhost:3000"}})),true);assert.equal(sameOrigin(new Request("http://localhost:3000/api/auth/login",{headers:{host:"localhost:3000",origin:"https://other.example"}})),false);assert.equal(sameOrigin(new Request("http://localhost:3000/api/auth/login")),false)});
