const test=require('node:test'),assert=require('node:assert/strict'),L=require('../js/lab-records.js');
const x={id:'synthetic',analyte:'example',value:12,unit:'mg/dL',collectedAt:'2027-01-01',referenceLow:5,referenceHigh:10};
test('unconfirmed results are not interpreted',()=>assert.equal(L.referenceStatus(x),'unconfirmed'));
test('uses supplied interval only',()=>assert.equal(L.referenceStatus({...x,confirmed:true}),'above'));
test('missing reference is not normal',()=>assert.equal(L.referenceStatus({...x,confirmed:true,referenceLow:null,referenceHigh:null}),'insufficient-reference'));
test('preserves original units',()=>assert.equal(L.normalize(x).unit,x.unit));
