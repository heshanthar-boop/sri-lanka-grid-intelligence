const test=require('node:test'),assert=require('node:assert/strict');
const {describe}=require('../freshness.js');
const checked='2026-11-29T02:30:00Z',now=Date.parse(checked),dates=['2026-11-24','2026-11-25'];
test('blank new days show waiting and never imply zero generation',()=>{
  const result=describe({schema_version:1,checked_utc:checked,latest_date:'2026-11-25',unavailable:[{date:'2026-11-28',code:'source_blank'},{date:'2026-11-26',code:'source_blank'}]},dates,now);
  assert.equal(result.heading,'Waiting for source data');assert.match(result.detail,/26 Nov 2026 to 28 Nov 2026/);assert.match(result.detail,/25 Nov 2026/);assert.match(result.detail,/not treated as zero/);assert.match(result.checked,/08:00/);assert.equal(result.stale,false);
});
test('connection and validation errors are not described as blank source readings',()=>{
  for(const code of ['request_failed','rejected'])assert.equal(describe({schema_version:1,checked_utc:checked,unavailable:[{date:'2026-11-28',code}]},dates,now).heading,'Newer data could not be collected');
});
test('accepted newest day ignores older gaps',()=>{
  const result=describe({schema_version:1,checked_utc:checked,latest_date:'2026-11-28',unavailable:[{date:'2026-11-26',code:'source_blank'}]},[...dates,'2026-11-28'],now);
  assert.equal(result.heading,'Automatic collection');assert.match(result.detail,/28 Nov 2026/);
});
test('new published day and stale or unavailable diagnostics are explicit',()=>{
  assert.equal(describe({schema_version:1,checked_utc:checked,latest_date:'2026-11-28'},dates,now).heading,'Newer saved data is available');
  assert.equal(describe({schema_version:1,checked_utc:checked},dates,now+13*3600000).stale,true);
  assert.equal(describe(null,dates,now).heading,'Collection status unavailable');
  assert.equal(describe({schema_version:1,checked_utc:'bad'},dates,now).stale,true);
});
