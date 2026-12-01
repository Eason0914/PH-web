/* OpenPH preview — small, dependency-free interactions.
   Votes are stored only in this browser (localStorage); there is no backend yet. */
(function () {
  'use strict';

  var store = {
    get: function (key, fallback) {
      try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: ignore */ }
    }
  };

  /* ---------- votes & toggles ---------- */
  var votes = store.get('openph-votes', {});
  function renderVote(btn) {
    var id = btn.getAttribute('data-vote');
    var base = parseInt(btn.getAttribute('data-base'), 10) || 0;
    var on = !!votes[id];
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var count = btn.querySelector('[data-count]');
    if (count) count.textContent = String(base + (on ? 1 : 0));
    var label = btn.querySelector('[data-label]');
    if (label) label.textContent = on ? (btn.getAttribute('data-on') || '已投') : (btn.getAttribute('data-off') || '我也是');
    var sr = btn.getAttribute(on ? 'data-aria-on' : 'data-aria-off');
    if (sr) btn.setAttribute('aria-label', sr);
  }
  document.querySelectorAll('[data-vote]').forEach(function (btn) {
    renderVote(btn);
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-vote');
      votes[id] = !votes[id];
      store.set('openph-votes', votes);
      document.querySelectorAll('[data-vote="' + id + '"]').forEach(renderVote);
    });
  });

  var saved = store.get('openph-saved', {});
  document.querySelectorAll('[data-save]').forEach(function (btn) {
    var id = btn.getAttribute('data-save');
    function render() {
      btn.setAttribute('aria-pressed', saved[id] ? 'true' : 'false');
      btn.textContent = saved[id] ? '已收藏' : '收藏';
    }
    render();
    btn.addEventListener('click', function () { saved[id] = !saved[id]; store.set('openph-saved', saved); render(); });
  });

  /* ---------- generic chip filters ----------
     <div data-filter-group="scene"> <button data-value="all">… </div>
     items: [data-filter-item][data-scene="life"] — space-separated values allowed */
  var filterRoot = document.querySelector('[data-filter-root]');
  if (filterRoot) {
    var state = {};
    var groups = filterRoot.querySelectorAll('[data-filter-group]');
    var items = filterRoot.querySelectorAll('[data-filter-item]');
    var countEl = filterRoot.querySelector('[data-filter-count]');
    var emptyEl = filterRoot.querySelector('[data-filter-empty]');
    var searchEl = filterRoot.querySelector('[data-filter-search]');

    function apply() {
      var shown = 0;
      var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
      items.forEach(function (item) {
        var ok = Object.keys(state).every(function (g) {
          if (state[g] === 'all') return true;
          var vals = (item.getAttribute('data-' + g) || '').split(' ');
          return vals.indexOf(state[g]) !== -1;
        });
        if (ok && q) ok = item.textContent.toLowerCase().indexOf(q) !== -1;
        item.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.hidden = shown !== 0;
    }

    groups.forEach(function (group) {
      var name = group.getAttribute('data-filter-group');
      state[name] = 'all';
      group.querySelectorAll('button[data-value]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state[name] = btn.getAttribute('data-value');
          group.querySelectorAll('button[data-value]').forEach(function (b) {
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          });
          apply();
        });
      });
    });
    var reset = filterRoot.querySelector('[data-filter-reset]');
    if (reset) reset.addEventListener('click', function () {
      groups.forEach(function (group) {
        var name = group.getAttribute('data-filter-group');
        state[name] = 'all';
        group.querySelectorAll('button[data-value]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-value') === 'all' ? 'true' : 'false');
        });
      });
      if (searchEl) searchEl.value = '';
      apply();
    });
    if (searchEl) {
      var params = new URLSearchParams(location.search);
      if (params.get('q')) searchEl.value = params.get('q');
      searchEl.addEventListener('input', apply);
    }
    apply();
  }

  /* ---------- course clash demo ---------- */
  var demo = document.querySelector('[data-clash-demo]');
  if (demo) {
    var palette = {
      calc: ['#E4F1EA', '#0F5A42'], phys: ['#E8E5F3', '#3E3584'], econ: ['#FDE8D6', '#8A4A10'],
      chin: ['#E3ECF4', '#1D4E74'], csa: ['#F1EDE0', '#5E4A12']
    };
    var courses = [
      { id: 'calc', label: 'AP 微积分 BC', short: 'Calc', slots: ['0-0', '2-0', '4-1'] },
      { id: 'phys', label: 'AP 物理 C', short: 'Phys', slots: ['0-0', '3-2'] },
      { id: 'econ', label: 'AP 宏观经济', short: 'Econ', slots: ['1-1', '3-1'] },
      { id: 'chin', label: 'AP 中文', short: 'Chin', slots: ['2-2', '4-1'] },
      { id: 'csa', label: 'AP 计算机 A', short: 'CSA', slots: ['1-3', '3-2'] }
    ];
    var days = ['周一', '周二', '周三', '周四', '周五'];
    var picked = { calc: true, phys: true, econ: true };
    var chipsEl = demo.querySelector('[data-courses]');
    var gridEl = demo.querySelector('[data-grid]');
    var resultEl = demo.querySelector('[data-result]');

    courses.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'course';
      b.textContent = c.label;
      b.addEventListener('click', function () { picked[c.id] = !picked[c.id]; draw(); });
      c.btn = b;
      chipsEl.appendChild(b);
    });

    function draw() {
      courses.forEach(function (c) {
        var on = !!picked[c.id];
        c.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        c.btn.style.background = on ? palette[c.id][0] : '#FFFFFF';
        c.btn.style.color = on ? palette[c.id][1] : '';
      });
      gridEl.innerHTML = '';
      var head = document.createElement('span');
      gridEl.appendChild(head);
      days.forEach(function (d) { var h = document.createElement('span'); h.className = 'h'; h.textContent = d; gridEl.appendChild(h); });
      var clashes = [];
      for (var p = 0; p < 4; p++) {
        var lbl = document.createElement('span'); lbl.className = 'p'; lbl.textContent = '第 ' + (p + 1) + ' 节'; gridEl.appendChild(lbl);
        for (var d = 0; d < 5; d++) {
          var key = d + '-' + p;
          var here = courses.filter(function (c) { return picked[c.id] && c.slots.indexOf(key) !== -1; });
          var cell = document.createElement('div'); cell.className = 'c';
          if (here.length === 1) {
            cell.textContent = here[0].short;
            cell.style.background = palette[here[0].id][0];
            cell.style.color = palette[here[0].id][1];
            cell.style.borderColor = palette[here[0].id][0];
          } else if (here.length > 1) {
            var names = here.map(function (c) { return c.short; }).join(' + ');
            cell.textContent = names;
            cell.classList.add('clash');
            clashes.push(days[d] + '第 ' + (p + 1) + ' 节（' + names + '）');
          }
          gridEl.appendChild(cell);
        }
      }
      if (clashes.length) {
        resultEl.textContent = clashes.length + ' 处时间冲突：' + clashes.join('；');
        resultEl.classList.add('bad');
      } else {
        resultEl.textContent = '没有冲突，可以放心提交选课。';
        resultEl.classList.remove('bad');
      }
    }
    draw();
  }
})();
