const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({defaultState:()=>({profile:{initDone:true},sessions:[],food:{},body:[],daily:{},active:null})});
vm.runInContext(fs.readFileSync(require.resolve('../js/storage.js'),'utf8'),ctx);
test('legacy records survive default migration and shard roundtrip',()=>{
const result=vm.runInContext(`
const legacy={profile:{initDone:true},sessions:[{id:'s1',date:'2026-01-01',startedAt:1,sets:[{w:20,reps:8}]}],food:{'2026-01-01':[{id:'f1',g:150,k:200}]},body:[{date:'2026-01-01',weight:65}],daily:{'2026-01-01':{water:500}},active:null};
const before=JSON.stringify(legacy);
S=fillDefaults(legacy);
const original=JSON.parse(before);
const shards=Object.fromEntries(allShardNames().map(n=>[n,buildShard(n)]));
S=fillDefaults(defaultState());
for(const [n,d] of Object.entries(shards))applyShard(n,d);
JSON.stringify({original,actual:{profile:S.profile,sessions:S.sessions,food:S.food,body:S.body,daily:S.daily,active:S.active},wellness:S.wellness})
`,ctx);
const r=JSON.parse(result);assert.deepEqual(r.actual,r.original);assert.deepEqual(r.wellness,{diary:[],periods:[],health:[],labs:[]});
});
