/* Domínio próprio da loja (22/12/2026). Aba Links do painel: mostra o domínio conectado e deixa o lojista conectar o dele.
   Leitura: rpc pl_catalog_dominio. Gravar e verificar: webhook pl-catalog-dominio (só o dono logado).
   Só textContent/createElement: nada digitado vira HTML. */
(function () {
  'use strict';
  var WH = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-dominio', IP = '72.61.128.136';
  var ctx = null, R = null, ocupado = false, msg = '', msgErro = false, trocando = false, timer = null;
  function h(t, a) {
    var p = t.split('.'), e = document.createElement(p[0]); if (p.length > 1) e.className = p.slice(1).join(' ');
    Object.keys(a || {}).forEach(function (k) { var v = a[k]; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v != null && v !== false) e.setAttribute(k, v); });
    [].slice.call(arguments, 2).forEach(function (c) { if (c != null && c !== false) e.append(c); }); return e;
  }
  function ativo() { return R && R.status === 'ativo' ? R.dominio : ''; }
  // Troca só o endereço do link que o lojista copia. A navegação da vitrine continua no endereço aberto.
  function publico(url) { var d = ativo(); return d ? String(url).replace(/^https?:\/\/[^/]+/, 'https://' + d) : url; }
  function limpa(v) { return String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); }
  function valido(d) { return d.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d); }
  // "loja.com.br" e "loja.com" são o endereço principal; "catalogo.loja.com.br" é um endereço dentro dele.
  function parteNome(d) {
    var p = d.split('.'), n = /\.(com|net|org|art|eco|ind|inf|blog|store|shop|app|dev|log|tv|emp|esp|etc|far|med|odo|vet|wiki|flog|vlog)\.br$/.test(d) ? 3 : 2;
    return p.slice(0, Math.max(0, p.length - n)).join('.');
  }
  function copia(t) { try { navigator.clipboard.writeText(t).then(function () { ctx.toast('Copiado ✓'); }, function () { ctx.toast('Copie: ' + t); }); } catch (e) { ctx.toast('Copie: ' + t); } }
  function avisa() { pinta(); try { document.dispatchEvent(new CustomEvent('pl-dominio')); } catch (e) {} }

  async function carrega() {
    try {
      var r = await fetch(ctx.url + '/rest/v1/rpc/pl_catalog_dominio', { method: 'POST', headers: { apikey: ctx.anon, Authorization: 'Bearer ' + await ctx.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: ctx.slug }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      R = (await r.json()) || {};
    } catch (e) { R = R || { erro: true }; }
    avisa(); acompanha();
  }
  async function acao(nome, extra, silencioso) {
    if (ocupado) return; ocupado = true; if (!silencioso) { msg = ''; msgErro = false; pinta(); }
    try {
      await ctx.token();
      var r = await fetch(WH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ store_slug: ctx.slug, acao: nome }, extra || {})) });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j) throw new Error('Não deu para falar com o servidor. Tente de novo em instantes.');
      if (!j.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.');
      R = j.dominio_atual || {}; trocando = false; msg = j.aviso || ''; msgErro = !!j.pendente;
    } catch (e) { if (!silencioso) { msg = e.message; msgErro = true; } }
    ocupado = false; avisa(); acompanha();
  }
  // Enquanto o certificado é criado, confere sozinho a cada 20 s (só com a aba Links aberta).
  function acompanha() {
    clearTimeout(timer); if (!R || R.status !== 'conectando') return;
    timer = setTimeout(function () { var a = document.querySelector('#screen-admin .admin-aba[data-aba="links"]'); if (a && !a.hidden && a.offsetParent) acao('verificar', null, true); else acompanha(); }, 20000);
  }
  function linhaDns(nome, dica) {
    function campo(rot, val, copiar) { return h('div.dom-campo', {}, h('small', {}, rot), h('div', {}, h('b', {}, val), copiar ? h('button.dom-cop', { type: 'button', 'aria-label': 'Copiar ' + val, onclick: function () { copia(val); } }, 'Copiar') : null)); }
    return h('div.dom-dns', {}, campo('Tipo', 'A'), campo('Nome', nome, nome !== '@'), campo('Dados', IP, true), dica ? h('p', {}, dica) : null);
  }
  function aviso() { return msg ? h('p.dom-msg' + (msgErro ? '.erro' : ''), { role: 'status' }, msg) : null; }
  function pinta() {
    var box = document.getElementById('dominio-card'); if (!box || !ctx) return;
    var digitado = box.querySelector('input'); digitado = digitado ? digitado.value : '';
    box.textContent = ''; box.hidden = false;
    var tit = h('h3.cat-links-tit', {}, 'Seu domínio próprio');
    if (!R || R.erro) { box.append(tit, h('p.cat-order-sub', {}, R ? 'Não deu para carregar agora. Atualize a página.' : 'Carregando…')); return; }
    var d = R.dominio, sub = d ? parteNome(d) : '';
    if (!d || trocando) {
      var inp = h('input.prov-input.dom-in', { type: 'text', inputmode: 'url', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', maxlength: '253', placeholder: 'sualoja.com.br', 'aria-label': 'Seu domínio' }); inp.value = digitado;
      var vai = function (ev) { ev.preventDefault(); var v = limpa(inp.value); if (!valido(v)) { msg = 'Digite um domínio válido, como sualoja.com.br'; msgErro = true; pinta(); return; } inp.value = v; acao('salvar', { dominio: v }); };
      box.append(tit, h('p.cat-order-sub', {}, 'Tem um domínio, como sualoja.com.br? Conecte aqui e seu catálogo abre nele.'),
        h('form.dom-form', { onsubmit: vai }, inp, h('button.btn-primary', { type: 'submit', disabled: ocupado }, ocupado ? 'Salvando…' : 'Conectar domínio')));
      var a0 = aviso(); if (a0) box.append(a0);
      box.append(h('p.dom-nota', {}, 'Se esse domínio já abre outro site, ele vai passar a abrir o seu catálogo.'));
      return;
    }
    if (R.status === 'ativo') {
      box.append(tit, h('div.dom-ok', {}, h('span.dom-tag', {}, 'Conectado'), h('b', {}, d)));
      if (!sub && !R.www) box.append(h('p.cat-order-sub.dom-www', {}, 'Para abrir também com www, crie este registro no DNS do seu domínio:'), linhaDns('www', 'No Registro.br, escreva www.' + d + ' no nome.'),
        h('div.dom-acoes', {}, h('button.btn-outline', { type: 'button', disabled: ocupado, onclick: function () { acao('verificar'); } }, ocupado ? 'Verificando…' : 'Verificar www')));
      var a1 = aviso(); if (a1) box.append(a1);
      return;
    }
    if (R.status === 'conectando') { box.append(tit, h('div.dom-ok', {}, h('span.dom-tag.esp', {}, 'Finalizando'), h('b', {}, d)), h('p.cat-order-sub', {}, 'O DNS está certo. Estamos ativando o endereço com segurança (https). Costuma levar poucos minutos e esta tela atualiza sozinha.')); return; }
    box.append(tit, h('div.dom-ok', {}, h('span.dom-tag.esp', {}, 'Falta o DNS'), h('b', {}, d)),
      h('p.cat-order-sub', {}, 'Entre no site onde você comprou o domínio (Registro.br, GoDaddy, Hostinger…), abra a parte de DNS e crie ' + (sub ? 'este registro:' : 'estes dois registros:')),
      linhaDns(sub || '@', sub ? 'No Registro.br, escreva ' + d + ' no nome.' : 'No Registro.br, deixe o nome em branco.'));
    if (!sub) box.append(linhaDns('www', 'No Registro.br, escreva www.' + d + ' no nome.'));
    box.append(h('p.dom-nota', {}, 'Se já existir outro registro do tipo A ou AAAA com o mesmo nome, apague o antigo. Não mexa nos registros MX: são os do seu e-mail.'));
    var a2 = aviso(); if (a2) box.append(a2);
    box.append(h('div.dom-acoes', {}, h('button.btn-primary', { type: 'button', disabled: ocupado, onclick: function () { acao('verificar'); } }, ocupado ? 'Verificando…' : 'Já criei, verificar'),
      h('button.btn-outline', { type: 'button', disabled: ocupado, onclick: function () { trocando = true; msg = ''; pinta(); } }, 'Usar outro domínio')));
  }
  window.PLDominio = { liga: function (c) { ctx = c; pinta(); carrega(); }, ativo: ativo, publico: publico, _t: { limpa: limpa, valido: valido, parteNome: parteNome } };
})();
