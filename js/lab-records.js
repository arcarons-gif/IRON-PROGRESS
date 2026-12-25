(function(root){
'use strict';
function normalize(x){
 if(!x||typeof x.id!=='string'||!x.id.trim()||typeof x.analyte!=='string'||!x.analyte.trim()||typeof x.unit!=='string'||!x.unit.trim()||typeof x.collectedAt!=='string'||!Number.isFinite(Date.parse(x.collectedAt)))throw Error('Invalid laboratory record');
 if(typeof x.value!=='number'||!Number.isFinite(x.value))throw Error('Invalid result');
 const low=x.referenceLow??null,high=x.referenceHigh??null;
 if((low!==null&&!Number.isFinite(low))||(high!==null&&!Number.isFinite(high))||(low!==null&&high!==null&&low>high))throw Error('Invalid reference interval');
 return {id:x.id,analyte:x.analyte,value:x.value,unit:x.unit,collectedAt:x.collectedAt,referenceLow:low,referenceHigh:high,source:typeof x.source==='string'?x.source:'manual',confirmed:x.confirmed===true};
}
function referenceStatus(x){const r=normalize(x);if(!r.confirmed)return 'unconfirmed';if(r.referenceLow!==null&&r.value<r.referenceLow)return 'below';if(r.referenceHigh!==null&&r.value>r.referenceHigh)return 'above';return r.referenceLow!==null&&r.referenceHigh!==null?'within':'insufficient-reference';}
const api={normalize,referenceStatus};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LabRecords=api;
})(globalThis);
