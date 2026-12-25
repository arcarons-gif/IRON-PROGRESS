(function(root){
'use strict';
const modes=['routine','vacation','leisure','travel','work','recovery'];
function date(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw Error('Invalid date');return s;}
function period(p){if(!p||!modes.includes(p.mode))throw Error('Invalid mode');const start=date(p.start),end=date(p.end);if(end<start)throw Error('Invalid period');const target=p.targetKcal??null;if(target!==null&&(!Number.isFinite(target)||target<=0))throw Error('Invalid target');return {mode:p.mode,start,end,targetKcal:target};}
function resolve(day,periods,baseline){date(day);const active=periods.map(period).filter(p=>p.start<=day&&day<=p.end);if(active.length>1)throw Error('Overlapping lifestyle periods');const p=active[0];return {mode:p?.mode||'routine',targetKcal:p?.targetKcal??baseline,requiresReview:!!p&&p.targetKcal===null};}
const api={period,resolve};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Lifestyle=api;
})(globalThis);
