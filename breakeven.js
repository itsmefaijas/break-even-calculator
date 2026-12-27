/* Break-even maths. Browser: window.BreakEven. Node: require('./breakeven.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BreakEven = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /**
   * o: { fixed (per period), price (per unit, before VAT), variable (cost per unit), expectedUnits?, targetProfit? }
   */
  function analyse(o) {
    var F = Number(o.fixed), P = Number(o.price), V = Number(o.variable);
    if (![F, P, V].every(isFinite) || F < 0 || P < 0 || V < 0) throw new Error('Enter fixed costs, price and variable cost as positive numbers');
    var cm = P - V;
    if (cm <= 0) throw new Error('Price must be higher than the variable cost per unit, or you can never break even');
    var cmRatio = cm / P;
    var units = F / cm;
    var res = { contribution: cm, contributionRatio: cmRatio, breakEvenUnits: units, breakEvenUnitsWhole: Math.ceil(units - 1e-9), breakEvenRevenue: F / cmRatio };
    if (o.targetProfit != null && o.targetProfit !== '') res.unitsForTarget = Math.ceil((F + Number(o.targetProfit)) / cm - 1e-9);
    if (o.expectedUnits != null && o.expectedUnits !== '') {
      var q = Number(o.expectedUnits);
      res.profitAtExpected = q * cm - F;
      res.marginOfSafety = q > 0 ? (q - units) / q : null;
    }
    return res;
  }

  /** Points for a chart: revenue and total cost from 0 to maxUnits. */
  function series(o, maxUnits, steps) {
    steps = steps || 20;
    var out = [];
    for (var i = 0; i <= steps; i++) {
      var q = maxUnits * i / steps;
      out.push({ units: q, revenue: q * o.price, cost: Number(o.fixed) + q * o.variable });
    }
    return out;
  }


  /** Sum itemised fixed costs: [{ name, amount }] -> total. Bad amounts count as 0. */
  function sumCosts(items) {
    return (items || []).reduce(function (t, it) { var n = Number(it && it.amount); return t + (isFinite(n) && n > 0 ? n : 0); }, 0);
  }

  /** Units per working day to break even (and to hit the target, if set). */
  function perDay(res, workingDays) {
    var d = Number(workingDays);
    if (!(d > 0)) return null;
    return { breakEven: Math.ceil(res.breakEvenUnits / d - 1e-9), target: res.unitsForTarget != null ? Math.ceil(res.unitsForTarget / d - 1e-9) : null };
  }

  /**
   * Break-even units when price or variable cost move by the given percentages.
   * Returns rows [{ change, priceUnits, variableUnits }]; null when the change makes break-even impossible.
   */
  function sensitivity(o, steps) {
    steps = steps || [-20, -10, 0, 10, 20];
    function units(p, v) { var cm = p - v; return cm > 0 ? Math.ceil(Number(o.fixed) / cm - 1e-9) : null; }
    return steps.map(function (c) {
      return { change: c, priceUnits: units(o.price * (1 + c / 100), Number(o.variable)), variableUnits: units(Number(o.price), o.variable * (1 + c / 100)) };
    });
  }

  return { analyse: analyse, series: series, sumCosts: sumCosts, perDay: perDay, sensitivity: sensitivity };
});
