import test from 'node:test';import assert from 'node:assert/strict';import {readGoogleCredential} from '../src/auth.js';
const id='example.apps.googleusercontent.com',nonce='fixed-test-nonce',now=1700000000000;
function token(extra={}){return 'header.'+Buffer.from(JSON.stringify({iss:'https://accounts.google.com',aud:id,sub:'test-subject',given_name:'Test',exp:now/1000+3600,nonce,...extra})).toString('base64url')+'.signature';}
test('reads callback profile without retaining email, subject or credential',()=>{assert.deepEqual(readGoogleCredential(token(),id,nonce,now),{name:'Test',expires:now+3600000});});
test('rejects malformed, expired, wrong-audience and wrong-nonce responses',()=>{for(const t of ['not-a-token',token({exp:now/1000}),token({aud:'different'}),token({nonce:'other'}),token({iss:'https://wrong.example'})])assert.throws(()=>readGoogleCredential(t,id,nonce,now));});
