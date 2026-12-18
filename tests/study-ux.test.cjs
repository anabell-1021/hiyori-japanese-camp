const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const elements = new Map();
const node = key => {
  if (!elements.has(key)) elements.set(key, {
    innerHTML:'', textContent:'', hidden:false, disabled:false, dataset:{},
    classList:{add(){},remove(){}}, addEventListener(){}, setAttribute(k,v){this[k]=v},
    prepend(){}, insertAdjacentHTML(){}, focus(){}, contains(){return false}
  });
  return elements.get(key);
};
const storage = new Map(), events = {};
const env = {
  console, Intl, Date, Math, JSON, Set, Map,
  document:{querySelector:node,querySelectorAll:()=>[],documentElement:node('html'),
    addEventListener:(type,handler)=>(events[type]??=[]).push(handler),createElement:()=>node('created')},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  navigator:{}, location:{protocol:'http:'}, confirm:()=>true,
  setTimeout:()=>1, clearTimeout(){}, scrollTo(){},
};
env.window=env;
vm.createContext(env);
vm.runInContext(fs.readFileSync(path.join(root,'data/seed.js'),'utf8'),env);
const source=fs.readFileSync(path.join(root,'js/app.js'),'utf8');
const probe=source.replace(/\}\)\(\);\s*$/, `window.test={get state(){return state},get filters(){return filters},get reviewFilters(){return reviewFilters},get scope(){return scope},get session(){return session},nextStudyDay,dayProgress,missingDays,homePractice,orderedPool,previewImport,confirmImport,cancelImport,home,review,library,filterUI,dayTitle,dayLabel,importedDays,merge,setDayTitle,validate,filtered,pool,startFrom,grade,restoreData,normalizePrefs,emptyFilters,updateReviewCount,setFilterOpen,filterState,mode:m=>mode=m,show:p=>{page=p;render()}};})();`);
vm.runInContext(probe,env);
const t=env.test;
assert(t.home().includes('課程進度'));
assert(t.home().includes('到期複習'));
assert(!t.home().includes('台灣美食與口味'));
assert.equal(t.dayTitle(9),'');
assert.equal(t.importedDays().join(','),'1');
t.startFrom('all',{...t.emptyFilters(),day:'1',type:'核心句'},false);
assert.equal(t.pool().length,8);
t.reviewFilters.q='好久不見';
assert.equal(t.pool().length,1);
t.updateReviewCount();
assert.equal(node('#reviewCount').textContent,'1 筆');
t.reviewFilters.q='';
t.startFrom('due',{...t.emptyFilters(),day:'1'},false);
assert.equal(t.pool().length,0);
assert(t.review().includes('data-action="start" disabled'));
t.startFrom('all',{...t.emptyFilters(),day:'1',type:'核心句'},true);
assert.equal(t.session.ids.length,8);
const id=t.session.ids[0];
t.grade(2);
const previous=JSON.stringify(t.state.progress[id]);
assert(t.state.progress[id].due);
const item={id:'d09-s01',day:9,type:'核心句',grammar:'～と思います',zh:'我覺得不錯。',jp:'いいと思います。',reading:'いいとおもいます。'};
t.show('manage');
t.merge({version:1,days:[{day:9,title:'表達想法與不確定的推測'}],items:[item]});
assert.equal(t.dayLabel(9),'Day 09｜表達想法與不確定的推測');
assert.equal(JSON.stringify(t.state.progress[id]),previous);
assert.equal(t.state.items.filter(i=>i.id===item.id).length,1);
t.merge({version:1,items:[{...item,id:'d08-s01',day:8}]});
assert.equal(t.dayLabel(8),'Day 08');
t.merge({version:1,items:[{...item,zh:'我覺得很好。'}]});
assert.equal(t.dayLabel(9),'Day 09｜表達想法與不確定的推測');
assert.equal(t.state.items.find(i=>i.id===item.id).zh,'我覺得很好。');
t.setDayTitle(9,'想法與推測');
assert.equal(t.dayLabel(9),'Day 09｜想法與推測');
assert.throws(()=>t.validate({items:[item],days:[{day:9,title:'a'},{day:9,title:'b'}]}),/重複/);
const backup=JSON.parse(JSON.stringify(t.state));
t.restoreData(backup);
assert.equal(t.dayLabel(9),'Day 09｜想法與推測');
assert.equal(JSON.stringify(t.state.progress[id]),previous);
t.show('library');
assert(t.library().includes('Day 09｜想法與推測'));
assert(!t.library().includes('餐廳、點餐'));
assert(t.library().includes('id="filterPanel" hidden'));
t.setFilterOpen(true,true);
assert.equal(node('#filterPanel').hidden,false);
assert.equal(node('#filterToggle')['aria-expanded'],'true');
assert(t.library().includes('aria-expanded="true"'));
t.setFilterOpen(false);
assert.equal(node('#filterPanel').hidden,true);
t.filters.day='9';t.filters.type='核心句';t.filters.q='我覺得很好';
assert.equal(t.filtered().length,1);
t.startFrom('all',t.filters,false);
assert.equal(t.pool().length,1);
t.reviewFilters.q='missing';
assert.equal(t.pool().length,0);
t.updateReviewCount();
assert.equal(node('#startPractice').disabled,true);
t.startFrom('all',{...t.emptyFilters(),type:'單字'},false);
t.mode('family');
assert.equal(t.pool().length,0);
console.log('PASS: dashboard, actual/legacy titles, import and update, backup, saved progress, filter collapse/state/count, scope intersection and sentence-only modes');

assert(t.nextStudyDay()===1);
t.homePractice('continue');
assert.equal(t.session.ids.length,5);
assert(!t.session.ids.includes(id));
t.show('library');t.filters.day=['8','9'];t.filters.type=['核心句','單字'];t.filters.grammar=['～と思います'];t.filters.q='';
assert.equal(t.filtered().length,2);
t.startFrom('all',t.filters,false,{limit:5,order:'day'});
assert.equal(t.orderedPool().map(i=>i.day).join(','),'8,9');
t.show('manage');t.previewImport({version:1,items:[{...item,zh:'預覽不應修改'}]});
assert(node('#importResult').innerHTML.includes('有變更 1'));
assert.notEqual(t.state.items.find(i=>i.id===item.id).zh,'預覽不應修改');
t.cancelImport();assert.notEqual(t.state.items.find(i=>i.id===item.id).zh,'預覽不應修改');
console.log('PASS: V1.7 sequential actual progress, short batches, multi-select, preview safety');
