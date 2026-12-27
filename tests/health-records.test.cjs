const test=require('node:test');
const assert=require('node:assert/strict');
const H=require('../js/health-records.js');
const sample={metric:'weight',value:75,unit:'kg',source:'manual',externalId:'synthetic-1',start:'2026-01-01T10:00:00Z'};
test('normalizes and defaults permissions to denied',()=>{const r=H.normalize(sample);assert.equal(r.value,75);assert.equal(r.start,'2026-01-01T10:00:00.000Z');assert.deepEqual(r.permissions,{display:false,analysis:false,ai:false});});
test('rejects invalid units and values',()=>{assert.throws(()=>H.normalize({...sample,unit:'lb'}));assert.throws(()=>H.normalize({...sample,value:NaN}));});
test('repeat import preserves existing record',()=>{const r=H.normalize(sample);assert.deepEqual(H.merge([r],[{...sample,value:76}]),[r]);});
test('different sources are not silently merged',()=>{assert.equal(H.merge([H.normalize(sample)],[{...sample,source:'healthkit'}]).length,2);});
