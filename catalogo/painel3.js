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
    cupons: 'M3 9V6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6zM9 15l6-6M9.5 9.5h.01M14.5 14.5h.01',
    pagamentos: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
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
      A + ' .pv3-fm{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}' + A + ' .pv3-fm label{display:block;min-width:0}' + A + ' .pv3-fm label > span{display:block;font-size:12.5px;font-weight:600;color:#1c1826;margin:0 0 5px}' + A + ' .pv3-fm :is(input,select){width:100%;height:36px;border:1px solid #e7e5e2;border-radius:10px;padding:0 12px;background:#fff;font:inherit;font-size:13.5px;color:#1c1826;box-sizing:border-box}' + A + ' .pv3-fm :is(input,select):focus{outline:2px solid #630ed4;outline-offset:-1px}' + A + ' .pv3-fm small{display:block;color:#8f8999;font-size:12px;margin-top:4px}' + A + ' .pv3-fm .pv3-ck{display:flex;align-items:center;gap:8px;height:36px;font-size:13px;color:#1c1826}' + A + ' .pv3-fm .pv3-ck input{width:16px;height:16px}',
      A + ' .pv3-fm .pv3-fl{min-width:0}' + A + ' .pv3-fm .pv3-fl > span:first-child{display:block;font-size:12.5px;font-weight:600;color:#1c1826;margin:0 0 5px}' + A + ' .pv3-fm .pv3-fl .pv3-ck{display:flex;align-items:center;gap:8px;height:36px}' + A + ' .pv3-fa{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}' + A + ' .pv3-er{color:#b42318;font-size:13px;margin-top:10px}' + A + ' .pv3-cod{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;letter-spacing:.02em}' + A + ' .pv3-b.dz{color:#b42318}' + A + ' .pv3-li.off{opacity:.62}',
      '@media (min-width:701px){' + A + ' .pv3-fm.pv3-f4{grid-template-columns:repeat(4,minmax(0,1fr))}}',
      '@media (max-width:700px){' + A + ' .pv3-fm{grid-template-columns:1fr 1fr}' + A + ' .pv3-li.pv3-cu{flex-wrap:wrap}' + A + ' .pv3-li.pv3-cu .pv3-ac2{width:100%;justify-content:flex-end}}',
      // barra de baixo no celular
      '#pv3-bot{display:none}',
      '@media (max-width:999px){body:has(' + A + '.active) #pv3-bot{display:grid}' + A + '.active{padding-bottom:72px}}',
      '#pv3-bot{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#fff;border-top:1px solid #e7e5e2;grid-template-columns:repeat(5,1fr);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}',
      '#pv3-bot button[hidden]{display:none!important}#pv3-bot button{display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;font:500 11px Inter,system-ui,sans-serif;color:#6b6577;padding:4px 0;cursor:pointer}#pv3-bot button .am-ic{width:22px;height:22px}#pv3-bot button.on{color:#630ed4}',
      // 14/12/2026 (Lucas): cadastro e abas antigas no visual da Vitrine (cartão com borda, roxo, raio 10–14), não no da Shopify;
      // topo escuro e menu andam juntos no computador e o logo da loja fica preso no alto do menu.
      "§ .admin-menu-btn .am-num{background:#630ed4}\n§ .admin-menu-btn.ativo .am-num{background:#ffffff33}\n§ :is(.pg-tit,.cad-titulo){font-size:22px!important;font-weight:700!important;letter-spacing:-.01em!important;color:#1c1826!important}\n§ :is(.pg-sub,.cad-sub){color:#6b6577!important;font-size:13.5px!important}\n§ :is(.cad-sec,.tema-box,.prov-card,.cat-links,.cat-order,.bulk-editor,.lza-form,.lza-lista-box,.admin-filtros-card){border:1px solid #e7e5e2!important;box-shadow:none!important;border-radius:14px!important;padding:18px!important}\n§ :is(.cad .cad-sec-tit,.tema-tit,.prov-tit,.cat-links-tit,.admin-sub){font-size:15px!important;font-weight:600!important;color:#1c1826!important;letter-spacing:0!important}\n§ :is(.cad-ajuda,.tema-sub,.cat-order-sub,.admin-hint){color:#6b6577!important;font-size:13px!important}\n§ :is(input[type=text],input[type=search],input[type=number],input[type=email],input[type=password],input[type=tel],input:not([type]),select,textarea){border:1px solid #d6d3cf!important;border-radius:10px!important;background:#fff!important;color:#1c1826!important}\n§ :is(input,select,textarea):hover{border-color:#b9b3c4!important}\n§ :is(input,select,textarea):focus{outline:2px solid #630ed4!important;outline-offset:-1px!important;border-color:#630ed4!important}\n§ :is(input,textarea)::placeholder{color:#a39dae!important}\n§ .cad :is(.cad-campo,.cad-linha-add) :is(input,select):not([type=checkbox]):not([type=file]){height:40px!important;min-height:40px!important;padding:0 12px!important;font-size:14px!important}\n§ .cad .cad-campo textarea{padding:10px 12px!important;font-size:14px!important}\n§ .cad .cad-campo>span,§ .cad-campo-rot{font-size:13px!important;font-weight:500!important;color:#1c1826!important}\n§ .cad-moeda i{left:12px!important;color:#6b6577!important;font-size:13.5px!important}\n§ .cad .cad-moeda input{padding-left:38px!important}\n§ .btn-primary{background:#630ed4!important;color:#fff!important;border:0!important;border-radius:10px!important;box-shadow:none!important;font-weight:600!important}\n§ .btn-primary:hover{background:#5309b5!important}\n§ .btn-primary:disabled{background:#e7e5e2!important;color:#a39dae!important}\n§ .btn-outline{background:#fff!important;color:#1c1826!important;border:1px solid #e7e5e2!important;border-radius:10px!important;box-shadow:none!important;font-weight:600!important}\n§ .btn-outline:hover{background:#f8f7f6!important;border-color:#d6d3cf!important}\n§ .cad .cad-linha-add .btn-outline{height:40px!important;min-height:40px!important;border-radius:10px!important}\n§ .cad .admin-uploader{border:1.5px dashed #cfc9da!important;border-radius:14px!important;background:#fcfbfe!important;min-height:180px}\n§ .cad .admin-uploader:hover{border-color:#630ed4!important;background:#f8f4fe!important}\n§ .cad .admin-uploader:has(#admin-up-preview:not([hidden])){border:1px solid #e7e5e2!important;background:#fff!important}\n§ .cad #admin-up-empty::before{content:\"\";display:block;width:48px;height:48px;border-radius:14px;background:#f3ecfd url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23630ed4' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 8.5A1.5 1.5 0 0 1 5 7h2.2l1.6-2.2h6.4L16.8 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z'/%3E%3Ccircle cx='12' cy='12.8' r='3.4'/%3E%3C/svg%3E\") center/26px no-repeat;margin-bottom:2px}\n§ .cad .cad-up-bt{height:34px!important;padding:0 14px!important;border-radius:10px!important;background:#630ed4!important;color:#fff!important;box-shadow:none!important;font-weight:600!important}\n§ .cad #admin-up-empty small{color:#6b6577!important}\n§ .cad .admin-up-conta{border-radius:8px!important;background:#1c1826cc!important}\n§ .cad .admin-add-foto{display:inline-flex;align-items:center;height:36px;min-height:36px;padding:0 14px!important;border:1px solid #e7e5e2!important;border-radius:10px!important;box-shadow:none!important;background:#fff!important;color:#1c1826!important;font-weight:600}\n§ .cad .admin-add-foto:hover{background:#f8f7f6!important}\n§ .cad .admin-variacao{border:1px solid #e7e5e2!important;border-radius:12px!important;background:#fff!important;box-shadow:none!important}\n§ .cad .admin-variante-foto{border:1px solid #e7e5e2!important;border-radius:10px!important;overflow:hidden}\n§ .cad :is(.variant-order button,.admin-variante-remover){border:1px solid #e7e5e2!important;border-radius:9px!important;box-shadow:none!important;background:#fff!important;color:#1c1826!important}\n§ .cad .variant-order button:disabled{opacity:.45}\n§ .cad .variant-order button:first-child:disabled{opacity:1;background:#f3ecfd!important;border-color:#f3ecfd!important;color:#630ed4!important;font-weight:600!important}\n§ .cad .cad-mais{display:inline-flex!important;align-items:center;align-self:flex-start;height:34px!important;padding:0 14px!important;border-radius:10px!important;background:#f3ecfd!important;color:#630ed4!important;font-weight:600!important}\n§ .cad .cad-mais:hover{text-decoration:none!important;background:#ebdffc!important}\n§ .admin-cat-chip{height:32px!important;padding:0 12px!important;border-radius:10px!important;border:1px solid #e7e5e2!important;background:#fff!important;color:#1c1826!important;font-size:13px!important;font-weight:500!important}\n§ .admin-cat-chip:hover{border-color:#630ed4!important}\n§ .admin-cat-chip.sel{background:#f3ecfd!important;border-color:#630ed4!important;color:#630ed4!important;font-weight:600!important}\n§ .admin-tam-chip{border:1px solid #e7e5e2!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important}\n§ .admin-tam-lista{display:flex!important;flex-wrap:wrap;gap:8px}\n§ .admin-tam-chip{display:inline-flex!important;align-items:center;gap:6px;height:40px;padding:0 4px 0 12px!important;font-weight:600;color:#1c1826}\n§ .cad .admin-tam-chip input[type=number]{width:58px!important;flex:none!important;height:30px!important;min-height:30px!important;padding:0 6px!important;text-align:center;font-size:13.5px!important}\n§ .admin-tam-chip button{width:28px;height:28px;border:0;background:none;border-radius:8px;color:#6b6577;cursor:pointer}\n§ .admin-tam-chip.zerado{background:#fdeceb!important;border-color:#f6cfcb!important}\n§ .cad .cad-chave input[type=checkbox]{width:40px!important;height:23px!important;background:#cfcbd5!important}\n§ .cad .cad-chave input[type=checkbox]::after{width:17px!important;height:17px!important;top:3px!important;left:3px!important;box-shadow:none!important}\n§ .cad .cad-chave input[type=checkbox]:checked{background:#630ed4!important}\n§ .cad .cad-chave input[type=checkbox]:checked::after{transform:translateX(17px)!important}\n§ .cad .cad-barra{border:1px solid #e7e5e2!important;border-radius:14px!important;box-shadow:0 8px 28px rgba(28,24,38,.10)!important;padding:12px 16px!important}\n§ .cad .cad-barra>button{height:40px!important;min-height:40px!important;border-radius:10px!important}\n§ .cad .cad-barra>#btn-add-product{padding:0 20px!important}\n§ .admin-filtros{border:1px solid #e7e5e2!important;border-bottom:0!important;box-shadow:none!important;border-radius:14px 14px 0 0!important;padding:12px 14px!important}\n§ .admin-filtro-status{gap:6px!important}\n§ .admin-filtro-status button{height:32px!important;padding:0 12px!important;border:1px solid #e7e5e2!important;border-radius:10px!important;background:#fff!important;color:#1c1826!important;font-weight:500!important}\n§ .admin-filtro-status button.on{background:#1c1826!important;border-color:#1c1826!important;color:#fff!important}\n§ .bulk-toolbar{box-shadow:none!important;border:1px solid #e7e5e2!important;border-bottom:0!important;background:#faf9f8!important}\n§ .admin-list{border:1px solid #e7e5e2!important;box-shadow:none!important;border-radius:0 0 14px 14px!important}\n§ .admin-item{padding:12px 14px!important;border-top:1px solid #efedea!important}\n§ .admin-item img{width:46px!important;height:46px!important;border-radius:10px!important;border:1px solid #e7e5e2!important}\n§ .ai-status{border-radius:7px!important;background:#eeecea!important;color:#57525f!important;font-weight:600!important}\n§ .admin-item :is(.ai-edit,.ai-link,.ai-duplicate,.ai-del){border:1px solid #e7e5e2!important;border-radius:10px!important;background:#fff!important}\n§ .admin-item :is(.ai-edit,.ai-link,.ai-duplicate,.ai-del,.ai-order-btn):hover{background:#f8f7f6!important}\n§ .admin-filtro-vazio{box-shadow:none!important;border:1px solid #e7e5e2!important;border-top:0!important;border-radius:0 0 14px 14px}\n§ .estoque-filtro{height:32px!important;border:1px solid #e7e5e2!important;border-radius:10px!important;box-shadow:none!important;background:#fff!important;color:#1c1826!important;font-weight:500!important}\n§ .estoque-filtro.sel{background:#1c1826!important;border-color:#1c1826!important;color:#fff!important}\n§ .admin-aba-vazia{border:1.5px dashed #d8d4cf!important;border-radius:14px!important}\n§ .cad .cad-grid{grid-template-columns:minmax(0,1fr)}\n§ .cad .cad-dupla{grid-template-columns:repeat(2,minmax(0,1fr))!important}\n§ .cad :is(.cad-campo,.cad-dupla,.cad-moeda) :is(input,select,textarea){min-width:0;width:100%}\n§ .cad .cad-linha-add>input{min-width:0}\n@media (min-width:900px){§ .cad .cad-grid{grid-template-columns:minmax(0,2fr) minmax(260px,1fr)!important}}\n@media (min-width:1000px){#app:has(§.active){overflow-x:clip}§ .cad-side,§ .cad .cad-fotos,§ .admin-fotos-col{position:static!important}§ > .back{position:sticky!important;top:10px!important;display:block;width:max-content;margin:0 0 -36px 12px!important;z-index:33}§ .admin-top{position:sticky!important;top:0;z-index:31}§ .admin-menu{top:56px!important;height:calc(100dvh - 56px)!important;overscroll-behavior:contain}§ .pv3-loja{position:sticky;top:-10px;z-index:2;background:#fff;margin:-10px -10px 2px;padding:14px 18px 10px!important;border-bottom:1px solid #f0eeeb}}".replace(/§/g, A),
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
  function pinta(nome, nodes) { var a = aba(nome); if (!a) return; a.textContent = ''; a.append.apply(a, [].concat(nodes).filter(function (x) { return x != null && x !== false; })); }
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
      cfSemPagamento() ? h('div.pv3-c', { style: 'background:#fdf3d8;border-color:#f3dfa6' }, h('h3', {}, 'Seus clientes não têm como pagar'), h('p', {}, 'A venda online está ligada, mas nenhuma forma de pagamento foi configurada.'), h('button.pv3-b.p', { type: 'button', onclick: function () { vai('pagamentos'); } }, 'Configurar pagamentos')) : null,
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

  // ───── Cupons (tabela pl_cat_cupons; regra e contagem de usos no banco) ─────
  var CU = null, cuEdit = null, cuErro = '', cuApaga = null;
  async function rpcSb(fn, body) {
    var tk = await ctx.token();
    var r = await fetch(ctx.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: ctx.anon, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var j = await r.json().catch(function () { return null; });
    if (!r.ok) throw new Error((j && j.message) || ('HTTP ' + r.status)); return j;
  }
  async function cuCarrega() { CU = await rpcSb('pl_cat_cupons_painel', { p_store: ctx.store }); CU._t = Date.now(); return CU; }
  async function cuAcao(acao, p) { return rpcSb('pl_loja_acao', { p_store: ctx.store, p_acao: acao, p: p }); }
  function cuDia(iso, fim) { if (!iso) return ''; var d = new Date(new Date(iso).getTime() - (fim ? 1 : 0)); return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); }
  function cuBr(dia) { return dia ? dia.split('-').reverse().join('/') : ''; }
  function cuDesc(c) { return c.tipo === 'percentual' ? Number(c.valor).toLocaleString('pt-BR') + '% de desconto' : c.tipo === 'valor' ? brl(c.valor) + ' de desconto' : 'Frete grátis'; }
  function cuSituacao(c) {
    var agora = Date.now();
    if (!c.ativo) return ['Pausado', ''];
    if (c.fim && new Date(c.fim).getTime() <= agora) return ['Expirado', 'am'];
    if (c.inicio && new Date(c.inicio).getTime() > agora) return ['Agendado', 'ro'];
    if (c.limite_usos && c.usos >= c.limite_usos) return ['Esgotado', 'am'];
    return ['Ativo', 'ok'];
  }
  function cuPinta() { if (abaAtual === 'cupons') pinta('cupons', telaCupons()); }
  function cuForm() {
    var c = cuEdit, nv = !c.id;
    var f = function (rot, el, dica) { return h('label', {}, h('span', {}, rot), el, dica ? h('small', {}, dica) : null); };
    var cod = h('input', { value: c.codigo || '', maxlength: 30, placeholder: 'Ex.: BEMVINDA10', autocapitalize: 'characters', autocomplete: 'off', style: 'text-transform:uppercase' });
    var tipo = h('select', {}, [['percentual', 'Porcentagem (%)'], ['valor', 'Valor fixo (R$)'], ['frete_gratis', 'Frete grátis']].map(function (o) { return h('option', { value: o[0], selected: (c.tipo || 'percentual') === o[0] }, o[1]); }));
    var val = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: c.tipo === 'frete_gratis' ? '' : (c.valor != null ? c.valor : '') });
    var vLab = f('Desconto', val);
    var min = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: Number(c.minimo) ? c.minimo : '', placeholder: 'Sem mínimo' });
    var lim = h('input', { type: 'number', min: 1, step: '1', inputmode: 'numeric', value: c.limite_usos || '', placeholder: 'Sem limite' });
    var ini = h('input', { type: 'date', value: cuDia(c.inicio) }), fim = h('input', { type: 'date', value: cuDia(c.fim, true) });
    var uni = h('input', { type: 'checkbox', checked: !!c.unico });
    function tipoMuda() { var t = tipo.value; vLab.hidden = t === 'frete_gratis'; vLab.querySelector('span').textContent = t === 'valor' ? 'Desconto (R$)' : 'Desconto (%)'; }
    tipo.addEventListener('change', tipoMuda); tipoMuda();
    var salvar = h('button.pv3-b.p', { type: 'button' }, nv ? 'Criar cupom' : 'Salvar');
    salvar.addEventListener('click', async function () {
      cuErro = ''; salvar.disabled = true; salvar.textContent = 'Salvando…';
      try {
        await cuAcao('cupom', { id: c.id || null, codigo: cod.value, tipo: tipo.value, valor: val.value, minimo: min.value, limite_usos: lim.value, inicio: ini.value, fim: fim.value, unico: uni.checked, ativo: nv ? true : c.ativo });
        cuEdit = null; await cuCarrega(); ctx.toast(nv ? 'Cupom criado ✓' : 'Cupom salvo ✓');
      } catch (e) { cuErro = String(e.message || e); cuEdit = Object.assign({}, c, { codigo: cod.value, tipo: tipo.value, valor: val.value, minimo: min.value, limite_usos: lim.value, unico: uni.checked }); }
      cuPinta();
    });
    return h('div.pv3-c', {}, h('h3', {}, nv ? 'Novo cupom' : 'Editar cupom ' + c.codigo), h('p', {}, 'O desconto é calculado na hora do pedido e nunca passa do valor dos produtos.'),
      h('div.pv3-fm', {}, f('Código', cod, 'Letras e números, sem espaço'), f('Tipo', tipo), vLab, f('Compra mínima (R$)', min), f('Limite de usos', lim, 'Total de pedidos com este cupom'),
        h('label', {}, h('span', {}, 'Uso'), h('span.pv3-ck', {}, uni, '1 vez por cliente (telefone)')), f('Começa em', ini, 'Vazio = já vale'), f('Termina em', fim, 'Vale até o fim do dia')),
      cuErro ? h('div.pv3-er', { role: 'alert' }, cuErro) : null,
      h('div.pv3-fa', {}, h('button.pv3-b', { type: 'button', onclick: function () { cuEdit = null; cuErro = ''; cuPinta(); } }, 'Cancelar'), salvar));
  }
  function cuLinha(c) {
    var st = cuSituacao(c);
    var usos = c.usos + (c.limite_usos ? ' de ' + c.limite_usos : '') + (c.usos === 1 ? ' uso' : ' usos');
    var regras = [cuDesc(c), Number(c.minimo) ? 'acima de ' + brl(c.minimo) : '', c.unico ? '1 por cliente' : '', c.inicio ? 'de ' + cuBr(cuDia(c.inicio)) : '', c.fim ? 'até ' + cuBr(cuDia(c.fim, true)) : ''].filter(Boolean).join(' · ');
    var acoes;
    if (cuApaga === c.id) {
      acoes = [h('span', { style: 'font-size:12.5px;color:#6b6577' }, 'Excluir o cupom?'), h('button.pv3-b.s', { type: 'button', onclick: function () { cuApaga = null; cuPinta(); } }, 'Não'),
        h('button.pv3-b.s.dz', { type: 'button', onclick: async function () { try { await cuAcao('cupom_excluir', { id: c.id }); cuApaga = null; await cuCarrega(); ctx.toast('Cupom excluído'); } catch (e) { ctx.toast(String(e.message || e)); } cuPinta(); } }, 'Excluir')];
    } else {
      acoes = [h('button.pv3-b.s', { type: 'button', title: 'Copiar código', onclick: function () { try { navigator.clipboard.writeText(c.codigo); ctx.toast('Código copiado ✓'); } catch (e) { ctx.toast(c.codigo); } } }, 'Copiar'),
        h('button.pv3-b.s', { type: 'button', onclick: async function () { try { await cuAcao('cupom_ativo', { id: c.id, valor: !c.ativo }); await cuCarrega(); ctx.toast(c.ativo ? 'Cupom pausado' : 'Cupom ativado ✓'); } catch (e) { ctx.toast(String(e.message || e)); } cuPinta(); } }, c.ativo ? 'Pausar' : 'Ativar'),
        h('button.pv3-b.s', { type: 'button', onclick: function () { cuEdit = Object.assign({}, c); cuErro = ''; cuPinta(); try { aba('cupons').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 'Editar'),
        h('button.pv3-b.s.dz', { type: 'button', onclick: function () { cuApaga = c.id; cuPinta(); } }, 'Excluir')];
    }
    return h('div.pv3-li.pv3-cu' + (st[0] === 'Ativo' ? '' : '.off'), {},
      h('div.pv3-tx', {}, h('b', {}, h('span.pv3-cod', {}, c.codigo), ' ', h('span.pv3-tg' + (st[1] ? '.' + st[1] : ''), {}, st[0])), h('small', {}, regras)),
      h('div.pv3-dir', {}, h('b', {}, usos), Number(c.vendas) ? brl(c.vendas) + ' em pedidos' : ''),
      h('div.pv3-ac2', { style: 'display:flex;gap:6px;align-items:center;flex:none' }, acoes));
  }
  function telaCupons() {
    var L = (CU && CU.cupons) || [];
    var topo = h('div.pv3-topo', {}, h('div', {}, h('h1', {}, 'Cupons'), h('p', {}, 'Códigos de desconto que o cliente digita no carrinho.')),
      CU && CU.liberado && !cuEdit ? h('div.pv3-ac', {}, h('button.pv3-b.p', { type: 'button', onclick: function () { cuEdit = { tipo: 'percentual', ativo: true }; cuErro = ''; cuPinta(); } }, '+ Novo cupom')) : null);
    if (CU && !CU.liberado) return [topo, h('div.pv3-c', {}, h('div.pv3-vazio', {}, h('b', {}, 'Cupons chegam junto com a venda online'), 'Quando a venda pelo catálogo for liberada para a sua loja, você cria os cupons aqui.'))];
    return [topo, cuEdit ? cuForm() : null,
      h('div.pv3-c', {}, L.length ? h('div.pv3-lista', {}, L.map(cuLinha)) : h('div.pv3-vazio', {}, h('b', {}, 'Nenhum cupom ainda'), 'Crie um cupom e divulgue o código no Instagram ou no WhatsApp.'))].filter(Boolean);
  }
  // ───── Pagamentos e entrega (pl_loja_config.publico; grava só pela rpc pl_loja_acao 'config'/'chave') ─────
  var CF = null, cfErro = '', cfMsg = {}, cfLink = '', rgEdit = null, rgApaga = null, rgErro = '';
  var WH = 'https://n8n.segredosdodrop.com/webhook/pl-loja';
  async function cfCarrega() { CF = await rpcSb('pl_loja_cfg_painel', { p_store: ctx.store }); CF._t = Date.now(); menuVenda(); return CF; }
  function cfPinta() { if (abaAtual === 'pagamentos') pinta('pagamentos', telaPagamentos()); }
  function cfFormas(c) { c = c || {}; return { online: !!(c.ip_on && c.ip_tag), pix: !!(c.pix_on && c.pix_chave), dinheiro: !!(c.dinheiro && c.retirada), combinar: !!c.combinar }; }
  function cfSemPagamento() { if (!CF || !CF.liberado || !CF.ativo) return false; var f = cfFormas(CF.config); return !(f.online || f.pix || f.dinheiro || f.combinar); }
  async function srvLoja(body) {
    var tk = await ctx.token();
    var r = await fetch(WH, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ slug: ctx.slug }, body)) });
    var j = await r.json().catch(function () { return null; });
    if (!r.ok || !j || j.erro) throw new Error((j && j.erro) || 'Não deu certo agora. Tente de novo.'); return j;
  }
  var RG_TIPO = { cidade: 'Uma cidade', estado: 'Um estado', cep: 'Faixa de CEP', brasil: 'Todo o Brasil' };
  function rgOnde(r) { return r.tipo === 'cep' ? 'CEP ' + String(r.de || '').replace(/(\d{5})(\d{3})/, '$1-$2') + ' a ' + String(r.ate || '').replace(/(\d{5})(\d{3})/, '$1-$2') : r.tipo === 'brasil' ? 'Todo o Brasil' : (r.onde || ''); }
  async function rgSalva(p) { rgErro = ''; try { await cuAcao('frete_regra', p); await cfCarrega(); return true; } catch (e) { rgErro = String(e.message || e); return false; } }
  function rgForm() {
    var r = rgEdit || {};
    var nome = h('input', { value: r.nome || '', maxlength: 40, placeholder: 'Ex.: Motoboy' });
    var tipo = h('select', {}, Object.keys(RG_TIPO).map(function (k) { return h('option', { value: k, selected: (r.tipo || 'cidade') === k }, RG_TIPO[k]); }));
    var onde = h('input', { value: r.onde || '', maxlength: 64 });
    var de = h('input', { value: r.de || '', maxlength: 9, inputmode: 'numeric', placeholder: '00000-000' }), ate = h('input', { value: r.ate || '', maxlength: 9, inputmode: 'numeric', placeholder: '00000-000' });
    var valor = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: r.valor != null ? r.valor : '', placeholder: '0,00' });
    var prazo = h('input', { value: r.prazo || '', maxlength: 40, placeholder: 'Ex.: no mesmo dia' });
    var gr = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: r.gratis_acima || '', placeholder: 'Opcional' });
    var lOnde = f2('Onde', onde), lDe = f2('CEP de', de), lAte = f2('CEP até', ate);
    function ajusta() { var t = tipo.value; lOnde.style.display = (t === 'cidade' || t === 'estado') ? '' : 'none'; lDe.style.display = lAte.style.display = t === 'cep' ? '' : 'none'; onde.placeholder = t === 'estado' ? 'SP' : 'Campinas/SP'; }
    tipo.addEventListener('change', ajusta); ajusta();
    var ok = h('button.pv3-b.p', { type: 'button' }, r.id ? 'Salvar entrega' : 'Adicionar entrega');
    ok.addEventListener('click', async function () { ok.disabled = true; ok.textContent = 'Salvando…';
      var p = { nome: nome.value, tipo: tipo.value, onde: onde.value, de: de.value, ate: ate.value, valor: valor.value, prazo: prazo.value, gratis_acima: gr.value, ativo: r.ativo !== false };
      if (r.id) p.id = r.id;
      if (await rgSalva(p)) { rgEdit = null; ctx.toast('Entrega salva ✓'); } else { rgEdit = Object.assign({}, r, p); }
      cfPinta(); });
    return h('div', { style: 'border:1px solid #e7e5e2;border-radius:12px;padding:12px;margin:0 0 12px' },
      h('div.pv3-fm', {}, f2('Nome', nome), f2('Vale para', tipo), lOnde, lDe, lAte, f2('Valor (R$)', valor), f2('Prazo', prazo), f2('Grátis acima de (R$)', gr)),
      rgErro ? h('div.pv3-er', { role: 'alert' }, rgErro) : null,
      h('div.pv3-fa', {}, h('button.pv3-b', { type: 'button', onclick: function () { rgEdit = null; rgErro = ''; cfPinta(); } }, 'Cancelar'), ok));
  }
  function f2(rot, el) { return h('label', {}, h('span', {}, rot), el); }
  function rgLinha(r) {
    var acoes = rgApaga === r.id ? [h('span', { style: 'font-size:12.5px;color:#6b6577' }, 'Excluir?'), h('button.pv3-b.s', { type: 'button', onclick: function () { rgApaga = null; cfPinta(); } }, 'Não'),
        h('button.pv3-b.s.dz', { type: 'button', onclick: async function () { if (await rgSalva({ id: r.id, excluir: true })) ctx.toast('Entrega excluída'); else ctx.toast(rgErro); rgApaga = null; cfPinta(); } }, 'Excluir')]
      : [h('button.pv3-b.s', { type: 'button', onclick: async function () { var p = Object.assign({}, r, { ativo: r.ativo === false }); delete p.created_at; if (!(await rgSalva(p))) ctx.toast(rgErro); cfPinta(); } }, r.ativo === false ? 'Ligar' : 'Pausar'),
         h('button.pv3-b.s', { type: 'button', onclick: function () { rgEdit = Object.assign({}, r); rgErro = ''; cfPinta(); } }, 'Editar'),
         h('button.pv3-b.s.dz', { type: 'button', onclick: function () { rgApaga = r.id; cfPinta(); } }, 'Excluir')];
    return h('div.pv3-li.pv3-cu' + (r.ativo === false ? '.off' : ''), {},
      h('div.pv3-tx', {}, h('b', {}, r.nome || 'Entrega da loja'), h('small', {}, [rgOnde(r), r.prazo, Number(r.gratis_acima) ? 'grátis acima de ' + brl(r.gratis_acima) : ''].filter(Boolean).join(' · '))),
      h('div.pv3-dir', {}, h('b', {}, Number(r.valor) ? brl(r.valor) : 'Grátis'), r.ativo === false ? 'pausada' : ''),
      h('div.pv3-ac2', { style: 'display:flex;gap:6px;align-items:center' }, acoes));
  }
  function rgCard() {
    var L = (CF && CF.regras) || [];
    return h('div.pv3-c', {}, h('div', { style: 'display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap' },
        h('div', {}, h('h3', {}, 'Entrega própria'), h('p', {}, 'Motoboy, entrega na cidade ou frete fixo. Aparece para o cliente junto com os Correios.')),
        rgEdit ? null : h('button.pv3-b.s', { type: 'button', onclick: function () { rgEdit = { tipo: 'cidade' }; rgErro = ''; cfPinta(); } }, '+ Nova entrega')),
      rgEdit ? rgForm() : null,
      L.length ? h('div.pv3-lista', {}, L.map(rgLinha)) : (rgEdit ? null : h('div.pv3-vazio', {}, h('b', {}, 'Nenhuma entrega própria'), 'Só retirada e Correios aparecem para o cliente.')));
  }
  function telaPagamentos() {
    var topo = h('div.pv3-topo', {}, h('div', {}, h('h1', {}, 'Pagamentos e entrega'), h('p', {}, 'Como o cliente paga e recebe o que compra pelo catálogo.')));
    if (CF && !CF.liberado) return [topo, h('div.pv3-c', {}, h('div.pv3-vazio', {}, h('b', {}, 'Chega junto com a venda online'), 'Quando a venda pelo catálogo for liberada para a sua loja, você configura aqui como receber.'))];
    var c = (CF && CF.config) || {};
    var f = function (rot, el, dica) { return h('label', {}, h('span', {}, rot), el, dica ? h('small', {}, dica) : null); };
    var ck = function (marcado, tit, txt) { var i = h('input', { type: 'checkbox', checked: !!marcado }); return { el: i, lab: h('label', {}, h('span', {}, tit), h('span.pv3-ck', {}, i, txt)) }; };
    var ipOn = ck(c.ip_on, 'Pagamento online', 'Aceitar cartão e Pix pela InfinitePay');
    var ipTag = h('input', { value: c.ip_tag || '', maxlength: 41, placeholder: 'ex.: minhaloja', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
    var pixOn = ck(c.pix_on, 'Pix', 'Aceitar Pix na minha chave');
    var pixCh = h('input', { value: c.pix_chave || '', maxlength: 77, placeholder: 'CPF, CNPJ, e-mail, celular ou aleatória', autocomplete: 'off' });
    var pixNm = h('input', { value: c.pix_nome || '', maxlength: 25, placeholder: 'Como aparece no banco' });
    var pixCi = h('input', { value: c.pix_cidade || '', maxlength: 15, placeholder: 'Ex.: SAO PAULO' });
    var din = ck(c.dinheiro, 'Dinheiro', 'Dinheiro na retirada'), comb = ck(c.combinar, 'Combinar', 'Combinar com a loja pelo WhatsApp');
    var ret = ck(c.retirada, 'Retirada', 'Cliente pode retirar na loja');
    var retEnd = h('input', { value: c.retirada_end || '', maxlength: 200, placeholder: 'Endereço e horário da retirada' });
    var frOn = ck(c.frete_on, 'Correios', 'Calcular frete dos Correios (SuperFrete)');
    var cep = h('input', { value: c.cep || '', maxlength: 9, inputmode: 'numeric', placeholder: '00000-000' });
    var diasX = h('input', { type: 'number', min: 0, max: 30, step: 1, inputmode: 'numeric', value: c.dias_extra != null ? c.dias_extra : '', placeholder: '0' });
    var sfTok = h('input', { type: 'password', value: '', autocomplete: 'new-password', placeholder: CF && CF.tem_superfrete ? 'Token salvo ✓ (digite só para trocar)' : 'Cole o token da SuperFrete' });
    var acres = h('input', { type: 'number', min: 0, max: 500, step: '0.01', inputmode: 'decimal', value: Number(c.acrescimo) ? c.acrescimo : '', placeholder: 'R$ 0,00' });
    var R = c.remetente || {}, rem = {};
    [['nome', 50, 'Nome da loja ou seu nome completo'], ['rua', 50, 'Rua ou avenida'], ['numero', 10, 'Nº'], ['complemento', 20, 'Sala, loja (opcional)'], ['bairro', 60, 'Bairro'], ['cidade', 60, 'Cidade'], ['uf', 2, 'SP']].forEach(function (x) {
      rem[x[0]] = h('input', { value: R[x[0]] || '', maxlength: x[1], placeholder: x[2], autocomplete: 'off' }); });
    rem.uf.style.textTransform = 'uppercase';
    var minimo = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: Number(c.minimo) ? c.minimo : '', placeholder: 'Sem mínimo' });
    var cpf = ck(c.cpf, 'CPF', 'Pedir o CPF do cliente'), grupo = ck(c.avisar_grupo !== false, 'Avisos', 'Avisar no grupo do WhatsApp a cada pedido');
    function dados() {
      return { ip_on: ipOn.el.checked, ip_tag: ipTag.value, pix_on: pixOn.el.checked, pix_chave: pixCh.value, pix_nome: pixNm.value, pix_cidade: pixCi.value,
        dinheiro: din.el.checked, combinar: comb.el.checked, retirada: ret.el.checked, retirada_end: retEnd.value, frete_on: frOn.el.checked, cep: cep.value,
        dias_extra: diasX.value === '' ? 0 : Number(diasX.value), acrescimo: acres.value, minimo: minimo.value, cpf: cpf.el.checked, avisar_grupo: grupo.el.checked,
        remetente: Object.keys(rem).reduce(function (o, k) { o[k] = rem[k].value; return o; }, {}) };
    }
    function rascunho() { CF = Object.assign({}, CF, { config: Object.assign({}, c, dados()) }); }
    async function salva() {
      var d = dados();
      if (d.dinheiro && !d.retirada) throw new Error('Dinheiro só vale na retirada: ligue "Cliente pode retirar na loja" ou desmarque o dinheiro.');
      if (d.frete_on && !(CF && CF.tem_superfrete) && !sfTok.value.trim()) throw new Error('Para calcular o frete, cole o token da SuperFrete.');
      await cuAcao('config', d);
      if (sfTok.value.trim()) await cuAcao('chave', { nome: 'superfrete', valor: sfTok.value.trim() });
      await cfCarrega();
    }
    var salvar = h('button.pv3-b.p', { type: 'button' }, 'Salvar');
    salvar.addEventListener('click', async function () {
      cfErro = ''; cfMsg = {}; salvar.disabled = true; salvar.textContent = 'Salvando…';
      try { await salva(); ctx.toast('Configuração salva ✓'); } catch (e) { rascunho(); cfErro = String(e.message || e); }
      cfPinta();
    });
    var tIp = h('button.pv3-b', { type: 'button' }, 'Testar');
    tIp.addEventListener('click', async function () {
      cfErro = ''; cfMsg = {}; cfLink = ''; tIp.disabled = true; tIp.textContent = 'Testando…';
      try { await salva(); var j = await srvLoja({ acao: 'testar_pagamento' }); cfLink = j.link || ''; cfMsg.ip = ['ok', 'A InfinitePay aceitou a sua InfiniteTag. Abra o link e veja se aparece o nome da sua conta (não precisa pagar).']; }
      catch (e) { rascunho(); var em = String(e.message || e); if (/not.enabled|not_enabled|not found|404/i.test(em)) em = 'A InfinitePay não aceitou essa tag: confira se o @ está certo e se "Habilitar checkout integrado" está ligado no app.'; cfMsg.ip = ['er', em]; }
      cfPinta();
    });
    var tFr = h('button.pv3-b', { type: 'button' }, 'Testar frete');
    tFr.addEventListener('click', async function () {
      cfErro = ''; cfMsg = {}; tFr.disabled = true; tFr.textContent = 'Testando…';
      try { await salva(); var j = await srvLoja({ acao: 'testar_frete', cep: '01310100' });
        var op = (j.opcoes || []).slice(0, 3).map(function (o) { return (o.nome || 'Opção') + ' ' + brl(o.valor); }).join(' · ');
        cfMsg.fr = ['ok', op ? 'Frete de teste para São Paulo: ' + op : 'A SuperFrete respondeu, mas sem opções para esse CEP.']; }
      catch (e) { rascunho(); cfMsg.fr = ['er', String(e.message || e)]; }
      cfPinta();
    });
    var msg = function (m) { return m ? h('div', { role: m[0] === 'er' ? 'alert' : 'status', style: 'margin-top:10px;font-size:13px;color:' + (m[0] === 'er' ? '#b42318' : '#12813f') }, m[1]) : null; };
    var fm = h('div.pv3-fm');
    var aviso = cfSemPagamento() ? h('div.pv3-c', { style: 'background:#fdf3d8;border-color:#f3dfa6' }, h('h3', {}, 'Nenhuma forma de pagamento ligada'), h('p', { style: 'margin:0' }, 'A venda online está ligada, mas o cliente não tem como pagar. Ligue pelo menos uma forma abaixo.')) : null;
    var desl = CF && !CF.ativo ? h('div.pv3-c', {}, h('p', { style: 'margin:0;color:#6b6577;font-size:13px' }, 'A venda online está desligada. Você pode deixar tudo pronto aqui e ligar depois em Pedidos.'), h('div', { style: 'margin-top:8px' }, h('button.pv3-b.s', { type: 'button', onclick: function () { vai('pedidos'); } }, 'Ir para Pedidos'))) : null;
    return [topo, aviso, desl,
      h('div.pv3-c', {}, h('h3', {}, 'Pagamento online · InfinitePay'), h('p', {}, 'O cliente paga com cartão ou Pix e o pedido vira "pago" sozinho. O dinheiro cai direto na sua conta InfinitePay.'),
        h('div.pv3-fm', {}, ipOn.lab, f('Sua InfiniteTag', ipTag, 'É o seu @ no app da InfinitePay, sem o $'),
          h('div.pv3-fl', {}, h('span', {}, 'Conferir'), h('span.pv3-ck', {}, tIp, cfLink ? h('a.pv3-b.s', { href: cfLink, target: '_blank', rel: 'noopener' }, 'Abrir link de R$ 1') : null))),
        h('p', { style: 'margin:10px 0 0;color:#6b6577;font-size:12.5px' }, 'No app da InfinitePay, ative "Habilitar checkout integrado". Sem isso o link de pagamento não abre.'),
        msg(cfMsg.ip)),
      h('div.pv3-c', {}, h('h3', {}, 'Pix direto para a loja'), h('p', {}, 'O cliente recebe o código Pix da sua chave e você confirma o pagamento em Pedidos.'),
        h('div.pv3-fm.pv3-f4', {}, pixOn.lab, f('Chave Pix', pixCh), f('Nome do recebedor', pixNm, 'Até 25 letras'), f('Cidade', pixCi, 'Até 15 letras'))),
      h('div.pv3-c', {}, h('h3', {}, 'Outras formas'), h('p', {}, 'Para quem prefere acertar com você.'),
        h('div.pv3-fm', {}, din.lab, comb.lab)),
      h('div.pv3-c', {}, h('h3', {}, 'Entrega'), h('p', {}, 'Retirada na loja e frete dos Correios calculado pelo CEP do cliente.'),
        h('div.pv3-fm', {}, ret.lab, f('Endereço e horário', retEnd)),
        h('div.pv3-fm', { style: 'margin-top:12px' }, frOn.lab, f('CEP de onde sai o pedido', cep), f('Dias a mais no prazo', diasX, 'Tempo para separar o pedido'),
          f('Token da SuperFrete', sfTok, 'Fica guardado só no servidor'), f('Acréscimo no frete (R$)', acres, 'Somado a cada opção dos Correios'), h('div.pv3-fl', {}, h('span', {}, 'Conferir'), h('span.pv3-ck', {}, tFr))),
        msg(cfMsg.fr)),
      h('div.pv3-c', {}, h('h3', {}, 'Endereço da loja'), h('p', {}, 'Sai como remetente na etiqueta dos Correios. O CEP é o "CEP de onde sai o pedido", logo acima.'),
        c.frete_on && !(R.rua && R.cidade) ? h('div', { role: 'alert', style: 'margin:0 0 10px;font-size:13px;color:#b42318' }, 'Sem rua e cidade não dá para gerar a etiqueta dos pedidos.') : null,
        h('div.pv3-fm', {}, f('Remetente', rem.nome), f('Rua', rem.rua), f('Número', rem.numero), f('Complemento', rem.complemento), f('Bairro', rem.bairro), f('Cidade', rem.cidade), f('UF', rem.uf))),
      rgCard(),
      h('div.pv3-c', {}, h('h3', {}, 'Pedido'), h('p', {}, 'Regras do carrinho.'),
        h('div.pv3-fm', {}, f('Pedido mínimo (R$)', minimo), cpf.lab, grupo.lab)),
      cfErro ? h('div.pv3-er', { role: 'alert', style: 'margin:0 0 10px' }, cfErro) : null,
      h('div.pv3-fa', { style: 'margin:0 0 20px' }, salvar)].filter(Boolean);
  }
  var TELAS = { inicio: telaInicio, provas: telaProvas, clientes: telaClientes, cupons: telaCupons, pagamentos: telaPagamentos };
  var abaAtual = '';
  async function abre(nome, forca) {
    if (!ligado || !TELAS[nome]) return;
    esperando(nome); abaAtual = nome;
    try { if (nome === 'cupons') { if (!CU || forca) await cuCarrega(); } else if (nome === 'pagamentos') { if (!CF || forca) await cfCarrega(); } else { if (nome === 'inicio') { try { await cfCarrega(); } catch (e) {} } await carrega(forca); } if (abaAtual === nome) pinta(nome, TELAS[nome]()); } catch (e) { erro(nome, e); }
    marcaBot(nome);
  }

  // ───── monta o esqueleto (uma vez) ─────
  var GRUPOS = [
    ['Minha vitrine', ['inicio', 'produtos', 'cadastrar', 'estoque', 'categorias', 'aparencia', 'links']],
    ['Vendas e clientes', ['pedidos', 'pagamentos', 'cupons', 'clientes', 'provas']],
    ['Gestão', ['lentes', 'bloqueios']],
    ['Conta', ['plano', 'conta']]
  ];
  var NOMES = { inicio: 'Início', provas: 'Provas', clientes: 'Clientes', cupons: 'Cupons', pagamentos: 'Pagamentos e entrega' };
  function monta() {
    var scr = document.getElementById('screen-admin'), menu = document.getElementById('admin-menu'), box = scr && scr.querySelector('.admin-box');
    if (!scr || !menu || !box) return false;
    scr.classList.add('pv3');
    if (menu.dataset.pv3) return true; menu.dataset.pv3 = '1';
    // abas novas
    ['inicio', 'provas', 'clientes', 'cupons', 'pagamentos'].forEach(function (n) {
      if (!aba(n)) { var d = h('div.admin-aba', { 'data-aba': n, role: 'tabpanel', hidden: true }); box.appendChild(d); }
      if (!menu.querySelector('.admin-menu-btn[data-aba="' + n + '"]')) {
        var b = h('button.admin-menu-btn', { type: 'button', 'data-aba': n, role: 'tab', hidden: n === 'cupons' || n === 'pagamentos' }, ic(n), NOMES[n]);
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
  // Cupons e Pagamentos só aparecem para loja com venda online liberada (pl_loja_config.liberado)
  function menuVenda() {
    var lib = !!(CF && CF.liberado);
    ['cupons', 'pagamentos'].forEach(function (n) { var b = document.querySelector('#screen-admin .admin-menu-btn[data-aba="' + n + '"]'); if (b) b.hidden = !lib; });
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
    // chamado pelo app.js quando o dono abre o painel. Padrão para todas; tema.painel_v3=false desliga na loja.
    liga: function (c) {
      if (!c || !c.painel3) return false;
      var novo = !ctx || ctx.store !== c.store; ctx = c; if (novo) { D = null; CU = null; cuEdit = null; CF = null; cfLink = ''; cfMsg = {}; }
      css(); if (!monta()) return false;
      var primeira = !ligado; ligado = true;
      menuVenda(); var lojaAgora = c.store;
      cfCarrega().then(function () { if (ctx.store === lojaAgora) menuVenda(); }).catch(function () {});
      if (primeira) vai('inicio');
      return true;
    },
    // chamado pelo mostraAba do app.js a cada troca de aba
    abre: function (nome) { if (!ligado) return; marcaBot(nome); abaAtual = nome; if (TELAS[nome]) abre(nome, nome === 'cupons' ? !!(CU && Date.now() - CU._t > 60000) : nome === 'pagamentos' ? !!(CF && Date.now() - CF._t > 60000) : !!(D && Date.now() - D._t > 60000)); },
    ativo: function () { return ligado; }
  };
})();
