(function(root){
'use strict';
const fields=Object.freeze({sugar:'g',addedSugar:'g',fiber:'g',saturatedFat:'g',cholesterol:'mg',sodium:'mg',potassium:'mg',calcium:'mg',iron:'mg',magnesium:'mg',vitaminC:'mg',vitaminD:'ug'});
function totals(entries){
 const out=Object.fromEntries(Object.entries(fields).map(([k,unit])=>[k,{unit,knownTotal:0,knownEntries:0,missingEntries:0}]));
 for(const e of entries){if(!e||!Number.isFinite(e.grams)||e.grams<0)throw Error('Invalid food quantity');if(e.grams===0)continue;for(const k of Object.keys(fields)){const v=e.per100g?.[k],r=out[k];if(typeof v==='number'&&Number.isFinite(v)&&v>=0){r.knownTotal+=v*e.grams/100;r.knownEntries++;}else r.missingEntries++;}}
 for(const r of Object.values(out)){r.complete=r.missingEntries===0;r.total=r.complete?r.knownTotal:null;}
 return out;
}
const api={fields,totals};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Nutrients=api;
})(globalThis);
