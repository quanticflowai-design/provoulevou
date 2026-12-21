/* Painel do lojista · aba Vendas (21/12/2026). Só para loja com sacola (pl_loja_config.sacola): Intimíssima e Lily Presentes.
   Baixado pelo painel3.js só quando a aba abre. Dados: rpc pl_vendas_painel / pl_vendas_acao (só o dono da loja).
   Pedido enviado pela sacola entra sozinho como "Aguardando pagamento". Nada vindo do banco vira HTML. */
(function () {
  'use strict';
  var X, h, el, D = null, per = '30', ini = '', fim = '', fForma = '', fSt = '', busca = '', ed = null, erro = '', colar = false, apaga = null, limite = 50, pedidoN = 0;
  var ST = { fechada: ['Venda fechada', 'ok'], aguardando: ['Aguardando pagamento', 'am'], cancelada: ['Cancelada', ''] };
  var PER = [['hoje', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['ant', 'Mês passado'], ['datas', 'Escolher datas']];
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); }
  function soma(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function br(d) { return d ? d.split('-').reverse().join('/') : ''; }
  function numero(t) { t = String(t == null ? '' : t).replace(/[^\d.,]/g, ''); if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.'); return Number(t) || 0; }
  function dec(n) { return Number(n || 0).toFixed(2).replace('.', ','); }
  function faixa() {
    var t = hoje();
    if (per === 'hoje') return [t, t]; if (per === '7') return [soma(t, -6), t]; if (per === '30') return [soma(t, -29), t];
    if (per === 'mes') return [t.slice(0, 8) + '01', t];
    if (per === 'ant') { var f = soma(t.slice(0, 8) + '01', -1); return [f.slice(0, 8) + '01', f]; }
    return [ini || soma(t, -29), fim || t];
  }
  async function carrega() {
    var f = faixa(), n = ++pedidoN, r = await X.rpc('pl_vendas_painel', { p_store: X.store, p_ini: f[0], p_fim: f[1] });
    if (n === pedidoN) D = r;
  }
  async function recarrega() { try { await carrega(); } catch (e) { X.toast(String(e.message || e)); } pinta(); }
  function acao(a, p) { return X.rpc('pl_vendas_acao', { p_store: X.store, p_acao: a, p: p }); }

  function css() {
    if (document.getElementById('pvd-css')) return; var s = document.createElement('style'); s.id = 'pvd-css'; var A = '#screen-admin.pv3 ';
    s.textContent = [
      A + '.pvd-dias{display:flex;align-items:flex-end;gap:2px;height:120px}' + A + '.pvd-dias i{flex:1;min-width:2px;background:#630ed4;border-radius:3px 3px 0 0}' + A + '.pvd-dias i.z{background:#ece9f1}',
      A + '.pvd-eixo{display:flex;justify-content:space-between;color:#6b6577;font-size:12px;margin-top:6px}',
      A + '.pvd-top{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px solid #f0eeeb;font-size:13px}' + A + '.pvd-top:first-child{border-top:0}' + A + '.pvd-top b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}' + A + '.pvd-top>span{color:#6b6577;font-size:12.5px}',
      A + '.pvd-top em{grid-column:2/4;height:5px;border-radius:3px;background:#630ed4;min-width:3px}',
      A + '.pvd-sel{height:30px;border:1px solid #e7e5e2;border-radius:9px;background:#fff;font:500 12.5px Inter,system-ui,sans-serif;color:#1c1826;padding:0 8px;max-width:100%}',
      A + '.pvd-it{display:grid;grid-template-columns:minmax(0,1fr) 76px 110px 36px;gap:8px;margin-bottom:8px}' + A + '.pvd-it :is(input,select)' + ',' + A + '.pvd-ta{height:36px;border:1px solid #e7e5e2;border-radius:10px;padding:0 10px;background:#fff;font:inherit;font-size:13.5px;color:#1c1826;width:100%;min-width:0;box-sizing:border-box}' + A + '.pvd-ta{height:120px;padding:10px;resize:vertical}',
      A + '.pvd-it .pv3-b{padding:0;width:36px}' + A + '.pvd-sub{font-size:12.5px;font-weight:600;margin:14px 0 6px;color:#1c1826}' + A + '.pvd-tot{font-size:14px;margin-right:auto;align-self:center}',
      A + '.pvd-v .pv3-tx small{white-space:normal!important}' + A + '.pvd-ac{display:flex;gap:6px;align-items:center;flex:none;flex-wrap:wrap;justify-content:flex-end}',
      A + '.pvd-datas input{flex:0 0 auto;width:150px}',
      '@media (max-width:700px){' + A + '.pvd-v{flex-wrap:wrap}' + A + '.pvd-ac{width:100%}' + A + '.pvd-it{grid-template-columns:64px minmax(0,1fr) 36px}' + A + '.pvd-it select{grid-column:1/4}}',
      '@media (min-width:900px){' + A + '.pvd-k6{grid-template-columns:repeat(3,minmax(0,1fr))}}',
      '@media print{html.pvd-print body *{visibility:hidden}html.pvd-print .admin-aba[data-aba="vendas"],html.pvd-print .admin-aba[data-aba="vendas"] *{visibility:visible}html.pvd-print .admin-aba[data-aba="vendas"]{position:absolute;left:0;top:0;width:100%}html.pvd-print .pvd-np{display:none!important}html.pvd-print *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ── resumo do período (só venda fechada conta como faturamento) ──
  function resumo() {
    var F = D.vendas.filter(function (v) { return v.status === 'fechada'; }), r = { n: F.length, fat: 0, pecas: 0, pix: [0, 0], cartao: [0, 0], cli: {}, prod: {}, dia: {} };
    F.forEach(function (v) {
      var t = Number(v.total) || 0; r.fat += t; r[v.forma][0]++; r[v.forma][1] += t; r.dia[v.data] = (r.dia[v.data] || 0) + t;
      var c = v.telefone || v.cliente.trim().toLowerCase(); r.cli[c] = (r.cli[c] || 0) + 1;
      v.itens.forEach(function (i) { r.pecas += i.qtd; var p = r.prod[i.nome] = r.prod[i.nome] || { n: i.nome, q: 0, v: 0 }; p.q += i.qtd; p.v += i.qtd * i.valor; });
    });
    r.clientes = Object.keys(r.cli).length; r.volta = Object.keys(r.cli).filter(function (k) { return r.cli[k] > 1; }).length;
    r.top = Object.keys(r.prod).map(function (k) { return r.prod[k]; }).sort(function (a, b) { return b.q - a.q || b.v - a.v; }).slice(0, 10);
    r.esp = D.vendas.filter(function (v) { return v.status === 'aguardando'; }); r.espV = r.esp.reduce(function (s, v) { return s + Number(v.total); }, 0);
    r.sac = D.vendas.filter(function (v) { return v.origem === 'sacola'; }); r.sacF = r.sac.filter(function (v) { return v.status === 'fechada'; }).length;
    return r;
  }
  function kpi(t, v, s) { return h('div.pv3-c.pv3-k', {}, h('span', {}, t), h('b', {}, v), h('small', {}, s)); }
  function graficoDias(r) {
    var f = faixa(), dias = [], d = f[0]; while (d <= f[1] && dias.length < 400) { dias.push(d); d = soma(d, 1); }
    var max = Math.max.apply(null, dias.map(function (x) { return r.dia[x] || 0; }).concat([1]));
    return h('div.pv3-c', {}, h('h3', {}, 'Faturamento por dia'), h('p', {}, 'Maior dia: ' + X.brl(r.n ? max : 0)),
      h('div.pvd-dias', { role: 'img', 'aria-label': 'Faturamento por dia, de ' + br(f[0]) + ' a ' + br(f[1]) }, dias.map(function (x) { var v = r.dia[x] || 0; return h('i' + (v ? '' : '.z'), { title: br(x) + ': ' + X.brl(v), style: 'height:' + (v ? Math.max(4, v / max * 100) : 2) + '%' }); })),
      h('div.pvd-eixo', {}, h('span', {}, br(f[0]).slice(0, 5)), h('span', {}, br(f[1]).slice(0, 5))));
  }
  function topProdutos(r) {
    var m = r.top.length ? r.top[0].q : 1;
    return h('div.pv3-c', {}, h('h3', {}, 'Mais vendidos'), h('p', {}, 'Os 10 primeiros do período.'),
      r.top.length ? h('div', {}, r.top.map(function (p, i) { return h('div.pvd-top', {}, h('span', {}, String(i + 1)), h('b', { title: p.n }, p.n), h('span', {}, p.q + (p.q === 1 ? ' peça · ' : ' peças · ') + X.brl(p.v)), h('em', { style: 'width:' + p.q / m * 100 + '%' })); }))
        : h('div.pv3-vazio', {}, 'Aparece quando houver venda fechada.'));
  }

  // ── registrar / editar ──
  function nova() { return { data: hoje(), cliente: '', telefone: '', itens: [{ nome: '', qtd: 1, valor: '' }], desconto: '', forma: 'pix', parcelas: 1, status: 'fechada', obs: '' }; }
  function opcoes() {
    var L = []; (D.produtos || []).forEach(function (p) {
      var k = Array.isArray(p.kits) ? p.kits : [];
      if (k.length) k.forEach(function (o) { L.push({ id: p.id, nome: p.nome + ' — ' + o.nome, valor: o.valor }); }); else L.push({ id: p.id, nome: p.nome, valor: p.preco });
    }); return L;
  }
  function form() {
    var ops = opcoes(), f = function (rot, c) { return h('label', {}, h('span', {}, rot), c); };
    var liga = function (k, c) { c.addEventListener('input', function () { ed[k] = c.value; total(); }); return c; };
    var tot = h('b', {}), itBox = h('div', {}), parc;
    function calc() { var s = ed.itens.reduce(function (t, i) { return t + (Number(i.qtd) || 0) * numero(i.valor); }, 0); return s - numero(ed.desconto); }
    function total() { tot.textContent = X.brl(Math.max(0, calc())); if (parc) parc.hidden = ed.forma !== 'cartao'; }
    function linhas() {
      itBox.textContent = '';
      ed.itens.forEach(function (i, n) {
        var fora = i.nome && !ops.some(function (o) { return o.nome === i.nome; });
        var sel = h('select', { 'aria-label': 'Produto' }, h('option', { value: '' }, 'Escolha o produto'), fora ? h('option', { value: 'x', selected: true }, i.nome) : null,
          ops.map(function (o, j) { return h('option', { value: j, selected: o.nome === i.nome }, o.nome); }));
        var q = h('input', { type: 'number', min: 1, step: 1, inputmode: 'numeric', value: i.qtd, 'aria-label': 'Quantidade' }), v = h('input', { type: 'text', inputmode: 'decimal', value: i.valor === '' ? '' : dec(numero(i.valor)), placeholder: 'R$ cada', 'aria-label': 'Valor de cada um' });
        sel.addEventListener('change', function () { var o = ops[sel.value]; if (sel.value === 'x') return; i.nome = o ? o.nome : ''; i.product_id = o ? o.id : null; i.valor = o && o.valor != null ? Number(o.valor) : ''; v.value = i.valor === '' ? '' : dec(i.valor); total(); });
        q.addEventListener('input', function () { i.qtd = q.value; total(); }); v.addEventListener('input', function () { i.valor = v.value; total(); });
        itBox.append(h('div.pvd-it', {}, sel, q, v, h('button.pv3-b', { type: 'button', title: 'Tirar o produto', 'aria-label': 'Tirar o produto', disabled: ed.itens.length === 1, onclick: function () { ed.itens.splice(n, 1); linhas(); total(); } }, '×')));
      });
    }
    var forma = liga('forma', h('select', {}, [['pix', 'Pix'], ['cartao', 'Cartão']].map(function (o) { return h('option', { value: o[0], selected: ed.forma === o[0] }, o[1]); })));
    var ps = []; for (var i = 1; i <= 12; i++) ps.push(h('option', { value: i, selected: Number(ed.parcelas) === i }, i === 1 ? 'À vista' : i + 'x'));
    parc = f('Parcelas', liga('parcelas', h('select', {}, ps)));
    var sit = liga('status', h('select', {}, Object.keys(ST).map(function (k) { return h('option', { value: k, selected: ed.status === k }, ST[k][0]); })));
    var salvar = h('button.pv3-b.p', { type: 'button', onclick: async function () {
      salvar.disabled = true; salvar.textContent = 'Salvando…'; erro = '';
      try {
        await acao('salvar', { id: ed.id || null, data: ed.data, cliente: ed.cliente, telefone: ed.telefone, itens: ed.itens.map(function (i) { return { product_id: i.product_id || null, nome: i.nome, qtd: i.qtd, valor: i.valor === '' ? '' : numero(i.valor).toFixed(2) }; }), desconto: numero(ed.desconto).toFixed(2), cupom: ed.cupom || null, forma: ed.forma, parcelas: ed.parcelas, status: ed.status, obs: ed.obs });
        X.toast(ed.id ? 'Venda salva ✓' : 'Venda registrada ✓'); ed = null; await carrega();
      } catch (e) { erro = String(e.message || e); }
      pinta();
    } }, ed.id ? 'Salvar' : 'Registrar venda');
    linhas(); total();
    return h('div.pv3-c.pvd-np', {}, h('h3', {}, ed.id ? 'Editar venda' : 'Registrar venda'), h('p', {}, 'O preço vem do cadastro e você pode mudar.'),
      h('div.pv3-fm', {}, f('Data', liga('data', h('input', { type: 'date', max: hoje(), value: ed.data }))), f('Cliente', liga('cliente', h('input', { value: ed.cliente, maxlength: 120, placeholder: 'Nome' }))), f('Telefone', liga('telefone', h('input', { type: 'tel', value: ed.telefone || '', placeholder: 'Com DDD (opcional)' })))),
      h('div.pvd-sub', {}, 'Produtos'), itBox, h('button.pv3-b.s', { type: 'button', onclick: function () { ed.itens.push({ nome: '', qtd: 1, valor: '' }); linhas(); } }, '+ Outro produto'),
      h('div.pv3-fm', { style: 'margin-top:14px' }, f('Desconto (R$)', liga('desconto', h('input', { inputmode: 'decimal', value: numero(ed.desconto) ? dec(numero(ed.desconto)) : '', placeholder: '0,00' }))), f('Pagamento', forma), parc, f('Situação', sit), f('Observação', liga('obs', h('input', { value: ed.obs || '', maxlength: 500, placeholder: 'Opcional' })))),
      erro ? h('div.pv3-er', { role: 'alert' }, erro) : null,
      h('div.pv3-fa', {}, h('span.pvd-tot', {}, 'Total ', tot), h('button.pv3-b', { type: 'button', onclick: function () { ed = null; erro = ''; pinta(); } }, 'Cancelar'), salvar));
  }
  // lê a mensagem que a sacola manda no WhatsApp
  function lePedido(t) {
    var v = nova(), sub = 0, tot = 0, ops = opcoes(), m; v.itens = []; v.status = 'aguardando';
    String(t).split(/\r?\n/).forEach(function (l) {
      l = l.replace(/\*/g, '').trim();
      if ((m = l.match(/^(\d+)x (.+) [—–-] R\$\s*([\d.,]+)$/))) { var q = Number(m[1]), nome = m[2].trim(), o = ops.filter(function (x) { return nome === x.nome || nome.indexOf(x.nome + ' — ') === 0; })[0]; v.itens.push({ nome: nome, product_id: o ? o.id : null, qtd: q, valor: Math.round(numero(m[3]) / q * 100) / 100 }); }
      else if ((m = l.match(/^Subtotal:\s*(.+)$/i))) sub = numero(m[1]); else if ((m = l.match(/^Total:\s*(.+)$/i))) tot = numero(m[1]);
      else if ((m = l.match(/^Nome:\s*(.+)$/i))) v.cliente = m[1].trim(); else if ((m = l.match(/^Telefone:\s*(.+)$/i))) v.telefone = m[1].trim();
      else if ((m = l.match(/^Pagamento:\s*(.+)$/i))) v.forma = /cart/i.test(m[1]) ? 'cartao' : 'pix'; else if ((m = l.match(/^Cupom:\s*(\S+)$/i))) v.cupom = m[1].toUpperCase();
    });
    if (sub > tot && tot > 0) v.desconto = Math.round((sub - tot) * 100) / 100;
    return v.itens.length ? v : null;
  }
  function formColar() {
    var ta = h('textarea.pvd-ta', { placeholder: 'Cole aqui a mensagem do pedido que chegou no WhatsApp', 'aria-label': 'Mensagem do pedido' });
    return h('div.pv3-c.pvd-np', {}, h('h3', {}, 'Colar pedido do WhatsApp'), h('p', {}, 'Os pedidos da sacola já entram sozinhos na lista. Use só se faltar algum.'), ta, erro ? h('div.pv3-er', { role: 'alert' }, erro) : null,
      h('div.pv3-fa', {}, h('button.pv3-b', { type: 'button', onclick: function () { colar = false; erro = ''; pinta(); } }, 'Cancelar'), h('button.pv3-b.p', { type: 'button', onclick: function () {
        var v = lePedido(ta.value); if (!v) { erro = 'Não achei produtos nesse texto. Copie a mensagem inteira do pedido.'; pinta(); return; }
        var dig = v.telefone.replace(/\D/g, ''), tt = v.itens.reduce(function (s, i) { return s + i.qtd * i.valor; }, 0) - numero(v.desconto);
        if (dig && D.vendas.some(function (x) { return x.telefone === dig && Math.abs(Number(x.total) - tt) < 0.02 && x.status !== 'cancelada'; })) { erro = 'Esse pedido já está na lista: mesmo telefone e mesmo valor.'; pinta(); return; }
        erro = ''; colar = false; ed = v; pinta();
      } }, 'Preencher a venda')));
  }

  // ── lista ──
  function filtradas() {
    var b = busca.trim().toLowerCase(), bd = b.replace(/\D/g, '');
    return D.vendas.filter(function (v) { return (!fForma || v.forma === fForma) && (!fSt || v.status === fSt) && (!b || v.cliente.toLowerCase().indexOf(b) >= 0 || (bd.length > 2 && (v.telefone || '').indexOf(bd) >= 0) || v.itens.some(function (i) { return i.nome.toLowerCase().indexOf(b) >= 0; })); });
  }
  function linha(v) {
    var w = X.wa(v.telefone), itens = v.itens.map(function (i) { return i.qtd + 'x ' + i.nome; }).join(', ');
    var pag = v.forma === 'pix' ? 'Pix' : 'Cartão' + (v.parcelas > 1 ? ' ' + v.parcelas + 'x' : '');
    var sel = h('select.pvd-sel', { 'aria-label': 'Situação da venda de ' + v.cliente, onchange: async function () { try { await acao('status', { id: v.id, status: sel.value }); X.toast('Situação atualizada ✓'); } catch (e) { X.toast(String(e.message || e)); } recarrega(); } }, Object.keys(ST).map(function (k) { return h('option', { value: k, selected: v.status === k }, ST[k][0]); }));
    var ac = apaga === v.id ? [h('span', { style: 'font-size:12.5px;color:#6b6577' }, 'Apagar a venda?'), h('button.pv3-b.s', { type: 'button', onclick: function () { apaga = null; pinta(); } }, 'Não'), h('button.pv3-b.s.dz', { type: 'button', onclick: async function () { try { await acao('excluir', { id: v.id }); X.toast('Venda apagada'); } catch (e) { X.toast(String(e.message || e)); } apaga = null; recarrega(); } }, 'Apagar')]
      : [sel, w ? h('a.pv3-b.s', { href: w, target: '_blank', rel: 'noopener' }, 'WhatsApp') : null, h('button.pv3-b.s', { type: 'button', onclick: function () { ed = JSON.parse(JSON.stringify(v)); colar = false; erro = ''; pinta(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 'Editar'), h('button.pv3-b.s.dz', { type: 'button', onclick: function () { apaga = v.id; pinta(); } }, 'Apagar')];
    return h('div.pv3-li.pvd-v' + (v.status === 'cancelada' ? '.off' : ''), {},
      h('div.pv3-tx', {}, h('b', {}, v.cliente, ' ', h('span.pv3-tg' + (ST[v.status][1] ? '.' + ST[v.status][1] : ''), {}, ST[v.status][0])), h('small', {}, itens), h('small', {}, [br(v.data), pag, v.telefone ? X.tel(v.telefone) : '', v.cupom ? 'cupom ' + v.cupom : '', v.origem === 'sacola' ? 'veio da sacola' : '', v.obs || ''].filter(Boolean).join(' · '))),
      h('div.pv3-dir', {}, h('b', {}, X.brl(v.total)), Number(v.desconto) ? '− ' + X.brl(v.desconto) : ''), h('div.pvd-ac.pvd-np', {}, ac));
  }
  function csv() {
    // começa com = + - @ → vira texto (o nome do cliente vem da vitrine pública)
    var c = function (x) { x = String(x == null ? '' : x); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
    var L = [['Data', 'Cliente', 'Telefone', 'Produtos', 'Subtotal', 'Desconto', 'Total', 'Cupom', 'Pagamento', 'Parcelas', 'Situação', 'Origem', 'Observação']].concat(filtradas().map(function (v) { return [br(v.data), v.cliente, v.telefone || '', v.itens.map(function (i) { return i.qtd + 'x ' + i.nome; }).join(' | '), dec(v.subtotal), dec(v.desconto), dec(v.total), v.cupom || '', v.forma === 'pix' ? 'Pix' : 'Cartão', v.parcelas, ST[v.status][0], v.origem === 'sacola' ? 'Sacola' : 'Manual', v.obs || '']; }));
    var f = faixa(), a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + L.map(function (l) { return l.map(c).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' })), download: 'vendas-' + X.slug + '-' + f[0] + '-a-' + f[1] + '.csv' });
    document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  function imprime() { var r = document.documentElement; r.classList.add('pvd-print'); var fimP = function () { r.classList.remove('pvd-print'); window.removeEventListener('afterprint', fimP); }; window.addEventListener('afterprint', fimP); window.print(); }

  function pinta() {
    if (!D) return; var r = resumo(), f = faixa(), lista = h('div.pv3-lista', {}), mais = h('div.pvd-np', { style: 'text-align:center;margin-top:10px' });
    function pintaLista() {
      var L = filtradas(); lista.textContent = ''; mais.textContent = '';
      if (!L.length) lista.append(h('div.pv3-vazio', {}, h('b', {}, D.vendas.length ? 'Nada com esse filtro' : 'Nenhuma venda no período'), D.vendas.length ? 'Mude a busca ou os filtros.' : 'Os pedidos enviados pela sacola aparecem aqui sozinhos.'));
      L.slice(0, limite).forEach(function (v) { lista.append(linha(v)); });
      if (L.length > limite) mais.append(h('button.pv3-b', { type: 'button', onclick: function () { limite += 100; pintaLista(); } }, 'Ver mais ' + (L.length - limite)));
    }
    var fil = function (ops, val, muda, rot) { var s = h('select.pvd-sel', { 'aria-label': rot, style: 'height:36px', onchange: function () { muda(s.value); pintaLista(); } }, ops.map(function (o) { return h('option', { value: o[0], selected: o[0] === val }, o[1]); })); return s; };
    var datas = null;
    if (per === 'datas') { var a = h('input', { type: 'date', max: hoje(), value: f[0], 'aria-label': 'De' }), b = h('input', { type: 'date', max: hoje(), value: f[1], 'aria-label': 'Até' }); datas = h('div.pv3-barra.pvd-datas.pvd-np', {}, a, 'até', b, h('button.pv3-b', { type: 'button', onclick: function () { if (!a.value || !b.value || a.value > b.value) { X.toast('Confira as datas'); return; } ini = a.value; fim = b.value; recarrega(); } }, 'Aplicar')); }
    pintaLista(); el.textContent = '';
    [h('div.pv3-topo', {}, h('div', {}, h('h1', {}, 'Vendas'), h('p', {}, 'De ' + br(f[0]) + ' a ' + br(f[1]) + '. Pedidos da sacola entram sozinhos; confirme quando receber.')),
      ed || colar ? null : h('div.pv3-ac.pvd-np', {}, h('button.pv3-b', { type: 'button', onclick: function () { colar = true; erro = ''; pinta(); } }, 'Colar pedido'), h('button.pv3-b.p', { type: 'button', onclick: function () { ed = nova(); erro = ''; pinta(); } }, '+ Registrar venda'))),
    colar ? formColar() : null, ed ? form() : null,
    h('div.pv3-barra.pvd-np', {}, PER.map(function (p) { return h('button.pv3-chip' + (per === p[0] ? '.sel' : ''), { type: 'button', 'aria-pressed': per === p[0] ? 'true' : 'false', onclick: function () { if (p[0] === 'datas') { var g = faixa(); ini = g[0]; fim = g[1]; } per = p[0]; limite = 50; recarrega(); } }, p[1]); })), datas,
    r.esp.length ? h('div.pv3-c', { style: 'background:#fdf3d8;border-color:#f3dfa6' }, h('h3', {}, r.esp.length + (r.esp.length === 1 ? ' pedido aguardando pagamento' : ' pedidos aguardando pagamento')), h('p', { style: 'margin:0' }, X.brl(r.espV) + ' a confirmar. Quando receber, mude para "Venda fechada".')) : null,
    h('div.pv3-gr.pv3-g4.pvd-k6', {}, kpi('Faturamento', X.brl(r.fat), r.n + (r.n === 1 ? ' venda fechada' : ' vendas fechadas')), kpi('Ticket médio', X.brl(r.n ? r.fat / r.n : 0), r.pecas + (r.pecas === 1 ? ' peça' : ' peças')), kpi('Pix', X.brl(r.pix[1]), r.pix[0] + (r.pix[0] === 1 ? ' venda' : ' vendas')), kpi('Cartão', X.brl(r.cartao[1]), r.cartao[0] + (r.cartao[0] === 1 ? ' venda' : ' vendas')),
      kpi('Clientes', String(r.clientes), r.volta + (r.volta === 1 ? ' comprou de novo' : ' compraram de novo')), kpi('Pedidos da sacola', String(r.sac.length), r.sac.length ? r.sacF + (r.sacF === 1 ? ' virou venda' : ' viraram venda') : 'nenhum no período')),
    h('div.pv3-gr.pv3-g2', {}, graficoDias(r), topProdutos(r)),
    h('div.pv3-c', {}, h('div.pv3-barra.pvd-np', {}, h('input', { type: 'search', placeholder: 'Buscar cliente, telefone ou produto', value: busca, oninput: function (e) { busca = e.target.value; pintaLista(); } }),
      fil([['', 'Pix e cartão'], ['pix', 'Só Pix'], ['cartao', 'Só cartão']], fForma, function (v) { fForma = v; }, 'Forma de pagamento'), fil([['', 'Todas as situações']].concat(Object.keys(ST).map(function (k) { return [k, ST[k][0]]; })), fSt, function (v) { fSt = v; }, 'Situação'),
      h('button.pv3-b', { type: 'button', onclick: csv }, 'Baixar planilha'), h('button.pv3-b', { type: 'button', onclick: imprime }, 'Imprimir')), lista, mais)
    ].forEach(function (n) { if (n) el.append(n); });
  }
  window.PLVendas = { abre: async function (alvo, x) { if (!X || X.store !== x.store) { D = null; ed = null; colar = false; apaga = null; } el = alvo; X = x; h = x.h; css(); if (ed && D) return pinta(); await carrega(); pinta(); }, _le: lePedido };
})();
