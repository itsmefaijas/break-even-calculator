(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function f(n, d) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: d == null ? 2 : d }); }
  function draw(o, r) {
    var c = $('chart'), ctx = c.getContext && c.getContext('2d'); if (!ctx) return;
    var W = c.width, H = c.height, pad = 50;
    var maxU = Math.max(r.breakEvenUnits * 2, Number(o.expectedUnits) || 0, 10);
    var pts = BreakEven.series(o, maxU, 40);
    var maxY = Math.max.apply(null, pts.map(function (p) { return Math.max(p.revenue, p.cost); }));
    var x = function (u) { return pad + (W - pad * 1.5) * u / maxU; }, y = function (v) { return H - pad - (H - pad * 1.6) * v / maxY; };
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.clearRect(0, 0, W, H); ctx.font = '14px system-ui'; ctx.fillStyle = dark ? '#9fb1c2' : '#5b6b7b'; ctx.strokeStyle = dark ? '#24384c' : '#dbe3ea';
    ctx.beginPath(); ctx.moveTo(pad, pad / 2); ctx.lineTo(pad, H - pad); ctx.lineTo(W - pad / 2, H - pad); ctx.stroke();
    for (var i = 0; i <= 4; i++) { ctx.fillText(f(maxU * i / 4, 0), x(maxU * i / 4) - 10, H - pad + 20); ctx.fillText(f(maxY * i / 4, 0), 4, y(maxY * i / 4) + 4); }
    function line(key, color) { ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach(function (p, i) { var px = x(p.units), py = y(key === 'fixed' ? o.fixed : p[key]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); }
    line('fixed', '#999'); line('cost', '#e0662b'); line('revenue', '#1E9FE6');
    ctx.fillStyle = '#1E9FE6'; ctx.beginPath(); ctx.arc(x(r.breakEvenUnits), y(r.breakEvenRevenue), 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillText('Break-even: ' + f(r.breakEvenUnitsWhole, 0) + ' units', x(r.breakEvenUnits) + 10, y(r.breakEvenRevenue) - 10);
  }
  var items = [];
  function renderItems() {
    var box = $('itemRows'); box.innerHTML = '';
    items.forEach(function (it, i) {
      var row = el('div', null, 'item');
      var n = el('input'); n.value = it.name; n.placeholder = 'Rent'; n.setAttribute('aria-label', 'Cost name');
      var a = el('input'); a.type = 'number'; a.step = 'any'; a.min = '0'; a.value = it.amount; a.setAttribute('aria-label', 'Amount');
      var x = el('button', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + (it.name || 'cost'));
      n.oninput = function () { it.name = n.value; save(); };
      a.oninput = function () { it.amount = a.value; syncFixed(); };
      x.onclick = function () { items.splice(i, 1); renderItems(); syncFixed(); };
      row.appendChild(n); row.appendChild(a); row.appendChild(x); box.appendChild(row);
    });
  }
  function syncFixed() { if (items.length) $('fixed').value = BreakEven.sumCosts(items); update(); }
  var IDS = ['fixed', 'price', 'variable', 'expected', 'target', 'days'];
  function state() { var o = {}; IDS.forEach(function (id) { o[id] = $(id).value; }); if (items.length) o.items = JSON.stringify(items); return o; }
  function save() { try { localStorage.setItem('bec-form', JSON.stringify(state())); } catch (e) { /* storage off */ } }
  function restore(o) {
    if (!o) return;
    IDS.forEach(function (id) { if (o[id] != null) $(id).value = o[id]; });
    try { items = o.items ? JSON.parse(o.items) : []; } catch (e) { items = []; }
    if (items.length) { $('items').hidden = false; renderItems(); }
  }
  function sens(o) {
    var tb = $('sens').tBodies[0]; tb.innerHTML = '';
    BreakEven.sensitivity(o).forEach(function (r) {
      var tr = el('tr');
      tr.appendChild(el('td', (r.change > 0 ? '+' : '') + r.change + '%'));
      [r.priceUnits, r.variableUnits].forEach(function (u) { tr.appendChild(el('td', u == null ? 'never' : f(u, 0) + ' units', u == null ? 'bad' : null)); });
      tb.appendChild(tr);
    });
  }
  function update() {
    var o = { fixed: +$('fixed').value, price: +$('price').value, variable: +$('variable').value, expectedUnits: $('expected').value, targetProfit: $('target').value };
    var box = $('out'); box.innerHTML = '';
    try {
      var r = BreakEven.analyse(o); $('error').hidden = true;
      var k = [['Break-even units', f(r.breakEvenUnitsWhole, 0)], ['Break-even revenue', f(r.breakEvenRevenue)], ['Contribution per unit', f(r.contribution)], ['Contribution ratio', f(r.contributionRatio * 100, 1) + '%']];
      if (r.unitsForTarget != null) k.push(['Units for target profit', f(r.unitsForTarget, 0)]);
      if (r.profitAtExpected != null) k.push(['Profit at expected sales', f(r.profitAtExpected)]);
      if (r.marginOfSafety != null) k.push(['Margin of safety', f(r.marginOfSafety * 100, 1) + '%']);
      var pd = BreakEven.perDay(r, $('days').value);
      if (pd) { k.push(['Units per working day to break even', f(pd.breakEven, 0)]); if (pd.target != null) k.push(['Units per day for target', f(pd.target, 0)]); }
      k.forEach(function (x) { var d = el('div', x[0], 'kpi'); d.appendChild(el('b', x[1])); box.appendChild(d); });
      draw(o, r); sens(o); save();
    } catch (e) { $('error').hidden = false; $('error').textContent = e.message; }
  }
  IDS.forEach(function (id) { $(id).addEventListener('input', update); });
  $('fixed').addEventListener('input', function () { if (items.length) { items = []; renderItems(); $('items').hidden = true; } });
  $('itemise').onclick = function () {
    $('items').hidden = false;
    if (!items.length) { items = [{ name: 'Rent', amount: $('fixed').value || '' }, { name: 'Salaries', amount: '' }]; renderItems(); syncFixed(); }
  };
  $('addItem').onclick = function () { items.push({ name: '', amount: '' }); renderItems(); };
  $('share').onclick = function () {
    var url = location.href.split('#')[0] + '#' + new URLSearchParams(state()).toString();
    navigator.clipboard.writeText(url).then(function () { $('msg').textContent = 'Link copied. It opens with these numbers.'; });
  };
  $('print').onclick = function () { window.print(); };
  var saved = null; try { saved = JSON.parse(localStorage.getItem('bec-form') || 'null'); } catch (e) { saved = null; }
  restore(location.hash.length > 1 ? Object.fromEntries(new URLSearchParams(location.hash.slice(1))) : saved);
  update();
})();
