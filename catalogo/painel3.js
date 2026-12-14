/* Painel do lojista v3 · visual "Vitrine" (escolhido pelo Lucas em 14/12/2026: "Painel Vitrine completo real").
   Só liga para loja com tema.painel_v3 = true (hoje só a lojateste). As outras lojas não carregam nada daqui.
   Reaproveita as abas que já existem (Produtos, Cadastrar, Pedidos, Lentes, Meu plano, Personalizar, Estoque,
   Categorias, Links, Bloqueios, Conta) e acrescenta Início, Provas e Clientes (rpc pl_catalog_painel3, só dono/time).
   Tudo montado com createElement/textContent: nada vindo do banco vira HTML. */
(function () {
  'use strict';
  var ctx = null, D = null, dias = 30, carregando = null, buscaCli = '', ligado = false;
  var brl = function (n) { return 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var num = function (n) { return Number(n || 0).toLocaleString('pt-BR'); };
  function h(t, a) {
    var p = t.split('.'), e = document.createElement(p[0] || 'div'); if (p.length > 1) e.className = p.slice(1).join(' ');
    Object.keys(a || {}).forEach(function (k) { var v = a[k]; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v != null && v !== false) e.setAttribute(k, v); });
    (function poe(l) { l.forEach(function (c) { if (Array.isArray(c)) poe(c); else if (c != null && c !== false) e.append(c); }); })([].slice.call(arguments, 2)); return e;
  }
  var SVG = {
    inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    provas: 'M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M9 10h.01M15 10h.01M9 15c1.5 1.3 4.5 1.3 6 0',
    clientes: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    mais: 'M4 6h16M4 12h16M4 18h16'
  };
  function ic(nome) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'am-ic');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', SVG[nome] || SVG.mais); s.appendChild(p); return s;
  }
  function quando(iso) {
    if (!iso) return '—'; var d = new Date(iso), s = (Date.now() - d) / 1000;
    if (s < 60) return 'agora'; if (s < 3600) return 'há ' + Math.floor(s / 60) + ' min'; if (s < 86400) return 'há ' + Math.floor(s / 3600) + ' h';
    if (s < 172800) return 'ontem'; return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  }
  function telFmt(t) { t = String(t || '').replace(/\D/g, ''); if (t.length === 11) return '(' + t.slice(0, 2) + ') ' + t.slice(2, 7) + '-' + t.slice(7); if (t.length === 10) return '(' + t.slice(0, 2) + ') ' + t.slice(2, 6) + '-' + t.slice(6); return t || '—'; }
  function wa(t) { t = String(t || '').replace(/\D/g, ''); return t.length >= 10 ? 'https://wa.me/55' + t : null; }
  function vai(aba) { if (window.__plMostraAba) window.__plMostraAba(aba); }

  // ───── CSS (só vale com #screen-admin.pv3) ─────
  function css() {
    if (document.getElementById('pv3-css')) return; var s = document.createElement('style'); s.id = 'pv3-css';
    var A = '#screen-admin.pv3';
    s.textContent = [
      A + '{--p-bg:#f5f5f4;--p-side:#fff;--p-text:#1c1826;--p-sub:#6b6577;--p-mute:#8f8999;--p-border:#e7e5e2;--p-focus:#630ed4;--p-hover:#f6f5f4;--p-sel:#630ed4;--pv-ac:#630ed4;--pv-acs:#f3ecfd;--pv-ok:#12813f;--pv-oks:#e5f6ec;--pv-am:#8a5a00;--pv-ams:#fdf3d8;--brand:#630ed4;--brand-dark:#5309b5;--cta:#630ed4;--cta-dark:#5309b5;--p-card-shadow:0 0 0 1px #e7e5e2;background:#f5f5f4!important}',
      'html:has(' + A + '.active),body:has(' + A + '.active),#app:has(' + A + '.active){background:#f5f5f4!important}',
      A + ' .admin-top{background:#1c1826!important}',
      A + ' > .back{background:#353041!important}',
      A + ' .btn-sair{background:#353041!important}',
      A + ' .admin-menu-btn.ativo{background:var(--pv-ac)!important;color:#fff!important;box-shadow:none!important}',
      A + ' .admin-menu-btn.ativo .am-ic{color:#fff}',
      A + ' .admin-menu-btn{border-radius:10px!important;font-weight:500;color:#1c1826}',
      A + ' .admin-menu-btn .am-ic{color:#6b6577}',
      A + ' .pv3-grp{display:none}',
      A + ' :is(.cad-btn-salvar,.btn-primary,.pdq-bt-p,#btn-add-product){background:var(--pv-ac)!important;border-color:var(--pv-ac)!important;color:#fff!important}',
      '@media (min-width:1000px){' + A + ' .admin-menu{background:#fff!important;border-right:1px solid #e7e5e2!important;padding:10px 10px 30px!important}' + A + ' .pv3-grp{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#6b6577;font-weight:600;padding:14px 10px 6px;margin:0}' + A + ' .pv3-loja{display:flex!important}}',
      A + ' .pv3-loja{display:none;align-items:center;gap:10px;padding:4px 8px 8px}',
      A + ' .pv3-loja img,' + A + ' .pv3-loja span.pv3-lg{width:34px;height:34px;border-radius:10px;object-fit:cover;background:var(--pv-ac);color:#fff;display:grid;place-items:center;font-weight:700;flex:none}',
      A + ' .pv3-loja b{display:block;font-weight:600;line-height:1.2;font-size:13.5px}' + A + ' .pv3-loja small{color:#6b6577;font-size:12px}',
      // páginas novas
      A + ' .pv3-topo{display:flex;align-items:flex-start;gap:12px;margin:0 0 16px;flex-wrap:wrap}' + A + ' .pv3-topo h1{font-size:20px;font-weight:700;margin:0;line-height:1.25}' + A + ' .pv3-topo p{color:#6b6577;margin:3px 0 0;font-size:13px}' + A + ' .pv3-topo .pv3-ac{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}',
      A + ' .pv3-b{height:36px;padding:0 14px;border-radius:10px;border:1px solid #e7e5e2;background:#fff;font-weight:600;font-size:13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;cursor:pointer;color:#1c1826;text-decoration:none}' + A + ' .pv3-b:hover{background:#f8f7f6}' + A + ' .pv3-b.p{background:#630ed4;border-color:#630ed4;color:#fff}' + A + ' .pv3-b.p:hover{background:#5309b5}' + A + ' .pv3-b.g{background:#1faa53;border-color:#1faa53;color:#fff}' + A + ' .pv3-b.s{height:30px;padding:0 10px;font-size:12.5px}',
      A + ' .pv3-c{background:#fff;border:1px solid #e7e5e2;border-radius:14px;padding:16px;margin:0 0 14px;min-width:0}' + A + ' .pv3-c > h3{font-size:15px;font-weight:600;margin:0 0 2px}' + A + ' .pv3-c > h3 + p{color:#6b6577;margin:0 0 12px;font-size:13px}',
      A + ' .pv3-gr{display:grid;gap:12px;margin:0 0 14px}' + A + ' .pv3-g4{grid-template-columns:repeat(4,minmax(0,1fr))}' + A + ' .pv3-g2{grid-template-columns:repeat(2,minmax(0,1fr))}' + A + ' .pv3-gr .pv3-c{margin:0}',
      A + ' .pv3-k span{display:block;color:#6b6577;font-size:12.5px}' + A + ' .pv3-k b{display:block;font-size:22px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums}' + A + ' .pv3-k small{display:block;color:#8f8999;font-size:12px;margin-top:2px}',
      A + ' .pv3-link{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' + A + ' .pv3-link code{flex:1 1 220px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#f6f5f4;border:1px solid #e7e5e2;border-radius:10px;padding:8px 10px;font-size:13px}',
      A + ' .pv3-at{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' + A + ' .pv3-at button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:12px;border:1px solid #e7e5e2;border-radius:12px;background:#fff;cursor:pointer;text-align:left}' + A + ' .pv3-at button:hover{border-color:#630ed4;background:#f3ecfd}' + A + ' .pv3-at b{font-size:13.5px}' + A + ' .pv3-at small{color:#6b6577;font-size:12px}',
      A + ' .pv3-lista{display:flex;flex-direction:column}' + A + ' .pv3-li{display:flex;align-items:center;gap:12px;padding:10px 4px;border-top:1px solid #f0eeeb;min-width:0}' + A + ' .pv3-li:first-child{border-top:0}',
      A + ' .pv3-av{width:36px;height:36px;border-radius:50%;background:#f3ecfd;color:#630ed4;display:grid;place-items:center;font-weight:700;font-size:13px;flex:none}',
      A + ' .pv3-li .pv3-tx{flex:1;min-width:0}' + A + ' .pv3-li .pv3-tx b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + A + ' .pv3-li .pv3-tx small{display:block;color:#6b6577;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      A + ' .pv3-li .pv3-dir{text-align:right;flex:none;font-size:12.5px;color:#6b6577}' + A + ' .pv3-li .pv3-dir b{display:block;color:#1c1826;font-size:13.5px}',
      A + ' .pv3-tg{display:inline-flex;align-items:center;height:21px;padding:0 8px;border-radius:7px;font-size:11.5px;font-weight:600;background:#eeecea;color:#57525f;white-space:nowrap}' + A + ' .pv3-tg.ok{background:#e5f6ec;color:#12813f}' + A + ' .pv3-tg.ro{background:#f3ecfd;color:#630ed4}' + A + ' .pv3-tg.am{background:#fdf3d8;color:#8a5a00}',
      A + ' .pv3-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}' + A + ' .pv3-barra input{flex:1 1 220px;max-width:340px;height:36px;border:1px solid #e7e5e2;border-radius:10px;padding:0 12px;background:#fff}',
      A + ' .pv3-chip{height:30px;padding:0 11px;border-radius:9px;border:1px solid #e7e5e2;background:#fff;color:#6b6577;font-size:13px;font-weight:500;cursor:pointer}' + A + ' .pv3-chip.sel{background:#1c1826;border-color:#1c1826;color:#fff}',
      A + ' .pv3-vazio{text-align:center;color:#6b6577;padding:28px 10px}' + A + ' .pv3-vazio b{display:block;color:#1c1826;font-size:15px;margin-bottom:4px}',
      // barra de baixo no celular
      '#pv3-bot{display:none}',
      '@media (max-width:999px){body:has(' + A + '.active) #pv3-bot{display:grid}' + A + '.active{padding-bottom:72px}}',
      '#pv3-bot{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#fff;border-top:1px solid #e7e5e2;grid-template-columns:repeat(5,1fr);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}',
      '#pv3-bot button[hidden]{display:none!important}#pv3-bot button{display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;font:500 11px Inter,system-ui,sans-serif;color:#6b6577;padding:4px 0;cursor:pointer}#pv3-bot button .am-ic{width:22px;height:22px}#pv3-bot button.on{color:#630ed4}',
      '@media (max-width:700px){' + A + ' .pv3-g4{grid-template-columns:repeat(2,minmax(0,1fr))}' + A + ' .pv3-g2{grid-template-columns:1fr}' + A + ' .pv3-at{grid-template-columns:1fr 1fr}' + A + ' .pv3-k b{font-size:19px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ───── dados ─────
  async function carrega(forca) {
    if (D && !forca) return D;
    if (carregando) return carregando;
    carregando = (async function () {
      var tk = await ctx.token();
      var r = await fetch(ctx.url + '/rest/v1/rpc/pl_catalog_painel3', { method: 'POST', headers: { apikey: ctx.anon, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: ctx.slug, p_dias: dias }) });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.ok) throw new Error((j && j.message) || ('HTTP ' + r.status));
      D = j; D._t = Date.now(); return D;
    })();
    try { return await carregando; } finally { carregando = null; }
  }
  function aba(nome) { return document.querySelector('#screen-admin .admin-aba[data-aba="' + nome + '"]'); }
  function pinta(nome, nodes) { var a = aba(nome); if (!a) return; a.textContent = ''; a.append.apply(a, [].concat(nodes)); }
  function erro(nome, e) { pinta(nome, h('div.pv3-c', {}, h('div.pv3-vazio', {}, h('b', {}, 'Não deu para carregar agora'), 'Tente de novo em instantes. (' + String(e && e.message || e).slice(0, 80) + ')', h('div', { style: 'margin-top:10px' }, h('button.pv3-b', { type: 'button', onclick: function () { abre(nome, true); } }, 'Tentar de novo'))))); }
  function esperando(nome) { var a = aba(nome); if (a && !a.childElementCount) pinta(nome, h('div.pv3-c', {}, h('div.pv3-vazio', {}, 'Carregando…'))); }

  function linkVitrine() { return 'https://provoulevou.com.br/catalogo/?loja=' + encodeURIComponent(ctx.slug); }
  function copia(t) { try { navigator.clipboard.writeText(t); ctx.toast('Link copiado ✓'); } catch (e) { ctx.toast(t); } }
  function inicial(n) { n = String(n || '').trim(); return n ? n[0].toUpperCase() : '?'; }

  function telaInicio() {
    var R = D.resumo || {}, hora = new Date().getHours(), oi = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    var k = function (t, v, sub) { return h('div.pv3-c.pv3-k', {}, h('span', {}, t), h('b', {}, v), sub ? h('small', {}, sub) : null); };
    var ultimas = (D.provas || []).slice(0, 6);
    return [
      h('div.pv3-topo', {}, h('div', {}, h('h1', {}, oi + '!'), h('p', {}, 'Veja como está a sua vitrine.')),
        h('div.pv3-ac', {}, h('button.pv3-b.p', { type: 'button', onclick: function () { vai('cadastrar'); } }, '+ Novo produto'))),
      h('div.pv3-gr.pv3-g4', {},
        k('Provas · 7 dias', num(R.provas_7d), num(R.provas_30d) + ' em 30 dias'),
        k('Clientes · 30 dias', num(R.clientes_30d), 'que provaram'),
        k('Pedidos em aberto', num(R.pedidos_abertos), R.a_receber > 0 ? brl(R.a_receber) + ' a receber' : 'nada a receber'),
        k('Produtos', num(R.produtos), R.produtos_ocultos ? num(R.produtos_ocultos) + ' ocultos' : 'todos na vitrine')),
      h('div.pv3-c', {}, h('h3', {}, 'Sua vitrine'), h('p', {}, 'Mande esse link para os clientes provarem e comprarem.'),
        h('div.pv3-link', {}, h('code', {}, linkVitrine()),
          h('button.pv3-b.p', { type: 'button', onclick: function () { copia(linkVitrine()); } }, 'Copiar link'),
          h('a.pv3-b', { href: linkVitrine(), target: '_blank', rel: 'noopener' }, 'Ver vitrine'))),
      h('div.pv3-c', {}, h('h3', {}, 'Atalhos'), h('p', {}, 'O que você mais usa no dia a dia.'),
        h('div.pv3-at', {},
          [['cadastrar', 'Cadastrar produto', 'Foto + nome e pronto'], ['produtos', 'Meus produtos', 'Editar, ocultar, preço'], ['provas', 'Provas', 'Quem provou o quê'],
           ['clientes', 'Clientes', 'Chamar no WhatsApp'], ['aparencia', 'Personalizar', 'Cores, banners e logo'], ['plano', 'Meu plano', 'Uso de provas']].map(function (x) {
            if (!document.querySelector('#screen-admin .admin-menu-btn[data-aba="' + x[0] + '"]')) return null;
            return h('button', { type: 'button', onclick: function () { vai(x[0]); } }, h('b', {}, x[1]), h('small', {}, x[2]));
          }))),
      h('div.pv3-c', {}, h('h3', {}, 'Últimas provas'), h('p', {}, 'Os clientes que acabaram de experimentar.'),
        ultimas.length ? h('div.pv3-lista', {}, ultimas.map(linhaProva)) : h('div.pv3-vazio', {}, h('b', {}, 'Nenhuma prova nos últimos ' + dias + ' dias'), 'Compartilhe o link da vitrine para começar.'),
        ultimas.length ? h('div', { style: 'margin-top:8px' }, h('button.pv3-b.s', { type: 'button', onclick: function () { vai('provas'); } }, 'Ver todas')) : null)
    ];
  }
  function linhaProva(p) {
    var w = wa(p.tel);
    return h('div.pv3-li', {}, h('span.pv3-av', {}, inicial(p.nome || p.produto)),
      h('div.pv3-tx', {}, h('b', {}, p.produto || 'Produto removido'), h('small', {}, (p.nome ? p.nome + ' · ' : '') + telFmt(p.tel))),
      h('div.pv3-dir', {}, quando(p.em)),
      w ? h('a.pv3-b.s.g', { href: w, target: '_blank', rel: 'noopener', title: 'Chamar no WhatsApp' }, 'WhatsApp') : null);
  }
  function telaProvas() {
    var L = D.provas || [];
    var chips = [7, 30, 90].map(function (d) { return h('button.pv3-chip' + (d === dias ? '.sel' : ''), { type: 'button', onclick: function () { dias = d; abre('provas', true); } }, d + ' dias'); });
    return [
      h('div.pv3-topo', {}, h('div', {}, h('h1', {}, 'Provas'), h('p', {}, 'Cada cliente que experimentou um produto na sua vitrine.'))),
      h('div.pv3-barra', {}, chips, h('span', { style: 'margin-left:auto;color:#6b6577;font-size:13px' }, num(L.length) + (L.length >= 500 ? '+ provas' : ' provas'))),
      h('div.pv3-c', {}, L.length ? h('div.pv3-lista', {}, L.map(linhaProva)) : h('div.pv3-vazio', {}, h('b', {}, 'Nenhuma prova neste período'), 'Quando alguém provar, aparece aqui.'))
    ];
  }
  function telaClientes() {
    var todos = D.clientes || [];
    var lista = h('div.pv3-lista');
    function filtra() {
      var q = buscaCli.trim().toLowerCase(), qd = q.replace(/\D/g, '');
      var L = todos.filter(function (c) { return !q || String(c.nome || '').toLowerCase().indexOf(q) >= 0 || (qd && String(c.tel || '').indexOf(qd) >= 0); });
      lista.textContent = '';
      if (!L.length) { lista.append(h('div.pv3-vazio', {}, h('b', {}, todos.length ? 'Ninguém com essa busca' : 'Ainda sem clientes'), todos.length ? '' : 'Quem provar ou comprar aparece aqui.')); return; }
      L.slice(0, 300).forEach(function (c) {
        var w = wa(c.tel), tags = [];
        if (c.pedidos > 0) tags.push(h('span.pv3-tg.ok', {}, c.pedidos + (c.pedidos > 1 ? ' pedidos' : ' pedido')));
        if (c.provas > 0) tags.push(h('span.pv3-tg.ro', {}, c.provas + (c.provas > 1 ? ' provas' : ' prova')));
        lista.append(h('div.pv3-li', {}, h('span.pv3-av', {}, inicial(c.nome)),
          h('div.pv3-tx', {}, h('b', {}, c.nome || telFmt(c.tel)), h('small', {}, (c.nome ? telFmt(c.tel) + ' · ' : '') + (c.ultimo_produto ? 'provou ' + c.ultimo_produto : 'último contato ' + quando(c.ultimo_pedido || c.ultima_prova)))),
          h('div.pv3-dir', {}, h('b', {}, c.gasto > 0 ? brl(c.gasto) : ''), h('div', { style: 'display:flex;gap:4px;justify-content:flex-end;margin-top:2px' }, tags)),
          w ? h('a.pv3-b.s.g', { href: w, target: '_blank', rel: 'noopener', title: 'Chamar no WhatsApp' }, 'WhatsApp') : null));
      });
    }
    var inp = h('input', { type: 'search', placeholder: 'Buscar por nome ou telefone', value: buscaCli, oninput: function (e) { buscaCli = e.target.value; filtra(); } });
    filtra();
    return [
      h('div.pv3-topo', {}, h('div', {}, h('h1', {}, 'Clientes'), h('p', {}, 'Quem provou e quem comprou na sua vitrine, num lugar só.'))),
      h('div.pv3-barra', {}, inp, h('span', { style: 'margin-left:auto;color:#6b6577;font-size:13px' }, num(todos.length) + ' clientes')),
      h('div.pv3-c', {}, lista)
    ];
  }
  var TELAS = { inicio: telaInicio, provas: telaProvas, clientes: telaClientes };
  async function abre(nome, forca) {
    if (!ligado || !TELAS[nome]) return;
    esperando(nome);
    try { await carrega(forca); pinta(nome, TELAS[nome]()); } catch (e) { erro(nome, e); }
    marcaBot(nome);
  }

  // ───── monta o esqueleto (uma vez) ─────
  var GRUPOS = [
    ['Minha vitrine', ['inicio', 'produtos', 'cadastrar', 'estoque', 'categorias', 'aparencia', 'links']],
    ['Vendas e clientes', ['pedidos', 'clientes', 'provas']],
    ['Gestão', ['lentes', 'bloqueios']],
    ['Conta', ['plano', 'conta']]
  ];
  var NOMES = { inicio: 'Início', provas: 'Provas', clientes: 'Clientes' };
  function monta() {
    var scr = document.getElementById('screen-admin'), menu = document.getElementById('admin-menu'), box = scr && scr.querySelector('.admin-box');
    if (!scr || !menu || !box) return false;
    scr.classList.add('pv3');
    if (menu.dataset.pv3) return true; menu.dataset.pv3 = '1';
    // abas novas
    ['inicio', 'provas', 'clientes'].forEach(function (n) {
      if (!aba(n)) { var d = h('div.admin-aba', { 'data-aba': n, role: 'tabpanel', hidden: true }); box.appendChild(d); }
      if (!menu.querySelector('.admin-menu-btn[data-aba="' + n + '"]')) {
        var b = h('button.admin-menu-btn', { type: 'button', 'data-aba': n, role: 'tab' }, ic(n), NOMES[n]);
        b.addEventListener('click', function () { vai(n); });
        menu.appendChild(b);
      }
    });
    // reordena em grupos (os botões são os mesmos: os ouvintes do app.js continuam valendo)
    var btn = {}; menu.querySelectorAll('.admin-menu-btn').forEach(function (b) { btn[b.dataset.aba] = b; });
    var usados = {};
    var topo = h('div.pv3-loja', {}, ctx.logo ? h('img', { src: ctx.logo, alt: '' }) : h('span.pv3-lg', {}, inicial(ctx.nome)), h('div', {}, h('b', {}, ctx.nome || ctx.slug), h('small', {}, 'Painel da loja')));
    menu.prepend(topo);
    GRUPOS.forEach(function (g) {
      menu.appendChild(h('p.pv3-grp', {}, g[0]));
      g[1].forEach(function (n) { if (btn[n]) { menu.appendChild(btn[n]); usados[n] = 1; } });
    });
    Object.keys(btn).forEach(function (n) { if (!usados[n]) menu.appendChild(btn[n]); });
    // barra de baixo (celular)
    if (!document.getElementById('pv3-bot')) {
      var bot = h('nav', { id: 'pv3-bot', 'aria-label': 'Atalhos do painel' });
      [['inicio', 'Início', 'inicio'], ['produtos', 'Produtos', null], ['pedidos', 'Pedidos', null], ['clientes', 'Clientes', 'clientes'], ['provas', 'Provas', 'provas'], ['__menu', 'Menu', 'mais']].forEach(function (x) {
        var orig = btn[x[0]], icone = x[2] ? ic(x[2]) : (orig && orig.querySelector('svg') ? orig.querySelector('svg').cloneNode(true) : ic('mais'));
        bot.appendChild(h('button', { type: 'button', 'data-bot': x[0], onclick: function () {
          if (x[0] === '__menu') { try { menu.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} return; }
          vai(x[0]);
        } }, icone, x[1]));
      });
      document.body.appendChild(bot);
    }
    return true;
  }
  function marcaBot(nome) {
    var b = document.getElementById('pv3-bot'); if (!b) return;
    // 5 lugares: Pedidos só aparece para loja com venda online; sem ela, entra Clientes
    var pb = document.querySelector('#screen-admin .admin-menu-btn[data-aba="pedidos"]'), temPed = !!(pb && !pb.hidden);
    b.querySelectorAll('button').forEach(function (x) {
      if (x.dataset.bot === 'pedidos') x.hidden = !temPed; if (x.dataset.bot === 'clientes') x.hidden = temPed;
      x.classList.toggle('on', x.dataset.bot === nome);
    });
  }

  window.PLPainel3 = {
    // chamado pelo app.js quando o dono abre o painel. Só liga se a loja tiver tema.painel_v3.
    liga: function (c) {
      if (!c || !c.painel3) return false;
      var novo = !ctx || ctx.store !== c.store; ctx = c; if (novo) D = null;
      css(); if (!monta()) return false;
      var primeira = !ligado; ligado = true;
      if (primeira) vai('inicio');
      return true;
    },
    // chamado pelo mostraAba do app.js a cada troca de aba
    abre: function (nome) { if (!ligado) return; marcaBot(nome); if (TELAS[nome]) abre(nome, !!(D && Date.now() - D._t > 60000)); },
    ativo: function () { return ligado; }
  };
})();
