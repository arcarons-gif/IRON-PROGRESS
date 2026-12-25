const test=require('node:test'),assert=require('node:assert/strict'),N=require('../js/nutrients.js');
test('scales quantities',()=>assert.equal(N.totals([{grams:150,per100g:{fiber:4}}]).fiber.total,6));
test('missing is not zero',()=>{const r=N.totals([{grams:100,per100g:{sugar:0}},{grams:50,per100g:{}}]);assert.equal(r.sugar.total,null);assert.equal(r.sugar.knownTotal,0);assert.equal(r.sugar.missingEntries,1);});
test('explicit zero is valid',()=>assert.equal(N.totals([{grams:100,per100g:{sugar:0}}]).sugar.total,0));
