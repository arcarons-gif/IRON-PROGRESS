const test=require('node:test'),assert=require('node:assert/strict'),L=require('../js/lifestyle.js');
const p={mode:'vacation',start:'2027-01-01',end:'2027-01-07',targetKcal:2300};
test('temporary target never changes baseline',()=>{assert.equal(L.resolve('2027-01-04',[p],2600).targetKcal,2300);assert.equal(L.resolve('2027-01-08',[p],2600).targetKcal,2600);});
test('unconfirmed target requires review',()=>assert.equal(L.resolve('2027-01-04',[{...p,targetKcal:null}],2600).requiresReview,true));
test('rejects overlapping periods',()=>assert.throws(()=>L.resolve('2027-01-04',[p,p],2600)));
test('rejects invalid calendar date',()=>assert.throws(()=>L.period({...p,start:'2027-02-30'})));
