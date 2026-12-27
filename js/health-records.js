/* Pure canonical health record helpers; not wired into production yet. */
(function(root){
  'use strict';
  const units = Object.freeze({weight:'kg',bodyFat:'%',steps:'count',activeEnergy:'kcal',heartRate:'bpm',sleep:'min',distance:'m'});
  function normalize(input){
    if (!input || !Object.hasOwn(units,input.metric)) throw new Error('Unsupported metric');
    if (typeof input.source !== 'string' || !input.source.trim() || typeof input.externalId !== 'string' || !input.externalId.trim()) throw new Error('Missing provenance');
    if (typeof input.value !== 'number' || !Number.isFinite(input.value) || input.value < 0) throw new Error('Invalid value');
    if (input.unit !== units[input.metric]) throw new Error('Unsupported unit');
    if (typeof input.start !== 'string' || !Number.isFinite(Date.parse(input.start))) throw new Error('Invalid start');
    const start = new Date(input.start).toISOString();
    const end = input.end == null ? start : new Date(input.end).toISOString();
    if (end < start) throw new Error('Invalid interval');
    return {schemaVersion:1,metric:input.metric,value:input.value,unit:input.unit,source:input.source,externalId:input.externalId,start,end,permissions:{display:false,analysis:false,ai:false}};
  }
  function key(record){return JSON.stringify([record.source,record.metric,record.externalId]);}
  function merge(existing,incoming){
    const map=new Map(existing.map(r=>[key(r),r]));
    for(const input of incoming){const r=normalize(input); if(!map.has(key(r)))map.set(key(r),r);}
    return Array.from(map.values());
  }
  const api={normalize,key,merge};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.HealthRecords=api;
})(typeof globalThis!=='undefined'?globalThis:this);
