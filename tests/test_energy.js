const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../energy-analysis.js');

test('constant MW becomes estimated MWh with full coverage',()=>{
  const [row]=E.report(['2026-11-25'],{Hydro:Array(96).fill(2)});
  assert.deepEqual(row.total,{mwh:48,seen:96,expected:96});
  assert.equal(row.daily[0].mwh,48);
});

test('missing readings stay unavailable; measured zero and signed charging stay valid',()=>{
  const [storage,missing]=E.report(['2026-11-25'],{Storage:[-4,0,null],Solar:[]});
  assert.deepEqual(storage.total,{mwh:-1,seen:2,expected:96});
  assert.deepEqual(missing.total,{mwh:null,seen:0,expected:96});
});

test('daytime and night slot counts follow Sri Lanka end labels including midnight',()=>{
  const day=Array.from({length:96},(_,i)=>i===23||i===95?4:i===24||i===71?8:0);
  for(const [window,mwh] of [['day',4],['night',2]]){
    const [row]=E.report(['2026-11-25'],{Hydro:day},window);
    assert.deepEqual(row.total,{mwh,seen:48,expected:48});
  }
});

test('Day, Week and Month follow calendar boundaries and six months rolls through the selected date',()=>{
  assert.deepEqual(E.datesFor('2026-11-25','day'),['2026-11-25']);
  assert.equal(E.datesFor('2026-11-25','week')[0],'2026-11-23');
  assert.equal(E.datesFor('2026-11-25','month').length,30);
  const six=E.datesFor('2026-11-25','six');
  assert.equal(six[0],'2026-05-26');
  assert.equal(six.at(-1),'2026-11-25');
  const leap=E.datesFor('2024-08-31','six');
  assert.equal(leap[0],'2024-03-01');
  assert.equal(leap.at(-1),'2024-08-31');
});
