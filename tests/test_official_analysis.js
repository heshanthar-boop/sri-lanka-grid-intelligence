const test=require('node:test');
const assert=require('node:assert/strict');
const {ranges,mix}=require('../official-analysis.js');

const day=(net_mwh,available=41,listed=41)=>({net_mwh,available,listed});

test('complete days give the correct signed energy change',()=>{
  const result=ranges({'2026-11-01':day(100),'2026-11-02':day(125)},'2026-11-02','day');
  assert.equal(result.selected.net,125);
  assert.equal(result.change,25);
  assert.equal(result.buckets.length,7);
  assert.equal(result.buckets[0].average,null);
});

test('retain zero and negative energy but suppress unfair comparisons',()=>{
  const previous='2026-11-01', selected='2026-11-02';
  assert.equal(ranges({[previous]:day(80),[selected]:day(0)},selected,'day').change,-100);
  assert.equal(ranges({[previous]:day(0),[selected]:day(-25)},selected,'day').change,null);
  assert.equal(ranges({[previous]:day(100),[selected]:day(80,40)},selected,'day').change,null);
  assert.equal(ranges({[previous]:day(100,40,40),[selected]:day(80)},selected,'day').change,null);
  assert.equal(ranges({[previous]:day(100)},selected,'day').selected.net,null);
});

test('rolling week and month totals keep missing days visible',()=>{
  const days={'2026-11-24':day(123),'2026-11-26':day(100,40),'2026-11-30':day(-5)};
  const {selected,previous,change}=ranges(days,'2026-11-30','week');
  assert.deepEqual(selected,{start:'2026-11-24',end:'2026-11-30',expected:7,reported:3,complete:2,net:218,rowCounts:[41]});
  assert.equal(previous.end,'2026-11-23');
  assert.equal(change,null);
  assert.equal(ranges(days,'2026-11-30','month').selected.start,'2026-11-01');
});

test('six months span calendar dates and average only reported days',()=>{
  const days={'2026-11-29':day(40),'2026-11-30':day(60)};
  const {selected,buckets}=ranges(days,'2026-11-30','six');
  assert.equal(selected.start,'2026-05-31');
  assert.equal(selected.expected,184);
  assert.equal(buckets.at(-1).reported,2);
  assert.equal(buckets.at(-1).average,50);
  assert.equal(buckets.at(-2).average,null);
});

test('source shares exclude storage, negative values, and gaps',()=>{
  const result=mix({'Major hydro':{mwh:40},Solar:{mwh:10},Coal:{mwh:50},Wind:{mwh:null},
    'Storage (net)':{mwh:30},Other:{mwh:-5}},['Major hydro','Solar','Wind']);
  assert.deepEqual(result,{positive:100,renewableShare:50,leader:'Coal',leaderShare:50});
  assert.equal(mix({Solar:{mwh:null}},['Solar']).renewableShare,null);
});
