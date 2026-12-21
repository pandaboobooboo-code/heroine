(function () {
  var S = null, busy = false, task = null, err = '';
  var ICON = { b: '🥉', s: '🥈', g: '🥇' }, NAME = { b: 'Бронза', s: 'Серебро', g: 'Золото' };

  var sub = 'quest';
  var oldRender = render;
  render = function (top) {
    if (tab !== 'shop') {
      oldRender(top);
      if (tab === 'home') $('view').insertAdjacentHTML('afterbegin', '<button class="btn" style="margin:0 0 12px" onclick="shopOpen()">👛 Мой кошелёк' +
        (S ? ' &nbsp; 🥉 ' + S.balance.b + ' &nbsp; 🥈 ' + S.balance.s + ' &nbsp; 🥇 ' + S.balance.g : '') + '</button>');
      return;
    }
    document.querySelectorAll('.tabs button[data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === 'home'); });
    $('view').innerHTML = html();
    if (top) window.scrollTo(0, 0);
  };
  window.shopOpen = function () { tab = 'shop'; render(true); call(); };
  window.shopSub = function (k) { sub = k; render(true); };

  function call(act, extra) {
    if (busy) return;
    var c = readCfg();
    if (!c) return;
    busy = true; err = ''; render();
    var q = new URLSearchParams(Object.assign({ key: c.k, api: 'shop' }, extra || {}));
    if (act) { q.set('act', act); q.set('rid', Date.now() + '-' + Math.random().toString(36).slice(2)); }
    var url = c.u + '?' + q.toString();
    fetch(url, { redirect: 'follow' }).then(function (r) { return r.json(); })
      .catch(function () { return jsonp(url); })
      .then(function (d) {
        busy = false;
        if (!d || d.error) err = (d && d.error) || 'Не получилось';
        else if (!d.balance) err = 'Скрипт ещё старый: сделай новое развёртывание';
        else { S = d; if (d.won) alert('🎉 Твоё: ' + d.won); }
        render();
      })
      .catch(function (e) { busy = false; err = e.message; render(); });
  }

  function b(label, code) { return '<button class="btn" onclick="' + code + '"' + (busy ? ' disabled' : '') + '>' + label + '</button>'; }

  function html() {
    var h = '<div class="nav"><button onclick="tab=\'home\';render(true)">‹ Назад</button><span class="t">👛 Кошелёк</span><span style="width:70px"></span></div>';
    if (err) h += '<div class="card err">' + esc(err) + '</div>';
    if (!S) return h + '<div class="card muted">' + (busy ? 'Открываю кошелёк…' : b('Открыть кошелёк', 'shopDo()')) + '</div>';
    if (busy) h += '<div class="st">секундочку…</div>';
    h += '<div class="card">' + ['b', 's', 'g'].map(function (c) { return ICON[c] + ' ' + NAME[c] + ': <b>' + S.balance[c] + '</b>'; }).join(' &nbsp; ') + '</div>';
    h += '<div class="seg">' + [['quest', '🎲 Квесты'], ['shop', '🛍 Лавка'], ['goal', '🥇 Цель']].map(function (x) {
      return '<button class="' + (sub === x[0] ? 'on' : '') + '" onclick="shopSub(\'' + x[0] + '\')">' + x[1] + '</button>';
    }).join('') + '</div>';
    if (sub === 'quest') {
    h += '<div class="card"><b>🎲 Что сделать?</b>' + (task ? '<div class="tx">' + esc(task) + '</div>' + b('Сделала! +1 🥉', 'shopDone()') : '') + b('Бросить кубик', 'shopCube()') + '</div>';
    h += '<div class="card"><b>💪 Я смогла</b>' + b('Записать +1 🥈', 'shopCan()') + '<div class="muted">Если записала кнопкой, в заметку это же не пиши, иначе будет две монетки.</div></div>';
    }
    if (sub === 'goal') h += '<div class="card"><b>🥇 Цель месяца</b>' + S.goal.map(function (g) {
      return '<div class="muted">' + esc(g.name) + ': ' + g.have + ' из ' + g.need + '</div><div class="bar"><i style="width:' + Math.min(100, 100 * g.have / g.need) + '%"></i></div>';
    }).join('') + b('+1 серия 📺', "shopDo('series')") + '</div>';
    if (sub === 'shop') ['b', 's', 'g'].forEach(function (c) {
      var price = c === 'g' ? 1 : S.buy;
      h += '<div class="card"><b>' + ICON[c] + ' ' + NAME[c] + '</b>' + S.items[c].map(function (t, i) {
        return '<div class="ar"><span>' + esc(t) + '</span><button class="btn" style="width:auto" onclick="shopBuy(\'' + c + '\',' + i + ')">' + price + ' ' + ICON[c] + '</button></div>';
      }).join('') + (c !== 'g' ? b('🎰 Крутить за ' + S.spin, "shopSpin('" + c + "')") : '') + b('+ добавить хотелку', "shopAdd('" + c + "')") + '</div>';
    });
    if (sub === 'shop') h += '<div class="card"><b>История</b>' + S.history.map(function (x) {
      return '<div class="tl">' + esc(x.date) + ' ' + ICON[x.coin] + ' ' + (x.delta > 0 ? '+' : '') + x.delta + ' ' + esc(x.text) + '</div>';
    }).join('') + '</div>';
    return h;
  }

  window.shopDo = call;
  window.shopCube = function () { task = S.cube[Math.floor(Math.random() * S.cube.length)]; render(); };
  window.shopDone = function () { var t = task; task = null; call('cube', { text: t }); };
  window.shopCan = function () { var t = prompt('Что ты смогла?'); if (t) call('can', { text: t }); };
  window.shopAdd = function (c) { var t = prompt('Что добавить?'); if (t) call('item', { coin: c, text: t }); };
  window.shopBuy = function (c, i) { var t = S.items[c][i]; if (confirm('Купить «' + t + '»?')) call('buy', { coin: c, text: t }); };
  window.shopSpin = function (c) { if (confirm('Крутить?')) call('spin', { coin: c }); };
})();
