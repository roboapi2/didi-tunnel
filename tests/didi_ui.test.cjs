const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../panel/app.js'),'utf8');
const core = source.split('// DIDI_UI_CORE_BEGIN')[1].split('// DIDI_UI_CORE_END')[0];
const context = { tr: (_, v) => v, fmtRate: v => v + ' B/s',
  esc: v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) };
vm.createContext(context); vm.runInContext(core, context);
const {didiLinkState: state,didiGroupLinks: group,didiSummary: summary,didiFilterLinks: filter,didiLinkRow: row,didiRateValue: rate}=context;
const links=[{key:'a',name:'Alpha',ip:'203.0.113.1',eng:'FRP',state:'ok',ports:['80']},
{key:'b',name:'Beta',ip:'203.0.113.1',eng:'Backhaul',state:'warn',ports:['443']},
{key:'c',name:'Gamma',ip:'',eng:'FRP',state:'down'},
{key:'d',name:'Delta',ip:'',eng:'FRP',state:'down'}];
test('explicit health wins; service/interface alone never asserts health',()=>{
  assert.equal(state('healthy',false,false),'ok'); assert.equal(state('down',true,true),'down');
  assert.equal(state('degraded',true,true),'warn'); assert.equal(state('',false,true),'warn');
  assert.equal(state('unknown',true,false),'warn'); assert.equal(state('',false,false),'down');
});
test('same known endpoint grouped; unknown endpoints remain distinct',()=>{
  const g=group(links); assert.equal(g.length,3); assert.equal(g[0].links.length,2);
  assert.equal(g[1].links.length,1); assert.equal(g[2].links.length,1);
});
test('summary counts every tunnel regardless of grouping',()=>{
  assert.equal(JSON.stringify(summary(links)),JSON.stringify({total:4,ok:1,warn:1,down:2,endpoints:1}));
  assert.equal(summary([]).total,0);
});
test('search and status filter combine; case-insensitive',()=>{
  assert.equal(filter(links,'443','warn')[0].key,'b');
  assert.equal(filter(links,'ALPHA','all').length,1); assert.equal(filter(links,'Alpha','down').length,0);
});
test('zero is not missing; unknown negative and nonfinite rates are missing',()=>{
  assert.equal(rate(0),'0 B/s'); assert.equal(rate(null),'—'); assert.equal(rate(-1),'—'); assert.equal(rate(NaN),'—');
});
test('card markup escapes untrusted labels and attributes',()=>{
 const html=row({key:'"><img src=x>',name:'<script>alert(1)</script>',state:'bad',eng:'<b>',ip:'<x>',ports:['"><img>']},true);
 assert.ok(!html.includes('<script>')); assert.ok(!html.includes('<img')); assert.ok(html.includes('data-state="warn"'));
 assert.ok(html.includes('Details')); assert.ok(html.includes('—'));
});
