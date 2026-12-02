(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PRESETS = [
    { id: 'maxx', name: 'Maxx', bg: '#060607', panel: '#0f0f12', fg: '#f5f5f7', accent: '#f0143f', accent2: '#ff8aa5', gold: '#ffb44d' },
    { id: 'esmeralda', name: 'Esmeralda', bg: '#06140f', panel: '#0d221a', fg: '#eef1ec', accent: '#c8102e', accent2: '#f0b323', gold: '#f0b323' },
    { id: 'noite', name: 'Noite', bg: '#070b1c', panel: '#101b3d', fg: '#f1f3fb', accent: '#ff6b35', accent2: '#f7c948', gold: '#f7c948' },
    { id: 'oceano', name: 'Oceano', bg: '#04141f', panel: '#0a2a40', fg: '#eef6fb', accent: '#e4572e', accent2: '#4fc3f7', gold: '#ffd166' },
    { id: 'roxo', name: 'Roxo neon', bg: '#0a0612', panel: '#170f26', fg: '#f6f2ff', accent: '#9b5cff', accent2: '#ff5ccf', gold: '#ffd84d' },
    { id: 'verde', name: 'Verde gamer', bg: '#050a06', panel: '#0e1710', fg: '#f0f7f1', accent: '#19c45a', accent2: '#9cff57', gold: '#ffc83d' }
  ];
  var DEF = {
    name: 'Maxx Games Rifas', prize: '', price: 10, currency: 'BRL', total: 100, start: 0, draw: '',
    whats: '', organizer: 'Maxx Games', showWa: true,
    waMsg: 'Olá! Quero reservar {numeros} da rifa {rifa} ({premio}). Total: {total}.',
    photo: '', logo: '', useDefaultLogo: true, showNameText: false,
    colors: { bg: '#060607', panel: '#0f0f12', fg: '#f5f5f7', accent: '#f0143f', accent2: '#ff8aa5', gold: '#ffb44d' },
    t: {
      eyebrow: 'Rifa online', headline: 'Concorra a', lead: 'Escolha seus números aqui e reserve pelo WhatsApp em poucos toques.',
      cta: 'Escolher meus números', howTitle: 'Como participar',
      s1t: 'Escolha o número', s1: 'Toque nos números livres que você quer. Os vermelhos já foram vendidos e os amarelos estão reservados.',
      s2t: 'Reserve pelo WhatsApp', s2: 'A conversa abre com o organizador, já com os números escolhidos e o valor na mensagem.',
      s3t: 'Pague e receba a confirmação', s3: 'Combine o pagamento na conversa. Seus números ficam garantidos quando o organizador confirmar.',
      numTitle: 'Escolha seus números', faqTitle: 'Dúvidas frequentes',
      q1: 'Como será o sorteio?', a1: 'O sorteio é feito ao vivo na data indicada no topo da página, e o resultado é divulgado aqui e no WhatsApp.',
      q2: 'Como faço o pagamento?', a2: 'O organizador envia os dados de pagamento na conversa do WhatsApp depois da sua reserva.',
      q3: 'Posso escolher mais de um número?', a3: 'Pode. Toque em todos os números livres que quiser e envie um único pedido pelo WhatsApp.',
      q4: 'Reservei e não paguei. O número fica guardado?', a4: 'Os números reservados ficam guardados por 24 horas. Sem pagamento nesse prazo, voltam a ficar disponíveis.',
      footer: 'Somente o organizador confirma e marca os números vendidos.'
    }
  };
  function merge(a, b) { var o = Object.assign({}, a, b || {}); o.colors = Object.assign({}, a.colors, (b || {}).colors); o.t = Object.assign({}, a.t, (b || {}).t); return o; }
  var ADMIN_PAGE = !!window.RIFA_ADMIN, pw = '', loaded = false, loginMsg = '';
  var saved = { cfg: {}, sold: [], reserved: [] };
  var cfg = merge(DEF, saved.cfg);
  var savedCfg = JSON.stringify(cfg);
  var savedSold = new Set(saved.sold || []), savedRes = new Set(saved.reserved || []);
  var sold = new Set(savedSold), res = new Set(savedRes);
  var picked = new Set();
  var admin = false, panelOpen = false, tab = 'geral', confirm = '', saving = false;
  var savedBuyers = {}, buyers = {}, buyersOk = false, buyQ = '', dlgN = null;
  var winner, winnerUnavailable = false, winnerDraft = {}, winnerAction = '', winnerMarkup = '';
  var winnerSlot = document.createElement('div');
  winnerSlot.setAttribute('aria-live', 'polite');
  $('hero').before(winnerSlot);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(v) { try { return new Intl.NumberFormat(cfg.currency === 'USD' ? 'en-US' : (cfg.currency === 'EUR' ? 'pt-PT' : 'pt-BR'), { style: 'currency', currency: cfg.currency }).format(v); } catch (e) { return String(v); } }
  function first() { return cfg.start ? 1 : 0; }
  function last() { return first() + cfg.total - 1; }
  function pad(n) { return String(n).padStart(String(last()).length, '0'); }
  function inRange(n) { return n >= first() && n <= last(); }
  function drawText() { if (!cfg.draw) return 'A definir'; var p = cfg.draw.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : cfg.draw; }
  function setDiff(a, b) { var c = 0; a.forEach(function (n) { if (!b.has(n)) c++; }); return c; }
  function bkey(b) { return b ? (b.name || '') + '|' + (b.phone || '') : ''; }
  function buyerDirty(n) { return bkey(buyers[n]) !== bkey(savedBuyers[n]); }
  function buyerDiff() { var c = 0, seen = {}; Object.keys(buyers).concat(Object.keys(savedBuyers)).forEach(function (k) { if (!seen[k]) { seen[k] = 1; if (buyerDirty(k)) c++; } }); return c; }
  function cloneBuyers(b) { var o = {}; Object.keys(b || {}).forEach(function (k) { var v = b[k]; if (v && (v.name || v.phone)) o[k] = { name: String(v.name || ''), phone: String(v.phone || '') }; }); return o; }
  function pruneBuyers() { Object.keys(buyers).forEach(function (k) { var n = +k; if (!(sold.has(n) || res.has(n))) delete buyers[k]; }); }
  function setBuyer(n, name, phone) { name = String(name || '').trim().slice(0, 80); phone = String(phone || '').trim().slice(0, 30); if (name || phone) buyers[n] = { name: name, phone: phone }; else delete buyers[n]; }
  function phoneDigits(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length >= 10 && d.length <= 11) d = '55' + d; return d.length >= 12 && d.length <= 15 ? d : ''; }
  function changes() { return setDiff(sold, savedSold) + setDiff(savedSold, sold) + setDiff(res, savedRes) + setDiff(savedRes, res) + buyerDiff() + (JSON.stringify(cfg) !== savedCfg ? 1 : 0); }
  function say(text, kind) { var m = $('msg'); m.textContent = text || ''; m.className = 'msg' + (kind ? ' ' + kind : ''); }
  function waDigits() { var d = String(cfg.whats || '').replace(/\D/g, ''); if (d.length >= 10 && d.length <= 11 && cfg.currency === 'BRL') d = '55' + d; return d.length >= 10 && d.length <= 15 ? d : ''; }

  function applyTheme() {
    var r = document.documentElement.style, c = cfg.colors;
    r.setProperty('--bg', c.bg); r.setProperty('--panel', c.panel); r.setProperty('--panel2', mix(c.panel, c.fg, 0.05));
    r.setProperty('--line', mix(c.panel, c.fg, 0.14)); r.setProperty('--fg', c.fg); r.setProperty('--mute', mix(c.fg, c.bg, 0.4));
    r.setProperty('--red', c.accent); r.setProperty('--red2', mix(c.accent, '#000000', 0.25)); r.setProperty('--pink', c.accent2); r.setProperty('--gold', c.gold);
    document.title = cfg.name || 'Rifa';
  }
  function hex(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { var x = hex(a), y = hex(b); return '#' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0'); }).join(''); }

  /* ---------- site ---------- */
  function img(u) { return /^data:image\/(png|jpe?g|webp|gif|svg\+xml);/.test(String(u || '')) ? u : ''; }
  function renderTop() {
    var logo = img(cfg.logo) ? '<img class="logo-img" src="' + esc(img(cfg.logo)) + '" alt="' + esc(cfg.name) + '">'
      : (cfg.useDefaultLogo ? '<div class="logo" role="img" aria-label="' + esc(cfg.name) + '"></div>' : '');
    var nameTxt = (cfg.showNameText || !logo) ? '<span class="brand">' + esc(cfg.name) + '</span>' : '';
    $('top').innerHTML = '<div class="brandbox">' + logo + nameTxt + '</div>' +
      '<nav class="nav" aria-label="Seções"><a href="#como">' + esc(cfg.t.howTitle) + '</a><a href="#numeros">Números</a><a href="#duvidas">Dúvidas</a></nav>';
    $('h1').textContent = cfg.name;
  }
  function renderHero() {
    var s = sold.size, r = res.size, t = cfg.total, ps = t ? s * 100 / t : 0, pr = t ? r * 100 / t : 0;
    $('hero').innerHTML =
      '<div class="copy"><p class="eyebrow">' + esc(cfg.t.eyebrow) + '</p>' +
      '<p class="prize">' + esc(cfg.t.headline) + ' <em>' + esc(cfg.prize || 'prêmio a definir') + '</em></p>' +
      '<p class="lead">' + esc(cfg.t.lead) + '</p>' +
      '<div class="prog"><div class="row"><span>' + s + ' vendidos · ' + r + ' reservados · ' + t + ' no total</span><b>' + Math.round(ps) + '% vendido</b></div>' +
      '<div class="bar"><i style="width:' + ps + '%"></i><i class="r" style="width:' + pr + '%"></i></div></div>' +
      '<div><a class="btn red big" href="#numeros">' + esc(cfg.t.cta) + '</a></div></div>' +
      (img(cfg.photo) ? '<div class="photo"><img src="' + esc(img(cfg.photo)) + '" alt="Foto do prêmio: ' + esc(cfg.prize || 'prêmio') + '"></div>'
        : '<div class="photo empty">' + (admin ? 'Envie a foto do prêmio no painel, em Aparência' : 'Foto do prêmio em breve') + '</div>');
  }
  function renderWinner() {
    var markup = winner ? '<section class="winner" aria-labelledby="winner-title"><div class="winner-copy">' +
      '<p class="eyebrow">Resultado da rifa</p><h2 class="h-display" id="winner-title">Número sorteado</h2>' +
      (winner.name ? '<p class="winner-name">Vencedor: <strong>' + esc(winner.name) + '</strong></p>' : '') +
      '</div><strong class="winner-number">' + pad(winner.number) + '</strong></section>' : '';
    if (markup !== winnerMarkup) { winnerMarkup = markup; winnerSlot.innerHTML = markup; }
  }
  function renderFacts() {
    var free = cfg.total - sold.size - res.size;
    var h = '<div class="fact"><span>Valor por número</span><b>' + money(cfg.price) + '</b></div>' +
      '<div class="fact"><span>Sorteio</span><b>' + esc(drawText()) + '</b></div>' +
      '<div class="fact"><span>Disponíveis</span><b>' + free + ' de ' + cfg.total + '</b></div>';
    if (admin) h += '<div class="fact adm"><span>Arrecadado</span><b>' + money(sold.size * cfg.price) + '</b></div>';
    $('facts').innerHTML = h;
  }
  function renderHow() {
    var t = cfg.t;
    $('how').innerHTML = '<h2 class="h-display">' + esc(t.howTitle) + '</h2><div class="steps">' +
      [1, 2, 3].map(function (i) { return '<div class="step"><span class="num">' + i + '</span><h3>' + esc(t['s' + i + 't']) + '</h3><p>' + esc(t['s' + i]) + '</p></div>'; }).join('') + '</div>';
  }
  function renderNumbersHead() {
    $('numtitle').textContent = cfg.t.numTitle;
    $('numhead').textContent = money(cfg.price) + ' por número.';
    $('howto').textContent = admin
      ? 'Modo administrador: toque em um número para escolher a situação (disponível, reservado ou vendido) e anotar o nome e o celular do comprador. Depois clique em Salvar alterações.'
      : 'Toque nos números livres para escolher quantos quiser e envie o pedido pelo WhatsApp. A venda só vale depois que o organizador confirmar.';
    $('legend').innerHTML = '<span><i></i>Disponível</span><span><i class="r"></i>Reservado</span><span><i class="s"></i>Vendido</span>' + (admin ? '' : '<span><i class="p"></i>Escolhido por você</span>');
  }
  function status(i) { return sold.has(i) ? 'vendido' : (res.has(i) ? 'reservado' : 'disponível'); }
  function cellClass(i) {
    var d = admin && (sold.has(i) !== savedSold.has(i) || res.has(i) !== savedRes.has(i) || buyerDirty(i));
    return 'n' + (sold.has(i) ? ' sold' : (res.has(i) ? ' res' : '')) + (picked.has(i) ? ' pick' : '') + (d ? ' dirty' : '');
  }
  function cellAttrs(b, i) {
    var taken = sold.has(i) || res.has(i);
    b.className = cellClass(i);
    b.setAttribute('aria-pressed', admin ? String(taken) : String(picked.has(i)));
    if (!admin && taken) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    b.setAttribute('aria-label', cellLabel(i));
    if (admin && buyers[i]) b.title = buyerText(buyers[i]); else b.removeAttribute('title');
  }
  function buyerText(b) { return [b.name, b.phone].filter(Boolean).join(' · '); }
  function cellLabel(i) { return 'Número ' + pad(i) + ', ' + status(i) + (admin && buyers[i] ? ', ' + buyerText(buyers[i]) : ''); }
  function renderGrid() {
    var h = '';
    for (var i = first(); i <= last(); i++) {
      var taken = sold.has(i) || res.has(i);
      h += '<button type="button" class="' + cellClass(i) + '" data-n="' + i + '" aria-pressed="' + (admin ? taken : picked.has(i)) + '"' +
        ((!admin && taken) ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(cellLabel(i)) + '"' + (admin && buyers[i] ? ' title="' + esc(buyerText(buyers[i])) + '"' : '') + '>' + pad(i) + '</button>';
    }
    $('grid').innerHTML = h;
  }
  function renderFaq() {
    var t = cfg.t;
    $('faqtitle').textContent = t.faqTitle;
    $('faq').innerHTML = [1, 2, 3, 4].filter(function (i) { return t['q' + i]; }).map(function (i) {
      return '<details><summary>' + esc(t['q' + i]) + '</summary><p>' + esc(t['a' + i]) + '</p></details>';
    }).join('');
    $('foot').innerHTML = '<span class="brand sm">' + esc(cfg.name) + '</span><span>' + esc(t.footer) + (cfg.organizer ? ' Organizador: ' + esc(cfg.organizer) + '.' : '') + '</span>';
  }
  function waLink() {
    var d = waDigits(); if (!d || !cfg.showWa) return '';
    var arr = Array.from(picked).sort(function (a, b) { return a - b; });
    var t = String(cfg.waMsg || DEF.waMsg)
      .replace(/\{numeros\}/g, (arr.length === 1 ? 'o número ' : 'os números ') + arr.map(pad).join(', '))
      .replace(/\{rifa\}/g, cfg.name).replace(/\{premio\}/g, cfg.prize || 'prêmio').replace(/\{total\}/g, money(arr.length * cfg.price));
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent(t);
  }
  function renderPick() {
    var el = $('pickbar');
    if (admin || !picked.size) { el.innerHTML = ''; return; }
    var nums = Array.from(picked).sort(function (a, b) { return a - b; }).map(pad).join(', ');
    var link = waLink();
    el.innerHTML = '<div class="pickbar"><div class="txt"><b>' + picked.size + (picked.size === 1 ? ' número escolhido' : ' números escolhidos') + ':</b> ' + esc(nums) +
      '<small>Total: ' + money(picked.size * cfg.price) + (link ? '' : '. Combine o pagamento direto com o organizador.') + '</small></div>' +
      '<button type="button" class="btn" id="b-clear">Limpar</button>' +
      (link ? '<a class="btn red" href="' + link + '" target="_blank" rel="noopener">Reservar no WhatsApp</a>' : '') + '</div>';
  }

  /* ---------- painel admin ---------- */
  function renderAdminBar() {
    var el = $('adminbar');
    if (!admin) { el.innerHTML = ''; return; }
    var c = changes();
    el.innerHTML = '<div class="adminbar"><span class="tag">Administrador</span>' +
      '<span class="hint">' + (c ? c + (c === 1 ? ' alteração não salva' : ' alterações não salvas') : 'Tudo salvo e publicado') + '</span>' +
      '<span class="acts"><button type="button" class="btn" id="b-panel" aria-expanded="' + panelOpen + '">' + (panelOpen ? 'Fechar painel' : 'Abrir painel admin') + '</button>' +
      '<a class="btn" href="/" target="_blank" rel="noopener">Ver site</a><button type="button" class="btn" id="b-logout">Sair</button><button type="button" class="btn" id="b-discard"' + (c ? '' : ' disabled') + '>Descartar</button>' +
      '<button type="button" class="btn red" id="b-save"' + ((c && !saving) ? '' : ' disabled') + '>' + (saving ? 'Salvando...' : 'Salvar alterações') + '</button></span></div>';
  }
  function waNote() { var d = waDigits(); return d ? 'Número válido: as reservas vão para +' + d + '.' : 'Informe um número com 10 a 15 dígitos para ativar o botão.'; }
  var TABS = [['geral', 'Visão geral'], ['rifa', 'Rifa'], ['resultado', 'Resultado'], ['numeros', 'Números'], ['compradores', 'Compradores'], ['visual', 'Aparência'], ['textos', 'Textos do site'], ['whats', 'WhatsApp']];
  function inp(key, label, type, extra, wide) {
    var v = key.indexOf('t.') === 0 ? cfg.t[key.slice(2)] : (key.indexOf('c.') === 0 ? cfg.colors[key.slice(2)] : cfg[key]);
    return '<div' + (wide ? ' class="wide"' : '') + '><label for="k-' + key + '">' + label + '</label><input id="k-' + key + '" data-k="' + key + '" type="' + (type || 'text') + '" value="' + esc(v) + '" ' + (extra || '') + '></div>';
  }
  function txt(key, label, rows) {
    var v = key.indexOf('t.') === 0 ? cfg.t[key.slice(2)] : cfg[key];
    return '<div class="wide"><label for="k-' + key + '">' + label + '</label><textarea id="k-' + key + '" data-k="' + key + '" rows="' + (rows || 2) + '" maxlength="600">' + esc(v) + '</textarea></div>';
  }
  function chk(key, label) { return '<label class="chk"><input type="checkbox" data-k="' + key + '"' + (cfg[key] ? ' checked' : '') + '> ' + label + '</label>'; }
  function pill(ok) { return '<span class="pill ' + (ok ? 'ok' : 'pend') + '">' + (ok ? 'Feito' : 'Pendente') + '</span>'; }
  function tabBody() {
    if (tab === 'geral') {
      var free = cfg.total - sold.size - res.size;
      return '<div class="facts">' +
        '<div class="fact"><span>Vendidos</span><b>' + sold.size + ' de ' + cfg.total + '</b></div>' +
        '<div class="fact"><span>Reservados</span><b>' + res.size + '</b></div>' +
        '<div class="fact"><span>Disponíveis</span><b>' + free + '</b></div>' +
        '<div class="fact"><span>Arrecadado</span><b>' + money(sold.size * cfg.price) + '</b></div>' +
        '<div class="fact"><span>A receber (reservas)</span><b>' + money(res.size * cfg.price) + '</b></div>' +
        '<div class="fact"><span>Total possível</span><b>' + money(cfg.total * cfg.price) + '</b></div>' +
        '<div class="fact"><span>Compradores</span><b>' + groupBuyers().length + '</b></div></div>' +
        '<h4>Antes de divulgar</h4><ul class="check">' +
        '<li><span>Nome do prêmio preenchido</span>' + pill(!!cfg.prize) + '</li>' +
        '<li><span>Foto do prêmio enviada</span>' + pill(!!cfg.photo) + '</li>' +
        '<li><span>Data do sorteio definida</span>' + pill(!!cfg.draw) + '</li>' +
        '<li><span>WhatsApp válido</span>' + pill(!!waDigits()) + '</li></ul>' +
        '<p class="note">O painel fica em /admin e pede a senha. Os clientes veem o site atualizado assim que você salva (e a página deles se atualiza sozinha a cada 20 segundos).</p>';
    }
    if (tab === 'rifa') {
      return '<div class="fields">' + inp('name', 'Nome da rifa / do site', 'text', 'maxlength="60"') + inp('prize', 'Prêmio', 'text', 'maxlength="80"') +
        inp('price', 'Valor por número', 'number', 'min="0" step="0.5"') +
        '<div><label for="k-currency">Moeda</label><select id="k-currency" data-k="currency">' +
        [['BRL', 'Real (R$)'], ['USD', 'Dólar (US$)'], ['EUR', 'Euro (€)']].map(function (o) { return '<option value="' + o[0] + '"' + (cfg.currency === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        inp('draw', 'Data do sorteio', 'date') + inp('organizer', 'Nome do organizador', 'text', 'maxlength="60"') + '</div>';
    }
    if (tab === 'resultado') {
      if (winnerUnavailable) return '<p class="note">Não foi possível carregar o resultado. Recarregue a página para tentar de novo.</p>';
      if (winner === undefined) return '<p class="note" role="status">Carregando resultado…</p>';
      var disabled = winnerAction ? ' disabled' : '';
      return '<form id="winner-form" aria-describedby="winner-help"><div class="fields">' +
        '<div><label for="winner-number">Número sorteado</label><input id="winner-number" type="text" inputmode="numeric" pattern="[0-9]+" maxlength="4" required value="' + esc(winnerDraft.number) + '"' + disabled + '></div>' +
        '<div><label for="winner-name">Nome do vencedor (opcional)</label><input id="winner-name" type="text" maxlength="80" value="' + esc(winnerDraft.name) + '"' + disabled + '></div></div>' +
        '<p class="note" id="winner-help">O resultado aparece no site dos clientes após a publicação. Deixe o nome em branco para mostrar apenas o número.</p>' +
        '<div class="row"><button type="submit" class="btn red"' + disabled + '>' + (winnerAction === 'POST' ? 'Publicando…' : 'Publicar resultado') + '</button>' +
        (winner ? '<button type="button" class="btn" id="b-clear-winner"' + disabled + '>' + (winnerAction === 'DELETE' ? 'Limpando…' : 'Limpar resultado') + '</button>' : '') + '</div></form>';
    }
    if (tab === 'numeros') {
      return '<div class="fields">' + inp('total', 'Quantidade de números (10 a 1000)', 'number', 'min="10" max="1000" step="1"') +
        '<div><label for="k-start">Numeração começa em</label><select id="k-start" data-k="start"><option value="0"' + (cfg.start ? '' : ' selected') + '>0 (00, 01, 02...)</option><option value="1"' + (cfg.start ? ' selected' : '') + '>1 (001, 002...)</option></select></div></div>' +
        '<h4>Marcar vários de uma vez</h4><div class="fields"><div class="wide"><label for="bulk">Números (ex.: 3, 7, 10-20)</label><input id="bulk" type="text" inputmode="numeric" placeholder="3, 7, 10-20"></div>' +
        '<div><label for="bulk-name">Nome do comprador (opcional)</label><input id="bulk-name" type="text" maxlength="80" autocomplete="off"></div>' +
        '<div><label for="bulk-phone">Celular do comprador (opcional)</label><input id="bulk-phone" type="tel" inputmode="tel" maxlength="30" autocomplete="off" placeholder="(11) 91234-5678"></div></div>' +
        '<div class="row"><button type="button" class="btn red" data-bulk="sold">Marcar como vendidos</button><button type="button" class="btn" data-bulk="res">Marcar como reservados</button><button type="button" class="btn" data-bulk="free">Liberar</button></div>' +
        '<h4>Ações gerais</h4><div class="row">' +
        (confirm === 'resfree' ? '<span>Liberar todas as reservas?</span><button type="button" class="btn" data-yes="resfree">Sim</button><button type="button" class="btn" data-yes="">Cancelar</button>'
          : '<button type="button" class="btn" data-ask="resfree">Liberar todas as reservas</button>') +
        (confirm === 'ressold' ? '<span>Confirmar todas as reservas como vendidas?</span><button type="button" class="btn" data-yes="ressold">Sim</button><button type="button" class="btn" data-yes="">Cancelar</button>'
          : '<button type="button" class="btn" data-ask="ressold">Reservas viram vendidas</button>') +
        (confirm === 'reset' ? '<span>Zerar todos os números?</span><button type="button" class="btn" data-yes="reset">Sim, zerar</button><button type="button" class="btn" data-yes="">Cancelar</button>'
          : '<button type="button" class="btn" data-ask="reset">Zerar tudo</button>') +
        '</div><p class="note">Você também pode tocar direto nos números da tabela abaixo para mudar a situação de cada um.</p>';
    }
    if (tab === 'compradores') {
      if (!buyersOk) return '<p class="note">Não foi possível carregar a lista de compradores. Recarregue a página para tentar de novo.</p>';
      return '<div class="fields"><div class="wide"><label for="buyq">Buscar por nome, celular ou número</label><input id="buyq" type="search" autocomplete="off" value="' + esc(buyQ) + '"></div></div>' +
        '<div class="row"><button type="button" class="btn" id="b-csv">Baixar planilha (CSV)</button><button type="button" class="btn" id="b-copy">Copiar lista</button></div>' +
        '<div id="buylist">' + buyersList() + '</div>' +
        '<p class="note">Toque em um número da lista para editar o comprador. Esta lista é privada e seus dados não são usados no anúncio do resultado.</p>';
    }
    if (tab === 'visual') {
      var c = cfg.colors;
      return '<h4>Paleta pronta</h4><div class="presets">' + PRESETS.map(function (p) {
          var on = p.bg === c.bg && p.accent === c.accent && p.accent2 === c.accent2;
          return '<button type="button" class="preset" data-preset="' + p.id + '" aria-pressed="' + on + '"><span class="sw"><i style="background:' + p.bg + '"></i><i style="background:' + p.accent + '"></i><i style="background:' + p.accent2 + '"></i><i style="background:' + p.gold + '"></i></span>' + p.name + '</button>';
        }).join('') + '</div>' +
        '<h4>Cores personalizadas</h4><div class="fields colors">' +
        inp('c.bg', 'Fundo', 'color') + inp('c.panel', 'Cartões', 'color') + inp('c.fg', 'Texto', 'color') +
        inp('c.accent', 'Principal (vendido, botões)', 'color') + inp('c.accent2', 'Destaque', 'color') + inp('c.gold', 'Reservado', 'color') + '</div>' +
        '<h4>Logo</h4><div class="fields">' +
        '<div><label for="f-logo">Enviar logo própria</label><input id="f-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></div></div>' +
        '<div class="row">' + chk('useDefaultLogo', 'Usar a logo Maxx Games quando não houver logo própria') + chk('showNameText', 'Mostrar o nome da rifa ao lado da logo') +
        (cfg.logo ? '<button type="button" class="btn" id="b-logo-x">Remover logo própria</button>' : '') + '</div>' +
        '<h4>Foto do prêmio</h4><div class="fields"><div><label for="f-photo">Enviar foto</label><input id="f-photo" type="file" accept="image/png,image/jpeg,image/webp"></div></div>' +
        (cfg.photo ? '<div class="row"><img class="thumb" src="' + esc(cfg.photo) + '" alt="Foto atual do prêmio"><button type="button" class="btn" id="b-photo-x">Remover foto</button></div>' : '');
    }
    if (tab === 'textos') {
      return '<h4>Topo</h4><div class="fields">' + inp('t.eyebrow', 'Etiqueta acima do título') + inp('t.headline', 'Início do título (antes do prêmio)') + inp('t.cta', 'Texto do botão') + txt('t.lead', 'Frase de apresentação') + '</div>' +
        '<h4>Como participar</h4><div class="fields">' + inp('t.howTitle', 'Título da seção', 'text', '', true) +
        inp('t.s1t', 'Passo 1: título') + txt('t.s1', 'Passo 1: texto') + inp('t.s2t', 'Passo 2: título') + txt('t.s2', 'Passo 2: texto') + inp('t.s3t', 'Passo 3: título') + txt('t.s3', 'Passo 3: texto') + '</div>' +
        '<h4>Números</h4><div class="fields">' + inp('t.numTitle', 'Título da seção', 'text', '', true) + '</div>' +
        '<h4>Dúvidas</h4><div class="fields">' + inp('t.faqTitle', 'Título da seção', 'text', '', true) +
        [1, 2, 3, 4].map(function (i) { return inp('t.q' + i, 'Pergunta ' + i, 'text', '', true) + txt('t.a' + i, 'Resposta ' + i); }).join('') +
        '<p class="note wide">Deixe uma pergunta em branco para escondê-la.</p></div>' +
        '<h4>Rodapé</h4><div class="fields">' + txt('t.footer', 'Texto do rodapé') + '</div>';
    }
    if (tab === 'whats') {
      var d = waDigits();
      return '<div class="fields">' + inp('whats', 'Número do WhatsApp com DDI e DDD', 'tel', 'inputmode="tel" placeholder="55 11 91234-5678"') +
        '<div class="wide">' + chk('showWa', 'Mostrar o botão "Reservar no WhatsApp" no site') + '</div>' +
        txt('waMsg', 'Mensagem enviada pelo participante', 3) +
        '<p class="note wide">Use {numeros}, {rifa}, {premio} e {total}: eles são trocados pelos dados do pedido.</p></div>' +
        '<p class="note" id="wa-note">' + waNote() + '</p>';
    }
    return '';
  }
  function groupBuyers() {
    var map = {}, out = [];
    Object.keys(buyers).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
      if (!(sold.has(n) || res.has(n))) return;
      var b = buyers[n], d = String(b.phone || '').replace(/\D/g, ''), k = d ? 'p' + d : 'n' + String(b.name || '').trim().toLowerCase();
      if (!map[k]) { map[k] = { name: b.name, phone: b.phone, nums: [], sold: 0, res: 0 }; out.push(map[k]); }
      var g = map[k]; if (!g.name && b.name) g.name = b.name; if (!g.phone && b.phone) g.phone = b.phone;
      g.nums.push(n); if (sold.has(n)) g.sold++; else g.res++;
    });
    return out.sort(function (a, b) { return String(a.name || '~').localeCompare(String(b.name || '~'), 'pt-BR'); });
  }
  function chip(n) { return '<button type="button" class="chip' + (sold.has(n) ? '' : (res.has(n) ? ' res' : ' none')) + '" data-edit="' + n + '" aria-label="Editar número ' + pad(n) + ', ' + status(n) + '">' + pad(n) + '</button>'; }
  function buyersList() {
    var q = buyQ.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    var groups = groupBuyers().filter(function (g) {
      if (!q) return true;
      return String(g.name || '').toLowerCase().indexOf(q) >= 0 || (qd && String(g.phone || '').replace(/\D/g, '').indexOf(qd) >= 0) ||
        g.nums.some(function (n) { return pad(n) === q || String(n) === q; });
    });
    var missing = Array.from(sold).filter(function (n) { return !buyers[n]; }).sort(function (a, b) { return a - b; });
    var h = '';
    if (!groups.length) h += '<p class="note">' + (q ? 'Nenhum comprador encontrado.' : 'Nenhum comprador anotado ainda. Toque em um número da tabela e marque como vendido para preencher nome e celular.') + '</p>';
    else h += '<ul class="buyers">' + groups.map(function (g) {
      var wa = phoneDigits(g.phone);
      return '<li><div class="who"><b>' + esc(g.name || 'Sem nome') + '</b><span>' +
        (g.phone ? (wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener">' + esc(g.phone) + '</a>' : esc(g.phone)) : 'Sem celular') + '</span></div>' +
        '<div class="chips">' + g.nums.map(chip).join('') + '</div>' +
        '<div class="sum">' + (g.sold ? g.sold + (g.sold === 1 ? ' vendido' : ' vendidos') + ' (' + money(g.sold * cfg.price) + ')' : '') +
        (g.sold && g.res ? ' · ' : '') + (g.res ? g.res + (g.res === 1 ? ' reservado' : ' reservados') + ' (' + money(g.res * cfg.price) + ' a receber)' : '') + '</div></li>';
    }).join('') + '</ul>';
    if (missing.length && !q) h += '<h4>Vendidos sem comprador anotado</h4><div class="chips">' + missing.map(chip).join('') + '</div>';
    return h;
  }
  function buyerRows() {
    var rows = [['Número', 'Situação', 'Nome', 'Celular', 'Valor']];
    Array.from(sold).concat(Array.from(res)).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var b = buyers[n] || {}; rows.push([pad(n), sold.has(n) ? 'Vendido' : 'Reservado', b.name || '', b.phone || '', money(cfg.price)]);
    });
    return rows;
  }
  function downloadCsv() {
    var csv = buyerRows().map(function (r) { return r.map(function (c) { c = String(c); if (/^[=+\-@]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = 'compradores-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  async function copyList() {
    var text = groupBuyers().map(function (g) { return (g.name || 'Sem nome') + (g.phone ? ' (' + g.phone + ')' : '') + ': ' + g.nums.map(pad).join(', '); }).join('\n');
    if (!text) { say('Ainda não há compradores para copiar.', 'warn'); return; }
    try { await navigator.clipboard.writeText(text); say('Lista copiada.', 'ok'); } catch (e) { say('Não foi possível copiar. Use o botão de planilha.', 'warn'); }
  }

  /* ---------- janela do número (admin) ---------- */
  function openNum(i) {
    var d = $('numdlg'); if (!d) return;
    dlgN = i;
    var st = sold.has(i) ? 'sold' : (res.has(i) ? 'res' : 'sold'), b = buyers[i] || {};
    d.innerHTML = '<form method="dialog" id="numform"><h3>Número ' + pad(i) + '</h3>' +
      '<p class="note" style="margin:0 0 12px">Agora: ' + status(i) + '</p>' +
      '<div class="seg" role="radiogroup" aria-label="Situação">' +
      [['free', 'Disponível'], ['res', 'Reservado'], ['sold', 'Vendido']].map(function (o) {
        return '<label class="s-' + o[0] + '"><input type="radio" name="st" value="' + o[0] + '"' + (o[0] === st ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div>' +
      '<div class="fields" id="dlg-fields"><div class="wide"><label for="dlg-name">Nome do comprador</label><input id="dlg-name" type="text" maxlength="80" autocomplete="off" value="' + esc(b.name) + '"></div>' +
      '<div class="wide"><label for="dlg-phone">Celular / WhatsApp</label><input id="dlg-phone" type="tel" inputmode="tel" maxlength="30" autocomplete="off" placeholder="(11) 91234-5678" value="' + esc(b.phone) + '"></div></div>' +
      (buyersOk ? '' : '<p class="note">A lista de compradores não carregou. Recarregue a página para anotar nome e celular.</p>') +
      '<div class="row"><button type="submit" class="btn red">Confirmar</button><button type="button" class="btn" id="dlg-cancel">Cancelar</button></div></form>';
    syncDlg();
    d.showModal();
    var f = st === 'free' ? null : $('dlg-name'); if (f && !f.disabled) f.focus();
  }
  function dlgStatus() { var c = document.querySelector('#numform input[name="st"]:checked'); return c ? c.value : 'free'; }
  function syncDlg() {
    var off = dlgStatus() === 'free' || !buyersOk, f = $('dlg-fields');
    if (f) { f.hidden = dlgStatus() === 'free'; f.querySelectorAll('input').forEach(function (x) { x.disabled = off; }); }
  }
  function applyDlg() {
    var i = dlgN; if (i == null) return;
    var st = dlgStatus();
    sold.delete(i); res.delete(i);
    if (st === 'sold') sold.add(i); else if (st === 'res') res.add(i);
    if (buyersOk) { if (st === 'free') delete buyers[i]; else setBuyer(i, $('dlg-name').value, $('dlg-phone').value); }
    $('numdlg').close();
    var b = document.querySelector('#grid .n[data-n="' + i + '"]'); if (b) cellAttrs(b, i);
    renderHero(); renderFacts(); renderAdminBar(); if (tab === 'geral' || tab === 'compradores') renderPanel();
    say('Número ' + pad(i) + ' atualizado. Salve para publicar.', 'ok');
  }
  (function () {
    var d = $('numdlg'); if (!d) return;
    d.addEventListener('change', function (e) { if (e.target.name === 'st') syncDlg(); });
    d.addEventListener('submit', function (e) { e.preventDefault(); applyDlg(); });
    d.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#dlg-cancel')) { d.close(); return; }
      if (e.target === d) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
    });
    d.addEventListener('close', function () { var i = dlgN; dlgN = null; var b = i != null && document.querySelector('#grid .n[data-n="' + i + '"]'); if (b) b.focus(); });
  })();

  function renderPanel() {
    var el = $('panel');
    if (!admin || !panelOpen) { el.innerHTML = ''; return; }
    var active = document.activeElement, aid = active && active.id, sel = null;
    try { sel = active && active.selectionStart != null ? [active.selectionStart, active.selectionEnd] : null; } catch (e) {}
    el.innerHTML = '<div class="panel"><div class="tabs" role="tablist" aria-label="Painel admin">' +
      TABS.map(function (t) { return '<button type="button" role="tab" class="tabb" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') +
      '</div><div class="tabbody" role="tabpanel">' + tabBody() + '</div></div>';
    if (aid && $(aid) && aid !== 'f-logo' && aid !== 'f-photo') { var n = $(aid); n.focus(); if (sel) try { n.setSelectionRange(sel[0], sel[1]); } catch (e) {} }
  }

  function renderSite() { applyTheme(); renderTop(); renderWinner(); renderHero(); renderFacts(); renderHow(); renderNumbersHead(); renderGrid(); renderFaq(); renderPick(); }
  function renderAll() { renderSite(); renderAdminBar(); renderPanel(); }

  /* ---------- eventos ---------- */
  function setKey(k, v) {
    if (k.indexOf('t.') === 0) cfg.t[k.slice(2)] = v;
    else if (k.indexOf('c.') === 0) cfg.colors[k.slice(2)] = v;
    else cfg[k] = v;
  }
  function onField(e) {
    var el = e.target, k = el.dataset && el.dataset.k; if (!k) return;
    var v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'price') { v = parseFloat(v); if (!(v >= 0)) return; v = Math.round(v * 100) / 100; }
    if (k === 'total') { v = parseInt(v, 10); if (!(v >= 10 && v <= 1000)) { if (e.type === 'change') say('Use entre 10 e 1000 números.', 'warn'); return; } }
    if (k === 'start') v = v === '1' ? 1 : 0;
    if (k === 'name') v = v.slice(0, 60);
    setKey(k, v);
    if (k === 'total' || k === 'start') { [sold, res].forEach(function (s) { Array.from(s).forEach(function (n) { if (!inRange(n)) s.delete(n); }); }); pruneBuyers(); picked.clear(); }
    renderSite(); renderAdminBar();
    if (el.type === 'checkbox' || el.tagName === 'SELECT') renderPanel();
    say('');
  }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'winner-number') { winnerDraft.number = e.target.value; return; }
    if (e.target.id === 'winner-name') { winnerDraft.name = e.target.value; return; }
    if (e.target.id === 'buyq') { buyQ = e.target.value; var bl = $('buylist'); if (bl) bl.innerHTML = buyersList(); return; }
    if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') onField(e);
  });
  $('panel').addEventListener('submit', function (e) {
    if (e.target.id !== 'winner-form') return;
    e.preventDefault();
    saveWinner({ number: Number($('winner-number').value), name: $('winner-name').value });
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'f-photo' || e.target.id === 'f-logo') { loadImg(e.target); return; }
    onField(e);
    if (e.target.dataset && e.target.dataset.k === 'whats') { var wn = $('wa-note'); if (wn) wn.textContent = waNote(); }
  });
  function loadImg(input) {
    var f = input.files && input.files[0]; if (!f) return;
    var isLogo = input.id === 'f-logo';
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var max = isLogo ? 700 : 1000, w = img.naturalWidth || 800, h = img.naturalHeight || 400, k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var data = isLogo ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
      if (isLogo && data.length > 400000) data = c.toDataURL('image/webp', 0.9);
      if (isLogo) cfg.logo = data; else cfg.photo = data;
      URL.revokeObjectURL(url);
      renderSite(); renderAdminBar(); renderPanel();
      say((isLogo ? 'Logo carregada.' : 'Foto carregada.') + ' Salve para publicar.', 'ok');
    };
    img.onerror = function () { say('Não foi possível ler essa imagem.', 'warn'); };
    img.src = url;
  }
  function parseList(s) {
    var out = [];
    String(s || '').split(/[,;\s]+/).forEach(function (p) {
      var m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return;
      var a = +m[1], b = m[2] != null ? +m[2] : a; if (a > b) { var x = a; a = b; b = x; }
      for (var i = a; i <= b && out.length < 2000; i++) if (inRange(i)) out.push(i);
    });
    return out;
  }

  $('grid').addEventListener('click', function (e) {
    var b = e.target.closest('.n'); if (!b) return;
    var i = +b.dataset.n;
    if (admin) {
      openNum(i);
    } else {
      if (sold.has(i) || res.has(i)) return;
      if (picked.has(i)) picked.delete(i); else picked.add(i);
      cellAttrs(b, i); renderPick();
    }
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var ds = t.dataset;
    if (t.id === 'b-logout') { logout(); return; }
    if (t.id === 'b-clear-winner') {
      if (admin && winner && !winnerAction && window.confirm('Apagar o número e o nome do vencedor e remover o destaque do site público?')) saveWinner(null);
      return;
    }
    if (t.closest('#numdlg')) return;
    if (ds.edit != null) { openNum(+ds.edit); return; }
    if (t.id === 'b-csv') { downloadCsv(); return; }
    if (t.id === 'b-copy') { copyList(); return; }
    if (t.id === 'b-clear') { picked.clear(); renderGrid(); renderPick(); }
    else if (t.id === 'b-panel') { panelOpen = !panelOpen; confirm = ''; renderAdminBar(); renderPanel(); }
    else if (ds.tab) { tab = ds.tab; confirm = ''; renderPanel(); var b = document.querySelector('[data-tab="' + tab + '"]'); if (b) b.focus(); }
    else if (t.id === 'b-discard') { sold = new Set(savedSold); res = new Set(savedRes); buyers = cloneBuyers(savedBuyers); cfg = merge(DEF, JSON.parse(savedCfg)); confirm = ''; say(''); renderAll(); }
    else if (t.id === 'b-save') { save(); }
    else if (ds.preset) { var p = PRESETS.filter(function (x) { return x.id === ds.preset; })[0]; if (p) { cfg.colors = { bg: p.bg, panel: p.panel, fg: p.fg, accent: p.accent, accent2: p.accent2, gold: p.gold }; renderSite(); renderAdminBar(); renderPanel(); } }
    else if (t.id === 'b-logo-x') { cfg.logo = ''; renderSite(); renderAdminBar(); renderPanel(); }
    else if (t.id === 'b-photo-x') { cfg.photo = ''; renderSite(); renderAdminBar(); renderPanel(); }
    else if (ds.bulk) {
      var list = parseList($('bulk').value);
      if (!list.length) { say('Digite números válidos entre ' + pad(first()) + ' e ' + pad(last()) + '.', 'warn'); return; }
      var bn = ($('bulk-name') || {}).value || '', bp = ($('bulk-phone') || {}).value || '';
      list.forEach(function (n) {
        sold.delete(n); res.delete(n); if (ds.bulk === 'sold') sold.add(n); else if (ds.bulk === 'res') res.add(n);
        if (ds.bulk === 'free') delete buyers[n]; else if (buyersOk && (bn.trim() || bp.trim())) setBuyer(n, bn, bp);
      });
      renderSite(); renderAdminBar(); say(list.length + (list.length === 1 ? ' número atualizado.' : ' números atualizados.') + ' Salve para publicar.', 'ok');
    }
    else if (ds.ask) { confirm = ds.ask; renderPanel(); }
    else if (ds.yes != null) {
      if (ds.yes === 'resfree') { res.clear(); pruneBuyers(); }
      else if (ds.yes === 'ressold') { res.forEach(function (n) { sold.add(n); }); res.clear(); }
      else if (ds.yes === 'reset') { sold.clear(); res.clear(); buyers = {}; }
      var did = ds.yes; confirm = ''; renderSite(); renderAdminBar(); renderPanel();
      if (did) say('Pronto. Salve para publicar.', 'ok');
    }
  });

  /* ---------- servidor ---------- */
  function loadState(data) {
    saved = data && typeof data === 'object' ? data : { cfg: {}, sold: [], reserved: [] };
    cfg = merge(DEF, saved.cfg); savedCfg = JSON.stringify(cfg);
    savedSold = new Set(saved.sold || []); savedRes = new Set(saved.reserved || []);
    sold = new Set(savedSold); res = new Set(savedRes);
    picked.forEach(function (n) { if (sold.has(n) || res.has(n) || !inRange(n)) picked.delete(n); });
    loaded = true;
  }
  async function fetchState() {
    var r = await fetch('/api/state', { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  function setWinner(data) {
    winner = data.winner;
    winnerDraft = winner ? { number: pad(winner.number), name: winner.name } : {};
    renderWinner();
  }
  async function refreshWinner() {
    try {
      var r = await fetch('/api/winner', { cache: 'no-store' });
      if (!r.ok) throw new Error('http ' + r.status);
      setWinner(await r.json());
    } catch (e) { winnerUnavailable = true; }
    if (admin && tab === 'resultado') renderPanel();
  }
  async function saveWinner(result) {
    if (!admin || winnerAction) return;
    var clearing = result === null;
    winnerAction = clearing ? 'DELETE' : 'POST'; renderPanel();
    say('');
    try {
      var request = { method: winnerAction, headers: { 'x-admin-password': pw } };
      if (!clearing) { request.headers['content-type'] = 'application/json'; request.body = JSON.stringify(result); }
      var r = await fetch('/api/winner', request);
      if (r.status === 401) { logout(); say('Sua sessão expirou. Entre de novo.', 'warn'); return; }
      if (r.status === 400 || r.status === 413) { say((await r.json()).error, 'warn'); return; }
      if (!r.ok) throw new Error('http ' + r.status);
      setWinner(await r.json());
      say(clearing ? 'Resultado limpo. O destaque foi removido do site público.' : 'Resultado publicado no site dos clientes.', 'ok');
    } catch (e) { say(clearing ? 'Não foi possível limpar o resultado. Tente de novo.' : 'Não foi possível publicar o resultado. Tente de novo.', 'warn'); }
    finally { winnerAction = ''; if (admin && tab === 'resultado') renderPanel(); }
  }
  async function loadBuyers() {
    try {
      var r = await fetch('/api/buyers', { cache: 'no-store', headers: { 'x-admin-password': pw } });
      if (!r.ok) throw new Error('http ' + r.status);
      var d = await r.json();
      savedBuyers = cloneBuyers(d && d.buyers); buyers = cloneBuyers(savedBuyers); buyersOk = true;
    } catch (e) { savedBuyers = {}; buyers = {}; buyersOk = false; }
  }
  function buyersWarn() { if (!buyersOk) say('Não foi possível carregar a lista de compradores. Recarregue a página antes de anotar compradores.', 'warn'); }
  function renderLogin() {
    var el = $('panel');
    el.innerHTML = '<form class="panel login" id="loginform"><h3>Painel admin</h3>' +
      '<div class="fields"><div><label for="pw">Senha do administrador</label><input id="pw" type="password" autocomplete="current-password" required></div></div>' +
      '<div class="row"><button type="submit" class="btn red">Entrar</button><a class="btn" href="/">Ver site</a></div>' +
      '<p class="note" role="status">' + esc(loginMsg) + '</p></form>';
    var f = $('loginform');
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var v = $('pw').value;
      try {
        var r = await fetch('/api/login', { method: 'POST', headers: { 'x-admin-password': v } });
        if (r.ok) {
          pw = v; try { sessionStorage.setItem('rifa-pw', v); } catch (err) {}
          await loadBuyers();
          admin = true; panelOpen = true; loginMsg = ''; renderAll(); buyersWarn();
        } else { loginMsg = r.status === 401 ? 'Senha incorreta.' : 'O servidor não respondeu (' + r.status + '). Confira se ADMIN_PASSWORD está configurada no Netlify.'; renderLogin(); }
      } catch (err) { loginMsg = 'Sem conexão com o servidor.'; renderLogin(); }
    });
    var p = $('pw'); if (p) p.focus();
  }
  function logout() { pw = ''; try { sessionStorage.removeItem('rifa-pw'); } catch (e) {} buyers = {}; savedBuyers = {}; buyersOk = false; buyQ = ''; var d = $('numdlg'); if (d && d.open) d.close(); admin = false; panelOpen = false; renderAll(); renderLogin(); }

  async function save() {
    if (saving) return;
    saving = true; renderAdminBar();
    try {
      var srt = function (a, b) { return a - b; };
      pruneBuyers();
      var payload = { cfg: cfg, sold: Array.from(sold).sort(srt), reserved: Array.from(res).sort(srt) };
      if (buyersOk) payload.buyers = buyers;
      var body = JSON.stringify(payload);
      var r = await fetch('/api/state', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-password': pw }, body: body });
      if (r.status === 401) { say('Sua sessão expirou. Entre de novo.', 'warn'); logout(); return; }
      if (r.status === 413) { say('Ficou grande demais para salvar. Use uma foto ou logo menor.', 'warn'); return; }
      if (!r.ok) throw new Error('http ' + r.status);
      savedCfg = JSON.stringify(cfg); savedSold = new Set(sold); savedRes = new Set(res); if (buyersOk) savedBuyers = cloneBuyers(buyers);
      renderAll(); say('Salvo! O site dos clientes já está atualizado.', 'ok');
    } catch (e) { say('Não foi possível salvar. Confira a internet e tente de novo.', 'warn'); }
    finally { saving = false; renderAdminBar(); }
  }

  (async function init() {
    try { loadState(await fetchState()); }
    catch (e) { loadState(null); say('Não foi possível carregar os dados da rifa. Recarregue a página.', 'warn'); }
    renderAll();
    refreshWinner();
    if (ADMIN_PAGE) {
      var keep = ''; try { keep = sessionStorage.getItem('rifa-pw') || ''; } catch (e) {}
      if (keep) {
        try { var r = await fetch('/api/login', { method: 'POST', headers: { 'x-admin-password': keep } }); if (r.ok) { pw = keep; await loadBuyers(); admin = true; panelOpen = true; renderAll(); buyersWarn(); return; } } catch (e) {}
      }
      renderLogin();
    } else {
      setInterval(async function () {
        if (document.hidden) return;
        refreshWinner();
        try { loadState(await fetchState()); renderSite(); } catch (e) {}
      }, 20000);
    }
  })();
})();
