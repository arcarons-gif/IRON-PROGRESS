const test=require('node:test'),assert=require('node:assert/strict'),D=require('../js/diary.js');
test('estimates ethanol only',()=>{const r=D.alcohol(330,5);assert.ok(Math.abs(r.grams-13.0185)<1e-8);assert.ok(Math.abs(r.ethanolKcal-91.1295)<1e-8);});
test('rejects invalid drinks',()=>{assert.throws(()=>D.alcohol(-1,5));assert.throws(()=>D.alcohol(330,101));});
test('append preserves original history',()=>{const old=[],r={id:'synthetic',kind:'mood',rating:3,at:'2027-01-01T10:00:00Z'};const next=D.append(old,r);assert.equal(old.length,0);assert.equal(next.length,1);assert.throws(()=>D.append(next,r));});
