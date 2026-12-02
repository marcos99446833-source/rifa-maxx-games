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

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(v) { try { return new Intl.NumberFormat(cfg.currency === 'USD' ? 'en-US' : (cfg.currency === 'EUR' ? 'pt-PT' : 'pt-BR'), { style: 'currency', currency: cfg.currency }).format(v); } catch (e) { return String(v); } }
  function first() { return cfg.start ? 1 : 0; }
  function last() { return first() + cfg.total - 1; }
  function pad(n) { return String(n).padStart(String(last()).length, '0'); }
  function inRange(n) { return n >= first() && n <= last(); }
  function drawText() { if (!cfg.draw) return 'A definir'; var p = cfg.draw.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : cfg.draw; }
  function setDiff(a, b) { var c = 0; a.forEach(function (n) { if (!b.has(n)) c++; }); return c; }
  function changes() { return setDiff(sold, savedSold) + setDiff(savedSold, sold) + setDiff(res, savedRes) + setDiff(savedRes, res) + (JSON.stringify(cfg) !== savedCfg ? 1 : 0); }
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
      ? 'Modo administrador: toque em um número para mudar a situação (disponível, reservado, vendido e de novo disponível). Depois clique em Salvar alterações.'
      : 'Toque nos números livres para escolher quantos quiser e envie o pedido pelo WhatsApp. A venda só vale depois que o organizador confirmar.';
    $('legend').innerHTML = '<span><i></i>Disponível</span><span><i class="r"></i>Reservado</span><span><i class="s"></i>Vendido</span>' + (admin ? '' : '<span><i class="p"></i>Escolhido por você</span>');
  }
  function status(i) { return sold.has(i) ? 'vendido' : (res.has(i) ? 'reservado' : 'disponível'); }
  function cellClass(i) {
    var d = admin && (sold.has(i) !== savedSold.has(i) || res.has(i) !== savedRes.has(i));
    return 'n' + (sold.has(i) ? ' sold' : (res.has(i) ? ' res' : '')) + (picked.has(i) ? ' pick' : '') + (d ? ' dirty' : '');
  }
  function cellAttrs(b, i) {
    var taken = sold.has(i) || res.has(i);
    b.className = cellClass(i);
    b.setAttribute('aria-pressed', admin ? String(taken) : String(picked.has(i)));
    if (!admin && taken) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    b.setAttribute('aria-label', 'Número ' + pad(i) + ', ' + status(i));
  }
  function renderGrid() {
    var h = '';
    for (var i = first(); i <= last(); i++) {
      var taken = sold.has(i) || res.has(i);
      h += '<button type="button" class="' + cellClass(i) + '" data-n="' + i + '" aria-pressed="' + (admin ? taken : picked.has(i)) + '"' +
        ((!admin && taken) ? ' aria-disabled="true"' : '') + ' aria-label="Número ' + pad(i) + ', ' + status(i) + '">' + pad(i) + '</button>';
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
  var TABS = [['geral', 'Visão geral'], ['rifa', 'Rifa'], ['numeros', 'Números'], ['visual', 'Aparência'], ['textos', 'Textos do site'], ['whats', 'WhatsApp']];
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
        '<div class="fact"><span>Total possível</span><b>' + money(cfg.total * cfg.price) + '</b></div></div>' +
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
    if (tab === 'numeros') {
      return '<div class="fields">' + inp('total', 'Quantidade de números (10 a 1000)', 'number', 'min="10" max="1000" step="1"') +
        '<div><label for="k-start">Numeração começa em</label><select id="k-start" data-k="start"><option value="0"' + (cfg.start ? '' : ' selected') + '>0 (00, 01, 02...)</option><option value="1"' + (cfg.start ? ' selected' : '') + '>1 (001, 002...)</option></select></div></div>' +
        '<h4>Marcar vários de uma vez</h4><div class="fields"><div class="wide"><label for="bulk">Números (ex.: 3, 7, 10-20)</label><input id="bulk" type="text" inputmode="numeric" placeholder="3, 7, 10-20"></div></div>' +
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

  function renderSite() { applyTheme(); renderTop(); renderHero(); renderFacts(); renderHow(); renderNumbersHead(); renderGrid(); renderFaq(); renderPick(); }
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
    if (k === 'total' || k === 'start') { [sold, res].forEach(function (s) { Array.from(s).forEach(function (n) { if (!inRange(n)) s.delete(n); }); }); picked.clear(); }
    renderSite(); renderAdminBar();
    if (el.type === 'checkbox' || el.tagName === 'SELECT') renderPanel();
    say('');
  }
  document.addEventListener('input', function (e) { if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') onField(e); });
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
      if (sold.has(i)) sold.delete(i); else if (res.has(i)) { res.delete(i); sold.add(i); } else res.add(i);
      cellAttrs(b, i); renderHero(); renderFacts(); renderAdminBar(); if (tab === 'geral') renderPanel(); say('');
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
    if (t.id === 'b-clear') { picked.clear(); renderGrid(); renderPick(); }
    else if (t.id === 'b-panel') { panelOpen = !panelOpen; confirm = ''; renderAdminBar(); renderPanel(); }
    else if (ds.tab) { tab = ds.tab; confirm = ''; renderPanel(); var b = document.querySelector('[data-tab="' + tab + '"]'); if (b) b.focus(); }
    else if (t.id === 'b-discard') { sold = new Set(savedSold); res = new Set(savedRes); cfg = merge(DEF, JSON.parse(savedCfg)); confirm = ''; say(''); renderAll(); }
    else if (t.id === 'b-save') { save(); }
    else if (ds.preset) { var p = PRESETS.filter(function (x) { return x.id === ds.preset; })[0]; if (p) { cfg.colors = { bg: p.bg, panel: p.panel, fg: p.fg, accent: p.accent, accent2: p.accent2, gold: p.gold }; renderSite(); renderAdminBar(); renderPanel(); } }
    else if (t.id === 'b-logo-x') { cfg.logo = ''; renderSite(); renderAdminBar(); renderPanel(); }
    else if (t.id === 'b-photo-x') { cfg.photo = ''; renderSite(); renderAdminBar(); renderPanel(); }
    else if (ds.bulk) {
      var list = parseList($('bulk').value);
      if (!list.length) { say('Digite números válidos entre ' + pad(first()) + ' e ' + pad(last()) + '.', 'warn'); return; }
      list.forEach(function (n) { sold.delete(n); res.delete(n); if (ds.bulk === 'sold') sold.add(n); else if (ds.bulk === 'res') res.add(n); });
      renderSite(); renderAdminBar(); say(list.length + (list.length === 1 ? ' número atualizado.' : ' números atualizados.') + ' Salve para publicar.', 'ok');
    }
    else if (ds.ask) { confirm = ds.ask; renderPanel(); }
    else if (ds.yes != null) {
      if (ds.yes === 'resfree') res.clear();
      else if (ds.yes === 'ressold') { res.forEach(function (n) { sold.add(n); }); res.clear(); }
      else if (ds.yes === 'reset') { sold.clear(); res.clear(); }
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
          admin = true; panelOpen = true; loginMsg = ''; renderAll();
        } else { loginMsg = r.status === 401 ? 'Senha incorreta.' : 'O servidor não respondeu (' + r.status + '). Confira se ADMIN_PASSWORD está configurada no Netlify.'; renderLogin(); }
      } catch (err) { loginMsg = 'Sem conexão com o servidor.'; renderLogin(); }
    });
    var p = $('pw'); if (p) p.focus();
  }
  function logout() { pw = ''; try { sessionStorage.removeItem('rifa-pw'); } catch (e) {} admin = false; panelOpen = false; renderAll(); renderLogin(); }

  async function save() {
    if (saving) return;
    saving = true; renderAdminBar();
    try {
      var srt = function (a, b) { return a - b; };
      var body = JSON.stringify({ cfg: cfg, sold: Array.from(sold).sort(srt), reserved: Array.from(res).sort(srt) });
      var r = await fetch('/api/state', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-password': pw }, body: body });
      if (r.status === 401) { say('Sua sessão expirou. Entre de novo.', 'warn'); logout(); return; }
      if (r.status === 413) { say('Ficou grande demais para salvar. Use uma foto ou logo menor.', 'warn'); return; }
      if (!r.ok) throw new Error('http ' + r.status);
      savedCfg = JSON.stringify(cfg); savedSold = new Set(sold); savedRes = new Set(res);
      renderAll(); say('Salvo! O site dos clientes já está atualizado.', 'ok');
    } catch (e) { say('Não foi possível salvar. Confira a internet e tente de novo.', 'warn'); }
    finally { saving = false; renderAdminBar(); }
  }

  (async function init() {
    try { loadState(await fetchState()); }
    catch (e) { loadState(null); say('Não foi possível carregar os dados da rifa. Recarregue a página.', 'warn'); }
    renderAll();
    if (ADMIN_PAGE) {
      var keep = ''; try { keep = sessionStorage.getItem('rifa-pw') || ''; } catch (e) {}
      if (keep) {
        try { var r = await fetch('/api/login', { method: 'POST', headers: { 'x-admin-password': keep } }); if (r.ok) { pw = keep; admin = true; panelOpen = true; renderAll(); return; } } catch (e) {}
      }
      renderLogin();
    } else {
      setInterval(async function () {
        if (document.hidden) return;
        try { loadState(await fetchState()); renderSite(); } catch (e) {}
      }, 20000);
    }
  })();
})();
