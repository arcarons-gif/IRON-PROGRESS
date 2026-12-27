(function(root){
'use strict';
const kinds=['note','mood','sleep','activity','drink','symptom','habit'];
function alcohol(volumeMl,abv){if(!Number.isFinite(volumeMl)||volumeMl<0||!Number.isFinite(abv)||abv<0||abv>100)throw Error('Invalid beverage');const grams=volumeMl*abv/100*0.789;return {grams,ethanolKcal:grams*7};}
function entry(input){if(!input||!kinds.includes(input.kind)||typeof input.id!=='string'||!input.id.trim()||typeof input.at!=='string'||!Number.isFinite(Date.parse(input.at)))throw Error('Invalid diary entry');const r={id:input.id,kind:input.kind,at:new Date(input.at).toISOString(),note:typeof input.note==='string'?input.note:''};if(input.kind==='drink'){r.volumeMl=input.volumeMl;r.abv=input.abv;Object.assign(r,alcohol(r.volumeMl,r.abv));}if(input.kind==='mood'){if(!Number.isInteger(input.rating)||input.rating<1||input.rating>5)throw Error('Invalid mood');r.rating=input.rating;}return r;}
function append(existing,input){const r=entry(input);if(existing.some(x=>x.id===r.id))throw Error('Duplicate diary ID');return [...existing,r];}
const api={alcohol,entry,append};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PersonalDiary=api;
})(globalThis);
