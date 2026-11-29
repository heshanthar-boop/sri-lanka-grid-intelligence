const test = require('node:test');
const assert = require('node:assert/strict');
const {measuredKPIs} = require('../plant-analysis.js');

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);
}

test('mini hydro worksheet reproduces capacity factor, full-load hours and water power', () => {
  const result = measuredKPIs({
    kind:'hydro', days:1, energy:12000, capacityAC:1000,
    budget:13000, flow:1.4, head:95, efficiency:80
  });
  assert.equal(result.capacityFactor, 50);
  assert.equal(result.fullLoadHours, 12);
  assert.equal(result.dailyKWh, 12000);
  assert.equal(result.budgetVariance, -1000);
  near(result.budgetPercent, -7.6923076923076925);
  near(result.hydraulicPower, 1043.42756);
  assert.equal(result.specificYield, null);
  assert.equal(result.performanceRatio, null);
  assert.equal(result.warnings.length, 1);
});

test('solar worksheet uses AC power for utilization and DC capacity for yield and PR', () => {
  const result = measuredKPIs({
    kind:'solar', days:1, energy:4900, capacityAC:1000,
    capacityDC:1200, irradiation:5.5, budget:5200
  });
  near(result.capacityFactor, 20.416666666666668);
  near(result.fullLoadHours, 4.9);
  near(result.specificYield, 4.083333333333333);
  near(result.performanceRatio, 74.24242424242425);
  assert.equal(result.budgetVariance, -300);
  assert.equal(result.hydraulicPower, null);
});

test('zero measured energy stays zero and omitted optional fields stay missing', () => {
  const result = measuredKPIs({kind:'solar', days:2, energy:0, capacityAC:750});
  assert.equal(result.capacityFactor, 0);
  assert.equal(result.fullLoadHours, 0);
  assert.equal(result.budgetVariance, null);
  assert.equal(result.specificYield, null);
  assert.equal(result.performanceRatio, null);
});
