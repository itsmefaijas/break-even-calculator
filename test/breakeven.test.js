const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../breakeven.js');

test('classic example', () => {
  const r = B.analyse({ fixed: 1200, price: 5, variable: 2, expectedUnits: 600, targetProfit: 300 });
  assert.equal(r.contribution, 3);
  assert.equal(r.breakEvenUnits, 400);
  assert.equal(r.breakEvenUnitsWhole, 400);
  assert.equal(r.breakEvenRevenue, 2000);
  assert.equal(r.unitsForTarget, 500);
  assert.equal(r.profitAtExpected, 600);
  assert.ok(Math.abs(r.marginOfSafety - 1 / 3) < 1e-9);
});

test('fractional units round up', () => {
  const r = B.analyse({ fixed: 1000, price: 3, variable: 0.5 });
  assert.equal(r.breakEvenUnits, 400);
  assert.equal(B.analyse({ fixed: 1001, price: 3, variable: 0.5 }).breakEvenUnitsWhole, 401);
});

test('impossible cases throw', () => {
  assert.throws(() => B.analyse({ fixed: 100, price: 2, variable: 2 }));
  assert.throws(() => B.analyse({ fixed: -1, price: 2, variable: 1 }));
});

test('series crosses at break-even', () => {
  const s = B.series({ fixed: 1200, price: 5, variable: 2 }, 800, 8);
  assert.equal(s.length, 9);
  const at = s.find(p => p.units === 400);
  assert.equal(at.revenue, at.cost);
});
