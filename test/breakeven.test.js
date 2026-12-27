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

test('itemised fixed costs add up and skip bad rows', () => {
  assert.equal(B.sumCosts([{ amount: 800 }, { amount: '350.5' }, { amount: 'x' }, { amount: -5 }, null]), 1150.5);
});

test('units per working day round up', () => {
  const r = B.analyse({ fixed: 1200, price: 5, variable: 2, targetProfit: 300 });
  assert.deepEqual(B.perDay(r, 26), { breakEven: 16, target: 20 });
  assert.equal(B.perDay(r, 0), null);
});

test('sensitivity shows price and cost changes', () => {
  const rows = B.sensitivity({ fixed: 1200, price: 5, variable: 2 }, [-40, 0, 10]);
  assert.equal(rows[1].priceUnits, 400);
  assert.equal(rows[2].priceUnits, Math.ceil(1200 / 3.5));
  assert.equal(rows[2].variableUnits, Math.ceil(1200 / 2.8));
  assert.equal(rows[0].priceUnits, 1200); // price 3, cm 1
});
