/* Painel do lojista · Pedidos (opção 2 "quadro de pedidos", escolhida pelo Lucas em 11/12/2026).
   Só aparece para loja com venda online LIBERADA (pl_loja_config.liberado). Dados: rpc pl_loja_painel;
   mudanças: rpc pl_loja_acao (dono ou time). Visual no padrão PAINEL v2 (Shopify): cartões brancos,
   botão principal #303030, foco #005bd3. Tudo montado com createElement (nada de HTML vindo do banco). */
(function () {
  'use strict';
  var ctx = null, D = null, filtro = 'todos', busca = '', verCancel = false, aberto = null, carregando = false;
  var COLS = [
    { st: 'Novo', tit: 'Novos', dica: 'Chegaram agora' },
    { st: 'Separando', tit: 'Separando', dica: 'Montando o pacote' },
    { st: 'Enviado', tit: 'Enviados', dica: 'A caminho do cliente' },
    { st: 'Concluído', tit: 'Concluídos', dica: 'Entregues' }
  ];
  var PROX = { 'Novo': 'Separando', 'Separando': 'Enviado', 'Enviado': 'Concluído' };
  var PROX_TXT = { 'Novo': 'Começar a separar', 'Separando': 'Marcar como enviado', 'Enviado': 'Marcar como entregue' };
  var PAG = { pix: 'Pix', online: 'Cartão ou Pix online', dinheiro: 'Dinheiro', combinar: 'Combinar com a loja' };
  var brl = function (n) { return 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var dig = function (t) { return String(t || '').replace(/\D/g, ''); };
  function h(t, a) {
    var p = t.split('.'), e = document.createElement(p[0] || 'div'); if (p.length > 1) e.className = p.slice(1).join(' ');
    Object.keys(a || {}).forEach(function (k) { var v = a[k]; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v != null && v !== false) e.setAttribute(k, v); });
    (function poe(l) { l.forEach(function (c) { if (Array.isArray(c)) poe(c); else if (c != null && c !== false) e.append(c); }); })([].slice.call(arguments, 2)); return e;
  }
  function quando(iso) {
    var d = new Date(iso), s = (Date.now() - d) / 1000;
    if (s < 60) return 'agora'; if (s < 3600) return 'há ' + Math.floor(s / 60) + ' min'; if (s < 86400) return 'há ' + Math.floor(s / 3600) + ' h';
    if (s < 172800) return 'ontem'; return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }
  function dataHora(iso) { var d = new Date(iso); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function css() {
    if (document.getElementById('pdq-css')) return; var s = document.createElement('style'); s.id = 'pdq-css';
    s.textContent = [
      '#screen-admin .pdq-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:0 0 16px}',
      '#screen-admin .pdq-tit{margin:0;font-size:20px;font-weight:700;line-height:1.25}#screen-admin .pdq-sub{margin:3px 0 0;font-size:13px;color:var(--p-sub)}',
      '#screen-admin .pdq-vend{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--p-sub);white-space:nowrap;background:#fff;border-radius:10px;padding:6px 10px;box-shadow:var(--p-card-shadow)}',
      '#screen-admin .pdq-sw{position:relative;width:34px;height:20px;border-radius:10px;border:0;background:#b5b5b5;padding:0;cursor:pointer;flex:none}#screen-admin .pdq-sw:after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}#screen-admin .pdq-sw.on{background:#29845a}#screen-admin .pdq-sw.on:after{left:17px}',
      '#screen-admin .pdq-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 16px}',
      '#screen-admin .pdq-kpi{background:#fff;border-radius:12px;box-shadow:var(--p-card-shadow);padding:12px 14px}#screen-admin .pdq-kpi span{display:block;font-size:12px;color:var(--p-sub);margin-bottom:4px}#screen-admin .pdq-kpi b{font-size:18px;font-weight:700}#screen-admin .pdq-kpi small{display:block;font-size:12px;color:var(--p-mute);margin-top:2px}',
      '#screen-admin .pdq-barra{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}#screen-admin .pdq-barra input{flex:1 1 220px;max-width:320px}',
      '#screen-admin .pdq-chip{height:30px;padding:0 11px;border-radius:8px;border:0;background:#fff;color:var(--p-sub);font-size:13px;font-weight:500;box-shadow:0 0 0 1px var(--p-border) inset;cursor:pointer}#screen-admin .pdq-chip.sel{background:#303030;color:#fff;box-shadow:none}#screen-admin .pdq-chip i{font-style:normal;margin-left:5px;opacity:.7}',
      '#screen-admin .pdq-quadro{display:grid;grid-template-columns:repeat(4,minmax(200px,1fr));gap:12px;align-items:start;overflow-x:auto;padding-bottom:6px}',
      '#screen-admin .pdq-col{background:#e9e9e9;border-radius:12px;padding:8px;min-height:120px}#screen-admin .pdq-col-h{display:flex;align-items:baseline;justify-content:space-between;padding:4px 6px 8px}#screen-admin .pdq-col-h b{font-size:13px;font-weight:650}#screen-admin .pdq-col-h span{font-size:12px;color:var(--p-sub)}',
      '#screen-admin .pdq-card{display:block;width:100%;text-align:left;background:#fff;border:0;border-radius:10px;padding:10px 11px;margin:0 0 8px;box-shadow:var(--p-card-shadow);cursor:pointer;color:var(--p-text);font-size:13px}#screen-admin .pdq-card:hover{box-shadow:0 0 0 1px #b5b5b5,0 1px 3px rgba(0,0,0,.08)}#screen-admin .pdq-card:focus-visible{outline:2px solid var(--p-focus);outline-offset:1px}',
      '#screen-admin .pdq-card-l1{display:flex;justify-content:space-between;gap:8px;margin-bottom:3px}#screen-admin .pdq-card-l1 b{font-weight:650}#screen-admin .pdq-card-l1 span{color:var(--p-mute);font-size:12px}#screen-admin .pdq-card-nome{color:var(--p-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#screen-admin .pdq-card-l3{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:7px}#screen-admin .pdq-card-l3 strong{font-weight:650;white-space:nowrap}#screen-admin .pdq-card-l3 .pdq-bd{min-width:0;overflow:hidden;text-overflow:ellipsis}',
      '#screen-admin .pdq-bd{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:6px;font-size:11.5px;font-weight:600;white-space:nowrap}#screen-admin .pdq-bd.pago{background:#cdfee1;color:#0c5132}#screen-admin .pdq-bd.aguarda{background:#ffeb78;color:#4f4700}#screen-admin .pdq-bd.cancel{background:#fedad9;color:#8e1f0b}#screen-admin .pdq-bd.cinza{background:#f1f1f1;color:#616161}',
      '#screen-admin .pdq-vazio-col{font-size:12px;color:var(--p-mute);text-align:center;padding:14px 4px}',
      '#screen-admin .pdq-vazio{background:#fff;border-radius:12px;box-shadow:var(--p-card-shadow);padding:36px 20px;text-align:center;color:var(--p-sub)}#screen-admin .pdq-vazio b{display:block;color:var(--p-text);font-size:15px;margin-bottom:4px}',
      '#screen-admin .pdq-mais{border:0;background:none;color:var(--p-focus);font-size:13px;padding:6px 0;cursor:pointer}',
      '.pdq-fundo{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9500;display:flex;justify-content:flex-end}.pdq-gav{width:min(480px,100%);height:100%;background:#f1f1f1;overflow:auto;font-family:Inter,system-ui,sans-serif;font-size:13.5px;color:#303030;box-shadow:-4px 0 24px rgba(0,0,0,.15)}',
      '.pdq-gav *{box-sizing:border-box}.pdq-gav-t{position:sticky;top:0;background:#fff;border-bottom:1px solid #e3e3e3;display:flex;align-items:center;gap:10px;padding:12px 14px;z-index:1}.pdq-gav-t h3{margin:0;font-size:16px;font-weight:700;flex:1}.pdq-x{width:32px;height:32px;border:0;border-radius:8px;background:none;font-size:20px;cursor:pointer;color:#303030}.pdq-x:hover{background:#f1f1f1}',
      '.pdq-gav-c{padding:14px}.pdq-b{background:#fff;border-radius:12px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 1px 2px rgba(0,0,0,.06);padding:14px;margin-bottom:12px}.pdq-b h4{margin:0 0 10px;font-size:13px;font-weight:650}.pdq-b p{margin:0 0 4px}.pdq-mut{color:#616161}',
      '.pdq-it{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #f1f1f1}.pdq-it:first-of-type{border-top:0;padding-top:0}.pdq-it img{width:44px;height:44px;border-radius:8px;object-fit:cover;border:1px solid #e3e3e3;flex:none;background:#fff}.pdq-it div{flex:1;min-width:0}.pdq-it small{display:block;color:#616161;font-size:12px}',
      '.pdq-s{display:flex;justify-content:space-between;padding:3px 0}.pdq-s.tt{border-top:1px solid #e3e3e3;margin-top:6px;padding-top:8px;font-weight:700}',
      '.pdq-acoes{display:flex;flex-wrap:wrap;gap:8px}.pdq-bt{height:34px;padding:0 12px;border-radius:8px;border:0;font:600 13px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px;text-decoration:none}.pdq-bt.p{background:#303030;color:#fff}.pdq-bt.p:hover{background:#1a1a1a}.pdq-bt.s{background:#fff;color:#303030;box-shadow:0 0 0 1px #d4d4d4 inset}.pdq-bt.s:hover{background:#fafafa}.pdq-bt.d{background:#fff;color:#8e1f0b;box-shadow:0 0 0 1px #f3b4ae inset}.pdq-bt[disabled]{opacity:.5;cursor:default}',
      '.pdq-campo{display:block;margin-bottom:10px}.pdq-campo span{display:block;font-size:12.5px;font-weight:600;margin-bottom:4px}.pdq-campo input,.pdq-campo textarea{width:100%;border:1px solid #8a8a8a66;border-radius:8px;padding:8px 10px;font:13.5px Inter,system-ui,sans-serif;background:#fdfdfd;color:#303030}.pdq-campo input{height:36px}.pdq-campo :focus{outline:2px solid #005bd3;outline-offset:0;border-color:transparent}',
      '.pdq-linha{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '@media(max-width:900px){#screen-admin .pdq-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}#screen-admin .pdq-quadro{grid-template-columns:repeat(4,minmax(230px,82vw));scroll-snap-type:x mandatory}#screen-admin .pdq-col{scroll-snap-align:start}#screen-admin .pdq-head{flex-direction:column}}'
    ].join('');
    document.head.append(s);
  }
  function rpc(nome, args) {
    return Promise.resolve(ctx.token()).then(function (tk) {
      return fetch(ctx.url + '/rest/v1/rpc/' + nome, { method: 'POST', headers: { apikey: ctx.anon, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    }).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'Não deu certo agora. Tente de novo.'); return j; }); });
  }
  // 16/12/2026: etiqueta da SuperFrete. O servidor cria como pendente; quem paga é a loja, na conta dela.
  var WH = 'https://n8n.segredosdodrop.com/webhook/pl-loja', SF = 'https://web.superfrete.com/#/minhas-etiquetas';
  function servidor(a, id) {
    return Promise.resolve(ctx.token()).then(function (tk) {
      return fetch(WH, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: a, pedido: id }) });
    }).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok || !j || j.erro) throw new Error((j && j.erro) || 'Não deu certo agora. Tente de novo.'); return j; }); });
  }
  var reve = null;   // confere a etiqueta de novo quando o lojista volta da SuperFrete
  window.addEventListener('focus', function () { if (reve && fundo) reve(); });
  function blocoEtiqueta(o, rast) {
    var cx = h('div.pdq-b', {}), lendo = false, pdf = null; reve = null;
    var sub = function (t) { return h('p.pdq-mut', { style: 'margin-bottom:10px' }, t); };
    function erro(e) { lendo = false; ctx.toast(e.message); pinta(); }
    function ver(quieto) {
      if (lendo) return; lendo = true; if (!quieto) pinta();
      servidor('etiqueta_ver', o.id).then(function (r) {
        lendo = false; if (r.cancelada) { o.etiqueta = null; pdf = null; reve = null; ctx.toast('A etiqueta foi cancelada na SuperFrete'); pinta(); return; }
        var antes = (o.etiqueta || {}).status; o.etiqueta = r; pdf = r.pdf;
        if (r.rastreio && !o.rastreio) { o.rastreio = r.rastreio; if (!rast.value) rast.value = r.rastreio; }
        if (antes === 'pending' && r.status !== 'pending') ctx.toast('Etiqueta paga ✓ Já pode imprimir'); else if (!quieto && r.status === 'pending') ctx.toast('A SuperFrete ainda não confirmou o pagamento');
        pinta();
      }, function (e) { if (quieto) { lendo = false; pinta(); } else erro(e); });
    }
    function pinta() {
      var et = o.etiqueta, f = [h('h4', {}, 'Etiqueta de envio')];
      if (!et || !et.id) {
        if (!D.tem_superfrete) f.push(sub('Salve a chave da SuperFrete em Pagamentos e entrega para gerar a etiqueta por aqui.'));
        else {
          f.push(sub((o.pago ? '' : 'Este pedido ainda não foi pago. ') + 'Os dados do cliente já vão preenchidos. Você paga e imprime pela sua conta da SuperFrete.'));
          f.push(h('button.pdq-bt.p', { type: 'button', disabled: lendo, onclick: function () { if (lendo) return; lendo = true; pinta(); servidor('etiqueta', o.id).then(function (r) { lendo = false; o.etiqueta = r; ctx.toast('Etiqueta criada ✓ Falta pagar na SuperFrete'); reve = function () { ver(true); }; pinta(); }, erro); } }, lendo ? 'Gerando…' : 'Gerar etiqueta'));
        }
      } else if (!et.status || et.status === 'pending') {
        f.push(h('p', {}, 'Etiqueta criada' + (Number(et.preco) ? ' · ' + brl(et.preco) : '') + ' · falta pagar'), sub('Depois de pagar, volte aqui para imprimir.'));
        f.push(h('div.pdq-acoes', {}, h('a.pdq-bt.p', { href: SF, target: '_blank', rel: 'noopener' }, 'Pagar na SuperFrete'), h('button.pdq-bt.s', { type: 'button', disabled: lendo, onclick: function () { ver(); } }, lendo ? 'Conferindo…' : 'Já paguei')));
      } else {
        f.push(h('p', {}, ({ released: 'Paga, pronta para imprimir', posted: 'Postada', delivered: 'Entregue' }[et.status] || 'Etiqueta paga')), et.rastreio ? sub('Rastreio ' + et.rastreio) : null);
        f.push(h('div.pdq-acoes', {}, pdf ? h('a.pdq-bt.p', { href: pdf, target: '_blank', rel: 'noopener' }, 'Imprimir etiqueta') : h('button.pdq-bt.p', { type: 'button', disabled: lendo, onclick: function () { ver(); } }, lendo ? 'Carregando…' : 'Carregar etiqueta'), h('a.pdq-bt.s', { href: SF, target: '_blank', rel: 'noopener' }, 'Ver na SuperFrete')));
      }
      cx.replaceChildren.apply(cx, f.filter(Boolean));
    }
    if (o.etiqueta && o.etiqueta.id) { reve = function () { ver(true); }; ver(true); }
    pinta(); return cx;
  }
  function acao(a, p) { return rpc('pl_loja_acao', { p_store: ctx.store, p_acao: a, p: p || {} }); }
  function carrega() {
    if (carregando) return carregando;
    carregando = rpc('pl_loja_painel', { p_store: ctx.store }).then(function (d) { D = d; return d; }).finally(function () { carregando = false; });
    return carregando;
  }
  function el() { return document.getElementById('pdq-root'); }
  function pedidosVisiveis() {
    var q = busca.trim().toLowerCase(), qd = dig(busca);
    return (D.pedidos || []).filter(function (o) {
      if (filtro === 'pagar' && (o.pago || o.status === 'Cancelado')) return false;
      if (filtro === 'pagos' && !o.pago) return false;
      if (filtro === 'entregar' && !(o.entrega && o.entrega.id && o.entrega.id !== 'retirada')) return false;
      if (filtro === 'retirar' && !(o.entrega && o.entrega.id === 'retirada')) return false;
      if (!q) return true;
      return String(o.numero).indexOf(q) >= 0 || String(o.nome || '').toLowerCase().indexOf(q) >= 0 || (qd.length >= 4 && dig(o.telefone).indexOf(qd) >= 0);
    });
  }
  function selo(o) {
    if (o.status === 'Cancelado') return h('span.pdq-bd.cancel', {}, 'Cancelado');
    if (o.pago) return h('span.pdq-bd.pago', {}, 'Pago');
    if (o.pagamento === 'dinheiro' || o.pagamento === 'combinar') return h('span.pdq-bd.cinza', {}, PAG[o.pagamento]);
    return h('span.pdq-bd.aguarda', {}, 'A receber');
  }
  function entregaTxt(o) { var e = o.entrega || {}; return e.nome || (e.id === 'retirada' ? 'Retirar na loja' : 'Entrega'); }
  function cartao(o) {
    var n = (o.itens || []).reduce(function (a, i) { return a + (Number(i.q) || 1); }, 0);
    return h('button.pdq-card', { type: 'button', 'aria-label': 'Abrir pedido ' + o.numero, onclick: function () { abre(o.id); } },
      h('div.pdq-card-l1', {}, h('b', {}, '#' + o.numero), h('span', {}, quando(o.created_at))),
      h('div.pdq-card-nome', {}, o.nome || 'Cliente'),
      h('div.pdq-card-nome', {}, n + (n === 1 ? ' item' : ' itens') + ' · ' + entregaTxt(o)),
      h('div.pdq-card-l3', {}, selo(o), h('strong', {}, brl(o.total))));
  }
  function kpis() {
    var P = D.pedidos || [], hoje = new Date().toDateString(), ativos = P.filter(function (o) { return o.status !== 'Cancelado'; });
    var aReceber = ativos.filter(function (o) { return !o.pago; }), pagosHoje = P.filter(function (o) { return o.pago && o.pago_em && new Date(o.pago_em).toDateString() === hoje; });
    var mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    var vendMes = ativos.filter(function (o) { return o.pago && new Date(o.pago_em || o.created_at) >= mes; });
    var somaMes = vendMes.reduce(function (a, o) { return a + Number(o.total); }, 0);
    var andando = ativos.filter(function (o) { return o.status === 'Novo' || o.status === 'Separando' || o.status === 'Enviado'; });
    var k = function (t, v, s) { return h('div.pdq-kpi', {}, h('span', {}, t), h('b', {}, v), s ? h('small', {}, s) : null); };
    return h('div.pdq-kpis', {},
      k('A receber', brl(aReceber.reduce(function (a, o) { return a + Number(o.total); }, 0)), aReceber.length + (aReceber.length === 1 ? ' pedido' : ' pedidos')),
      k('Recebido hoje', brl(pagosHoje.reduce(function (a, o) { return a + Number(o.total); }, 0)), pagosHoje.length + (pagosHoje.length === 1 ? ' pedido' : ' pedidos')),
      k('Vendas no mês', brl(somaMes), vendMes.length ? 'Ticket médio ' + brl(somaMes / vendMes.length) : 'Nenhuma ainda'),
      k('Em andamento', String(andando.length), 'Novos, separando e enviados'));
  }
  function render() {
    var r = el(); if (!r || !D) return; css();
    var P = D.pedidos || [], vis = pedidosVisiveis();
    var conta = function (f) { var s = filtro; filtro = f; var n = pedidosVisiveis().filter(function (o) { return o.status !== 'Cancelado'; }).length; filtro = s; return n; };
    var chip = function (f, t) { return h('button.pdq-chip' + (filtro === f ? '.sel' : ''), { type: 'button', 'aria-pressed': filtro === f ? 'true' : 'false', onclick: function () { filtro = f; render(); } }, t, h('i', {}, conta(f))); };
    var bs = h('input', { type: 'search', placeholder: 'Buscar por nº, nome ou WhatsApp', 'aria-label': 'Buscar pedido', value: busca });
    bs.addEventListener('input', function () { busca = bs.value; var pos = bs.selectionStart; render(); var nb = el().querySelector('.pdq-barra input'); if (nb) { nb.focus(); try { nb.setSelectionRange(pos, pos); } catch (e) {} } });
    var sw = h('button.pdq-sw' + (D.ativo ? '.on' : ''), { type: 'button', role: 'switch', 'aria-checked': D.ativo ? 'true' : 'false', 'aria-label': 'Venda online no catálogo', onclick: function () {
      var v = !D.ativo; sw.disabled = true;
      acao('ativar', { valor: v }).then(function () { D.ativo = v; ctx.toast(v ? 'Venda online ligada ✓' : 'Venda online desligada'); render(); }, function (e) { ctx.toast(e.message); sw.disabled = false; });
    } });
    var cab = h('div.pdq-head', {}, h('div', {}, h('h1.pdq-tit', {}, 'Pedidos'), h('p.pdq-sub', {}, 'Pedidos feitos no seu catálogo. Toque em um pedido para ver os detalhes e mudar a etapa.')),
      h('div.pdq-vend', {}, h('span', {}, D.ativo ? 'Venda online ligada' : 'Venda online desligada'), sw));
    var filhos = [cab];
    if (!P.length) {
      filhos.push(h('div.pdq-vazio', {}, h('b', {}, 'Nenhum pedido ainda'), D.ativo ? 'Quando um cliente comprar pelo catálogo, o pedido aparece aqui na hora.' : 'Ligue a venda online acima para o botão "Comprar" do catálogo virar carrinho.'));
      r.replaceChildren.apply(r, filhos); return;
    }
    filhos.push(kpis());
    var nCanc = P.filter(function (o) { return o.status === 'Cancelado'; }).length;
    filhos.push(h('div.pdq-barra', {}, chip('todos', 'Todos'), chip('pagar', 'A receber'), chip('pagos', 'Pagos'), chip('entregar', 'Para entregar'), chip('retirar', 'Retirada'), bs));
    var quadro = h('div.pdq-quadro', { role: 'list' });
    COLS.forEach(function (c) {
      var lista = vis.filter(function (o) { return o.status === c.st; }), col = h('section.pdq-col', { role: 'listitem', 'aria-label': c.tit + ': ' + lista.length });
      col.append(h('div.pdq-col-h', {}, h('b', {}, c.tit), h('span', {}, String(lista.length))));
      var lim = c.st === 'Concluído' ? 20 : 60;
      lista.slice(0, lim).forEach(function (o) { col.append(cartao(o)); });
      if (lista.length > lim) col.append(h('div.pdq-vazio-col', {}, '+ ' + (lista.length - lim) + ' mais antigos · use a busca'));
      if (!lista.length) col.append(h('div.pdq-vazio-col', {}, c.dica));
      quadro.append(col);
    });
    filhos.push(quadro);
    if (nCanc) {
      filhos.push(h('button.pdq-mais', { type: 'button', 'aria-expanded': verCancel ? 'true' : 'false', onclick: function () { verCancel = !verCancel; render(); } }, (verCancel ? 'Esconder' : 'Ver') + ' cancelados (' + nCanc + ')'));
      if (verCancel) { var cc = h('div.pdq-quadro', {}), col = h('section.pdq-col', {}); vis.filter(function (o) { return o.status === 'Cancelado'; }).slice(0, 60).forEach(function (o) { col.append(cartao(o)); }); cc.append(col); filhos.push(cc); }
    }
    r.replaceChildren.apply(r, filhos);
  }
  // ── gaveta com o pedido ──
  var fundo = null;
  function fechaGav() { if (fundo) fundo.remove(); fundo = null; aberto = null; reve = null; document.removeEventListener('keydown', esc); }
  function esc(e) { if (e.key === 'Escape') fechaGav(); }
  function abre(id) {
    var o = (D.pedidos || []).find(function (x) { return x.id === id; }); if (!o) return; aberto = id;
    if (!fundo) { fundo = h('div.pdq-fundo', { onclick: function (e) { if (e.target === fundo) fechaGav(); } }); document.body.append(fundo); document.addEventListener('keydown', esc); }
    var tel = dig(o.telefone), wa = tel ? 'https://wa.me/' + (tel.length <= 11 ? '55' : '') + tel : null;
    var e = o.endereco || {}, ent = o.entrega || {};
    var rast = h('input', { type: 'text', maxlength: '60', placeholder: 'Código dos Correios ou link', value: o.rastreio || '' });
    var obs = h('textarea', { rows: '3', maxlength: '500', placeholder: 'Só a loja vê' }); obs.value = o.obs || '';
    var ocupado = false;
    function faz(p, ok) {
      if (ocupado) return; ocupado = true; gav.querySelectorAll('button.pdq-bt').forEach(function (b) { b.disabled = true; });
      acao('pedido', Object.assign({ id: o.id }, p)).then(function () { return carrega(); }).then(function () { ctx.toast(ok); render(); if (aberto) abre(aberto); }, function (er) { ctx.toast(er.message); ocupado = false; gav.querySelectorAll('button.pdq-bt').forEach(function (b) { b.disabled = false; }); });
    }
    var acoes = h('div.pdq-acoes', {});
    if (o.status !== 'Cancelado') {
      if (!o.pago) acoes.append(h('button.pdq-bt.' + (PROX[o.status] ? 's' : 'p'), { type: 'button', onclick: function () { faz({ pago: true }, 'Pedido marcado como pago ✓'); } }, 'Marcar como pago'));
      if (PROX[o.status]) acoes.append(h('button.pdq-bt.p', { type: 'button', onclick: function () { faz({ status: PROX[o.status] }, 'Pedido movido para ' + PROX[o.status] + ' ✓'); } }, PROX_TXT[o.status]));
      if (wa) acoes.append(h('a.pdq-bt.s', { href: wa + '?text=' + encodeURIComponent('Oi, ' + String(o.nome || '').split(' ')[0] + '! Aqui é da ' + ((D.loja && D.loja.nome) || 'loja') + ', sobre o seu pedido #' + o.numero + '.'), target: '_blank', rel: 'noopener' }, 'Chamar no WhatsApp'));
    } else acoes.append(h('button.pdq-bt.s', { type: 'button', onclick: function () { faz({ status: 'Novo' }, 'Pedido reaberto ✓'); } }, 'Reabrir pedido'));
    var gav = h('div.pdq-gav', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pedido ' + o.numero },
      h('div.pdq-gav-t', {}, h('h3', {}, 'Pedido #' + o.numero), selo(o), h('button.pdq-x', { type: 'button', 'aria-label': 'Fechar', onclick: fechaGav }, '×')),
      h('div.pdq-gav-c', {},
        h('div.pdq-b', {}, h('p.pdq-mut', {}, 'Feito em ' + dataHora(o.created_at) + ' · etapa: ' + o.status), acoes),
        h('div.pdq-b', {}, h('h4', {}, 'Itens'),
          (o.itens || []).map(function (i) { return h('div.pdq-it', {}, i.foto ? h('img', { src: i.foto, alt: '' }) : null, h('div', {}, h('b', {}, i.nome || 'Produto'), h('small', {}, [i.variante, i.tam ? 'Tamanho ' + i.tam : '', brl(i.preco) + ' × ' + (i.q || 1)].filter(Boolean).join(' · '))), h('span', {}, brl(Number(i.preco) * (Number(i.q) || 1)))); }),
          h('div', { style: 'margin-top:8px' },
            h('div.pdq-s', {}, h('span', {}, 'Produtos'), h('span', {}, brl(o.subtotal))),
            Number(o.desconto) ? h('div.pdq-s', {}, h('span', {}, 'Desconto' + (o.cupom ? ' (' + o.cupom + ')' : '')), h('span', {}, '− ' + brl(o.desconto))) : null,
            h('div.pdq-s', {}, h('span', {}, entregaTxt(o)), h('span', {}, Number(o.frete) ? brl(o.frete) : 'Grátis')),
            h('div.pdq-s.tt', {}, h('span', {}, 'Total'), h('span', {}, brl(o.total))))),
        h('div.pdq-b', {}, h('h4', {}, 'Cliente'), h('p', {}, o.nome || '—'), tel ? h('p.pdq-mut', {}, '(' + tel.slice(-11, -9) + ') ' + tel.slice(-9, -4) + '-' + tel.slice(-4)) : null, o.email ? h('p.pdq-mut', {}, o.email) : null),
        h('div.pdq-b', {}, h('h4', {}, 'Entrega'), h('p', {}, entregaTxt(o) + (ent.prazo ? ' · ' + ent.prazo : '')),
          ent.id === 'retirada' ? h('p.pdq-mut', {}, 'O cliente busca na loja.') : (e.rua ? h('p.pdq-mut', {}, [e.rua + (e.numero ? ', ' + e.numero : ''), e.complemento, e.bairro, (e.cidade || '') + (e.uf ? '/' + e.uf : ''), dig(e.cep).length === 8 ? 'CEP ' + dig(e.cep).replace(/(\d{5})(\d{3})/, '$1-$2') : e.cep].filter(Boolean).join(' · ')) : null),
          ent.id !== 'retirada' && o.status !== 'Cancelado' ? h('label.pdq-campo', { style: 'margin-top:10px' }, h('span', {}, 'Rastreio'), rast) : null),
        /^sf-\d+$/.test(ent.id || '') && o.status !== 'Cancelado' ? blocoEtiqueta(o, rast) : null,
        h('div.pdq-b', {}, h('h4', {}, 'Pagamento'), h('p', {}, PAG[o.pagamento] || o.pagamento), h('p.pdq-mut', {}, o.pago ? 'Pago' + (o.pago_em ? ' em ' + dataHora(o.pago_em) : '') : 'Ainda não pago')),
        h('div.pdq-b', {}, h('label.pdq-campo', {}, h('span', {}, 'Anotação interna'), obs),
          h('div.pdq-linha', {}, h('button.pdq-bt.p', { type: 'button', onclick: function () { var p = { obs: obs.value }; if (rast.isConnected) p.rastreio = rast.value; faz(p, 'Salvo ✓'); } }, 'Salvar'),
            o.status !== 'Cancelado' ? h('button.pdq-bt.d', { type: 'button', onclick: function (ev) { var b = ev.currentTarget; if (!b.dataset.conf) { b.dataset.conf = 1; b.textContent = 'Confirmar: cancelar e devolver ao estoque'; return; } faz({ status: 'Cancelado' }, 'Pedido cancelado'); } }, 'Cancelar pedido') : null))));
    fundo.replaceChildren(gav);
    var x = gav.querySelector('.pdq-x'); if (x) x.focus();
  }
  var timer = null;
  window.PLPedidos = {
    // chamado ao entrar no painel: mostra o item "Pedidos" no menu só se a venda online estiver liberada
    liga: function (c) {
      ctx = c; var bt = document.getElementById('admin-menu-pedidos'); if (!bt || !c.store) return;
      carrega().then(function (d) { bt.hidden = !d.liberado; var nv = (d.pedidos || []).filter(function (o) { return o.status === 'Novo'; }).length; var b = bt.querySelector('.am-num'); if (b) { b.textContent = nv || ''; b.hidden = !nv; } }, function () { bt.hidden = true; });
    },
    abre: function (c) {
      ctx = c; var r = el(); if (!r) return; css();
      if (!D) r.replaceChildren(h('p.pdq-sub', {}, 'Carregando pedidos…'));
      carrega().then(render, function (e) { r.replaceChildren(h('div.pdq-vazio', {}, h('b', {}, 'Não deu para carregar os pedidos'), e.message)); });
      clearInterval(timer);
      timer = setInterval(function () { var r = el(); if (!r || r.closest('[hidden]') || document.hidden) return; carrega().then(function () { render(); }).catch(function () {}); }, 30000);   // não reabre a gaveta: apagaria o que o lojista está digitando
    }
  };
})();
