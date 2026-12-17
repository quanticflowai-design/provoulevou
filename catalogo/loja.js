/* Loja online do catálogo: carrinho, frete, fechamento e acompanhamento do pedido (11/12/2026).
   Só acorda se a loja estiver liberada e ligada (rpc pl_loja_publico). Nas outras, não muda nada.
   Todo valor final vem do servidor (webhook pl-loja); aqui é só exibição. */
(function () {
  'use strict';
  var SB = 'https://quantic-supabase.k5jwra.easypanel.host', WH = 'https://n8n.segredosdodrop.com/webhook/pl-loja';
  var C = null, X = null, itens = [], F = { cep: '', ops: null, sel: null, cupom: '', pag: '' }, ov = null, QP = { id: null, q: 1 };
  var EU = 'plj_eu_v1';
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  var eu = ls(EU) || {};
  var dig = function (t) { return String(t || '').replace(/\D/g, ''); };
  var brl = function (n) { return 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  function h(t, a) {
    var p = t.split('.'), e = document.createElement(p[0] || 'div'); if (p.length > 1) e.className = p.slice(1).join(' ');
    Object.keys(a || {}).forEach(function (k) { var v = a[k]; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v != null && v !== false) e.setAttribute(k, v); });
    (function poe(l) { l.forEach(function (c) { if (Array.isArray(c)) poe(c); else if (c != null && c !== false) e.append(c); }); })([].slice.call(arguments, 2)); return e;
  }
  var I = { sacola: 'M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2', x: 'M6 6l12 12M18 6L6 18', volta: 'M15 5l-7 7 7 7', lixo: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13', caixa: 'M3 8l9-5 9 5v8l-9 5-9-5V8Zm0 0l9 5 9-5M12 13v8', loja: 'M4 10v10h16V10M3 10l2-6h14l2 6H3Zm6 10v-6h6v6', cartao: 'M3 6h18v12H3V6Zm0 4h18', pix: 'M12 3l9 9-9 9-9-9 9-9Z', nota: 'M3 7h18v10H3V7Zm9 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z', chat: 'M4 5h16v11H9l-5 4V5Z', ok: 'M5 12l5 5L20 7', rel: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z' };
  function ic(n, s) { var v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('width', s || 20); v.setAttribute('height', s || 20); v.setAttribute('fill', 'none'); v.setAttribute('stroke', 'currentColor'); v.setAttribute('stroke-width', '1.8'); v.setAttribute('stroke-linecap', 'round'); v.setAttribute('stroke-linejoin', 'round'); v.setAttribute('aria-hidden', 'true'); var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', I[n]); v.append(p); return v; }
  function css() {
    if (document.getElementById('plj-css')) return; var s = document.createElement('style'); s.id = 'plj-css';
    s.textContent = '.plj-fab{position:fixed;right:16px;bottom:18px;z-index:60;height:52px;padding:0 20px;border:0;border-radius:26px;background:var(--brand);color:var(--on-brand);font:700 15px/1 inherit;font-family:inherit;display:flex;align-items:center;gap:10px;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.28)}@media(max-width:899px){body:has(.va-pg.active) .plj-fab{bottom:92px}}' +
      '.plj{position:fixed;inset:0;z-index:9000;background:var(--bg,#f6f6f7);color:var(--ink,#14121a);overflow:auto;-webkit-overflow-scrolling:touch;font-family:inherit;font-size:15px;line-height:1.45}.plj *{box-sizing:border-box}.plj button{font-family:inherit;cursor:pointer}.plj :focus-visible{outline:2px solid var(--brand);outline-offset:2px}' +
      '.plj-t{position:sticky;top:0;z-index:2;background:var(--card,#fff);border-bottom:1px solid var(--line,#e8e6ec);display:flex;align-items:center;gap:10px;padding:12px 16px}.plj-t h2{margin:0;font-size:18px;font-weight:700;flex:1}.plj-i{width:38px;height:38px;border:0;border-radius:10px;background:transparent;color:inherit;display:grid;place-items:center;flex:none}' +
      '.plj-c{max-width:960px;margin:0 auto;padding:16px 14px 120px;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}.plj-c.um{max-width:560px;grid-template-columns:minmax(0,1fr)}.plj-b{background:var(--card,#fff);border:1px solid var(--line,#e8e6ec);border-radius:16px;padding:16px;margin-bottom:14px}.plj-b h3{margin:0 0 12px;font-size:16px;font-weight:700}.plj-b p{margin:0}' +
      '.plj-l{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid var(--line,#e8e6ec)}.plj-l:first-of-type{border-top:0;padding-top:0}.plj-l img{width:60px;height:60px;border-radius:12px;object-fit:cover;background:#fff;border:1px solid var(--line,#e8e6ec);flex:none}.plj-l>div{flex:1;min-width:0}.plj-l b{display:block;font-weight:600}.plj small{color:var(--ink-2,#5b5566);font-size:13px;display:block}.plj-q{display:flex;align-items:center;border:1px solid var(--line,#e8e6ec);border-radius:10px;flex:none}.plj-q button{width:34px;height:34px;border:0;background:none;color:inherit;font-size:18px}.plj-q span{min-width:20px;text-align:center;font-weight:600}' +
      '.plj-f{display:block;margin-bottom:12px}.plj-f span{display:block;font-size:13px;font-weight:600;margin-bottom:5px}.plj-f input{width:100%;height:46px;border:1px solid var(--line,#d9d6de);border-radius:12px;padding:0 13px;font:inherit;font-size:16px;background:var(--card,#fff);color:inherit}.plj-f.er input{border-color:#c0271c}.plj-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.plj-g .int{grid-column:1/-1}' +
      '.plj-o{display:flex;width:100%;align-items:center;gap:12px;text-align:left;border:1.5px solid var(--line,#e0dde4);border-radius:14px;padding:13px;margin-bottom:8px;background:var(--card,#fff);color:inherit;font-size:15px}.plj-o>div{flex:1;min-width:0}.plj-o b{font-weight:600;display:block}.plj-o.on{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}.plj-o svg{flex:none}.plj-o strong{flex:none;font-weight:700}' +
      '.plj-s{display:flex;justify-content:space-between;gap:12px;padding:5px 0}.plj-s.tt{border-top:1px solid var(--line,#e8e6ec);margin-top:8px;padding-top:12px;font-weight:700;font-size:18px}.plj-p{width:100%;min-height:50px;border:0;border-radius:14px;background:var(--brand);color:var(--on-brand);font-weight:700;font-size:16px;margin-top:10px;display:flex;align-items:center;justify-content:center;gap:9px;padding:0 16px;text-decoration:none}.plj-p[disabled]{opacity:.55;cursor:default}.plj-n{width:100%;min-height:46px;border:1px solid var(--line,#d9d6de);border-radius:14px;background:none;color:inherit;font-weight:600;font-size:15px;margin-top:8px;display:flex;align-items:center;justify-content:center;text-decoration:none}' +
      '.plj-cp{display:flex;gap:8px}.plj-cp input{flex:1;min-width:0;text-transform:uppercase}.plj-cb{flex:none;height:46px;padding:0 16px;border:1.5px solid var(--brand);border-radius:12px;background:var(--card,#fff);color:var(--brand);font-weight:700;font-size:15px}.plj-cb:disabled{opacity:.6}.plj small.plj-ok{display:block;color:#12813f;margin-top:5px;font-weight:600}.plj small.plj-ce{display:block;color:#b42318;margin-top:5px}.plj-dc span:last-child{color:#12813f;font-weight:600}' +
      '.plj-e{background:#fdeceb;color:#8e1f14;border-radius:12px;padding:11px 13px;margin:10px 0 0;font-size:14px}.plj-z{text-align:center;padding:30px 10px}.plj-z svg{margin:0 auto 12px;display:block}.plj-z h2{margin:0 0 6px;font-size:22px}.plj-qr{width:210px;height:210px;margin:6px auto 12px;display:block;background:#fff;border-radius:12px;padding:8px}.plj-cod{word-break:break-all;font-size:12px;border:1px dashed var(--line,#ccc);border-radius:12px;padding:10px;max-height:76px;overflow:auto}' +
      '.plj-l>.plj-q{flex:none}.plj-qp{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0;font-size:15px;font-weight:600;color:var(--ink,#14121a)}.plj-qp>div{display:flex;align-items:center;border:1px solid var(--line,#e0dde4);border-radius:12px;background:var(--card,#fff)}.plj-qp button{width:44px;height:44px;border:0;background:none;color:inherit;font:400 20px/1 inherit;cursor:pointer}.plj-qp button:disabled{opacity:.35;cursor:default}.plj-qp output{min-width:26px;text-align:center;font-weight:700}' +
      '.plj-et{display:flex;margin:18px 0 4px}.plj-et div{flex:1;text-align:center;font-size:12px;color:var(--ink-2,#777);position:relative;padding-top:22px}.plj-et div:before{content:"";position:absolute;top:4px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--line,#d8d5dc);z-index:1}.plj-et div:after{content:"";position:absolute;top:9px;left:-50%;width:100%;height:2px;background:var(--line,#d8d5dc)}.plj-et div:first-child:after{display:none}.plj-et .f{color:inherit;font-weight:600}.plj-et .f:before,.plj-et .f:after{background:var(--brand)}' +
      '@media(max-width:820px){.plj-c{grid-template-columns:minmax(0,1fr);gap:0}}@media(max-width:420px){.plj-g{grid-template-columns:minmax(0,1fr)}}';
    document.head.append(s);
  }
  var kC = function () { return 'plj_car_' + X.slug; };
  function salva() { ls(kC(), itens); fab(); }
  var soma = function () { return itens.reduce(function (a, i) { return a + i.preco * i.q; }, 0); }, qtd = function () { return itens.reduce(function (a, i) { return a + i.q; }, 0); };
  function srv(b, espera) {
    return fetch(WH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.erro) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.'); return j; }); }, function () { throw new Error('Sem conexão. Confira a internet e tente de novo.'); });
  }
  function evento(t) { try { var k = 'plj_ev_' + X.slug + t; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, 1); } catch (e) {} try { fetch(SB + '/rest/v1/rpc/pl_loja_evento', { method: 'POST', keepalive: true, headers: { apikey: X.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: X.slug, p_tipo: t }) }); } catch (e) {} }
  function fab() {
    var b = document.querySelector('.plj-fab'), n = qtd(); if (!n) { if (b) b.remove(); return; }
    if (!b) { b = h('button.plj-fab', { type: 'button', onclick: abreCar }); document.body.append(b); }
    b.replaceChildren(ic('sacola'), 'Carrinho (' + n + ') · ' + brl(soma())); b.setAttribute('aria-label', 'Abrir carrinho com ' + n + (n === 1 ? ' item' : ' itens'));
  }
  function tela(titulo, volta) {
    css(); var y = ov && ov.isConnected; if (!y) { ov = h('div.plj', { role: 'dialog', 'aria-modal': 'true' }); document.body.append(ov); document.documentElement.style.overflow = 'hidden'; }
    ov.setAttribute('aria-label', titulo); var corpo = h('div.plj-c', {});
    ov.replaceChildren(h('div.plj-t', {}, h('button.plj-i', { type: 'button', 'aria-label': volta ? 'Voltar' : 'Fechar', onclick: volta || fecha }, ic(volta ? 'volta' : 'x')), h('h2', {}, titulo)), corpo); ov.scrollTop = 0; return corpo;
  }
  function fecha() { if (ov) ov.remove(); ov = null; document.documentElement.style.overflow = ''; fab(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov && C) fecha(); });

  function linha(i, k, mexe) {
    return h('div.plj-l', {}, i.foto ? h('img', { src: i.foto, alt: '' }) : null, h('div', {}, h('b', {}, i.nome), h('small', {}, [i.variante, i.tam ? 'Tamanho ' + i.tam : '', brl(i.preco)].filter(Boolean).join(' · '))),
      mexe ? h('div.plj-q', {}, h('button', { type: 'button', 'aria-label': i.q > 1 ? 'Diminuir' : 'Remover', onclick: function () { i.q--; if (i.q < 1) itens.splice(k, 1); salva(); mexe(); } }, i.q > 1 ? '−' : ic('lixo', 16)), h('span', {}, i.q), h('button', { type: 'button', 'aria-label': 'Aumentar', onclick: function () { var mx = i.max > 0 ? Math.min(50, i.max) : 50; if (i.q < mx) i.q++; else X.toast('Só temos ' + mx + ' desse no estoque'); salva(); mexe(); } }, '+')) : h('span', {}, '× ' + i.q));
  }
  function abreCar() {
    if (!itens.length) return fecha(); evento('carrinho'); var c = tela('Seu carrinho'); c.classList.add('um'); var falta = C.minimo - soma();
    c.append(h('div', {}, h('div.plj-b', {}, itens.map(function (i, k) { return linha(i, k, abreCar); })), h('div.plj-b', {}, h('div.plj-s.tt', { style: 'border:0;margin:0;padding:0' }, h('span', {}, 'Produtos'), h('span', {}, brl(soma()))), falta > 0 ? h('div.plj-e', {}, 'O pedido mínimo desta loja é ' + brl(C.minimo) + '. Faltam ' + brl(falta) + '.') : h('small', { style: 'margin-top:4px' }, 'O frete é calculado no próximo passo.'),
      h('button.plj-p', { type: 'button', disabled: falta > 0, onclick: function () { abreFim(); } }, 'Continuar'), h('button.plj-n', { type: 'button', onclick: fecha }, 'Escolher mais produtos'))));
  }
  function campo(l, k, o) {
    o = o || {}; var i = h('input', { type: o.t || 'text', inputmode: o.m, autocomplete: o.a, placeholder: o.p, value: eu[k] || '', maxlength: o.n || 120 });
    i.addEventListener('input', function () { if (o.f) { var v = o.f(i.value); if (v !== i.value) i.value = v; } eu[k] = i.value; var s = {}; Object.keys(eu).forEach(function (x) { if (x !== 'cpf') s[x] = eu[x]; }); ls(EU, s); i.parentNode.classList.remove('er'); if (o.ch) o.ch(i.value); });
    return h('label.plj-f' + (o.int ? '.int' : ''), { 'data-k': k }, h('span', {}, l), i);
  }
  var mTel = function (v) { v = dig(v); if (v.length > 11 && v.slice(0, 2) === '55') v = v.slice(2); v = v.slice(0, 11); return v.length < 3 ? v : '(' + v.slice(0, 2) + ') ' + (v.length > 10 ? v.slice(2, 7) + '-' + v.slice(7) : v.length > 6 ? v.slice(2, 6) + '-' + v.slice(6) : v.slice(2)); };
  var mCep = function (v) { v = dig(v).slice(0, 8); return v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v; }, mCpf = function (v) { return dig(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); };
  var leve = function () { return itens.map(function (i) { return { id: i.id, q: i.q, tam: i.tam, variante: i.variante }; }); };
  var pedeCpf = function () { return C.cpf || /^sf-/.test(F.sel || ''); };

  // direto = veio do botão Comprar do produto (15/12/2026): voltar fecha e devolve ao produto, sem passar pelo carrinho
  function abreFim(direto) {
    evento('checkout'); var c = tela('Finalizar compra', direto ? fecha : abreCar), bI = h('div.plj-b', {}), vez = 0, rel = null, esq = h('div', {}), dir = h('div', {}); c.append(esq, dir);
    var bE = h('div.plj-b', {}), bEnd = h('div', {}), bP = h('div.plj-b', {}), bR = h('div.plj-b', {}), bD = h('div.plj-b', {}), ocup = false, erro = h('div', { role: 'alert' });
    function dados() { bD.replaceChildren(h('h3', {}, 'Seus dados'), h('div.plj-g', {}, campo('Nome completo', 'nome', { a: 'name', int: 1 }), campo('WhatsApp', 'telefone', { t: 'tel', m: 'tel', a: 'tel-national', p: '(11) 99999-9999', f: mTel }), pedeCpf() ? campo('CPF', 'cpf', { m: 'numeric', f: mCpf, p: '000.000.000-00' }) : null)); }
    // quantidade muda o peso: o frete é cotado de novo, mantendo a entrega escolhida
    function pedido() { bI.replaceChildren(h('h3', {}, 'Seu pedido'), h('div', {}, itens.map(function (i, k) { return linha(i, k, mudou); }))); }
    function mudou() {
      if (!itens.length) return fecha(); if (C.minimo > soma()) return abreCar(); pedido();
      if (dig(eu.cep).length === 8) { clearTimeout(rel); rel = setTimeout(function () { if (bI.isConnected) frete(true); }, 450); } resumo();
    }
    function frete(manter) {
      var v = dig(eu.cep), ant = F.sel, n = ++vez; if (v.length !== 8) return; F.cep = v; F.ops = 'x'; F.sel = manter && ant === 'retirada' ? ant : null; entrega(); resumo();
      srv({ acao: 'frete', slug: X.slug, cep: v, itens: leve() }).then(function (r) { if (dig(eu.cep) !== v || n !== vez) return; F.ops = r.opcoes || []; var e = r.endereco || {}; ['rua', 'bairro', 'cidade', 'uf'].forEach(function (k) { if (e[k]) eu[k] = e[k]; }); if (F.ops.length && F.sel !== 'retirada') F.sel = manter && F.ops.some(function (o) { return o.id === ant; }) ? ant : F.ops[0].id; tudo(); }, function (e) { if (n !== vez) return; F.ops = []; F.erro = e.message; tudo(); F.erro = ''; });
    }
    function entrega() {
      var foco = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-k=cep]');
      var op = function (o, ico) { return h('button.plj-o' + (F.sel === o.id ? '.on' : ''), { type: 'button', 'aria-pressed': F.sel === o.id, onclick: function () { F.sel = o.id; if (o.id !== 'retirada' && F.pag === 'dinheiro') F.pag = ''; tudo(); } }, ic(ico, 22), h('div', {}, h('b', {}, o.nome), h('small', {}, o.prazo || '')), h('strong', {}, o.valor ? brl(o.valor) : 'Grátis')); };
      bE.replaceChildren(h('h3', {}, 'Entrega'), C.retirada ? op({ id: 'retirada', nome: 'Retirar na loja', prazo: C.retirada_end || 'A loja combina o horário com você', valor: 0 }, 'loja') : '', campo('CEP para entrega', 'cep', { m: 'numeric', a: 'postal-code', p: '00000-000', f: mCep, ch: function (v) { if (dig(v).length === 8 && dig(v) !== F.cep) frete(); } }),
        F.ops === 'x' ? h('small', {}, 'Calculando o frete…') : Array.isArray(F.ops) ? (F.ops.length ? h('div', {}, F.ops.map(function (o) { return op(o, 'caixa'); })) : h('div.plj-e', {}, F.erro || 'Não achamos entrega para este CEP. Fale com a loja pelo WhatsApp.')) : '', bEnd);
      bEnd.replaceChildren(); if (F.sel && F.sel !== 'retirada') bEnd.append(h('div.plj-g', { style: 'margin-top:12px' }, campo('Rua', 'rua', { a: 'address-line1', int: 1 }), campo('Número', 'numero', {}), campo('Complemento', 'complemento', { p: 'Opcional' }), campo('Bairro', 'bairro'), campo('Cidade', 'cidade'), campo('Estado', 'uf', { n: 2 })));
      if (foco) { var i = bE.querySelector('[data-k=cep] input'); i.focus(); i.setSelectionRange(9, 9); }
    }
    function pagamento() {
      var L = []; if (C.online) L.push(['online', 'Pix ou cartão', [C.desconto_pix ? C.desconto_pix + '% de desconto no Pix' : 'Aprovação na hora', C.parcelas_sj > 1 ? 'até ' + C.parcelas_sj + 'x sem juros' : 'cartão em até 12x'].join(' · '), 'cartao']);
      if (C.pix) L.push(['pix', 'Pix para a loja', 'Copie o código e pague no seu banco', 'pix']); if (C.dinheiro && F.sel === 'retirada') L.push(['dinheiro', 'Dinheiro na retirada', 'Pague quando buscar', 'nota']); if (C.combinar) L.push(['combinar', 'Combinar com a loja', 'A loja chama você no WhatsApp', 'chat']);
      if (L.length === 1) F.pag = L[0][0];
      bP.replaceChildren(h('h3', {}, 'Pagamento'), h('div', {}, L.length ? L.map(function (o) { return h('button.plj-o' + (F.pag === o[0] ? '.on' : ''), { type: 'button', 'aria-pressed': F.pag === o[0], onclick: function () { F.pag = o[0]; pagamento(); resumo(); } }, ic(o[3], 22), h('div', {}, h('b', {}, o[1]), h('small', {}, o[2]))); }) : h('div.plj-e', {}, 'A loja ainda não definiu como receber. Fale com ela pelo WhatsApp.')));
    }
    // cupom: o servidor calcula (rpc pl_cat_cupom_validar); aqui só mostra. No fechamento o banco confere de novo.
    function chaveCup(o) { return [String(F.cupom || '').trim().toUpperCase(), soma().toFixed(2), (o ? Number(o.valor) || 0 : 0).toFixed(2)].join('|'); }
    function aplicaCupom(o) {
      var cod = String(F.cupom || '').trim(); if (!cod) { F.cup = null; return resumo(); }
      var k = chaveCup(o); F.cup = { k: k, busy: true }; resumo();
      fetch(SB + '/rest/v1/rpc/pl_cat_cupom_validar', { method: 'POST', headers: { apikey: X.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: X.slug, p_codigo: cod, p_subtotal: soma(), p_frete: o ? Number(o.valor) || 0 : 0 }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (!F.cup || F.cup.k !== k) return; F.cup = j && j.ok ? { k: k, ok: true, codigo: j.codigo, tipo: j.tipo, desconto: Number(j.desconto) || 0 } : { k: k, ok: false, motivo: (j && j.motivo) || 'Cupom inválido' }; resumo(); },
          function () { if (F.cup && F.cup.k === k) { F.cup = { k: k, ok: false, motivo: 'Sem conexão. Tente de novo.' }; resumo(); } });
    }
    function caixaCupom(o) {
      var i = h('input', { value: F.cupom, placeholder: 'Tem cupom?', autocapitalize: 'characters', autocomplete: 'off', maxlength: 40, 'aria-label': 'Cupom de desconto' });
      var b = h('button.plj-cb', { type: 'button', disabled: !!(F.cup && F.cup.busy), onclick: function () { F.cupom = i.value; aplicaCupom(o); } }, F.cup && F.cup.busy ? '…' : F.cup && F.cup.ok ? 'Trocar' : 'Aplicar');
      i.addEventListener('input', function () { F.cupom = i.value; if (F.cup && !F.cup.busy) F.cup = null; });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); F.cupom = i.value; aplicaCupom(o); } });
      var msg = F.cup && !F.cup.busy ? (F.cup.ok ? h('small.plj-ok', {}, 'Cupom ' + F.cup.codigo + ' aplicado') : h('small.plj-ce', {}, F.cup.motivo)) : null;
      return h('div.plj-f', { style: 'margin-top:10px' }, h('span', {}, 'Cupom de desconto'), h('div.plj-cp', {}, i, b), msg);
    }
    function resumo() {
      var o = F.sel === 'retirada' ? { valor: 0 } : (Array.isArray(F.ops) ? F.ops.find(function (x) { return x.id === F.sel; }) : null);
      if (F.cup && F.cup.ok && F.cup.k !== chaveCup(o)) { aplicaCupom(o); return; }
      var desc = F.cup && F.cup.ok ? F.cup.desconto : 0;
      bR.replaceChildren(h('h3', {}, 'Resumo'), caixaCupom(o),
        h('div.plj-s', {}, h('span', {}, 'Produtos (' + qtd() + ')'), h('span', {}, brl(soma()))), h('div.plj-s', {}, h('span', {}, 'Frete'), h('span', {}, o ? (o.valor ? brl(o.valor) : 'Grátis') : F.ops === 'x' ? 'Calculando…' : 'Informe o CEP')), desc ? h('div.plj-s.plj-dc', {}, h('span', {}, (F.cup.tipo === 'frete_gratis' ? 'Frete grátis' : 'Desconto') + ' (' + F.cup.codigo + ')'), h('span', {}, '− ' + brl(desc))) : '', h('div.plj-s.tt', {}, h('span', {}, 'Total'), h('span', {}, brl(Math.max(0, soma() + (o ? o.valor : 0) - desc)))), h('small', {}, 'O valor final é confirmado pela loja ao fechar o pedido.'),
        h('button.plj-p', { type: 'button', disabled: ocup, onclick: envia }, ocup ? 'Enviando…' : F.pag === 'online' ? 'Ir para o pagamento' : 'Enviar pedido'), erro);
    }
    function tudo() { dados(); entrega(); pagamento(); resumo(); }
    function ruim(m, k) { erro.replaceChildren(h('div.plj-e', {}, m)); var e = k && ov.querySelector('[data-k=' + k + ']'); if (e) { e.classList.add('er'); e.querySelector('input').focus(); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
    function envia() {
      if (ocup) return; erro.replaceChildren(); var v = function (k) { return String(eu[k] || '').trim(); };
      if (v('nome').length < 3) return ruim('Digite o seu nome.', 'nome'); if ([10, 11].indexOf(dig(eu.telefone).length) < 0) return ruim('Digite o WhatsApp com DDD.', 'telefone');
      if (!F.sel) return ruim('Digite o CEP e escolha a entrega.', 'cep'); if (pedeCpf() && dig(eu.cpf).length !== 11) return ruim(C.cpf ? 'Digite o CPF.' : 'A transportadora pede o CPF de quem recebe.', 'cpf');
      if (F.sel !== 'retirada') { if (!v('rua')) return ruim('Digite a rua.', 'rua'); if (!v('numero')) return ruim('Digite o número.', 'numero'); if (!v('cidade')) return ruim('Digite a cidade.', 'cidade'); }
      if (!F.pag) return ruim('Escolha a forma de pagamento.'); ocup = true; resumo();
      srv({ acao: 'checkout', slug: X.slug, cliente: { nome: v('nome'), telefone: dig(eu.telefone), cpf: pedeCpf() ? dig(eu.cpf) : '' }, itens: leve(), entrega: F.sel, endereco: { cep: dig(eu.cep), rua: v('rua'), numero: v('numero'), complemento: v('complemento'), bairro: v('bairro'), cidade: v('cidade'), uf: v('uf').toUpperCase() }, cupom: F.cupom.trim(), pagamento: F.pag }).then(function (r) {
        itens = []; salva(); F = { cep: '', ops: null, sel: null, cupom: '', pag: '', cup: null }; try { X.pixel && X.pixel('Purchase', { value: Number(r.total), currency: 'BRL' }); } catch (e) {}
        if (r.link) { location.href = r.link; return; } try { history.replaceState({}, '', location.pathname + '?loja=' + encodeURIComponent(X.slug) + '&pedido=' + r.token); } catch (e) {} acompanha(r.token);
      }, function (e) { ocup = false; resumo(); ruim(e.message); });
    }
    esq.append(bI, bD, bE, bP); pedido(); dir.append(bR); if (C.retirada && !F.sel && !dig(eu.cep)) F.sel = 'retirada'; tudo(); if (dig(eu.cep).length === 8 && F.ops === null) frete();
  }

  // Pix copia e cola (BR Code) para a chave da própria loja
  function brcode(p, valor, id) {
    var t = function (i, v) { return i + String(v.length).padStart(2, '0') + v; }, lim = function (s, n) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, n); };
    var ch = String(p.chave || '').trim(); if (!/@/.test(ch) && !/^[0-9a-f]{8}-/i.test(ch)) { var d = dig(ch); ch = /^\+/.test(ch) || /\(/.test(ch) ? '+' + (d.length <= 11 ? '55' + d : d) : d; }
    var s = t('00', '01') + t('26', t('00', 'br.gov.bcb.pix') + t('01', ch)) + t('52', '0000') + t('53', '986') + t('54', Number(valor).toFixed(2)) + t('58', 'BR') + t('59', lim(p.nome, 25) || 'LOJA') + t('60', lim(p.cidade, 15) || 'BRASIL') + t('62', t('05', ('PEDIDO' + id).slice(0, 25))) + '6304';
    var c = 0xFFFF; for (var i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; } return s + c.toString(16).toUpperCase().padStart(4, '0');
  }
  function qr(cod, alvo) { var f = function () { try { var q = window.qrcode(0, 'M'); q.addData(cod); q.make(); alvo.src = q.createDataURL(6, 0); alvo.hidden = false; } catch (e) {} }; if (window.qrcode) return f(); var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'; s.onload = f; document.head.append(s); }
  function acompanha(tk, extra, vez) {
    var c; if (!vez) { c = tela('Seu pedido'); c.classList.add('um'); c.append(h('div.plj-z', {}, 'Abrindo o pedido…')); }
    srv(Object.assign({ acao: 'status', token: tk }, extra || {})).then(function (p) {
      if (!ov) return; if (ov.dataset.st !== p.status + p.pago) { ov.dataset.st = p.status + p.pago; pinta(p); }
      if (!p.pago && p.status === 'Novo' && (p.pagamento === 'online' || p.pagamento === 'pix') && (vez || 0) < 60) setTimeout(function () { if (ov) acompanha(tk, null, (vez || 0) + 1); }, 6000);
    }, function (e) { if (vez) return; c = tela('Seu pedido'); c.classList.add('um'); c.append(h('div.plj-z', {}, h('h2', {}, 'Não abrimos o pedido'), h('p', {}, e.message), h('button.plj-n', { type: 'button', onclick: fecha }, 'Voltar ao catálogo'))); });
  }
  function pinta(p) {
    var c = tela('Pedido ' + p.numero), canc = p.status === 'Cancelado', et = ['Novo', 'Separando', 'Enviado', 'Concluído'], n = et.indexOf(p.status), ret = (p.entrega || {}).id === 'retirada', esp = !p.pago && !canc && (p.pagamento === 'online' || p.pagamento === 'pix'); c.classList.add('um');
    var tit = canc ? 'Pedido cancelado' : p.pago ? 'Pagamento confirmado!' : esp ? 'Falta só o pagamento' : 'Pedido recebido!', sub = canc ? 'Se foi engano, fale com a loja.' : p.pago ? 'A loja já está com o seu pedido.' : p.pagamento === 'online' ? 'Assim que o pagamento cair, esta tela atualiza sozinha.' : p.pagamento === 'pix' ? 'Pague com o código abaixo. A loja confirma o recebimento.' : 'A loja vai chamar você no WhatsApp.';
    var b = h('div.plj-b', {}, h('div.plj-z', { style: 'padding:12px 0' }, ic(p.pago ? 'ok' : canc ? 'x' : 'rel', 46), h('h2', {}, tit), h('p', {}, sub)));
    if (esp && p.link) b.append(h('a.plj-p', { href: p.link }, 'Pagar ' + brl(p.total)));
    if (esp && p.pix) { var cod = brcode(p.pix, p.total, p.numero), im = h('img.plj-qr', { alt: 'QR Code do Pix', hidden: true }); qr(cod, im); b.append(im, h('div.plj-cod', {}, cod), h('button.plj-p', { type: 'button', onclick: function (e) { var t = e.currentTarget; navigator.clipboard.writeText(cod).then(function () { t.textContent = 'Código copiado'; }, function () { t.textContent = 'Selecione e copie o código acima'; }); } }, 'Copiar código Pix')); }
    if (!canc && !esp) b.append(h('div.plj-et', {}, ['Recebido', 'Separando', ret ? 'Pronto para retirar' : 'Enviado', 'Entregue'].map(function (x, i) { return h('div' + (i <= n ? '.f' : ''), {}, x); })));
    if (p.rastreio) b.append(h('div.plj-s', {}, h('span', {}, 'Rastreio'), h('b', {}, p.rastreio)));
    var zap = dig(p.whatsapp), w = zap ? 'https://wa.me/' + (zap.length <= 11 ? '55' + zap : zap) + '?text=' + encodeURIComponent('Oi! Fiz o pedido ' + p.numero + ' no catálogo da ' + p.loja + '.') : '';
    c.append(h('div', {}, b, h('div.plj-b', {}, p.itens.map(function (i) { return linha(i); }), h('div.plj-s', { style: 'margin-top:8px' }, h('span', {}, 'Produtos'), h('span', {}, brl(p.subtotal))), Number(p.desconto) > 0 ? h('div.plj-s', {}, h('span', {}, 'Desconto'), h('span', {}, '− ' + brl(p.desconto))) : null, h('div.plj-s', {}, h('span', {}, (p.entrega || {}).nome || 'Frete'), h('span', {}, Number(p.frete) ? brl(p.frete) : 'Grátis')), h('div.plj-s.tt', {}, h('span', {}, 'Total'), h('span', {}, brl(p.total)))), w ? h('a.plj-n', { href: w, target: '_blank', rel: 'noopener' }, 'Falar com a loja') : null, h('button.plj-n', { type: 'button', onclick: fechaPed }, 'Voltar ao catálogo')));
  }
  function fechaPed() { try { history.replaceState({}, '', location.pathname + '?loja=' + encodeURIComponent(X.slug)); } catch (e) {} fecha(); }

  window.PLLoja = {
    ativa: function () { return !!C; },
    inicia: function (x) {
      X = x; var q = new URLSearchParams(location.search), tk = q.get('pedido');
      return fetch(SB + '/rest/v1/rpc/pl_loja_publico', { method: 'POST', headers: { apikey: x.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: x.slug }) }).then(function (r) { return r.json(); }).then(function (c) {
        if (/^[0-9a-f]{32}$/.test(tk || '')) acompanha(tk, q.get('transaction_nsu') ? { transaction_nsu: q.get('transaction_nsu'), fatura: q.get('slug') || '' } : null);
        if (!c || !c.ativo) return false; C = c; css(); var l = ls(kC()); itens = Array.isArray(l) ? l.filter(function (i) { return i && i.id && i.preco > 0 && i.q > 0; }) : []; fab(); evento('visita'); return true;
      }, function () { return false; });
    },
    // preço e foto mudaram desde que a cliente guardou o carrinho: atualiza; produto que saiu, sai
    confere: function (acha) { var n = itens.length; itens = itens.filter(function (i) { var p = acha(i.id); if (!p || !(p.preco > 0)) return false; i.preco = p.preco; i.max = p.max || 0; if (i.max > 0 && i.q > i.max) i.q = i.max; return true; }); if (itens.length !== n) X.toast('Um item do carrinho não está mais disponível'); salva(); },
    // seletor "Quantidade" logo acima do botão Comprar da página do produto
    quantidade: function (botao, id, max) {
      css(); var v = botao.previousElementSibling; if (v && v.classList.contains('plj-qp')) v.remove(); QP = { id: id, q: 1 };
      var mx = max > 0 ? Math.min(50, max) : 50, n = h('output', { 'aria-live': 'polite' }, '1'), me, ma, muda = function (d) { QP.q = Math.max(1, Math.min(mx, QP.q + d)); n.textContent = QP.q; me.disabled = QP.q <= 1; if (d > 0 && QP.q === mx && mx < 50) X.toast(mx === 1 ? 'Só temos 1 no estoque' : 'Só temos ' + mx + ' no estoque'); };
      me = h('button', { type: 'button', 'aria-label': 'Diminuir quantidade', disabled: true, onclick: function () { muda(-1); } }, '−'); ma = h('button', { type: 'button', 'aria-label': 'Aumentar quantidade', onclick: function () { muda(1); } }, '+');
      botao.before(h('div.plj-qp', { role: 'group', 'aria-label': 'Quantidade' }, h('span', {}, 'Quantidade'), h('div', {}, me, n, ma)));
    },
    // Comprar: grava a quantidade escolhida e abre o fechamento na hora
    direto: function (i) {
      var j = itens.find(function (x) { return x.id === i.id && (x.tam || '') === (i.tam || '') && (x.variante || '') === (i.variante || ''); }), q = QP.id === i.id ? QP.q : j ? j.q : 1;
      if (i.max > 0) q = Math.min(q, i.max); if (j) Object.assign(j, i, { q: q }); else itens.push(Object.assign({}, i, { q: q }));
      F.ops = null; F.cep = ''; if (F.sel !== 'retirada') F.sel = null; salva(); evento('carrinho'); if (C.minimo > soma()) abreCar(); else abreFim(true);
    },
    add: function (i) { var j = itens.find(function (x) { return x.id === i.id && (x.tam || '') === (i.tam || '') && (x.variante || '') === (i.variante || ''); }); if (j) { if (!(j.max > 0) || j.q < j.max) j.q++; else X.toast('Só temos ' + j.max + ' desse no estoque'); } else itens.push(Object.assign({ q: 1 }, i)); F.ops = null; F.cep = ''; if (F.sel !== 'retirada') F.sel = null; salva(); abreCar(); }
  };
})();
