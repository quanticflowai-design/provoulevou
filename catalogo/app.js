/* ══════════════ Provou Catálogo — protótipo (fluxo fake, self-contained) ══════════════ */
(function () {
  'use strict';

  // ─────────── Catálogo seed (lojista demo: Acessórios Style) ───────────
  // NÃO existe catálogo padrão. Havia um SEED de 6 produtos de banco de
  // imagens aqui, e ele aparecia por instantes em TODA loja antes do fetch
  // voltar — o cliente da Saint Pierre via o catálogo de outra pessoa.
  // Enquanto o servidor não responde, a tela mostra esqueleto.
  // Nome neutro: o padrão nunca pode ser o de uma loja real, senão a marca dela
  // aparece no catálogo das outras enquanto a loja certa não carrega.
  const STORE = { name: 'Catálogo' };
  // v2: o v1 ficou envenenado. A versão antiga do app tinha um catálogo de
  // demonstração e o `save()` gravava ELE no localStorage — então quem abriu o
  // catálogo antes da correção tem 6 produtos de outra loja guardados no
  // navegador, e continua vendo o flash mesmo com o código novo. Trocar a chave
  // abandona esses caches de uma vez; o v1 é apagado logo abaixo.
  const KEY = 'pc_catalog_v2';
  try {
    Object.keys(localStorage)
      .filter(k => k.indexOf('pc_catalog_v1') === 0)
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {}

  // ─────────── Backend (Supabase + n8n) ───────────
  // Leitura: direto no Supabase com a chave ANON (pública, só lê).
  // Escrita: SEMPRE via webhook n8n — o service_role fica no servidor, nunca aqui.
  const SB_URL = 'https://quantic-supabase.k5jwra.easypanel.host';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.pCFnSnrlSUM2EwXi9gxAegpoC-9U0Mjx3iAtROR-E20';
  const WH_ADD_PRODUCT = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-product';
  const WH_DEL_PRODUCT = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-product-delete';
  const WH_EDIT_PRODUCT = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-product-update';
  const WH_ADD_IMAGE = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-product-image';
  const WH_LOGO = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-logo';
  const WH_THEME = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-theme';
  // 23/11/2026 segurança: os webhooks que editam o catálogo só aceitam o dono logado —
  // toda chamada a eles leva o token da sessão do painel.
  (function () {
    const _f = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (/\/webhook\/pl-catalog-(?!capi)/.test(url)) {
          let tok = '';
          try { tok = (JSON.parse(localStorage.getItem('pc_sess_v1') || 'null') || {}).token || ''; } catch (e) {}
          if (tok) {
            init = Object.assign({}, init || {});
            const h = new Headers(init.headers || {});
            if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + tok);
            init.headers = h;
          }
        }
      } catch (e) {}
      return _f(input, init);
    };
  })();
  const MAX_FOTOS_PRODUTO = 5;   // teto: além disso o cadastro fica lento e o ganho some
  // slug da loja: ?loja=<slug> na URL (cada lojista tem o seu link)
  // Alias por unidade: ?loja=alkatraz abre a Magrini já travada na Alkatraz —
  // link limpo, sem "oticasprimemagrini" nem &u=. Os links antigos
  // (?loja=oticasprimemagrini&u=alkatraz) continuam valendo.
  const UNIDADE_ALIAS = {
    alkatraz:          { loja: 'oticasprimemagrini', rotulo: 'Alkatraz' },
    magrini:           { loja: 'oticasprimemagrini', rotulo: 'Magrini' },
    'outlet-araras':   { loja: 'oticasprimemagrini', rotulo: 'Outlet Araras' },
    'outlet-cordeiro': { loja: 'oticasprimemagrini', rotulo: 'Outlet Cordeiro' },
    // Links pessoais (sem rotulo = catálogo inteiro, todas as unidades)
    'magrini-antonio': { loja: 'oticasprimemagrini', rotulo: null },
    'magrini-luciana': { loja: 'oticasprimemagrini', rotulo: null },
    'magrini-isaias':  { loja: 'oticasprimemagrini', rotulo: null },
    charmeprime:       { loja: 'charmeprime', rotulo: 'Charme Prime' },
    orbita:            { loja: 'charmeprime', rotulo: 'Órbita' },
    // 17/11 (Lucas): o nome certo é Rufians. O slug interno segue oticasrufins (rota do gerador);
    // o link novo ?loja=oticasrufians abre a mesma loja e o antigo continua valendo.
    oticasrufians:     { loja: 'oticasrufins', rotulo: null },
    // 27/11 (Lucas): Óticas Original — um link por unidade, cada um com os produtos daquela loja
    'oticas-original':              { loja: 'oticasoriginal', rotulo: 'Centro — Ramira Cabral' },
    'oticas-original-villa-branca': { loja: 'oticasoriginal', rotulo: 'Villa Branca' },
    'original-barao':               { loja: 'oticasoriginal', rotulo: 'Centro — Barão de Jacareí' }
  };
  // Lojas com botão "Comprar" direto na vitrine e na página do produto (sem provar).
  const LOJAS_COMPRA_DIRETA = new Set(['prevedelloacessorios', 'oticascentrovisual']);
  // 01/12/2026 (Lucas): nessas lojas o link da unidade só escolhe o WhatsApp de compra;
  // a vitrine mostra as armações de TODAS as unidades (Alkatraz reclamou que só via uma marca).
  const LOJAS_UNIDADE_SEM_FILTRO = new Set(['oticasprimemagrini']);
  const _lojaParam = (new URLSearchParams(location.search).get('loja') || 'lojateste').trim();
  const _alias = UNIDADE_ALIAS[_lojaParam.toLowerCase()];
  const STORE_SLUG = _alias ? _alias.loja : _lojaParam;
  const UNIDADE_FIXA_ALIAS = _alias ? _alias.rotulo : null;
  // Gancho de CSS por loja: o app é um só, então ajuste que vale pra UMA loja
  // (e não pro tema claro/escuro inteiro) precisa de um seletor pra se prender.
  document.documentElement.classList.add('loja-' + STORE_SLUG.replace(/[^a-z0-9-]/gi, ''));
  const MAX_UPLOAD_PX = 1024;   // suficiente para a prova e muito mais leve no 4G
  const JPEG_QUALITY = 0.80;
  // Cada cliente (WhatsApp) tem N provas por dia neste catálogo. O catálogo não
  // tinha limite nenhum: o mesmo número provava o catálogo inteiro e cada prova
  // custa geração pro lojista.
  // Loja que pediu limite diferente do padrão entra aqui. (O ideal é coluna na
  // loja, pra mudar sem deploy — hoje é DDL, que só passa pelo SQL Editor.)
  const LIMITE_POR_LOJA = { ruby: 1, precisionprime: 5, rever: 5 };
  // Vale enquanto o servidor nao responde. Quem manda e a franquia da loja no
  // banco: assim da pra mudar o limite sem deploy, e o navegador nao decide
  // quantas provas ele mesmo pode fazer.
  let MAX_PROVAS_DIA = LIMITE_POR_LOJA[STORE_SLUG] || 3;
  // "suas 1 provas de hoje" fica errado; com limite 1 o texto muda junto
  function provasTxt() {
    if (!isFinite(MAX_PROVAS_DIA)) return 'suas provas de hoje';
    return MAX_PROVAS_DIA === 1 ? 'sua prova de hoje'
                                : 'suas ' + MAX_PROVAS_DIA + ' provas de hoje';
  }
  const PROVAS_KEY = 'pc_provas_v1';

  // ─────────── Estado ───────────
  let storeRow = null;      // linha de pl_catalog_stores
  let carregou = false;     // o servidor já respondeu ao menos uma vez?
  let catalog = load();
  let current = null;       // produto selecionado
  let fotoSel = 0;          // foto escolhida na galeria — a prova sai DELA (cores diferentes por foto, caso For Eyes)
  // A foto que o cliente está vendo/escolheu — resultado, checkout e prova usam ela.
  function fotoAtual() {
    if (!current) return '';
    const fotos = (current.imgs && current.imgs.length ? current.imgs : [current.img]).filter(Boolean);
    return fotos[Math.min(Math.max(0, fotoSel), fotos.length - 1)] || current.img || '';
  }
  function variacaoAtual() {
    if (!current || !current.imageMeta || !current.imageMeta.length) return '';
    const item = current.imageMeta[Math.min(Math.max(0, fotoSel), current.imageMeta.length - 1)];
    return (item && item.variantName) || '';
  }
  function nomeProdutoAtual() {
    const nome = (current && current.name) || 'produto';
    const variacao = variacaoAtual();
    return variacao ? nome + ' — ' + variacao : nome;
  }
  let userPhoto = '';       // dataURL da foto do cliente
  let payMethod = 'pix';
  let pixTimer = null;

  // ─────────── Helpers ───────────
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  // 23/11/2026: produto pode não ter preço — sem valor, mostra vazio (nunca 'R$ NaN' / 'R$ 0,00')
  const brl = n => (n === null || n === undefined || n === '' || !Number.isFinite(Number(n))) ? '' : 'R$ ' + Number(n).toFixed(2).replace('.', ',');
  const numeroPositivo = v => Number.isFinite(Number(v)) && Number(v) > 0;
  const precoProduto = p => numeroPositivo(p && p.price) ? Number(p.price) : (numeroPositivo(p && p.originalPrice) ? Number(p.originalPrice) : NaN);
  const temOferta = p => !!(p && numeroPositivo(p.price) && numeroPositivo(p.originalPrice) && Number(p.originalPrice) > Number(p.price));
  const precoAtualTxt = p => (temOferta(p) ? 'POR: ' : '') + brl(precoProduto(p));
  const precoOriginalTxt = p => temOferta(p) ? 'DE ' + brl(p.originalPrice) : '';

  function valorParcela(p, parcelas) {
    const n = Math.max(1, Number(parcelas) || 1);
    const juros = Math.max(0, Number(p && p.installmentInterestRate) || 0);
    const preco = precoProduto(p);
    if (n === 1 || !juros) return preco / n;
    return preco * (1 + (juros / 100) * n) / n;
  }
  const espera = ms => new Promise(resolve => setTimeout(resolve, ms));

  function novoRequestId() {
    if (self.crypto && typeof self.crypto.randomUUID === 'function') return self.crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2);
  }

  // No 4G o servidor pode concluir a gravação e a resposta se perder no caminho.
  // O mesmo request_id acompanha a repetição, então o backend devolve o registro
  // existente em vez de criar um produto ou uma foto duplicados.
  async function postJsonComRetry(url, body, tentativas, limiteMs) {
    let ultimoErro;
    for (let tentativa = 1; tentativa <= (tentativas || 2); tentativa++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), limiteMs || 18000);
        let r, data;
        try {
          r = await fetch(url, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body), signal: controller.signal
          });
          data = await r.json();
        } finally {
          clearTimeout(timer);
        }
        if (r.ok && data && data.ok) return data;
        const e = new Error('HTTP ' + r.status);
        e.retryable = r.status === 408 || r.status === 429 || r.status >= 500;
        throw e;
      } catch (e) {
        ultimoErro = e;
        if (tentativa >= (tentativas || 2) || e.retryable === false) break;
        await espera(1200 * tentativa);
      }
    }
    throw ultimoErro || new Error('Falha no envio');
  }

  // Cache local só para a primeira pintura da tela (evita catálogo em branco
  // enquanto o fetch não volta). A fonte da verdade é o Supabase.
  function load() {
    try { const v = JSON.parse(localStorage.getItem(cacheKey())); if (Array.isArray(v) && v.length) return v; } catch (e) {}
    return [];
  }
  function cacheKey() { return KEY + ':' + STORE_SLUG; }
  // guarda só a lista da loja aberta: quem visita muitos catálogos (nosso time) enchia o navegador
  function save() {
    try { Object.keys(localStorage).filter(k => k.indexOf('pc_catalog_v2:') === 0 && k !== cacheKey()).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { localStorage.setItem(cacheKey(), JSON.stringify(catalog)); } catch (e) {}
  }

  // ─────────── Carga do backend ───────────
  async function sbGet(path) {
    let erro;
    // 4 tentativas: o gateway do Supabase dá 504 intermitente sob carga. Com só
    // 2, a vitrine desistia e ficava no cache velho do aparelho — produto novo
    // "não aparecia" (Charme Prime, 23/09).
    const TENTATIVAS = 4;
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const r = await fetch(SB_URL + '/rest/v1/' + path, {
          headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON },
          signal: controller.signal
        });
        if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { retryable: r.status >= 500 || r.status === 429 });
        return await r.json();
      } catch (e) {
        erro = e;
        if (tentativa === TENTATIVAS || e.retryable === false) break;
        await espera(800 * tentativa);
      } finally { clearTimeout(timer); }
    }
    throw erro || new Error('Falha ao carregar');
  }

  // ── Pixel da Meta por loja (05/10/2026) ──
  // Só liga na loja com pl_catalog_stores.meta_pixel_id. Cada evento vai pelo pixel do
  // navegador E pelo servidor (API de Conversões, webhook pl-catalog-capi) com o MESMO
  // event_id — a Meta junta os dois. O token da loja fica só no servidor.
  const WH_CAPI = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-capi';
  let _pixelOn = false, _telPixel = '';
  function pixelInit(id) {
    id = String(id || '').replace(/\D/g, '');
    if (!id || _pixelOn) return;
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    try { window.fbq('init', id); } catch (e) { return; }
    _pixelOn = true;
    pixelEvento('PageView');
  }
  function _pxCookie(n) { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  // Eventos que só contam 1x por cliente por dia (05/10/2026, pedido do Lucas: a Rever via
  // 5 InitiateCheckout de uma pessoa só). "Cliente" = este navegador; vale pro pixel E pra CAPI.
  const PX_1X_DIA = { InitiateCheckout: 1 };
  const _pxMem = {};
  function _pxJaHoje(nome) {
    const hoje = new Date().toLocaleDateString('sv-SE');   // AAAA-MM-DD no fuso do cliente
    const k = 'pl_px1d_' + STORE_SLUG + '_' + nome;
    let ultimo = _pxMem[k];
    try { ultimo = localStorage.getItem(k) || ultimo; } catch (e) {}
    if (ultimo === hoje) return true;
    _pxMem[k] = hoje;
    try { localStorage.setItem(k, hoje); } catch (e) {}
    return false;
  }
  // loja que vende no próprio catálogo: sacola, pagamento e compra chegam por aqui
  const GTM_DO_PIXEL = { AddToCart: 'add_to_cart', AddPaymentInfo: 'add_payment_info', Purchase: 'purchase' };
  function pixelEvento(nome, dados) {
    if (GTM_DO_PIXEL[nome]) gtmEvento(GTM_DO_PIXEL[nome], { ecommerce: { currency: 'BRL', value: Number(dados && dados.value) || 0, items: [].concat((dados && dados.content_ids) || []).map(i => ({ item_id: String(i) })) } });
    if (!_pixelOn) return;
    if (PX_1X_DIA[nome] && _pxJaHoje(nome)) return;
    const eid = nome + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { window.fbq('track', nome, dados || {}, { eventID: eid }); } catch (e) {}
    try {
      const fbclid = new URLSearchParams(location.search).get('fbclid');
      const body = JSON.stringify({
        slug: STORE_SLUG, event_name: nome, event_id: eid, event_source_url: location.href,
        phone: _telPixel, fbp: _pxCookie('_fbp'), fbc: _pxCookie('_fbc') || (fbclid ? 'fb.1.' + Date.now() + '.' + fbclid : ''),
        user_agent: navigator.userAgent, custom_data: dados || {}
      });
      if (navigator.sendBeacon) navigator.sendBeacon(WH_CAPI, new Blob([body], { type: 'text/plain' }));
      else fetch(WH_CAPI, { method: 'POST', body, keepalive: true }).catch(() => {});
    } catch (e) {}
  }
  function _pxProduto(p) {
    if (!p) return {};
    const v = Number(precoProduto(p)) || 0;
    return Object.assign({ content_name: p.name || '', content_ids: [String(p.id || '')], content_type: 'product' }, v > 0 ? { value: v, currency: 'BRL' } : {});
  }

  // ── Google Tag Manager por loja (23/12/2026) ──
  // Só liga na loja com pl_catalog_stores.gtm_id, e nunca no painel do lojista (#admin).
  let _gtmOn = false;
  function gtmInit(id) {
    id = String(id || '').trim().toUpperCase();
    if (_gtmOn || !/^GTM-[A-Z0-9]{4,12}$/.test(id) || /admin/i.test(location.hash)) return;
    _gtmOn = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const sc = document.createElement('script');
    sc.async = true; sc.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.appendChild(sc);
  }
  // 23/12/2026 (Lucas): tudo que o cliente faz no catálogo vira evento no dataLayer, para a loja usar no GTM.
  // Nomes do GA4 quando existem (view_item_list, search, view_item, begin_checkout...); os do provador são nossos.
  // NUNCA vai telefone, foto, receita nem texto digitado que pareça contato.
  function gtmEvento(nome, dados) {
    if (!_gtmOn) return;
    try { window.dataLayer.push({ ecommerce: null }); window.dataLayer.push(Object.assign({ event: nome, loja: STORE_SLUG }, dados || {})); } catch (e) {}
  }
  function gtmProduto(p) {
    if (!p) return {};
    const v = Number(precoProduto(p)) || 0;
    let variante = '';
    try { if (p === current) variante = [String(nomeProdutoAtual() || '').replace(p.name, '').replace(/^[\s—-]+/, ''), tamanhoSel].filter(Boolean).join(' / '); } catch (e) {}
    const item = { item_id: String(p.id || ''), item_name: p.name || '', item_category: (p.cats || [p.cat]).filter(Boolean)[0] || '', quantity: 1 };
    if (variante) item.item_variant = variante;
    if (v > 0) item.price = v;
    return { produto_nome: item.item_name, produto_id: item.item_id, ecommerce: Object.assign({ items: [item] }, v > 0 ? { currency: 'BRL', value: v } : {}) };
  }
  let _gtmCat = null, _gtmBuscaT = null, _gtmBusca = '';
  function gtmLista() {
    if (!_gtmOn || !catalog.length || _gtmCat === catFiltro) return;
    _gtmCat = catFiltro;
    gtmEvento('view_item_list', { categoria: catFiltro || 'Todas', ecommerce: { item_list_name: catFiltro || 'Todas' } });
  }
  document.addEventListener('input', e => {
    const t = e.target;
    if (!_gtmOn || !t || t.type !== 'search') return;
    clearTimeout(_gtmBuscaT);
    _gtmBuscaT = setTimeout(() => {
      const termo = String(t.value || '').trim().toLowerCase().slice(0, 60);
      if (termo.length < 2 || termo === _gtmBusca || /@|\d{8,}/.test(termo.replace(/[\s().-]/g, ''))) return;
      _gtmBusca = termo; gtmEvento('search', { search_term: termo });
    }, 1200);
  }, true);
  document.addEventListener('click', e => {
    if (!_gtmOn || !e.target || !e.target.closest) return;
    const fl = e.target.closest('[data-cat^="__"], [data-c^="__"]');   // Novidades, Em alta, Promoções: filtro interno da vitrine App
    if (fl) {
      const c = fl.getAttribute('data-cat') || fl.getAttribute('data-c'), nome = { __novos: 'Novidades', __alta: 'Em alta', __promo: 'Promoções' }[c] || c.replace(/^__(sec:)?/, '');
      if (_gtmCat !== c) { _gtmCat = c; gtmEvento('view_item_list', { categoria: nome, ecommerce: { item_list_name: nome } }); }
    }
    const a = e.target.closest('a[href*="wa.me"]');
    if (!a) return;
    const noProduto = current && new URLSearchParams(location.search).get('p');
    gtmEvento('clique_whatsapp', Object.assign({ origem: noProduto ? 'produto' : 'catalogo' }, noProduto ? gtmProduto(current) : {}));
  }, true);
  // O GTM só conta conversão em clique de LINK (gatilho "wa.me"); window.open passa em branco.
  function abreZap(url) {
    if (!_gtmOn) { window.open(url, '_blank'); return; }
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  }

  async function loadStore() {
    // store_api_key entra no select: e ela que autentica a loja nos geradores.
    // Fica exposta no browser, igual a api_key dos widgets das outras lojas — o
    // gerador so aceita se o Origin bater com o domain registrado.
    const rows = await sbGet('pl_catalog_stores?slug=eq.' + encodeURIComponent(STORE_SLUG) +
      '&is_active=eq.true&select=id,slug,display_name,logo_url,whatsapp,bio,primary_color,tema,is_active,store_api_key,categorias_ordem,meta_pixel_id,gtm_id,fluxo_lentes,lentes&limit=1');
    storeRow = (rows && rows[0]) || null;
    // 30/11/2026: lentes cadastradas na aba Lentes (só lojas com fluxo_lentes) valem no lugar da grade fixa do lentes.js
    try { if (storeRow && storeRow.fluxo_lentes && Array.isArray(storeRow.lentes) && window.PLLentes) window.PLLentes.registra(STORE_SLUG, storeRow.lentes); } catch (e) {}
    try { const mb = document.getElementById('admin-menu-lentes'); if (mb) mb.hidden = !(storeRow && storeRow.fluxo_lentes); } catch (e) {}
    if (!storeRow) {
      document.title = 'Catálogo indisponível';
      document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center;font-family:Inter,system-ui,sans-serif;background:#f7f7f8;color:#17171b"><section><h1 style="margin:0 0 10px;font-size:28px">Catálogo indisponível</h1><p style="margin:0;color:#666">Este catálogo não está disponível no momento.</p></section></main>';
      return null;
    }
    if (storeRow) {
      STORE.name = storeRow.display_name || STORE.name;
      // 27/10/2026 (Lucas): a aba do navegador mostra o nome e o logo da loja, não "Provou Catálogo"
      document.title = STORE.name;
      if (storeRow.logo_url) {
        let ic = document.querySelector('link[rel="icon"]');
        if (!ic) { ic = document.createElement('link'); ic.rel = 'icon'; document.head.appendChild(ic); }
        ic.href = storeRow.logo_url;
        let ap = document.querySelector('link[rel="apple-touch-icon"]');
        if (!ap) { ap = document.createElement('link'); ap.rel = 'apple-touch-icon'; document.head.appendChild(ap); }
        ap.href = storeRow.logo_url;
      }
      pixelInit(storeRow.meta_pixel_id);
      gtmInit(storeRow.gtm_id);
      aplicaTema(storeRow.primary_color);
      // O logo nasce escondido e sem src (ver index.html): só entra em cena o da
      // loja de verdade. Sem logo cadastrado, mostra o nome em texto — melhor que
      // um placeholder genérico ou a marca de outra loja.
      const lg = $('#brand-logo');
      const nomeTxt = $('#brand-name');
      if (lg) {
        if (storeRow.logo_url) {
          lg.alt = STORE.name;
          lg.onerror = function () { lg.onerror = null; lg.hidden = true; if (nomeTxt) nomeTxt.hidden = false; };
          lg.onload = function () { lg.hidden = false; if (nomeTxt) nomeTxt.hidden = true; };
          lg.src = storeRow.logo_url;
        } else {
          lg.hidden = true;
          if (nomeTxt) nomeTxt.hidden = false;
        }
      }
      if (nomeTxt) nomeTxt.textContent = STORE.name;
      configuraBotoesCompra();
      if (window.PLLoja && !window.__plLojaIni) { window.__plLojaIni = 1;
        window.PLLoja.inicia({ slug: STORE_SLUG, anon: SB_ANON, toast: toast, pixel: pixelEvento }).then(ok => { if (!ok) return; configuraBotoesCompra(); renderCatalog(); poeQuantidade();
          const conf = () => window.PLLoja.confere(id => { const p = catalog.find(x => String(x.id) === String(id)); return p ? { preco: Number(precoProduto(p)), max: p.estoque > 0 ? Number(p.estoque) : 0 } : null; });
          Promise.resolve(cargaInicial).then(conf, () => {}); }); }
    }
    return storeRow;
  }

  // Luminância percebida (0 = preto, 255 = branco).
  function luminancia(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  }

  // A cor da loja também escolhe o TEMA. Loja que define uma cor bem escura
  // (Saint Pierre = #0B0B0B) quer identidade preta: fundo preto, texto branco e
  // botões brancos — usar aquele preto como cor de botão deixaria tudo invisível.
  // Lojas com DUAS cores de marca. `primary_color` guarda uma só e define o
  // tema; quem tem cor de destaque (a Vyre é marinho + dourado) precisa dizer
  // qual é, senão o tema escuro pinta tudo de branco e o dourado some.
  // Fica aqui porque pl_catalog_stores não tem coluna de acento — quando tiver,
  // isto vira leitura do banco.
  const ACENTOS = {
    // MV Ótica: dourado e BRANCO — o fundo padrão do app é lilás, então ele
    // também entra aqui. O dourado do botão é mais fechado que o do logo pra
    // o texto branco em cima dele continuar legível (contraste 4,8 : 1).
    // Diamond Óculos: preto e dourado. Logo em fundo preto chapado, como o da
    // Stilus e o da CatGlass — fundo preto puro pra a arte encaixar na página.
    // No botão o texto é o próprio preto: 13:1 e o dourado da marca preservado.
    diamond: { bg: '#000000', card: '#101010', line: 'rgba(242,205,124,.30)',
               brand: '#F2CD7C', dark: '#D9B265', soft: 'rgba(242,205,124,.15)', on: '#0A0A0A' },
    // Óticas Carone: magenta e preto sobre branco. O magenta do logo (#E40677)
    // fica em 4,57 com texto branco — passa raspando, então fechei um pouco.
    carone: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F6E1EC',
              brand: '#D1056D', dark: '#A80457', soft: 'rgba(209,5,109,.10)', on: '#ffffff' },
    // Óculos Sunrise: manuscrito preto com a armacao rosa, sobre transparente.
    // O rosa do logo (#D875A3) da so 3,0:1 com texto branco — fechado ate 5,0
    // pro botao ser legivel; ao lado do logo a diferenca nao aparece.
    sunrise: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F2E4EC',
               brand: '#A2577A', dark: '#864763', soft: 'rgba(162,87,122,.10)', on: '#ffffff' },
    // For Eyes: logo grafite com armacao magenta, sobre transparente — feito pra
    // fundo claro. O magenta da armacao vira a cor de acao (5,9:1 com branco).
    // For Eyes: a lojista pediu fundo cinza claro, preco rosa e botao cinza
    // escuro. Por isso o `cta` -- e a unica loja que separa a cor do botao da
    // cor da marca.
    foreyes: { bg: '#EDEDEE', card: '#FFFFFF', line: '#E3E3E5',
               brand: '#B2326B', dark: '#8E2755', soft: 'rgba(178,50,107,.10)', on: '#ffffff',
               cta: '#3F4448', ctaDark: '#2E3235', onCta: '#ffffff' },
    // Óptica Ruby: o logo é grafite com o rubi vermelho, feito pra fundo claro.
    // O vermelho da pedra vira a cor de ação, um tom mais fechado pro texto
    // branco ler em cima (5,2 -> 5,9:1).
    ruby: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE3E3',
            brand: '#C22125', dark: '#9E1B1E', soft: 'rgba(194,33,37,.10)', on: '#ffffff' },
    // Florão Óculos: creme e dourado, direto do selo deles. O fundo acompanha o
    // creme do anel externo pra a logo nao virar um adesivo colado na pagina; o
    // dourado do botao e mais fechado que o do desenho, senao o texto branco em
    // cima nao le (3,9:1 -> 4,7:1).
    florao: { bg: '#FBF3E8', card: '#FFFFFF', line: '#EADDC7',
              brand: '#956C26', dark: '#7C5A1F', soft: 'rgba(149,108,38,.12)', on: '#ffffff' },
    // Ótica CatGlass: preto e roxo. O logo deles ja vem em fundo preto, entao o
    // catalogo tambem — o selo circular encaixa sem virar quadrado na pagina.
    // Ótica CatGlass: o fundo é o lilás EXATO do logo (#E6C4FF) porque o arquivo
    // é JPEG e carrega esse fundo chapado — em qualquer outro tom ele apareceria
    // como um retângulo colado na página. As letras do logo são pretas, então
    // tema escuro está fora de questão.
    catglass: { bg: '#E6C4FF', card: '#FFFFFF', line: 'rgba(116,15,217,.20)',
                brand: '#740FD9', dark: '#5E0BB0', soft: 'rgba(116,15,217,.10)', on: '#ffffff' },
    // Ótica Paranhos: azul e amarelo, como a Aqui Lentes — mas o azul deles é
    // mais violeta (#283796), então o fundo acompanha esse tom pra não parecer
    // a mesma loja.
    paranhos: { bg: '#151B63', card: '#1D247A', line: 'rgba(254,238,5,.30)',
                brand: '#FEEE05', dark: '#E2D400', soft: 'rgba(254,238,5,.15)', on: '#151B63' },
    // Ótica Stilus Prime: preto e dourado. O logo deles já vem com fundo preto
    // chapado, então o fundo do catálogo é preto puro pra imagem encaixar sem
    // virar um retângulo dentro da página.
    stilus: { bg: '#000000', card: '#0D0D0D', line: 'rgba(212,166,60,.30)',
              brand: '#D4A63C', dark: '#B88C2C', soft: 'rgba(212,166,60,.16)', on: '#000000' },
    // Valter Ótica: o logo é vermelho sobre branco, então o fundo lilás padrão
    // não combina. Vermelho da própria marca, que já passa contraste (7,6:1).
    valterotica: { bg: '#ffffff', card: '#ffffff', line: '#F0E2E1',
                   brand: '#AC0300', dark: '#8A0200', soft: 'rgba(172,3,0,.09)', on: '#ffffff' },
    mvotica: { bg: '#ffffff', card: '#ffffff', line: '#EFE6D2',
               brand: '#8F6D2E', dark: '#75581F', soft: 'rgba(143,109,46,.12)', on: '#ffffff' },
    vyre: { bg: '#08132B', card: '#0E1D3D', line: 'rgba(199,162,74,.28)',
            brand: '#C7A24A', dark: '#A9863A', soft: 'rgba(199,162,74,.16)', on: '#08132B' },
    // Ótica Matheus: o laranja do logo é o #FF7100 puro. Texto do botão vai
    // preto — laranja com branco por cima dá 2,9:1 e some no sol.
    oticamatheus: { bg: '#000000', card: '#0D0D0D', line: 'rgba(255,113,0,.30)',
                    brand: '#FF7100', dark: '#E06200', soft: 'rgba(255,113,0,.15)', on: '#0A0A0A' },
    // Ótica Popular: azul-marinho do logo; o amarelo e o verde ficam só na arte,
    // como no original — viram ruído se usados em botão.
    oticapopular: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E2E8F1',
                    brand: '#184678', dark: '#123353', soft: 'rgba(24,70,120,.10)', on: '#ffffff' },
    // Ótica Moderna: preto e amarelo. O amarelo do logo é #FFFF00 puro — como
    // cor de botão daria 1,07:1 com texto branco, ilegível. Então o preto do
    // logo é que vira a marca, e o amarelo fica no traço e nos realces.
    oticamoderna: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EDE7BC',
                    brand: '#111111', dark: '#000000', soft: 'rgba(255,255,0,.20)', on: '#ffffff' },
    // Ótica Mendonça: o vinho é o fundo EXATO do logo (JPEG, fundo chapado), e o
    // laranja do olho vira o botão. Texto do botão em preto: com branco o
    // laranja dá 2,4:1.
    mendonca: { bg: '#87000E', card: '#9B0714', line: 'rgba(248,147,31,.30)',
                brand: '#F8931F', dark: '#DE7F14', soft: 'rgba(248,147,31,.15)', on: '#111111' },
    // Ótica Goulart: logo preto em traço fino sobre transparente — fundo branco
    // e preto como marca, igual à Ronaldo Óculos.
    goulart: { bg: '#ffffff', card: '#ffffff', line: '#E8E8EA',
               brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.07)', on: '#ffffff' },
    // GC Store: o dourado do logo (#C49837) da 2,7:1 com texto branco no botao.
    // Fechei o tom ate 4,6:1 -- ao lado do logo a diferenca nao se nota, a
    // ilegibilidade no sol sim.
    gcstore: { bg: '#ffffff', card: '#ffffff', line: '#EFE4CC',
               brand: '#96701F', dark: '#7C5E1C', soft: 'rgba(196,152,55,.14)', on: '#ffffff' },
    // Otica Millu: o rosa do logo (#E0457F) da 3,8:1 com texto branco. Fechei
    // pra 5,0:1; ao lado do logo a diferenca nao aparece.
    millu: { bg: '#ffffff', card: '#ffffff', line: '#F5DDE8',
             brand: '#C43A72', dark: '#A32E5E', soft: 'rgba(224,69,127,.12)', on: '#ffffff' },
    // Satika: vermelho do logo (#B02828) da 6,6:1 com texto branco — usado puro.
    satika: { bg: '#ffffff', card: '#ffffff', line: '#F0DBDB',
              brand: '#B02828', dark: '#962222', soft: 'rgba(176,40,40,.10)', on: '#ffffff' },
    // Otica Debora: circulo turquesa do logo solto no fundo branco. O turquesa
    // puro (#1AADB7) da 2,7:1 com texto branco; fechei pra #137884 (5,2:1).
    oticadebora: { bg: '#ffffff', card: '#ffffff', line: '#D6ECEF',
                   brand: '#137884', dark: '#0F5F69', soft: 'rgba(26,173,183,.12)', on: '#ffffff' },
    // Ótica Dafflon: logo branco em fundo preto chapado. O catálogo acompanha
    // o preto da arte para o JPEG não aparecer como um retângulo colado.
    dafflon: { bg: '#000000', card: '#101010', line: '#2A2A2A',
               brand: '#FFFFFF', dark: '#D9D9D9', soft: 'rgba(255,255,255,.12)', on: '#000000' },
    // Precision Prime: azul do lettering e fundo cinza claro da própria arte.
    // O catálogo acompanha essa base para o retângulo do logo se integrar à página.
    precisionprime: { bg: '#F3F3F3', card: '#FFFFFF', line: '#DCE4EA',
                      brand: '#2F5F86', dark: '#244A69', soft: 'rgba(47,95,134,.12)', on: '#FFFFFF' },
    // Ótica Social: identidade monocromática sobre fundo transparente.
    oticasocial: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6E6E6',
                   brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.08)', on: '#FFFFFF' },
    // Ótica Visão Solidária: verde-petróleo para manter a leitura do logo em fundo claro.
    visaodf: { bg: '#FFFFFF', card: '#FFFFFF', line: '#D9E9E9',
               brand: '#0B6B6E', dark: '#075356', soft: 'rgba(11,107,110,.10)', on: '#FFFFFF' },
    // Ótica Visualmix: cobre do logo sobre branco, com o botão escurecido para contraste.
    visualmix: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EADDD8',
                  brand: '#7A4030', dark: '#603124', soft: 'rgba(122,64,48,.10)', on: '#FFFFFF' },
    // Studio Visual: vermelho do arco do logo, escurecido no CTA para contraste.
    studiovisual: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F2D7D7',
                    brand: '#C5161D', dark: '#9F1016', soft: 'rgba(197,22,29,.10)', on: '#FFFFFF' },
    // Ótica Rever: azul do lettering sobre fundo transparente e claro.
    rever: { bg: '#FFFFFF', card: '#FFFFFF', line: '#D9E7F7',
             brand: '#0868C9', dark: '#0754A1', soft: 'rgba(8,104,201,.10)', on: '#FFFFFF' },
    bamboo: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6DADC',
              brand: '#B30B20', dark: '#8E0919', soft: 'rgba(179,11,32,.10)', on: '#FFFFFF' },
    // Sabrina Ótica Design: identidade preta e branca do logo.
    sabrina: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6E6E6',
               brand: '#1F1B1C', dark: '#000000', soft: 'rgba(31,27,28,.08)', on: '#FFFFFF' },
    // Club dos Óculos: laranja quente do fundo do logo, com CTA mais escuro.
    clubdosoculos: { bg: '#FFF8F0', card: '#FFFFFF', line: '#F0D8BF',
                     brand: '#D96F0C', dark: '#A94E05', soft: 'rgba(217,111,12,.12)', on: '#FFFFFF' },
    // Óptica Santa Efigênia: laranja do logo sobre uma base clara e quente.
    santaefigenia: { bg: '#FFF8F3', card: '#FFFFFF', line: '#F2D8CC',
                     brand: '#F15A24', dark: '#C74316', soft: 'rgba(241,90,36,.11)', on: '#FFFFFF' },
    // Óticas Rufians: amarelo e grafite presentes no logo.
    oticasrufins: { bg: '#FFFDF4', card: '#FFFFFF', line: '#EEE4B8',
                    brand: '#E0B900', dark: '#3F3F43', soft: 'rgba(224,185,0,.13)', on: '#FFFFFF' },
    // Ótica Salvador: turquesa do símbolo com contraste em fundo claro.
    oticasalvador: { bg: '#F5FCFC', card: '#FFFFFF', line: '#CFE9E7',
                     brand: '#55BDB8', dark: '#287F7B', soft: 'rgba(85,189,184,.12)', on: '#FFFFFF' },
    // Ótica Olho D'Gatto: violeta e laranja vibrantes do símbolo.
    olhodgatto: { bg: '#FCF8FF', card: '#FFFFFF', line: '#E8D7F5',
                  brand: '#7A16C7', dark: '#4E0B8A', soft: 'rgba(122,22,199,.11)', on: '#FFFFFF' },
    // Lume Sunglasses: marrom profundo do logo sobre tons quentes e claros.
    lumesunglasses: { bg: '#FFF9F4', card: '#FFFFFF', line: '#EAD9CC',
                      brand: '#54240D', dark: '#321205', soft: 'rgba(84,36,13,.10)', on: '#FFFFFF' },
    // Carola Óculos: grafite monocromático do logo.
    carolaoculos: { bg: '#F8F8F9', card: '#FFFFFF', line: '#DEDEE2',
                    brand: '#414044', dark: '#222124', soft: 'rgba(65,64,68,.09)', on: '#FFFFFF' },
    // Ótica Kadima: azul-marinho e azul vivo presentes na marca.
    oticakadima: { bg: '#F5F9FD', card: '#FFFFFF', line: '#D4E2F0',
                   brand: '#123C70', dark: '#082447', soft: 'rgba(18,60,112,.11)', on: '#FFFFFF' },
    // Óticas Porto: azul profundo do nome com o verde-água do símbolo.
    oticasporto: { bg: '#F4FCFA', card: '#FFFFFF', line: '#CDEBE4',
                    brand: '#111064', dark: '#08073F', soft: 'rgba(45,207,167,.13)', on: '#FFFFFF' },
    // Ótica ESM: amarelo e preto desde o primeiro quadro, antes da consulta ao banco.
    // Evita que os botões pisquem em roxo enquanto o tema salvo está carregando.
    oticaesm: { bg: '#000000', card: '#000000', line: 'rgba(253,196,13,.28)',
                brand: '#FDC40D', dark: '#C99C0A', soft: 'rgba(253,196,13,.14)', on: '#000000',
                cta: '#FDC40D', ctaDark: '#C99C0A', onCta: '#000000' },
    conceito: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE3E3',
                brand: '#BE1D2C', dark: '#9E1622', soft: 'rgba(190,29,44,.10)', on: '#ffffff' },
    won: { bg: '#FEF200', card: '#FFFFFF', line: '#E7DA3E',
           brand: '#1A1A1A', dark: '#000000', soft: 'rgba(0,0,0,.06)', on: '#FFFFFF' },
    charmeprime: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E3E6EF',
                   brand: '#002464', dark: '#001A4A', soft: 'rgba(0,36,100,.10)', on: '#ffffff' },
    prevedelloacessorios: { bg: '#CFEAF7', card: '#FFFFFF', line: '#BBDDEC',
                   brand: '#0E6E7E', dark: '#0A5461', soft: 'rgba(14,110,126,.10)', on: '#ffffff' },
    // Ver Livre Óculos: logo prata/branco sobre preto -> tema escuro (base dafflon).
    verlivre: { bg: '#000000', card: '#101010', line: '#2A2A2A',
                brand: '#FFFFFF', dark: '#D9D9D9', soft: 'rgba(255,255,255,.12)', on: '#000000' },
    // Ótica Nova Visão: logo branco sobre laranja chapado -> fundo = laranja do logo; botão laranja fechado (4,5:1).
    oticanovavisao: { bg: '#FC6903', card: '#FFFFFF', line: '#FFD2B3',
                brand: '#C2560E', dark: '#9E450A', soft: 'rgba(194,86,14,.10)', on: '#ffffff' },
    // Óticas Lampião: logo dourado sobre preto -> tema escuro; texto preto no dourado (6,8:1).
    oticaslampiao: { bg: '#0F1313', card: '#181C1C', line: 'rgba(179,154,31,.28)',
                brand: '#B39A1F', dark: '#8F7B18', soft: 'rgba(179,154,31,.14)', on: '#111111' },
    // Cooperagri: logo verde sobre cinza claro -> fundo = cinza do logo; verde fechado p/ contraste (5:1).
    cooperagri: { bg: '#F7F7F7', card: '#FFFFFF', line: '#DDEBDF',
                brand: '#17802F', dark: '#116024', soft: 'rgba(23,128,47,.10)', on: '#ffffff' },
    // Ótica Future: logo amarelo/preto sobre transparente -> fundo branco; preço preto, botão amarelo c/ texto preto (12,5:1).
    oticafuture: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE7C2',
                brand: '#111111', dark: '#000000', soft: 'rgba(253,205,0,.16)', on: '#ffffff',
                cta: '#FDCD00', ctaDark: '#E0B600', onCta: '#111111' },
    // Ótica Santa Lúcia: logo quadrado laranja chapado -> fundo = laranja do logo; botão laranja fechado (6,2:1).
    oticasantalucia: { bg: '#FF4000', card: '#FFFFFF', line: '#FFD0BF',
                brand: '#B53100', dark: '#8F2700', soft: 'rgba(181,49,0,.10)', on: '#ffffff' },
    // LuÓtica Niterói: logo dourado sobre preto -> tema escuro; texto preto no dourado.
    luoticaniteroi: { bg: '#000000', card: '#111111', line: 'rgba(219,171,55,.28)',
                brand: '#DBAB37', dark: '#B58C2A', soft: 'rgba(219,171,55,.14)', on: '#111111' },
    // logo com fundo #F7F7F7 (cinza claríssimo): bg igual pra não virar retângulo
    oticaredlux: { bg: '#F7F7F7', card: '#FFFFFF', line: '#ECE3DA',
                brand: '#C0161C', dark: '#8E0F14', soft: 'rgba(192,22,28,.08)', on: '#ffffff' },
    // logo em degradê ciano→azul: fundo branco e o azul do fim do degradê como marca
    oticaprimavera: { bg: '#FFFFFF', card: '#FFFFFF', line: '#DCEAF6',
                brand: '#0A4FA8', dark: '#083D82', soft: 'rgba(10,79,168,.08)', on: '#ffffff' },
    // logo preta em fundo branco: tema claro, marca preta com texto branco
    dbotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E7E7E7',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.06)', on: '#ffffff' },
    // logo creme sobre caramelo: fundo = caramelo da logo, cartões creme, marca marrom
    oticaglow: { bg: '#D59046', card: '#FFF6EA', line: 'rgba(107,63,23,.18)',
                brand: '#6B3F17', dark: '#4E2D0F', soft: 'rgba(107,63,23,.10)', on: '#ffffff' },
    // logo dourada em fundo verde-escuro: tema escuro no verde da logo, dourado na marca com texto preto
    viplineoculos: { bg: '#053C25', card: '#0A4A2F', line: 'rgba(212,175,90,.28)',
                brand: '#D4AF5A', dark: '#B8933F', soft: 'rgba(212,175,90,.14)', on: '#111111' },
    // logo dourada em cartão preto: tema escuro, dourado na marca com texto preto (8,9:1)
    oticawakanda: { bg: '#161616', card: '#1F1F1F', line: 'rgba(201,164,92,.26)',
                brand: '#C9A45C', dark: '#B08C46', soft: 'rgba(201,164,92,.13)', on: '#111111' },
    // logo creme sobre bege: fundo = bege da logo, cartões creme, marrom no botão (6,2:1 com branco)
    oticaanaclara: { bg: '#BE9A7A', card: '#FBF6F0', line: 'rgba(122,90,64,.20)',
                brand: '#7A5A40', dark: '#5E4430', soft: 'rgba(122,90,64,.10)', on: '#ffffff' },
    // logo redondo vermelho (PNG transparente): fundo branco, vermelho da logo no botão (5,6:1)
    fabricadeoculos: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F1DAD7',
                brand: '#C62A1E', dark: '#A32217', soft: 'rgba(198,42,30,.08)', on: '#ffffff' },
    // Ótica One Vision: logo redondo marinho sobre preto -> tema escuro; azul do "VISION" com texto preto (7,5:1).
    oticaonevision: { bg: '#000000', card: '#0B1220', line: 'rgba(74,144,245,.24)',
                brand: '#4A90F5', dark: '#2F7DF0', soft: 'rgba(74,144,245,.14)', on: '#000000' },
    // Óticas Leo: logo dourado + óculos vermelho sobre preto -> tema escuro; dourado com texto preto.
    oticasleo: { bg: '#000000', card: '#111111', line: 'rgba(201,165,90,.26)',
                brand: '#C9A55A', dark: '#A8863F', soft: 'rgba(201,165,90,.14)', on: '#111111' },
    // Rica's Ellegance: logo creme sobre vinho. Vinho do logo (#782B3F) tem luminância 68 e cairia no tema
    // claro (texto escuro no vinho) -> fundo levemente mais escuro (59) e logo recolorido no mesmo tom.
    ricasellegance: { bg: '#6B2437', card: '#7A2E43', line: 'rgba(243,225,215,.22)',
                brand: '#F3E1D7', dark: '#E6CDBF', soft: 'rgba(243,225,215,.12)', on: '#6B2437' },
    // Visofox Ótica: raposa coral em fundo branco -> tema claro; coral fechado p/ texto branco no botão (~5:1).
    oticavisofox: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F6DED8',
                brand: '#C2412F', dark: '#9E3424', soft: 'rgba(194,65,47,.08)', on: '#ffffff' },
    // Marbela Armações: logo = foto da placa (branco/dourado, creme e rosé na marca) -> fundo creme, dourado-amarronzado.
    marbelaarmacoes: { bg: '#F7EFE6', card: '#FFFFFF', line: '#EADBC8',
                brand: '#9A6B2F', dark: '#7C5524', soft: 'rgba(154,107,47,.10)', on: '#ffffff' },
    // Ópticas Essenza: logo dourado em fundo branco -> tema claro; dourado fechado p/ texto branco (~4,8:1).
    opticasessenza: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE3C8',
                brand: '#8E6A22', dark: '#70531A', soft: 'rgba(142,106,34,.09)', on: '#ffffff' },
    // Keyper Óculos: letra vermelha em fundo branco -> tema claro; vermelho do logo com texto branco (~5,9:1).
    keyperoculos: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F2DEDC',
                brand: '#B42B22', dark: '#8E211A', soft: 'rgba(180,43,34,.08)', on: '#ffffff' },
    // Óticas Ferri — marinho + dourado (logo com fundo marinho chapado)
    oticasferri: { bg: '#01132B', card: '#0A1F3F', line: '#1C3358',
                brand: '#C9A063', dark: '#A8834A', soft: 'rgba(201,160,99,.14)', on: '#111111' },
    // Ótica Lis — logo laranja chapado vira selo sobre fundo creme (laranja no fundo todo deixava o texto cinza ilegível)
    oticalis: { bg: '#FFF7F0', card: '#FFFFFF', line: '#FFE0C7',
                brand: '#C2410C', dark: '#9A3412', soft: 'rgba(194,65,12,.10)', on: '#ffffff' },
    // Baratão dos Óculos — logo azul chapado vira selo sobre fundo azul bem claro (azul no fundo todo deixaria texto ilegível); azul do logo fechado p/ texto branco
    barataodosoculos: { bg: '#F4F7FE', card: '#FFFFFF', line: '#D6E0F8',
                brand: '#2A52C9', dark: '#1F3FA0', soft: 'rgba(42,82,201,.10)', on: '#ffffff' },
    // Óticas EyeGo — fundo creme do próprio logo; vinho do 'Eye' na marca com texto branco
    oticaseyego: { bg: '#F3DECD', card: '#FFFFFF', line: '#E6CBB6',
                brand: '#622425', dark: '#4A1A1B', soft: 'rgba(98,36,37,.10)', on: '#ffffff' },
    // Mary Ocularia — logo azul/laranja em fundo branco -> tema claro; azul do lettering com texto branco
    maryocularia: { bg: '#FFFFFF', card: '#FFFFFF', line: '#D6E3EF',
                brand: '#004884', dark: '#003563', soft: 'rgba(0,72,132,.08)', on: '#ffffff' },
    // Casa du Óculos — logo vermelho chapado vira selo sobre fundo claro rosado; vermelho do logo com texto branco
    casaduoculos: { bg: '#FFF6F6', card: '#FFFFFF', line: '#F6D4D6',
                brand: '#C8040F', dark: '#9E030C', soft: 'rgba(200,4,15,.09)', on: '#ffffff' },
    // Ótica Rever (RJ) — logo creme/dourado sobre marinho chapado; marinho do logo (lum 61) fechado p/ 59 -> tema escuro, logo recolorido no mesmo tom; dourado das faixas na marca com texto marinho (5,4:1)
    oticarever: { bg: '#1E3D79', card: '#27498A', line: 'rgba(236,178,94,.28)',
                brand: '#ECB25E', dark: '#D49A45', soft: 'rgba(236,178,94,.14)', on: '#1E3D79' },
    // Visóptica (SC) — logo azul-petróleo + marinho sobre branco (#FDFDFD); bg = fundo do logo, tema claro; brand = petróleo do olho #06757C (5,5:1 c/ branco), hover marinho do texto
    visoptica: { bg: '#FDFDFD', card: '#FFFFFF', line: '#DCEBEA',
                brand: '#06757C', dark: '#04223C', soft: 'rgba(6,117,124,.10)', on: '#ffffff' },
    // Fábrica de Óculos Visual (SP) — logo foto azul-ciano + preto; sem fundo chapado -> bg branco, tema claro; brand = ciano do logo fechado p/ #0079A8 (4,9:1 c/ branco)
    fabricadeoculosvisual: { bg: '#FFFFFF', card: '#FFFFFF', line: '#D6EEF6',
                brand: '#0079A8', dark: '#005A80', soft: 'rgba(0,121,168,.10)', on: '#ffffff' },
    // Ótica OM (Vinícius, BA) — monograma OM dourado sobre vinho chapado #190608 -> bg = fundo do logo, tema escuro; botão dourado com texto vinho (~9:1)
    oticaom: { bg: '#190608', card: '#24090D', line: '#3D1A1F',
                brand: '#D4AF5A', dark: '#B8913E', soft: 'rgba(212,175,90,.12)', on: '#190608' },
    // Óptica Harumi (SP) — olho ciano + laranja sobre preto chapado -> bg preto igual ao logo, tema escuro; botão ciano com texto preto (~11:1)
    opticaharumi: { bg: '#000000', card: '#0D1114', line: '#1E2A30',
                brand: '#1EC8E8', dark: '#0596C5', soft: 'rgba(30,200,232,.12)', on: '#000000' },
    // Ótica Visali (Ubá/MG, DV9) — logo faixa azul #2E3092 com 'ÓTICA' verde e 'VISALI' branco -> bg igual ao logo, tema escuro;
    // botão verde da marca com texto preto (~10:1)
    visali: { bg: '#2E3092', card: '#363BA3', line: 'rgba(166,206,56,.28)',
              brand: '#A6CE38', dark: '#8DB52A', soft: 'rgba(166,206,56,.14)', on: '#111111' },
    // Ótica Prattis — dourado sobre preto texturizado -> fundo preto, tema escuro; dourado com texto preto (~12:1)
    oticaprattis: { bg: '#0D0D0D', card: '#151412', line: 'rgba(228,195,118,.22)',
                brand: '#E4C376', dark: '#C9A55A', soft: 'rgba(228,195,118,.12)', on: '#000000' },
    // Grau Ótica e Laboratório — traço preto sobre branco -> tema claro, preto com texto branco
    grauotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EAEAEA',
                brand: '#1C1C1C', dark: '#000000', soft: 'rgba(28,28,28,.07)', on: '#ffffff' },
    // Use Essencial — preto + laranja sobre branco -> tema claro; laranja fechado p/ texto branco (~5,2:1)
    useessencial: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F3E2D9',
                brand: '#C43F0A', dark: '#9E3308', soft: 'rgba(196,63,10,.08)', on: '#ffffff' },
    // Essenz Ótica — dourado sobre marrom chapado; marrom do logo (#613319) tem luminância 62 -> fundo #5E3117 (59) e logo recolorido no mesmo tom; dourado com texto marrom
    essenzotica: { bg: '#5E3117', card: '#6A3A1F', line: 'rgba(232,201,138,.22)',
                brand: '#E8C98A', dark: '#D9B46B', soft: 'rgba(232,201,138,.12)', on: '#5E3117' },
    // Amadeuza — preto com toque rosa sobre creme -> fundo creme igual ao logo; rosa fechado p/ texto branco (~5,2:1)
    amadeuza: { bg: '#F6F5F0', card: '#FFFFFF', line: '#E8E4DA',
                brand: '#B8406E', dark: '#963358', soft: 'rgba(184,64,110,.08)', on: '#ffffff', cta: '#1C1C1C', ctaDark: '#000000', onCta: '#ffffff' },
    // Santa Óptica — olho azul + letra laranja sobre branco -> tema claro; azul p/ botões (~5,5:1), laranja fechado no preço
    santaoptica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E3EEF5',
                brand: '#B5602A', dark: '#954E21', soft: 'rgba(10,111,166,.08)', on: '#ffffff', cta: '#0A6FA6', ctaDark: '#08557F', onCta: '#ffffff' },
    // Ótica Versatti — selo dourado sobre preto (cantos do logo pintados de preto) -> fundo preto, tema escuro; dourado com texto preto
    oticaversatti: { bg: '#000000', card: '#111111', line: 'rgba(201,163,90,.26)',
                brand: '#C9A35A', dark: '#A8863F', soft: 'rgba(201,163,90,.14)', on: '#000000' },
    // Carlos Ótica — faixa verde + preto sobre branco -> tema claro; verde fechado p/ texto branco (~5,4:1)
    carlosotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#DCEFE2',
                brand: '#0F7A38', dark: '#0B5E2B', soft: 'rgba(15,122,56,.08)', on: '#ffffff' },
    // Ótica Apoema — dourado sobre verde petróleo chapado -> fundo = verde do logo (#00554E, tema escuro); dourado com texto preto
    oticaapoema: { bg: '#00554E', card: '#004A44', line: 'rgba(221,187,128,.28)',
                brand: '#DDBB80', dark: '#C49A5E', soft: 'rgba(221,187,128,.12)', on: '#000000' },
    // Ótica Flávia — dourado sobre marrom texturizado -> fundo marrom do logo (tema escuro); dourado com texto preto (~9,9:1)
    oticaflavia: { bg: '#3D2410', card: '#4A2E17', line: 'rgba(217,172,69,.28)',
                brand: '#D9AC45', dark: '#B88E2E', soft: 'rgba(217,172,69,.12)', on: '#000000' },
    // Domna Eyewear — dourado sobre bordô texturizado chapado -> fundo = bordô do logo (#460A23, tema escuro); dourado com texto preto
    domnaeyewear: { bg: '#460A23', card: '#53112D', line: 'rgba(232,197,129,.28)',
                brand: '#E8C581', dark: '#CDA764', soft: 'rgba(232,197,129,.12)', on: '#000000' },
    // Óticas Andreia — armação dourada e texto creme sobre preto chapado -> fundo = preto do logo (#0E0C0D, tema escuro); dourado com texto preto
    oticasandreia: { bg: '#0E0C0D', card: '#1A1718', line: 'rgba(208,162,102,.26)',
                brand: '#D0A266', dark: '#B8884C', soft: 'rgba(208,162,102,.12)', on: '#000000' },
    // Ella Sun Acessórios — dourado e marrom sobre creme chapado -> fundo = creme do logo (tema claro); dourado fechado p/ 5,2:1 com branco
    ellasun: { bg: '#F8F4EB', card: '#FFFDF8', line: '#EADFCB',
                brand: '#9A5F12', dark: '#74371A', soft: 'rgba(154,95,18,.10)', on: '#ffffff' },
    // Pytaia & Pytanga Collection — creme sobre bordô chapado -> fundo = bordô do logo (#5E1F28, tema escuro); creme com texto preto
    pytaiaepytanga: { bg: '#5E1F28', card: '#6B2631', line: 'rgba(235,207,180,.25)',
                brand: '#EBCFB4', dark: '#D9B796', soft: 'rgba(235,207,180,.12)', on: '#000000' },
    // Ótica Moon — branco e filete dourado sobre preto chapado -> fundo = preto do logo (tema escuro); dourado com texto preto
    oticamoon: { bg: '#000000', card: '#111111', line: 'rgba(255,255,255,.14)',
                brand: '#D9A93A', dark: '#C08F22', soft: 'rgba(217,169,58,.12)', on: '#000000' },
    // Óticas Bernardo — azul-marinho e dourado sobre creme -> fundo = creme do logo (tema claro); marinho com texto branco
    oticasbernardo: { bg: '#FAF7F1', card: '#FFFFFF', line: '#E9E1D2',
                brand: '#14306B', dark: '#0B1F47', soft: 'rgba(20,48,107,.10)', on: '#ffffff' },
    // A.mar — preto sobre branco -> fundo branco (tema claro); preto com texto branco
    amar: { bg: '#FFFFFF', card: '#FFFFFF', line: '#ECECEC',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.06)', on: '#ffffff' },
    // Ótica Eva — branco sobre preto chapado -> fundo = preto do logo (tema escuro); branco-gelo com texto preto
    oticaeva: { bg: '#000000', card: '#111111', line: 'rgba(255,255,255,.14)',
                brand: '#F2F2F2', dark: '#D6D6D6', soft: 'rgba(242,242,242,.10)', on: '#000000' },
    // Rede Sua Ótica — rosa + roxo sobre branco -> fundo branco (tema claro); rosa fechado p/ 5,4:1 com branco; botão roxo do balão
    redesuaotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F1E3EC',
                brand: '#C8137F', dark: '#A50F69', soft: 'rgba(200,19,127,.08)', on: '#ffffff', cta: '#6218AB', ctaDark: '#4A1283', onCta: '#ffffff' },
    // Vitta Prime — dourado sobre preto chapado -> fundo = preto do logo (tema escuro); dourado com texto preto
    vittaprime: { bg: '#000000', card: '#111111', line: 'rgba(255,255,255,.14)',
                brand: '#D4AF37', dark: '#B8962E', soft: 'rgba(212,175,55,.12)', on: '#000000' },
    // Studio GP Academy — cobre sobre grafite chapado -> fundo = grafite do logo (tema escuro); cobre com texto preto
    studiogpacademy: { bg: '#313131', card: '#3B3B3B', line: 'rgba(255,255,255,.14)',
                brand: '#C99059', dark: '#B07A44', soft: 'rgba(201,144,89,.14)', on: '#000000' },
    // Ótica Bruno Alves — branco sobre preto chapado -> fundo = preto do logo (tema escuro); botão branco com texto preto
    oticabrunoalves: { bg: '#000000', card: '#111111', line: 'rgba(255,255,255,.14)',
                brand: '#FFFFFF', dark: '#DDDDDD', soft: 'rgba(255,255,255,.10)', on: '#000000' },
    // Ótica Atitude Glasses — roxo profundo do logo sobre lilás claro (logo em degradê lilás); botão roxo com texto branco
    oticaatitudeglasses: { bg: '#F8F1FA', card: '#FFFFFF', line: '#E6D6EB',
                brand: '#3A1A5C', dark: '#270F3F', soft: 'rgba(58,26,92,.10)', on: '#ffffff' },
    // Eyes Glasses Store — logo preto sobre aquarela pêssego/azul; fundo pêssego bem claro, botão preto com texto branco
    eyesglassesstore: { bg: '#FFF6F3', card: '#FFFFFF', line: '#F3E1DB',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.08)', on: '#ffffff' },
    // Ótica Thais — dourado do logo sobre branco; botão em dourado fechado (4,9:1) com texto branco
    oticathais: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE6CF',
                brand: '#8E6C14', dark: '#6F540F', soft: 'rgba(142,108,20,.10)', on: '#ffffff' },
    // Horiz Óticas — verde petróleo do logo sobre branco; botão verde com texto branco
    horizoticas: { bg: '#FFFFFF', card: '#FFFFFF', line: '#DFE9E7',
                brand: '#2F5F5A', dark: '#234743', soft: 'rgba(47,95,90,.10)', on: '#ffffff' },
    // Ótica Império — preto e dourado do logo sobre branco; preço em dourado fechado, botão preto com texto dourado
    oticaimperio: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE6CF',
                brand: '#8A6A14', dark: '#6B520F', soft: 'rgba(138,106,20,.10)', on: '#ffffff', cta: '#111111', ctaDark: '#000000', onCta: '#D2A63A' },
    // Brothers Óptica — cobre do logo sobre preto; fundo igual ao do logo; botão cobre com texto preto (9:1)
    brothersoptica: { bg: '#000000', card: '#111111', line: '#2B2B2B',
                brand: '#DE9150', dark: '#C47B3D', soft: 'rgba(222,145,80,.14)', on: '#000000' },
    // Óticas Marina: azul do logo sobre branco
    oticasmarina: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6EBF0',
                brand: '#0A5FA8', dark: '#084B85', soft: 'rgba(10,95,168,.10)', on: '#ffffff' },
    // Afra Oliver: fundo azul-marinho do logo com dourado
    afraoliver: { bg: '#021C38', card: '#0A2A4D', line: '#1F3F63',
                brand: '#C99446', dark: '#A87A35', soft: 'rgba(201,148,70,.16)', on: '#021C38' },
    // Intimissima: fundo preto do logo com rosa
    intimissima: { bg: '#000000', card: '#141014', line: '#2E2430',
                brand: '#F06BAE', dark: '#D94F97', soft: 'rgba(240,107,174,.16)', on: '#14060E' },
    // Ótica Vitória (São Caetano de Odivelas/PA)
    oticavitoriasco: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F0E2E3',
                brand: '#D8161E', dark: '#AD1118', soft: 'rgba(216,22,30,.10)', on: '#ffffff' },
    // Império dos Óculos — dourado da coroa sobre preto; fundo igual ao do logo; botão dourado com texto preto
    imperiodosoculos: { bg: '#000000', card: '#111111', line: '#2B2B2B',
                brand: '#DEAC2F', dark: '#C4951F', soft: 'rgba(222,172,47,.14)', on: '#000000' },
    // Rezzi Óculos (catálogo da loja Nuvemshop) — cinza do logo sobre preto, igual ao site; botão cinza com texto preto
    rezzi: { bg: '#000000', card: '#111111', line: '#2B2B2B',
                brand: '#CBC8C8', dark: '#B3AFAF', soft: 'rgba(203,200,200,.12)', on: '#000000' },
    // Ótica Genérica Express — vermelho do logo (fechado p/ 5,2:1) sobre branco; logo invertido p/ vermelho no branco
    oticagenericaexpress: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F3DCDB',
                brand: '#C83734', dark: '#A82D2A', soft: 'rgba(200,55,52,.10)', on: '#ffffff' },
    // M Vision Ótica em Casa — fundo amarelo igual ao do logo; marca preta, texto do botão amarelo (12:1)
    mvision: { bg: '#F7CB50', card: '#FFFFFF', line: '#E3B53F',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.08)', on: '#F7CB50' },
    // Owhel — papel cinza-claro do logo; roxo da coroa; texto branco (10:1)
    owhel: { bg: '#E9E9E7', card: '#FFFFFF', line: '#D6D3DA',
                brand: '#5E2A8A', dark: '#48276E', soft: 'rgba(94,42,138,.10)', on: '#ffffff' },
    // CJ Avelor Eyewear — dourado sobre preto, fundo igual ao do logo; botão dourado com texto preto (9:1)
    cjavelor: { bg: '#000000', card: '#111111', line: '#2B2B2B',
                brand: '#D9A23A', dark: '#B8862A', soft: 'rgba(217,162,58,.14)', on: '#000000' },
    // Etiene Santos Ótica e Acessórios — roxo do logo (tema escuro), dourado; botão dourado com texto roxo-escuro
    etienesantos: { bg: '#791680', card: '#86218D', line: '#9A3BA1',
                brand: '#EBCB82', dark: '#D9B565', soft: 'rgba(235,203,130,.16)', on: '#3A0A3F' },
    // GGDISK Ótica — logo preto sobre branco; fundo branco, marca preta, texto branco no botão (18:1)
    ggdiskotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6E6E6',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.06)', on: '#ffffff' },
    // Óticas Marrô — marrom do logo sobre creme; fundo igual ao do logo; botão marrom com texto branco (8:1)
    oticasmarro: { bg: '#F3E3C8', card: '#FBF4E8', line: '#E4CFAE',
                brand: '#8B3014', dark: '#6E240E', soft: 'rgba(139,48,20,.10)', on: '#ffffff' },
    // Ótica Lo — fundo azul-marinho igual ao do logo (tema escuro); laranja do logo como marca; botão laranja com texto marinho (6,4:1)
    oticalo: { bg: '#22385F', card: '#2A4370', line: '#3A5482',
                brand: '#F9AC32', dark: '#E0952A', soft: 'rgba(249,172,50,.14)', on: '#22385F' },
    // Ótica Kamyly — logo preto sobre amarelo; fundo branco com amarelo da marca nos detalhes; botão preto com texto amarelo (12:1)
    oticakamyly: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F1E3A6',
                brand: '#111111', dark: '#000000', soft: 'rgba(254,200,10,.18)', on: '#FEC80A' },
    // Óticas Shallon Gold — azul-marinho do logo sobre branco, linha dourada; botão marinho com texto branco (~12:1)
    oticasshallongold: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EDE6C8',
                brand: '#1F2E73', dark: '#172259', soft: 'rgba(31,46,115,.08)', on: '#ffffff' },
    // Óticas Amorim — dourado do logo sobre branco; botão dourado fechado (#8C6A2E) com texto branco (~5:1)
    oticasamorim: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F0E4CC',
                brand: '#8C6A2E', dark: '#6E5222', soft: 'rgba(140,106,46,.10)', on: '#ffffff' },
    // Ótica do Conjunto Veja — logo em fundo preto chapado, laranja; tema escuro, botão laranja com texto preto (~6,8:1)
    oticadoconjuntoveja: { bg: '#000000', card: '#141414', line: '#2A2A2A',
                brand: '#F26A10', dark: '#C9540A', soft: 'rgba(242,106,16,.14)', on: '#000000' },
    // Diamantina — azul do diamante sobre branco; botão azul fechado (#1A73B0) com texto branco (~5:1)
    diamantina: { bg: '#FFFFFF', card: '#FFFFFF', line: '#DCEBF5',
                brand: '#1A73B0', dark: '#145A8A', soft: 'rgba(26,115,176,.08)', on: '#ffffff' },
    // Optica Confiança — marinho do logo sobre branco; botão marinho (#1E1A6E) com texto branco (~13:1)
    opticaconfianca: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E2E1F0',
                brand: '#1E1A6E', dark: '#151250', soft: 'rgba(30,26,110,.08)', on: '#ffffff' },
    // Elis Ótica Personalizada — marrom-café do logo sobre branco (cantos do logo são brancos), linha creme; botão marrom com texto branco (~12:1)
    elisotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE6DD',
                brand: '#433930', dark: '#2E2721', soft: 'rgba(67,57,48,.08)', on: '#ffffff' },
    // Jaque Santos — logo preto (texto + sol) sobre branco; fundo branco, botão preto com texto branco (~18:1)
    jaquesantos: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EAEAEA',
                brand: '#161616', dark: '#000000', soft: 'rgba(22,22,22,.06)', on: '#ffffff' },
    // BriLis — logo branco sobre preto chapado; fundo preto igual ao logo, botão branco com texto preto (21:1)
    brilis: { bg: '#000000', card: '#101010', line: '#2A2A2A',
                brand: '#FFFFFF', dark: '#E6E6E6', soft: 'rgba(255,255,255,.08)', on: '#000000' },
    // Lily Presentes — logo com fundo preto chapado e anel rosa; tema escuro, rosa do logo clareado p/ contraste; botão rosa com texto escuro (~7:1). SEM PROVADOR (_SEM_PROV)
    lilypresentes: { bg: '#000000', card: '#141012', line: '#2E2428',
                brand: '#E08A9A', dark: '#CD7281', soft: 'rgba(224,138,154,.14)', on: '#1A0E12' },
    // Ótica Previsão Prime — logo círculo vermelho com dourado sobre branco; botão vermelho com texto branco (~9:1)
    oticaprevisao: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE3E3',
                brand: '#8E0A0E', dark: '#6E0709', soft: 'rgba(142,10,14,.08)', on: '#ffffff' },
    // Ótica Aquarela — logo com fundo azul-turquesa chapado (#45A9B9); fundo igual ao logo, cartões brancos, botão turquesa escuro com texto branco (~5,7:1)
    oticaaquarela: { bg: '#45A9B9', card: '#FFFFFF', line: '#D6ECF0',
                brand: '#1F6E7C', dark: '#185A66', soft: 'rgba(31,110,124,.10)', on: '#ffffff' },
    // Ótica A Jóia Dada — amarelo chapado do logo como fundo, texto e botão pretos; botão preto com texto amarelo (~17:1)
    oticaajoiadada: { bg: '#FDED04', card: '#FFFFFF', line: '#E6D400',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.08)', on: '#FDED04' },
    // Visão Caramelo (Neyara, Dione) — fundo bege igual ao do logo, marrom do texto do logo
    visaocaramelo: { bg: '#E5DAC4', card: '#E5DAC4', line: 'rgba(94,65,53,.22)',
                brand: '#5E4135', dark: '#45302A', soft: 'rgba(94,65,53,.10)', on: '#ffffff' },
    // Ótica Mexirica (Shirlene, Dione) — laranja do logo escurecido p/ 4,8:1 com texto branco
    oticamexirica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F3E4DC',
                brand: '#C44A1F', dark: '#A63E19', soft: 'rgba(241,103,54,.10)', on: '#ffffff' },
    // Óticas Diamond — preto e amarelo (pedido da Kati); logo em fundo branco → fundo branco; botão preto com texto amarelo (~11:1)
    oticasdiamond: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EEE7D2',
                brand: '#111111', dark: '#000000', soft: 'rgba(242,194,48,.14)', on: '#F2C230' },
    // Beulá — vermelho EXATO do fundo do logo (JPEG chapado #970102) como fundo, tema escuro como a Mendonça; botão branco com texto vermelho (~8:1)
    beula: { bg: '#970102', card: '#A6100F', line: 'rgba(255,255,255,.22)',
                brand: '#FFFFFF', dark: '#F3E3E3', soft: 'rgba(255,255,255,.12)', on: '#970102' },
    // Di Lauren — bolsas de luxo; logo preto sobre branco → fundo branco, marca preta, botão preto com texto branco (~19:1)
    dilauren: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E7E7E7',
                brand: '#111111', dark: '#000000', soft: 'rgba(17,17,17,.06)', on: '#FFFFFF' },
    // Ótica Abreu — dourado do logo sobre branco; botão dourado com texto escuro (~10:1)
    oticaabreu: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F1E6CC',
                brand: '#F4BC44', dark: '#D9A02A', soft: 'rgba(244,188,68,.14)', on: '#14121a' },
    // Óticas Original — laranja/amarelo do logo sobre branco; preço laranja escuro (~5,5:1), botão laranja com texto preto (~10:1)
    // 27/11/2026 (Fernando): azul-marinho + amarelo; preço marinho (~13:1), botão amarelo com texto marinho (~10:1)
    oticasoriginal: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E3E8F2',
                brand: '#0B2A5B', dark: '#071C3E', soft: '#EEF2F9', on: '#ffffff', cta: '#FFC72C', ctaDark: '#F2B400', onCta: '#0B2A5B' },
    // Nara Eyewear — logo dourado sobre preto chapado: fundo preto (tema escuro), dourado do logo no preço/botão, texto do botão preto (~9:1)
    naraeyewear: { bg: '#000000', card: '#141210', line: '#2A251C',
                brand: '#C4A577', dark: '#A88A5C', soft: 'rgba(196,165,119,.12)', on: '#000000' },
    // Óticas Sardim — logo vermelho/branco sobre preto chapado: fundo preto (tema escuro), vermelho do logo no preço/botão, texto branco (~5:1)
    oticassardim: { bg: '#000000', card: '#141010', line: '#2E1E1E',
                brand: '#E10600', dark: '#B80500', soft: 'rgba(225,6,0,.14)', on: '#ffffff' },
    // Flor Di Liz (01/12): logo preto e branco, moda feminina
    flordiliz: { bg: '#FFFFFF', card: '#FFFFFF', line: '#ECE9E6',
                brand: '#231F20', dark: '#000000', soft: 'rgba(35,31,32,.07)', on: '#ffffff' },
    // Ótica Milo — dourado sobre preto chapado do logo -> fundo preto (tema escuro); botão dourado com texto preto (11,5:1)
    oticamilo: { bg: '#000000', card: '#0F0F0F', line: 'rgba(205,189,120,.22)',
                brand: '#CDBD78', dark: '#B5A563', soft: 'rgba(205,189,120,.12)', on: '#000000' },
    // Papila Ótica — vinho do lettering sobre fundo branco (selo creme do logo); botão vinho texto branco
    papilaotica: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F3E1D3',
                brand: '#5C1620', dark: '#420507', soft: 'rgba(197,88,32,.10)', on: '#ffffff' },
    // Óculos Valhalla — logo branco (PNG transparente) aplicado sobre preto -> fundo preto (tema escuro); botão branco texto preto
    oculosvalhalla: { bg: '#000000', card: '#111111', line: 'rgba(255,255,255,.14)',
                brand: '#FFFFFF', dark: '#DDDDDD', soft: 'rgba(255,255,255,.10)', on: '#000000' },
    // Maison do Olhar — vermelho vinho do selo, logo em fundo branco; botão vinho texto branco (11:1)
    maisondoolhar: { bg: '#FFFFFF', card: '#FFFFFF', line: '#F1E2E2',
                brand: '#7A0A0A', dark: '#5E0606', soft: 'rgba(226,171,47,.12)', on: '#ffffff' },
    // Ótica Maldonado — logo dourado sobre roxo escuro (fundo do logo)
    oticamaldonado: { bg: '#1D092E', card: '#2A1240', line: '#3E2458',
                brand: '#E8C888', dark: '#D4AF6A', soft: 'rgba(232,200,136,.12)', on: '#1D092E' },
    // Ótica Cataguases — logo azul/vermelho/preto sobre branco
    oticacataguases: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E3ECF3',
                brand: '#026EAC', dark: '#015A8C', soft: 'rgba(2,110,172,.10)', on: '#ffffff' },
    // Donna Kah — logo bege/areia sobre branco; CTA fechado p/ contraste
    donnakah: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE7DE',
                brand: '#7D6550', dark: '#65513F', soft: 'rgba(178,151,126,.12)', on: '#ffffff' },
    // Ótica Lúmina: logo azul sobre preto; preço em azul claro (contraste no preto), botão no azul do logo c/ texto branco 5,9:1
    oticalumina: { bg: '#000000', card: '#0D0F14', line: 'rgba(106,141,204,.30)',
                brand: '#6A8DCC', dark: '#3E64A5', soft: 'rgba(106,141,204,.15)', on: '#000000', cta: '#3E64A5', ctaDark: '#2F4E85', onCta: '#ffffff' },
    // Infinity Wear (roupa masculina/calçados): prata e dourado sobre preto; dourado c/ texto preto 8,6:1
    infinitywear: { bg: '#000000', card: '#0D0D0D', line: 'rgba(201,160,64,.30)',
                brand: '#C9A040', dark: '#A9852F', soft: 'rgba(201,160,64,.15)', on: '#000000' },
    // Ótica Pizani — logo preto em traço fino sobre branco; botão preto com texto branco (~19:1)
    oticapizani: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6E6E6',
                brand: '#1A1A1A', dark: '#000000', soft: 'rgba(26,26,26,.06)', on: '#ffffff' },
    // Dyfe: logo creme e amarelo sobre azul-lavanda chapado; fundo igual ao do logo, preço e botão em marinho (4,7:1 no fundo, 14:1 no cartão), texto do botão branco
    dyfe: { bg: '#8291D2', card: '#FFFFFF', line: 'rgba(30,39,87,.22)',
                brand: '#1E2757', dark: '#141B40', soft: 'rgba(30,39,87,.10)', on: '#ffffff' },
    // Gata Manhosa: logo branco e rosa-pink sobre preto chapado; fundo preto igual ao logo, preço em pink #DD3197 (4,9:1 no fundo), botão em pink fechado #C92A88 com texto branco (5,0:1)
    gatamanhosa: { bg: '#000000', card: '#101010', line: 'rgba(221,49,151,.30)',
                brand: '#DD3197', dark: '#B8237A', soft: 'rgba(221,49,151,.14)', on: '#ffffff', cta: '#C92A88', ctaDark: '#A81F72', onCta: '#ffffff' },
    // Óticas Centro Visual — marinho e azul-turquesa do logo; logo em fundo azul bem claro → bg igual; botão marinho com texto branco (~13:1)
    oticascentrovisual: { bg: '#EAF5FD', card: '#FFFFFF', line: '#D3E5F3',
                brand: '#0C3054', dark: '#082440', soft: 'rgba(84,192,192,.14)', on: '#ffffff' },
    // Ótica FagLux (Avaré/SP): preto e dourado do logo; botão preto, preço dourado (5,35:1)
    oticafaglux: { bg: '#FFFFFF', card: '#FFFFFF', line: '#EFE6D8',
                brand: '#8A641E', dark: '#6E4F17', soft: 'rgba(138,100,30,.10)', on: '#ffffff', cta: '#1A1A1A', ctaDark: '#000000', onCta: '#ffffff' },
    // Cantieri — logo preto sobre branco; botão preto com texto branco (~18:1)
    cantieri: { bg: '#FFFFFF', card: '#FFFFFF', line: '#E6E6E6',
                brand: '#141414', dark: '#000000', soft: 'rgba(20,20,20,.07)', on: '#ffffff' },
    // Tu Linda — semijoias; logo dourado sobre rosa chapado -> fundo = rosa do logo; marrom-dourado fechado p/ contraste (~5,5:1 no rosa, ~8:1 com branco)
    tulinda: { bg: '#FDBDC6', card: '#FFFFFF', line: '#F3A9B5',
                brand: '#6E4410', dark: '#55340B', soft: 'rgba(110,68,16,.10)', on: '#ffffff' },
    // Jéssica Valentim — logo azul-ardósia sobre branco; contraste ~6,4:1 com branco
    jessicavalentim: { bg: '#FFFFFF', card: '#FFFFFF', line: '#DDE5EC',
                brand: '#3D6080', dark: '#2C4760', soft: 'rgba(61,96,128,.10)', on: '#ffffff' }
  };

  // ─────────── Tema ───────────
  // O lojista escolhe 5 cores; as outras (hover, borda, transparencias) saem
  // daqui. Pedir 10 cores a quem so quer "azul e amarelo" nao termina bem.
  function hexRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function escurece(hex, fator) {
    const c = hexRgb(hex);
    if (!c) return hex;
    return '#' + c.map(v => Math.max(0, Math.round(v * (1 - fator)))
      .toString(16).padStart(2, '0')).join('');
  }
  function comAlfa(hex, a) {
    const c = hexRgb(hex);
    return c ? 'rgba(' + c.join(',') + ',' + a + ')' : hex;
  }
  // contraste WCAG: e o que diz se o texto do botao vai ser legivel
  function contraste(a, b) {
    const rel = hex => {
      const c = hexRgb(hex);
      if (!c) return null;
      const l = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
      return .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    };
    const x = rel(a), y = rel(b);
    if (x === null || y === null) return null;
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }

  // Padrao da loja (codigo) + o que o lojista salvou (banco). O banco manda.
  // Cores padrao do app (as mesmas do :root). Servem de base pra loja que nao
  // tem paleta propria no codigo: sem isto, loja nova ficava sem a secao de
  // aparencia justamente por nunca ter sido personalizada.
  const TEMA_PADRAO = { bg: '#f6f4fb', card: '#ffffff', line: '#ece9f1',
                        brand: '#6d3bef', dark: '#4d24bd', soft: '#f1ecfe', on: '#ffffff' };

  function temaEfetivo() {
    const base = ACENTOS[STORE_SLUG] || TEMA_PADRAO;
    const salvo = (storeRow && storeRow.tema) || null;
    const t = Object.assign({}, base, salvo || {});
    if (!t.bg || !t.card || !t.brand) return base;
    // derivados: so recalcula o que o lojista nao definiu explicitamente
    const cta = t.cta || t.brand;
    return {
      bg: t.bg, card: t.card,
      line: t.line || comAlfa(t.brand, .22),
      brand: t.brand,
      dark: t.dark || escurece(t.brand, .18),
      soft: t.soft || comAlfa(t.brand, .12),
      on: t.on || '#ffffff',
      cta: cta,
      ctaDark: t.ctaDark || escurece(cta, .18),
      onCta: t.onCta || t.on || '#ffffff'
    };
  }

  // Tamanho do logo salvo pelo lojista (tema.logoEscala). Fora da faixa = padrão.
  function escalaLogoSalva() {
    const v = Number(storeRow && storeRow.tema && storeRow.tema.logoEscala);
    return v >= 0.5 && v <= 4 ? v : 1;
  }

  // 20/10/2026: posição do logo (esquerda/centro) e logo ocupando o topo inteiro, escolhidos no painel.
  function logoLayoutSalvo() {
    const t = (storeRow && storeRow.tema) || {};
    return { centro: t.logoPos === 'centro', cheio: t.logoCheio === true };
  }
  // 27/10/2026 (Lucas): visual "App" — categorias em bolinhas com ícone, carrossel de ofertas e
  // cards com o botão "Provar" embaixo do preço. Liga por loja: tema.layout = 'app' (sem deploy).
  // Ícone de cada categoria em tema.catImgs { "Feminino": "assets/cat/rever/feminino.png" };
  // categoria sem ícone usa a foto do produto mais recente dela.
  // 28/10 (Lucas): App virou o padrão de todos os catálogos; tema.layout = 'classico' volta ao antigo.
  function layoutApp() { return !!storeRow && !(storeRow.tema && storeRow.tema.layout === 'classico'); }
  function iconeCategoria(c) {
    const m = (storeRow && storeRow.tema && storeRow.tema.catImgs) || {};
    const k = Object.keys(m).find(x => x.localeCompare(c, 'pt-BR', { sensitivity: 'base' }) === 0);
    if (k) return m[k];
    const p = catalog.find(x => produtoTemCategoria(x, c) && x.img);
    return p ? p.img : '';
  }
  // salvar/restaurar as cores no painel não pode apagar o layout escolhido
  function extrasDoTema() {
    const t0 = (storeRow && storeRow.tema) || {}, x = {};
    ['layout', 'catImgs', 'blocos', 'slides', 'soLogo', 'fotoInteira', 'msgWhats', 'catsFixas', 'fonteGrande', 'textos', 'whatsapps', 'instagram', 'bannerProporcao'].forEach(k => { if (t0[k] != null) x[k] = t0[k]; });
    return x;
  }
  function aplicaTema(cor) {
    const el = document.documentElement;
    el.classList.toggle('layout-app', layoutApp());
    el.style.setProperty('--logo-escala', String(escalaLogoSalva()));
    { const ly = logoLayoutSalvo(); el.classList.toggle('logo-centro', ly.centro); el.classList.toggle('logo-cheio', ly.cheio); }
    const ac0 = temaEfetivo();
    // Quem manda no tema é o FUNDO, não a cor da marca. O vermelho da Valter é
    // escuro, mas o catálogo dela é branco — sem isto entrava o tema escuro e,
    // com ele, borda branca em fundo branco e o logo do rodapé sumindo.
    const lum = luminancia(ac0 ? ac0.bg : cor);
    const escuro = lum !== null && lum < 60;
    el.classList.toggle('tema-escuro', escuro);
    if (escuro) {
      el.style.setProperty('--brand', '#ffffff');
      el.style.setProperty('--brand-dark', '#e6e6e6');
      el.style.setProperty('--brand-soft', 'rgba(255,255,255,.10)');
    } else if (cor) {
      el.style.setProperty('--brand', cor);
    }
    const ac = ac0;
    if (ac) {
      // depois do tema, porque sobrescreve o que ele acabou de definir
      el.style.setProperty('--brand', ac.brand);
      el.style.setProperty('--brand-dark', ac.dark);
      el.style.setProperty('--brand-soft', ac.soft);
      el.style.setProperty('--on-brand', ac.on);
      el.style.setProperty('--bg', ac.bg);
      el.style.setProperty('--card', ac.card);
      el.style.setProperty('--line', ac.line);
      // loja sem `cta` nao define a variavel: o CSS cai no --brand sozinho
      if (ac.cta) {
        el.style.setProperty('--cta', ac.cta);
        el.style.setProperty('--cta-dark', ac.ctaDark || ac.cta);
        el.style.setProperty('--on-cta', ac.onCta || '#ffffff');
      } else {
        // loja que tirou a cor propria do botao volta a seguir a marca
        el.style.removeProperty('--cta');
        el.style.removeProperty('--cta-dark');
        el.style.removeProperty('--on-cta');
      }
      document.body.style.background = ac.bg;
    }
  }

  // 23/11/2026 (Lucas): foto inteira é escolha de cada produto; sem escolha, segue o tema da loja.
  function fotoInteiraDe(p) {
    if (p && p.fotoInteira != null) return !!p.fotoInteira;
    return !!(storeRow && storeRow.tema && storeRow.tema.fotoInteira);
  }
  function aplicaPreviaFotoInteira() {
    const up = $('#admin-uploader'), ck = $('#admin-foto-inteira');
    if (up && ck) up.classList.toggle('foto-inteira', ck.checked);
  }
  let adminFotoInteiraMexeu = false;
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'admin-foto-inteira') { adminFotoInteiraMexeu = true; aplicaPreviaFotoInteira(); } });

  async function loadCatalog() {
    if (!storeRow) return catalog;
    const rows = await sbGet('pl_catalog_products?store_id=eq.' + storeRow.id +
      '&is_active=eq.true&select=*,pl_catalog_product_images(id,url,is_primary,position,variant_name)' +
      '&order=position.asc,created_at.desc');
    carregou = true;
    // 27/11/2026 (Lucas): estoque zerado some da vitrine. Estoque vazio (null) = loja não controla, continua aparecendo.
    // Produto com tamanhos e todos zerados também some.
    const disponivel = p => !(p.estoque != null && p.estoque <= 0) &&
      !(Array.isArray(p.tamanhos) && p.tamanhos.length && !p.tamanhos.some(x => Number(x.q) > 0));
    catalog = resolveKits(mapCatalogRows(rows).filter(disponivel), true);
    save();
    return catalog;
  }

  // ─────────── Kits ───────────
  function ehKit(p) { return !!(p && p.kit && p.kit.length); }
  // Peças que ainda existem na lista (peça apagada ou em rascunho some sozinha).
  function itensDoKit(p, lista) {
    return (p && p.kit || []).map(id => (lista || catalog).find(x => x.id === id)).filter(Boolean);
  }
  function somaDoKit(p, lista) {
    return itensDoKit(p, lista).reduce((t, i) => t + (numeroPositivo(precoProduto(i)) ? precoProduto(i) : 0), 0);
  }
  // Kit sem foto própria usa a das peças. Na vitrine (mostrarDesconto), se o
  // lojista não pôs promoção, mostra "DE soma das peças POR preço do kit".
  // No painel NÃO mexe no preço, senão o formulário de edição abre errado.
  function resolveKits(lista, mostrarDesconto) {
    lista.forEach(p => {
      if (!ehKit(p)) return;
      const itens = itensDoKit(p, lista);
      if (!p.img && itens.length) { p.img = itens[0].img; p.imgs = itens.map(i => i.img).filter(Boolean); }
      if (mostrarDesconto && !temOferta(p)) {
        const soma = somaDoKit(p, lista), preco = precoProduto(p);
        if (numeroPositivo(preco) && soma > preco) { p.price = preco; p.originalPrice = soma; }
      }
    });
    return lista;
  }

  function mapCatalogRows(rows) {
    return (rows || []).map(r => {
      const imgs = (r.pl_catalog_product_images || [])
        .slice().sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || (a.position || 0) - (b.position || 0));
      const urls = imgs.map(x => x.url).filter(Boolean);
      const cats = normalizaCategorias(Array.isArray(r.categorias_vitrine) && r.categorias_vitrine.length
        ? r.categorias_vitrine : [r.categoria_vitrine]);
      return {
        id: r.id, active: r.is_active !== false, featured: !!r.is_featured, name: r.name, price: r.price == null ? null : Number(r.price),
        originalPrice: r.original_price == null ? null : Number(r.original_price), img: urls[0] || '',
        imgs: urls,                       // a galeria e as referências da prova saem daqui
        imgIds: imgs.map(x => x.id).filter(Boolean),   // quais apagar quando trocar a foto
        imageMeta: imgs.map(x => ({ id: x.id, url: x.url, variantName: (x.variant_name || '').trim() })),
        desc: r.description || '', unit: r.unit_name || '',
        estoque: r.estoque == null ? null : Number(r.estoque),   // null = loja não controla
        tamanhos: normalizaTamanhos(r.tamanhos),   // 26/11/2026: [{t:'39', q:1}] — vazio = sem tamanho
        position: Number(r.position) || 0,  // ordem definida pelo lojista (setas ↑↓)
        kit: Array.isArray(r.kit_itens) ? r.kit_itens : [],   // kit = ids das peças; vazio = produto normal
        subvariantes: Array.isArray(r.subvariantes) ? r.subvariantes : [],   // 21/12/2026: [{nome, valor, parcela}] opções com preço próprio (loja com sacola)
        createdAt: r.created_at || '',
        cat: cats[0] || '',                 // compatibilidade com caches e links antigos
        cats: cats,                         // o produto pode aparecer em varias categorias
        parcelas: Number(r.parcelas) || 0,
        installmentInterestRate: Number(r.installment_interest_rate) || 0,
        fotoInteira: r.foto_inteira == null ? null : !!r.foto_inteira,   // null = segue o padrão da loja
        categoria: categoriaDe(r)
      };
    });
  }

  let cargaInicial = null;   // promessa da 1a carga: o login espera por ela

  let ultimaCarga = 0, novasTentativas = 0, timerNovaTentativa = null;
  async function refreshFromServer() {
    clearTimeout(timerNovaTentativa);
    try {
      await loadStore();
      if (!storeRow) return;
      await loadCatalog();
      renderStore(); renderCatalog();
      aplicaPermissoes(); atualizaDono();   // quem é dono só dá pra saber com a loja carregada
      atualizaLimite();     // o whatsapp da loja (CTA do limite) so chega agora
      ultimaCarga = Date.now(); novasTentativas = 0;
    } catch (e) {
      console.warn('[Provou Catálogo] falha ao carregar do servidor:', e);
      // Sem isto a tela ficava no cache do aparelho (sem os produtos novos) até
      // alguém recarregar na mão. Agora insiste sozinho, em silêncio.
      if (novasTentativas === 0) toast('Conexão lenta — atualizando o catálogo…');
      if (novasTentativas < 8) {
        novasTentativas++;
        timerNovaTentativa = setTimeout(refreshFromServer, 10000 + novasTentativas * 5000);
      }
    }
  }

  // Tela "segura" pra atualizar/recarregar: vitrine ou página do produto. No meio
  // de uma prova, pagamento ou do formulário do painel, nunca.
  function telaTranquila() {
    const s = document.querySelector('.screen.active');
    return !s || s.dataset.screen === 'catalog' || s.dataset.screen === 'product';
  }

  // Versão nova do site publicada? O nginx não manda Cache-Control, então o
  // navegador pode segurar o index.html antigo (com o app.js antigo) por horas.
  // Compara o ?v= da página aberta com o do servidor e recarrega uma vez.
  const linkCssAberto = document.querySelector('link[href*="styles.css?v="]');
  const VERSAO_ABERTA = ((linkCssAberto && linkCssAberto.getAttribute('href')) || '').replace(/.*[?&]v=(\d+).*/, '$1');
  async function checaVersaoNova() {
    if (!/^\d+$/.test(VERSAO_ABERTA) || !telaTranquila()) return;
    try {
      const r = await fetch(location.pathname + '?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = ((await r.text()).match(/styles\.css\?v=(\d+)/) || [])[1];
      let jaTentou = null;
      try { jaTentou = sessionStorage.getItem('pl_cat_versao_recarregada'); } catch (e) {}
      if (v && v !== VERSAO_ABERTA && jaTentou !== v) {
        try { sessionStorage.setItem('pl_cat_versao_recarregada', v); } catch (e) {}
        location.reload();
      }
    } catch (e) {}
  }

  // Celular reabre a aba antiga (ou volta do WhatsApp) com a lista de horas
  // atrás: ao voltar pra aba, busca de novo se a última carga for velha.
  function aoVoltarPraAba() {
    if (document.visibilityState !== 'visible' || !telaTranquila()) return;
    checaVersaoNova();
    if (Date.now() - ultimaCarga > 60000) refreshFromServer();
  }
  document.addEventListener('visibilitychange', aoVoltarPraAba);
  window.addEventListener('pageshow', ev => { if (ev.persisted) aoVoltarPraAba(); });

  // Reduz a foto antes de subir: celular manda 4MB+, o catálogo não precisa disso.
  // Três tentativas, porque foto que o navegador não abre falhava ANTES de sair
  // do aparelho ("Não consegui ler a foto") e nem chegava no servidor — a Clay &
  // Ali passou 2 semanas sem cadastrar nada assim:
  //   1) abrir normal;  2) HEIC (padrão do iPhone; Chrome/Android/Windows não
  //   abrem) → converte pra JPG;  3) createImageBitmap (alguns celulares falham
  //   no <img> com foto muito grande).
  async function compressImage(file) {
    if (!file) return null;
    const direto = await comprimeViaImg(file);
    if (direto) return direto;
    let fonte = file;
    if (ehHeic(file)) {
      try { fonte = await heicParaJpeg(file); }
      catch (e) { console.warn('[Provou Catálogo] não converti o HEIC:', e); }
      const convertida = fonte !== file ? await comprimeViaImg(fonte) : null;
      if (convertida) return convertida;
    }
    return comprimeViaBitmap(fonte);
  }

  function ehHeic(file) {
    return /hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || '');
  }
  let heicLib = null;
  function carregaHeic() {
    if (window.heic2any) return Promise.resolve();
    if (!heicLib) heicLib = new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
      s.onload = ok;
      s.onerror = () => { heicLib = null; falha(new Error('heic2any não carregou')); };
      document.head.appendChild(s);
    });
    return heicLib;
  }
  async function heicParaJpeg(file) {
    await carregaHeic();
    const out = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    return Array.isArray(out) ? out[0] : out;
  }

  // Redimensiona pro MAX_UPLOAD_PX e exporta JPEG (base64 sem o cabeçalho).
  function exportaJpeg(fonte, w, h) {
    return new Promise(resolve => {
      try {
        if (!w || !h) { resolve(null); return; }
        const sc = Math.min(1, MAX_UPLOAD_PX / Math.max(w, h));
        const c = document.createElement('canvas');
        c.width = Math.round(w * sc); c.height = Math.round(h * sc);
        const ctx = c.getContext('2d');
        // PNG com fundo transparente vira PRETO ao exportar JPEG — pinta branco antes.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(fonte, 0, 0, c.width, c.height);
        c.toBlob(blob => {
          if (!blob) { resolve(null); return; }
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || '').split(',')[1] || null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        }, 'image/jpeg', JPEG_QUALITY);
      } catch (e) { resolve(null); }
    });
  }
  function comprimeViaImg(file) {
    return new Promise(resolve => {
      try {
        const img = new Image();
        img.decoding = 'async';
        const u = URL.createObjectURL(file);
        img.onload = function () {
          URL.revokeObjectURL(u);
          exportaJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height).then(resolve);
        };
        img.onerror = function () { URL.revokeObjectURL(u); resolve(null); };
        img.src = u;
      } catch (e) { resolve(null); }
    });
  }
  async function comprimeViaBitmap(file) {
    if (!window.createImageBitmap) return null;
    try {
      const bmp = await createImageBitmap(file);
      const r = await exportaJpeg(bmp, bmp.width, bmp.height);
      if (bmp.close) bmp.close();
      return r;
    } catch (e) { return null; }
  }

  // fallback SVG quando a imagem externa falha
  function fallbackSvg(label) {
    const t = encodeURIComponent((label || '?').slice(0, 14));
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%236d3bef'/><stop offset='1' stop-color='%23a06bff'/></linearGradient></defs><rect width='400' height='400' fill='url(%23g)'/><text x='50%' y='52%' font-family='Hanken Grotesk, sans-serif' font-size='26' fill='white' text-anchor='middle' opacity='.9'>${t}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + svg;
  }
  function bindImg(imgEl, src, label) {
    imgEl.onerror = function () { imgEl.onerror = null; imgEl.src = fallbackSvg(label); };
    imgEl.src = src || fallbackSvg(label);
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  // ─────────── Router ───────────
  const PROVA_MODAL = ['tryon', 'loading', 'result', 'lentes'];
  // fundo + X do cartão do provador (catálogo App). Fechar volta pro produto; gerando não fecha.
  {
    const fundo = document.createElement('div'); fundo.className = 'pv-fundo';
    fundo.addEventListener('click', () => { if (!document.documentElement.classList.contains('pv-modal-gerando')) show('product'); });
    document.body.appendChild(fundo);
    PROVA_MODAL.forEach(n => {
      const tela = document.querySelector('.screen[data-screen="' + n + '"]'); if (!tela) return;
      const x = document.createElement('button'); x.type = 'button'; x.className = 'pv-x'; x.setAttribute('aria-label', 'Fechar provador'); x.textContent = '×';
      x.addEventListener('click', () => { clearTimeout(pixTimer); show('product'); });
      tela.insertBefore(x, tela.firstChild);
      if (n === 'tryon') { const tp = document.createElement('div'); tp.className = 'pv-topo'; tp.hidden = true; tp.innerHTML = '<img alt="">'; x.after(tp); }
    });
  }
  // 09/12/2026 (Lucas, Ótica Maldonado): produto com variantes por foto (ex.: "Lente transparente" / "Com clip-on (lente solar)")
  // -> a cliente escolhe DENTRO do provador qual versão vai provar; a prova sai da foto escolhida (fotoSel).
  function montaEscolhaProvador() {
    const box = document.getElementById('tryon-variante'), lista = document.getElementById('tv-opcoes');
    if (!box || !lista) return;
    lista.textContent = '';
    const meta = (current && current.imageMeta) || [];
    const fotos = (current && current.imgs && current.imgs.length ? current.imgs : [current && current.img]).filter(Boolean);
    const ops = meta.map((m, i) => ({ i: i, nome: String(m.variantName || '').trim(), url: fotos[i] || m.url })).filter(o => o.nome && o.url);
    box.hidden = ops.length < 2;
    if (box.hidden) return;
    if (!ops.some(o => o.i === fotoSel)) fotoSel = ops[0].i;
    ops.forEach(o => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tv-op' + (o.i === fotoSel ? ' sel' : '');
      const im = document.createElement('img'); im.alt = o.nome; bindImg(im, o.url, current.name);
      const sp = document.createElement('span'); sp.textContent = o.nome;
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener('click', () => {
        fotoSel = o.i;
        lista.querySelectorAll('.tv-op').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel');
        try { bindImg($('#p-img'), o.url, current.name); $$('#p-thumbs .p-thumb').forEach((x, k) => x.classList.toggle('sel', k === o.i)); } catch (e) {}
      });
      lista.appendChild(b);
    });
  }
  function show(name) {
    if (name === 'tryon') gtmEvento('provador_aberto', gtmProduto(current));
    if (name === 'tryon') { try { montaEscolhaProvador(); } catch (e) {} }
    if (name === 'tryon' && lojaDeRoupa()) { const tx = document.querySelector('#screen-tryon .tryon-box > .muted'); if (tx) tx.textContent = 'Informe seu WhatsApp e envie uma foto de corpo inteiro, de frente e com boa luz.'; }
    // sair do produto tira o ?p= da URL: senão o lojista copia da barra achando
    // que é o link do catálogo e manda o cliente pra um modelo só
    if (name === 'catalog' && new URLSearchParams(location.search).get('p')) {
      try { history.pushState({}, '', linkCategoria(catFiltro)); } catch (e) {}
    }
    if (name === 'catalog' && STORE.name) document.title = STORE.name;
    // 28/10 (Lucas): no catálogo App a prova toda acontece EM CIMA da página do produto,
    // num cartão arredondado como o provador das lojas online — a tela de baixo não sai.
    if (layoutApp() && PROVA_MODAL.includes(name)) {
      $$('.screen').forEach(s => { if (PROVA_MODAL.includes(s.dataset.screen)) s.classList.toggle('active', s.dataset.screen === name); });
      document.documentElement.classList.add('pv-modal');
      document.documentElement.classList.toggle('pv-modal-gerando', name === 'loading');
      { // logo da loja no topo do cartão, como no provador das lojas
        const tl = document.querySelector('#screen-tryon .pv-topo img'), t = storeRow && storeRow.tema;
        const src = (t && typeof t.soLogo === 'string' && t.soLogo) || (storeRow && storeRow.logo_url) || '';
        if (tl && src && tl.getAttribute('src') !== src) tl.src = src;
        if (tl) tl.parentNode.hidden = !src;
      }
      const tela = document.querySelector('.screen[data-screen="' + name + '"]'); if (tela) tela.scrollTop = 0;
      return;
    }
    document.documentElement.classList.remove('pv-modal', 'pv-modal-gerando');
    $$('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
    document.getElementById('app').scrollTop = 0;
    window.scrollTo(0, 0);
  }

  // ─────────── Catálogo ───────────
  function renderStore() {
    const ss = $('#s-store'); if (ss) ss.textContent = STORE.name;
  }
  // Categoria escolhida no filtro ('' = todas). Não vai pro localStorage de
  // propósito: quem volta ao catálogo espera ver a vitrine inteira.
  let catFiltro = '';
  let buscaProduto = '';
  let adminCategoriasSelecionadas = [];

  function textoBusca(valor) {
    return String(valor || '').trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  // Sem limite de quantidade de categorias (por produto e por loja), a pedido
  // do Lucas em 01/10/2026. O teto antigo de 20 sumia com a categoria nova sem
  // aviso. MAX_CATS_LOJA ficou só pra não mexer nas chamadas.
  const MAX_CATS_LOJA = Infinity;
  function normalizaCategorias(valores, limite) {
    const max = limite || Infinity;
    const saida = [];
    (Array.isArray(valores) ? valores : []).forEach(valor => {
      const nome = String(valor || '').trim().replace(/\s+/g, ' ').slice(0, 50);
      if (!nome || saida.some(x => x.localeCompare(nome, 'pt-BR', { sensitivity: 'base' }) === 0)) return;
      if (saida.length < max) saida.push(nome);
    });
    return saida;
  }

  function produtoTemCategoria(produto, categoria) {
    const cats = produto.cats && produto.cats.length ? produto.cats : [produto.cat];
    return cats.some(c => String(c).localeCompare(categoria, 'pt-BR', { sensitivity: 'base' }) === 0);
  }

  function categoriasDaLoja(comVazias) {
    const vistas = normalizaCategorias(catalog.flatMap(p => p.cats && p.cats.length ? p.cats : [p.cat]), MAX_CATS_LOJA);
    const salvas = normalizaCategorias(storeRow && storeRow.categorias_ordem, MAX_CATS_LOJA);
    const ordenadas = [];
    salvas.forEach(nome => {
      const real = vistas.find(c => c.localeCompare(nome, 'pt-BR', { sensitivity: 'base' }) === 0);
      if (real && ordenadas.indexOf(real) === -1) ordenadas.push(real);
      // criada no painel e ainda sem produto: só o lojista vê
      else if (!real && comVazias && ordenadas.indexOf(nome) === -1) ordenadas.push(nome);
    });
    vistas.filter(c => ordenadas.indexOf(c) === -1)
      .sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach(c => ordenadas.push(c));
    return ordenadas;
  }

  // Catálogo de exemplo (22/10/2026, Lucas): o visitante escolhe o que quer provar — óculos, roupa ou boné.
  // Cada tipo vai pro gerador certo (categoriaDe). Só aparece nas lojas listadas aqui.
  const LOJAS_TIPOS = new Set(['provoulevou']);
  const TIPOS = [['oculos', 'Óculos'], ['roupa', 'Roupa'], ['bone', 'Boné']];
  let tipoFiltro = 'oculos';
  try { const _t = new URLSearchParams(location.search).get('tipo'); if (TIPOS.some(x => x[0] === _t)) tipoFiltro = _t; } catch (e) {}
  const usaTipos = () => LOJAS_TIPOS.has(STORE_SLUG);
  const doTipo = p => !usaTipos() || categoriaDe(p) === tipoFiltro;
  function renderTipos() {
    const box = $('#cat-filtros');
    if (!box) return;
    let bar = $('#tipo-filtros');
    if (!usaTipos()) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'tipo-filtros'; bar.className = 'tipo-filtros';
      box.parentNode.insertBefore(bar, box);
    }
    bar.textContent = '';
    const tit = document.createElement('div'); tit.className = 'tipo-tit'; tit.textContent = 'O que você quer provar?';
    const linha = document.createElement('div'); linha.className = 'tipo-linha';
    TIPOS.forEach(([k, rot]) => {
      if (!catalog.some(p => categoriaDe(p) === k)) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tipo-chip' + (k === tipoFiltro ? ' sel' : ''); b.textContent = rot;
      b.addEventListener('click', () => { tipoFiltro = k; catFiltro = ''; renderCatalog(); });
      linha.appendChild(b);
    });
    bar.appendChild(tit); bar.appendChild(linha);
  }

  function renderFiltros() {
    const box = $('#cat-filtros');
    if (!box) return;
    renderTipos();
    const cats = usaTipos()
      ? categoriasDaLoja().filter(c => catalog.some(p => doTipo(p) && produtoTemCategoria(p, c)))
      : categoriasDaLoja();
    // uma categoria só não é filtro: não há o que separar
    if (cats.length < 2) { box.hidden = true; box.textContent = ''; return; }
    if (cats.indexOf(catFiltro) === -1) catFiltro = '';
    box.hidden = false;
    box.textContent = '';
    box.classList.toggle('cat-stories', layoutApp());
    if (layoutApp()) {
      [''].concat(cats).forEach(c => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cat-story' + (c === catFiltro ? ' sel' : '');
        const r = document.createElement('span'); r.className = 'cs-r';
        const img = document.createElement('img'); img.alt = '';
        const src = c ? iconeCategoria(c) : (storeRow && storeRow.logo_url);
        if (src) img.src = src; else r.classList.add('vazio');
        if (!c) r.classList.add('todos');
        r.appendChild(img);
        const nome = document.createElement('span'); nome.className = 'cs-n'; nome.textContent = c || 'Todos';
        b.append(r, nome);
        b.addEventListener('click', () => {
          catFiltro = c;
          try { history.pushState({ cat: c }, '', linkCategoria(c)); } catch (e) {}
          renderCatalog();
        });
        box.appendChild(b);
      });
      return;
    }
    [''].concat(cats).forEach(c => {
      const b = document.createElement('button');
      b.className = 'cat-chip' + (c === catFiltro ? ' sel' : '');
      b.textContent = c || 'Todos';
      b.addEventListener('click', () => {
        catFiltro = c;
        try { history.pushState({ cat: c }, '', linkCategoria(c)); } catch (e) {}
        renderCatalog();
      });
      box.appendChild(b);
    });
  }

  function renderCatalog() {
    gtmLista();
    const grid = $('#catalog-grid');
    grid.innerHTML = '';
    const termo = textoBusca(buscaProduto);
    // Link de unidade (?loja=alkatraz / ?u=): só os óculos daquela unidade.
    // Produto sem unidade aparece em todas (produto "geral" da loja).
    const fixa = unidadeFixa();
    let slugFixa = fixa ? slugUnidade(fixa.rotulo) : null;
    // Só filtra se algum produto usa MESMO essa unidade. Na Charme Prime o link
    // é "Charme Prime"/"Órbita" mas o cadastro diz "Matriz" — filtrar escondia
    // 7 de 10 produtos dos dois links.
    if (slugFixa && !catalog.some(p => p.unit && unidadesDaLoja().some(u => slugUnidade(u.rotulo) === slugUnidade(p.unit)))) slugFixa = null;   // 27/11: só desliga o filtro se a loja não usa NENHUMA unidade oficial (antes: se a unidade do link não tinha produto)
    if (LOJAS_UNIDADE_SEM_FILTRO.has(STORE_SLUG)) slugFixa = null;   // 01/12 (Lucas): Magrini mostra as armações de todas as unidades em todos os links
    const visiveis = catalog.filter(p =>
      doTipo(p) &&
      (!catFiltro || produtoTemCategoria(p, catFiltro)) &&
      (!termo || textoBusca(p.name).includes(termo)) &&
      (!slugFixa || !p.unit || slugUnidade(p.unit) === slugFixa)
    ).sort((a, b) => Number(b.featured) - Number(a.featured) || (a.position - b.position));
    // 28/11/2026 (Lucas): no início, lente sai da grade das armações e vai para a seção "Lentes" logo abaixo.
    const ehLente = p => (p.cats || [p.cat]).some(c => /^lentes?\b/.test(semAcento(c))) || (/^lentes?\b/.test(semAcento(p.name)) && !/oculos|armac/.test(semAcento(p.name)));
    const naHome = !catFiltro && !termo;
    const lentesHome = naHome ? visiveis.filter(ehLente) : [];
    if (naHome) for (let i = visiveis.length - 1; i >= 0; i--) if (ehLente(visiveis[i])) visiveis.splice(i, 1);
    let secLentes = $('#catalog-lentes');
    if (!secLentes) { secLentes = document.createElement('section'); secLentes.id = 'catalog-lentes'; secLentes.className = 'catalog-lentes';
      const h = document.createElement('h2'); h.className = 'app-sec-tit'; h.textContent = 'Lentes'; h.style.margin = '24px 0 12px';
      const g = document.createElement('div'); g.className = grid.className; g.id = 'catalog-lentes-grid'; secLentes.append(h, g); grid.parentNode.insertBefore(secLentes, grid.nextSibling); }
    const gridLentes = $('#catalog-lentes-grid'); gridLentes.innerHTML = ''; secLentes.hidden = !lentesHome.length;
    [...visiveis, ...lentesHome].forEach(p => {
      const destino = lentesHome.includes(p) ? gridLentes : grid;
      // DOM seguro: nome do produto vem do lojista, nunca concatenar em HTML.
      const card = document.createElement('div');
      card.className = 'prod-card';
      const thumb = document.createElement('img');
      thumb.className = 'thumb'; thumb.alt = '';
      const body = document.createElement('div'); body.className = 'pc-body';
      const nome = document.createElement('div'); nome.className = 'pc-name'; nome.textContent = p.name;
      const precos = document.createElement('div'); precos.className = 'pc-prices';
      if (temOferta(p)) {
        const original = document.createElement('span'); original.className = 'pc-old-price'; original.textContent = layoutApp() ? brl(p.originalPrice) : precoOriginalTxt(p);
        precos.appendChild(original);
      }
      const preco = document.createElement('span'); preco.className = 'pc-price' + (temOferta(p) ? ' offer' : ''); preco.textContent = layoutApp() ? brl(precoProduto(p)) : precoAtualTxt(p);
      precos.appendChild(preco);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pc-try'; btn.textContent = layoutApp() ? 'Provar' : 'Provar virtualmente';
      if (ehLente(p)) btn.hidden = true;   // lente não se prova no rosto
      if (p.featured) {
        const selo = document.createElement('span'); selo.className = 'product-badge'; selo.textContent = 'Destaque'; body.appendChild(selo);
      }
      const kitItens = ehKit(p) ? itensDoKit(p) : [];
      if (ehKit(p)) {
        // Kit não vai direto pra prova (são várias peças): o botão abre o kit.
        const seloKit = document.createElement('span'); seloKit.className = 'product-badge kit-badge';
        seloKit.textContent = 'Kit · ' + kitItens.length + ' peças'; body.appendChild(seloKit);
        btn.textContent = 'Ver o kit';
      }
      body.append(nome);
      if (p.unit) {
        const unidade = document.createElement('span'); unidade.className = 'product-unit';
        unidade.textContent = 'Unidade: ' + p.unit; body.appendChild(unidade);
      }
      body.append(precos, btn);
      if (LOJAS_COMPRA_DIRETA.has(STORE_SLUG) || vendeOnline()) {
        const comprar = document.createElement('button');
        comprar.type = 'button'; comprar.className = 'pc-buy'; comprar.textContent = 'Comprar';
        comprar.addEventListener('click', ev => { ev.stopPropagation(); comprarDireto(p); });
        body.append(comprar);
      }
      card.append(thumb, body);
      if (layoutApp() && temOferta(p)) {
        const pct = Math.round((1 - precoProduto(p) / Number(p.originalPrice)) * 100);
        if (pct > 0 && pct <= 85) { const off = document.createElement('span'); off.className = 'pc-off'; off.textContent = '-' + pct + '%'; card.appendChild(off); }
      }
      bindImg(thumb, p.img, p.name);
      thumb.classList.toggle('inteira', fotoInteiraDe(p));
      // Botão leva DIRETO pra prova (menos um passo pro cliente).
      card.querySelector('.pc-try').addEventListener('click', ev => {
        ev.stopPropagation();
        if (ehKit(p)) openProduct(p); else startTryOn(p);
      });
      // Resto do card abre a página do produto (detalhe e compra).
      card.addEventListener('click', () => openProduct(p));
      destino.appendChild(card);
    });
    // "Seu catálogo está vazio" só depois que o servidor respondeu: antes disso
    // não se sabe se está vazio ou ainda carregando.
    const vazio = $('#catalog-empty');
    const buscaBox = $('#catalog-search');
    const buscaVazia = $('#catalog-search-empty');
    if (!catalog.length && !carregou) {
      for (let i = 0; i < 4; i++) {
        const sk = document.createElement('div');
        sk.className = 'prod-card esqueleto';
        sk.appendChild(document.createElement('div')).className = 'thumb';
        grid.appendChild(sk);
      }
    }
    renderSecoesApp(visiveis, termo);
    renderVitrineApp();
    if (vazio) vazio.hidden = !(carregou && catalog.length === 0);
    if (buscaBox) buscaBox.hidden = !catalog.length;
    if (buscaVazia) buscaVazia.hidden = !(carregou && catalog.length > 0 && visiveis.length === 0);
    grid.hidden = carregou && (catalog.length === 0 || visiveis.length === 0);
    // um só ponto redesenha chips e sugestões: quem chama renderCatalog não
    // precisa lembrar de nada
    renderFiltros();
    renderSugestoesCategoria();
    renderLinksCategoria();
    renderLinksUnidade();
  }

  // Layout App completo (vitrine-app.js): perfil, banner, bolinhas, Top 10 e barra de baixo.
  // A vitrine clássica continua montada por baixo (o painel do lojista usa), só fica escondida.
  function renderVitrineApp() {
    if (!window.PLVitrineApp) return;
    if (!layoutApp() || !storeRow) { window.PLVitrineApp.remove(); return; }
    const fixa = unidadeFixa();
    let slugFixa = fixa ? slugUnidade(fixa.rotulo) : null;
    if (slugFixa && !catalog.some(p => p.unit && unidadesDaLoja().some(u => slugUnidade(u.rotulo) === slugUnidade(p.unit)))) slugFixa = null;   // 27/11: só desliga o filtro se a loja não usa NENHUMA unidade oficial (antes: se a unidade do link não tinha produto)
    if (LOJAS_UNIDADE_SEM_FILTRO.has(STORE_SLUG)) slugFixa = null;   // 01/12 (Lucas): Magrini mostra as armações de todas as unidades em todos os links
    window.PLVitrineApp.render({
      loja: { slug: STORE_SLUG, nome: storeRow.display_name || STORE.name, logo: storeRow.logo_url || '', bio: storeRow.bio || '', whatsapp: storeRow.whatsapp || '' },
      tema: storeRow.tema || {},
      unidades: unidadesTema(),
      fotoInteira: fotoInteiraDe,
      catalog: catalog.filter(p => doTipo(p) && (!slugFixa || !p.unit || slugUnidade(p.unit) === slugFixa))
        .sort((a, b) => Number(b.featured) - Number(a.featured) || (a.position - b.position)),
      cats: categoriasDaLoja(),
      catInicial: catFiltro,
      secaoDe: usaSecoesPeca() ? secaoDe : null,
      ordemSecoes: SECOES_PECA.map(x => x[0]).concat('Outros'),
      icone: iconeCategoria, temCat: produtoTemCategoria, preco: precoProduto, temOferta: temOferta, brl: brl, ehKit: ehKit,
      abrir: p => openProduct(p),
      provar: p => { if (ehKit(p)) openProduct(p); else startTryOn(p); },
      comprar: p => comprarDireto(p),
      mudouCategoria: c => { catFiltro = c; gtmLista(); try { history.pushState({ cat: c }, '', linkCategoria(c)); } catch (e) {} },
      admin: () => { const b = $('#btn-admin'); if (b) b.click(); },
      subirBanner: f => subirBanner(f),
      sb: { url: SB_URL, key: SB_ANON },
      podeEditar: () => ehDono(),
      minhasProvas: minhasProvas,
      // 25/11/2026: o cliente apaga uma prova de "Minhas provas" (só some deste aparelho)
      removerProva: id => { try { localStorage.setItem(MINHAS_KEY, JSON.stringify(minhasProvas().filter(x => x && String(x.id) !== String(id)))); } catch (e) {} document.dispatchEvent(new CustomEvent('pl-minhas-provas')); },
      comprarProva: comprarMinhaProva,
      verProdutoProva: item => { const p = catalog.find(x => String(x.id) === String(item && item.pid)); if (p) openProduct(p); },
      escalaLogo: escalaLogoSalva,
      irVitrine: () => show('catalog'),
      aviso: m => toast(m),
      // salva só os blocos, sem mexer nas cores e no resto do tema
      salvarBlocos: async (cfg, extra) => {
        const tema = Object.assign({}, (storeRow && storeRow.tema) || {}, { blocos: cfg }, extra || {});
        const r = await fetch(WH_THEME, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ store_slug: STORE_SLUG, tema }) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (storeRow) storeRow.tema = tema;
        aplicaTema(storeRow && storeRow.primary_color);
      }
    });
  }

  // Layout App: carrossel "Ofertas" (só na vitrine inteira, sem busca) + título com a contagem.
  function renderSecoesApp(visiveis, termo) {
    const grid = $('#catalog-grid');
    let of = $('#app-ofertas'), tit = $('#app-titulo');
    if (!layoutApp()) { if (of) of.remove(); if (tit) tit.remove(); return; }
    if (!of) { of = document.createElement('section'); of.id = 'app-ofertas'; of.className = 'app-ofertas'; grid.parentNode.insertBefore(of, grid); }
    if (!tit) { tit = document.createElement('div'); tit.id = 'app-titulo'; tit.className = 'app-titulo'; grid.parentNode.insertBefore(tit, grid); }
    const ofertas = catalog.filter(p => doTipo(p) && temOferta(p) && !ehKit(p))
      .sort((a, b) => (precoProduto(a) / a.originalPrice) - (precoProduto(b) / b.originalPrice)).slice(0, 12);
    of.textContent = '';
    of.hidden = !!(catFiltro || termo) || ofertas.length < 2;
    if (!of.hidden) {
      const h = document.createElement('div'); h.className = 'app-sec-tit'; h.textContent = 'Ofertas';
      const lista = document.createElement('div'); lista.className = 'app-ofertas-lista';
      ofertas.forEach(p => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'app-oferta';
        const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
        const pct = Math.round((1 - precoProduto(p) / Number(p.originalPrice)) * 100);
        const off = document.createElement('span'); off.className = 'pc-off'; off.textContent = '-' + pct + '%';
        const nome = document.createElement('span'); nome.className = 'ao-n'; nome.textContent = p.name;
        const pr = document.createElement('span'); pr.className = 'ao-p'; pr.textContent = brl(precoProduto(p));
        b.append(img, nome, pr); if (pct > 0 && pct <= 85) b.appendChild(off);
        bindImg(img, p.img, p.name);
        b.addEventListener('click', () => openProduct(p));
        lista.appendChild(b);
      });
      of.append(h, lista);
    }
    tit.textContent = '';
    const t1 = document.createElement('span'); t1.textContent = catFiltro || (termo ? 'Resultado da busca' : 'Todos');
    const t2 = document.createElement('small'); t2.textContent = visiveis.length + (visiveis.length === 1 ? ' item' : ' itens');
    tit.append(t1, t2);
    tit.hidden = !visiveis.length;
  }

  {
    const campoBusca = $('#catalog-search-input');
    if (campoBusca) campoBusca.addEventListener('input', () => {
      buscaProduto = campoBusca.value;
      renderCatalog();
    });
  }

  // ─────────── Aparência (painel do lojista) ───────────
  const CAMPOS_TEMA = [['#tema-bg', '#tema-bg-code', 'bg'], ['#tema-card', '#tema-card-code', 'card'],
                       ['#tema-brand', '#tema-brand-code', 'brand'], ['#tema-cta', '#tema-cta-code', 'cta'],
                       ['#tema-oncta', '#tema-oncta-code', 'onCta']];

  function normalizaCodigoCor(valor) {
    const limpo = String(valor || '').trim().replace(/^#/, '').toUpperCase();
    return /^[0-9A-F]{6}$/.test(limpo) ? '#' + limpo : null;
  }

  function temaDosCampos() {
    const t = {};
    CAMPOS_TEMA.forEach(([sel, codigoSel, chave]) => {
      const el = $(sel), codigo = $(codigoSel);
      const hex = normalizaCodigoCor(codigo && codigo.value) || normalizaCodigoCor(el && el.value);
      if (hex) t[chave] = hex;
    });
    return t;
  }

  // Preenche os seletores com o que está valendo hoje.
  function renderTema() {
    const box = $('#tema-box');
    if (!box) return;
    const t = temaEfetivo();
    if (!t) { box.hidden = true; return; }
    box.hidden = false;
    CAMPOS_TEMA.forEach(([sel, codigoSel, chave]) => {
      const el = $(sel), codigo = $(codigoSel);
      const hex = normalizaCodigoCor(t[chave]);
      if (el && hex) el.value = hex;
      if (codigo && hex) codigo.value = hex;
    });
    renderLogoPreview();
    avisaContraste();
  }

  // Mostra o logo atual da loja no painel (ou "Sem logo").
  function renderLogoPreview() {
    const prev = $('#tema-logo-preview'), vazio = $('#tema-logo-vazio');
    const url = storeRow && storeRow.logo_url;
    if (prev) {
      if (url) { prev.src = url; prev.hidden = false; if (vazio) vazio.hidden = true; }
      else { prev.hidden = true; if (vazio) vazio.hidden = false; }
    }
    // prévia do topo (celular e computador) + controle no tamanho salvo
    const bloco = $('#tema-logo-tamanho');
    if (bloco) bloco.hidden = !url;
    ['#tema-logo-previa-cel', '#tema-logo-previa-pc'].forEach(s => { const im = $(s); if (im && url) im.src = url; });
    const rng = $('#tema-logo-escala');
    { const ly = logoLayoutSalvo(), cen = $('#tema-logo-centro'), che = $('#tema-logo-cheio');
      if (cen) cen.checked = ly.centro; if (che) che.checked = ly.cheio; }
    if (rng) { rng.value = String(Math.round(escalaLogoSalva() * 100)); previaLogoEscala(); }
  }

  // Mexe só na prévia (variável local da caixa), nunca no topo real do catálogo.
  function previaLogoEscala() {
    const rng = $('#tema-logo-escala'), val = $('#tema-logo-escala-valor'), box = $('#tema-logo-previas');
    if (!rng) return;
    const nomeTam = Number(rng.value) <= 85 ? 'Pequeno' : Number(rng.value) >= 125 ? 'Grande' : 'Médio';
    if (val) val.textContent = nomeTam;
    $$('.tema-logo-tam button').forEach(b => b.classList.toggle('sel', b.dataset.tam === nomeTam));
    if (box) box.style.setProperty('--logo-escala', String(Number(rng.value) / 100));
    const cen = $('#tema-logo-centro'), che = $('#tema-logo-cheio');
    if (box) { box.classList.toggle('logo-centro', !!(cen && cen.checked)); box.classList.toggle('logo-cheio', !!(che && che.checked)); }
    if (rng) rng.disabled = !!(che && che.checked);
  }
  {
    const rng = $('#tema-logo-escala');
    if (rng) rng.addEventListener('input', previaLogoEscala);
    // 27/10/2026 (Lucas): três tamanhos fixos em vez da barra deslizante
    $$('.tema-logo-tam button').forEach(b => b.addEventListener('click', () => { if (rng) { rng.value = b.dataset.v; previaLogoEscala(); } }));
    ['#tema-logo-centro', '#tema-logo-cheio'].forEach(s => { const e = $(s); if (e) e.addEventListener('change', previaLogoEscala); });
    const bv = $('#btn-logo-escala-voltar');
    if (bv) bv.addEventListener('click', () => {
      if (rng) rng.value = String(Math.round(escalaLogoSalva() * 100));
      { const ly = logoLayoutSalvo(), cen = $('#tema-logo-centro'), che = $('#tema-logo-cheio');
        if (cen) cen.checked = ly.centro; if (che) che.checked = ly.cheio; }
      previaLogoEscala();
    });
    const bs = $('#btn-logo-escala-salvar');
    if (bs && rng) bs.addEventListener('click', async () => {
      const txt = bs.textContent;
      bs.disabled = true; bs.textContent = 'Salvando…';
      try {
        // Guarda o que já estava no tema (cores) e só troca o tamanho.
        const escala = Math.min(4, Math.max(0.5, Number(rng.value) / 100));
        const cen = $('#tema-logo-centro'), che = $('#tema-logo-cheio');
        const tema = Object.assign({}, (storeRow && storeRow.tema) || {}, { logoEscala: escala,
          logoPos: cen && cen.checked ? 'centro' : 'esquerda', logoCheio: !!(che && che.checked) });
        const r = await fetch(WH_THEME, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ store_slug: STORE_SLUG, tema })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (storeRow) storeRow.tema = tema;
        aplicaTema(storeRow && storeRow.primary_color);
        toast('Logo salvo ✓');
      } catch (e) {
        console.warn('[Provou Catálogo] erro ao salvar tamanho do logo:', e);
        toast('Não consegui salvar. Tente de novo.');
      } finally {
        bs.disabled = false; bs.textContent = txt;
      }
    });
  }

  // Troca do logo: sobe a imagem pro Storage (webhook) e atualiza logo_url da
  // loja. Vale na hora, sem deploy — é o único jeito do lojista trocar sozinho.
  {
    const btn = $('#btn-trocar-logo'), inp = $('#input-logo');
    if (btn && inp) {
      btn.addEventListener('click', () => inp.click());
      inp.addEventListener('change', async e => {
        const file = (e.target.files || [])[0];
        if (!file) return;
        const txt = btn.textContent;
        btn.disabled = true; btn.textContent = 'Enviando…';
        try {
          const b64 = await compressImage(file);
          if (!b64) throw new Error('imagem inválida');
          const r = await fetch(WH_LOGO, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ store_slug: STORE_SLUG, mime: 'image/jpeg', image_b64: b64 })
          });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const d = await r.json();
          const url = (d && d.logo_url) ? d.logo_url + '?t=' + Date.now() : null;
          if (url && storeRow) storeRow.logo_url = url;
          // atualiza a prévia e o logo do cabeçalho na hora
          renderLogoPreview();
          const lg = $('#brand-logo'), nomeTxt = $('#brand-name');
          if (lg && url) {
            lg.onerror = function () { lg.onerror = null; lg.hidden = true; if (nomeTxt) nomeTxt.hidden = false; };
            lg.onload = function () { lg.hidden = false; if (nomeTxt) nomeTxt.hidden = true; };
            lg.src = url;
          }
          toast('Logo atualizado ✓');
        } catch (err) {
          console.warn('[Provou Catálogo] erro ao trocar logo:', err);
          toast('Não consegui trocar o logo. Tente de novo.');
        } finally {
          btn.disabled = false; btn.textContent = txt; inp.value = '';
        }
      });
    }
  }

  // Aviso, não bloqueio: a decisão é do lojista. Mas texto claro em botão claro
  // é o erro que mais aparece, e no celular sob sol vira botão invisível.
  function avisaContraste() {
    const av = $('#tema-alerta');
    if (!av) return;
    const t = temaDosCampos();
    const problemas = [];
    const cBotao = contraste(t.cta, t.onCta);
    if (cBotao !== null && cBotao < 4.5)
      problemas.push('o texto do botão quase some no fundo dele' +
                     ' (' + cBotao.toFixed(1) + ':1, o mínimo legível é 4,5:1)');
    const cPreco = contraste(t.brand, t.card);
    if (cPreco !== null && cPreco < 3)
      problemas.push('o preço fica difícil de ler sobre o cartão (' + cPreco.toFixed(1) + ':1)');
    av.hidden = problemas.length === 0;
    av.textContent = problemas.length ? 'Atenção: ' + problemas.join('; ') + '.' : '';
  }

  // Prévia ao vivo: pinta a tela inteira sem salvar nada.
  function previaTema() {
    const el = document.documentElement;
    const t = temaDosCampos();
    const cheio = Object.assign({}, temaEfetivo() || {}, t);
    el.style.setProperty('--bg', cheio.bg);
    el.style.setProperty('--card', cheio.card);
    el.style.setProperty('--brand', cheio.brand);
    el.style.setProperty('--brand-dark', escurece(cheio.brand, .18));
    el.style.setProperty('--brand-soft', comAlfa(cheio.brand, .12));
    el.style.setProperty('--line', comAlfa(cheio.brand, .22));
    el.style.setProperty('--cta', cheio.cta);
    el.style.setProperty('--cta-dark', escurece(cheio.cta, .18));
    el.style.setProperty('--on-cta', cheio.onCta);
    document.body.style.background = cheio.bg;
    // fundo escuro troca o tema inteiro, senão borda branca some em branco
    const l = luminancia(cheio.bg);
    el.classList.toggle('tema-escuro', l !== null && l < 60);
    avisaContraste();
  }

  CAMPOS_TEMA.forEach(([sel, codigoSel]) => {
    const el = $(sel), codigo = $(codigoSel);
    if (el) el.addEventListener('input', () => {
      if (codigo) codigo.value = String(el.value || '').toUpperCase();
      previaTema();
    });
    if (codigo) {
      codigo.addEventListener('input', () => {
        const hex = normalizaCodigoCor(codigo.value);
        codigo.classList.toggle('invalido', !hex);
        if (!hex || !el) return;
        codigo.value = hex;
        el.value = hex;
        previaTema();
      });
      codigo.addEventListener('blur', () => {
        const hex = normalizaCodigoCor(codigo.value) || normalizaCodigoCor(el && el.value);
        if (hex) codigo.value = hex;
        codigo.classList.remove('invalido');
      });
    }
  });

  {
    const bs = $('#btn-tema-salvar');
    if (bs) bs.addEventListener('click', async () => {
      const txt = bs.textContent;
      bs.disabled = true; bs.textContent = 'Salvando…';
      try {
        const tema = temaDosCampos();
        // as cores não levam o tamanho do logo: sem isto, salvar cor zerava o tamanho
        const esc = storeRow && storeRow.tema && storeRow.tema.logoEscala;
        if (esc) tema.logoEscala = esc;
        const t0 = (storeRow && storeRow.tema) || {};
        if (t0.logoPos) tema.logoPos = t0.logoPos;
        if (t0.logoCheio) tema.logoCheio = t0.logoCheio;
        Object.assign(tema, extrasDoTema());
        const r = await fetch(WH_THEME, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ store_slug: STORE_SLUG, tema })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (storeRow) storeRow.tema = tema;
        aplicaTema(storeRow && storeRow.primary_color);
        toast('Aparência salva ✓');
      } catch (e) {
        console.warn('[Provou Catálogo] erro ao salvar tema:', e);
        toast('Não consegui salvar. Tente de novo.');
      } finally {
        bs.disabled = false; bs.textContent = txt;
      }
    });

    const br = $('#btn-tema-reset');
    if (br) br.addEventListener('click', async () => {
      const txt = br.textContent;
      br.disabled = true; br.textContent = 'Restaurando…';
      try {
        const r = await fetch(WH_THEME, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ store_slug: STORE_SLUG, tema: Object.keys(extrasDoTema()).length ? extrasDoTema() : null })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (storeRow) storeRow.tema = Object.keys(extrasDoTema()).length ? extrasDoTema() : null;
        aplicaTema(storeRow && storeRow.primary_color);
        renderTema();
        toast('Aparência restaurada ✓');
      } catch (e) {
        console.warn('[Provou Catálogo] erro ao restaurar tema:', e);
        toast('Não consegui restaurar. Tente de novo.');
      } finally {
        br.disabled = false; br.textContent = txt;
      }
    });
  }

  // Link principal da loja (aba Links): sempre existe, então a aba nunca abre vazia.
  function renderLinkGeral() {
    const lista = $('#link-geral-lista');
    if (!lista) return;
    lista.textContent = '';
    // 22/12/2026: loja com domínio próprio conectado mostra o domínio dela e o link da Provou.
    const proprio = window.PLDominio ? window.PLDominio.ativo() : '';
    const daProvou = 'https://provoulevou.com.br/catalogo/?loja=' + encodeURIComponent(STORE_SLUG);
    const n = catalog.length + (catalog.length === 1 ? ' produto' : ' produtos');
    const links = proprio ? [['https://' + proprio, 'Seu domínio'], [daProvou, 'Link da Provou']] : [[daProvou, n]];
    links.forEach(([url, rotulo]) => {
      const item = document.createElement('div'); item.className = 'cat-link-item';
      const nome = document.createElement('span'); nome.className = 'cat-link-nome'; nome.textContent = url.replace(/^https?:\/\//, '');
      const qtd = document.createElement('span'); qtd.className = 'cat-link-qtd'; qtd.textContent = rotulo;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'cat-link-btn';
      btn.title = 'Copiar link do catálogo'; btn.setAttribute('aria-label', 'Copiar ' + nome.textContent);
      const tpl = $('#tpl-link');
      if (tpl) btn.appendChild(tpl.content.cloneNode(true)); else btn.textContent = '🔗';
      btn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(url); toast('Link copiado ✓'); }
        catch (e) {
          const i = document.createElement('input');
          i.value = url; document.body.appendChild(i); i.select();
          try { document.execCommand('copy'); toast('Link copiado ✓'); }
          catch (_) { toast('Copie: ' + url); }
          i.remove();
        }
      });
      item.append(nome, qtd, btn);
      lista.appendChild(item);
    });
  }
  // Link que o lojista copia: usa o domínio próprio quando existe. NÃO usar em pushState (tem de ser o endereço aberto).
  function linkPublico(url) { return window.PLDominio ? window.PLDominio.publico(url) : url; }
  document.addEventListener('pl-dominio', () => { try { renderLinksCategoria(); renderLinksUnidade(); } catch (e) {} });

  function renderLinksCategoria() {
    renderLinkGeral();
    const box = $('#cat-links'), lista = $('#cat-links-lista');
    if (!box || !lista) return;
    const cats = categoriasDaLoja();
    box.hidden = cats.length === 0;
    lista.textContent = '';
    cats.forEach(c => {
      const item = document.createElement('div'); item.className = 'cat-link-item';
      const nome = document.createElement('span'); nome.className = 'cat-link-nome'; nome.textContent = c;
      const qtd = document.createElement('span'); qtd.className = 'cat-link-qtd';
      const n = catalog.filter(x => produtoTemCategoria(x, c)).length;
      qtd.textContent = n + (n > 1 ? ' produtos' : ' produto');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'cat-link-btn';
      btn.title = 'Copiar link de ' + c;
      btn.setAttribute('aria-label', 'Copiar link da categoria ' + c);
      const tpl = $('#tpl-link');
      if (tpl) btn.appendChild(tpl.content.cloneNode(true)); else btn.textContent = '🔗';
      btn.addEventListener('click', async () => {
        const url = linkPublico(linkCategoria(c));
        try { await navigator.clipboard.writeText(url); toast('Link copiado ✓'); }
        catch (e) {
          const i = document.createElement('input');
          i.value = url; document.body.appendChild(i); i.select();
          try { document.execCommand('copy'); toast('Link copiado ✓'); }
          catch (_) { toast('Copie: ' + url); }
          i.remove();
        }
      });
      item.append(nome, qtd, btn);
      lista.appendChild(item);
    });
  }

  // Links por unidade (loja física). Só aparece pra loja que tem unidades.
  function renderLinksUnidade() {
    const box = $('#unidade-links'), lista = $('#unidade-links-lista');
    if (!box || !lista) return;
    const unidades = unidadesDaLoja();
    box.hidden = unidades.length === 0;
    lista.textContent = '';
    unidades.forEach(u => {
      const item = document.createElement('div'); item.className = 'cat-link-item';
      const nome = document.createElement('span'); nome.className = 'cat-link-nome'; nome.textContent = u.rotulo;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'cat-link-btn';
      btn.title = 'Copiar link de ' + u.rotulo;
      btn.setAttribute('aria-label', 'Copiar link da unidade ' + u.rotulo);
      const tpl = $('#tpl-link');
      if (tpl) btn.appendChild(tpl.content.cloneNode(true)); else btn.textContent = '🔗';
      btn.addEventListener('click', async () => {
        const url = linkPublico(linkUnidade(u));
        try { await navigator.clipboard.writeText(url); toast('Link copiado ✓'); }
        catch (e) {
          const i = document.createElement('input');
          i.value = url; document.body.appendChild(i); i.select();
          try { document.execCommand('copy'); toast('Link copiado ✓'); }
          catch (_) { toast('Copie: ' + url); }
          i.remove();
        }
      });
      item.append(nome, btn);
      lista.appendChild(item);
    });
  }

  function renderAdminCategorias() {
    const box = $('#admin-categorias-opcoes');
    if (!box) return;
    // 28/11/2026: os blocos fixos do tema (ex.: Óticas Original: Armações, Óculos de Sol, Lentes) aparecem como opção no cadastro
    const fixas = ((storeRow && storeRow.tema && Array.isArray(storeRow.tema.catsFixas)) ? storeRow.tema.catsFixas : [])
      .map(c => c && (typeof c.cat === 'string' ? c.cat : c.nome)).filter(c => c && String(c).indexOf('__') !== 0);
    const todas = normalizaCategorias(categoriasDaLoja(true).concat(fixas, adminCategoriasSelecionadas), MAX_CATS_LOJA);
    const ehSel = c => adminCategoriasSelecionadas.some(s => s.localeCompare(c, 'pt-BR', { sensitivity: 'base' }) === 0);
    // marcadas primeiro: com 30+ categorias a recém-criada sumia lá no fim da lista
    const disponiveis = todas.filter(ehSel).concat(todas.filter(c => !ehSel(c)));
    box.textContent = '';
    if (!disponiveis.length) {
      const vazio = document.createElement('span');
      vazio.className = 'admin-categorias-vazio';
      vazio.textContent = 'Nenhuma categoria criada ainda.';
      box.appendChild(vazio);
      return;
    }
    disponiveis.forEach(categoria => {
      const selecionada = adminCategoriasSelecionadas.some(c => c.localeCompare(categoria, 'pt-BR', { sensitivity: 'base' }) === 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'admin-cat-chip' + (selecionada ? ' sel' : '');
      btn.textContent = categoria;
      btn.setAttribute('aria-pressed', selecionada ? 'true' : 'false');
      btn.addEventListener('click', () => {
        if (selecionada) adminCategoriasSelecionadas = adminCategoriasSelecionadas.filter(c => c.localeCompare(categoria, 'pt-BR', { sensitivity: 'base' }) !== 0);
        else adminCategoriasSelecionadas = normalizaCategorias(adminCategoriasSelecionadas.concat(categoria));
        renderAdminCategorias();
      });
      box.appendChild(btn);
    });
  }

  function adicionaCategoriaDigitada() {
    const campo = $('#admin-categoria');
    const nome = String(campo && campo.value || '').trim();
    if (!nome) return;
    adminCategoriasSelecionadas = normalizaCategorias(adminCategoriasSelecionadas.concat(nome));
    campo.value = '';
    renderAdminCategorias();
    renderUnidadesCadastro();
    renderOrdemCategorias();
    toast('Categoria “' + nome + '” adicionada a este produto ✓ Salve o produto para gravar.');
  }

  {
    const btn = $('#btn-add-categoria');
    if (btn) btn.addEventListener('click', adicionaCategoriaDigitada);
    const campo = $('#admin-categoria');
    if (campo) campo.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); adicionaCategoriaDigitada(); }
    });
  }

  async function removerCategoria(categoria, botao) {
    if (!ehDono()) return;
    if (!confirm('Excluir a categoria “' + categoria + '”? Os produtos serão mantidos.')) return;
    botao.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      await garanteToken().catch(() => {}); const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_remove_category', {
        method: 'POST', signal: controller.signal,
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + sessao.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: STORE_SLUG, p_category: categoria })
      });
      const data = await r.json();
      if (!r.ok || !data.ok) throw new Error('Falha ao excluir');
      const manter = c => String(c).trim().toLowerCase() !== categoria.trim().toLowerCase();
      catalog.forEach(p => {
        p.cats = (p.cats && p.cats.length ? p.cats : [p.cat]).filter(manter).filter(Boolean);
        p.cat = p.cats[0] || '';
      });
      storeRow.categorias_ordem = (storeRow.categorias_ordem || []).filter(manter);
      adminCategoriasSelecionadas = adminCategoriasSelecionadas.filter(manter);
      if (!manter(catFiltro)) catFiltro = '';
      save(); renderCatalog(); renderAdminCategorias(); renderOrdemCategorias();
      toast('Categoria excluída. Os produtos foram mantidos.');
    } catch (e) {
      toast('Não consegui confirmar a exclusão. Tente novamente.');
    } finally { clearTimeout(timer); botao.disabled = false; }
  }

  function renderOrdemCategorias() {
    const box = $('#cat-order'), lista = $('#cat-order-lista');
    if (!box || !lista) return;
    const cats = normalizaCategorias(categoriasDaLoja(true).concat(adminCategoriasSelecionadas), MAX_CATS_LOJA);
    box.hidden = false;
    lista.textContent = '';
    const vz = $('#categorias-vazio'); if (vz) vz.hidden = cats.length > 0;
    cats.forEach((categoria, indice) => {
      const linha = document.createElement('div');
      linha.className = 'cat-order-item';
      const nome = document.createElement('span');
      nome.textContent = categoria;
      const cima = document.createElement('button');
      cima.type = 'button'; cima.className = 'cat-order-btn'; cima.textContent = '↑'; cima.title = 'Mover para cima'; cima.disabled = indice === 0;
      const baixo = document.createElement('button');
      baixo.type = 'button'; baixo.className = 'cat-order-btn'; baixo.textContent = '↓'; baixo.title = 'Mover para baixo'; baixo.disabled = indice === cats.length - 1;
      const mover = direcao => {
        const ordem = cats.slice();
        const destino = indice + direcao;
        [ordem[indice], ordem[destino]] = [ordem[destino], ordem[indice]];
        if (storeRow) storeRow.categorias_ordem = ordem;
        renderOrdemCategorias(); renderFiltros(); renderLinksCategoria();
      };
      cima.addEventListener('click', () => mover(-1));
      baixo.addEventListener('click', () => mover(1));
      const excluir = document.createElement('button');
      excluir.type = 'button'; excluir.className = 'cat-order-delete';
      const lixeira = $('#tpl-lixeira');
      if (lixeira) excluir.appendChild(lixeira.content.cloneNode(true));
      else excluir.textContent = '✕';
      excluir.setAttribute('aria-label', 'Excluir categoria ' + categoria);
      excluir.title = 'Excluir categoria ' + categoria;
      excluir.addEventListener('click', () => removerCategoria(categoria, excluir));
      linha.append(nome, cima, baixo, excluir);
      lista.appendChild(linha);
    });
  }

  {
    const salvar = $('#btn-save-cat-order');
    if (salvar) salvar.addEventListener('click', async () => {
      const texto = salvar.textContent;
      salvar.disabled = true; salvar.textContent = 'Salvando…';
      try {
        const ordem = categoriasDaLoja(true);
        const r = await fetch(WH_THEME, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ store_slug: STORE_SLUG, categorias_ordem: ordem })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (storeRow) storeRow.categorias_ordem = ordem;
        toast('Ordem das categorias salva ✓');
      } catch (e) {
        console.warn('[Provou Catálogo] erro ao salvar categorias:', e);
        toast('Não consegui salvar a ordem. Tente de novo.');
      } finally {
        salvar.disabled = false; salvar.textContent = texto;
      }
    });
  }

  async function criaCategoriaNaAba() {
    const campo = $('#cat-nova'), btn = $('#btn-cat-nova');
    const nome = String(campo && campo.value || '').trim().replace(/\s+/g, ' ').slice(0, 50);
    if (!nome) { if (campo) campo.focus(); return; }
    const atuais = categoriasDaLoja(true);
    if (atuais.some(c => c.localeCompare(nome, 'pt-BR', { sensitivity: 'base' }) === 0)) {
      toast('A categoria “' + nome + '” já existe.'); return;
    }
    const ordem = normalizaCategorias(atuais.concat(nome), MAX_CATS_LOJA);
    const anterior = storeRow ? storeRow.categorias_ordem : null;
    // aparece na hora; a gravação segue em segundo plano (o webhook leva alguns segundos)
    if (storeRow) storeRow.categorias_ordem = ordem;
    campo.value = '';
    renderAdminCategorias(); renderOrdemCategorias();
    toast('Categoria “' + nome + '” criada ✓ Agora é só marcar ela nos produtos.');
    try {
      const r = await fetch(WH_THEME, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ store_slug: STORE_SLUG, categorias_ordem: ordem })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
    } catch (e) {
      console.warn('[Provou Catálogo] erro ao criar categoria:', e);
      if (storeRow) storeRow.categorias_ordem = anterior;
      renderAdminCategorias(); renderOrdemCategorias();
      toast('Não consegui salvar a categoria “' + nome + '”. Tente de novo.');
    }
  }
  {
    const btn = $('#btn-cat-nova'), campo = $('#cat-nova');
    if (btn) btn.addEventListener('click', criaCategoriaNaAba);
    if (campo) campo.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); criaCategoriaNaAba(); } });
  }

  // Atualiza as categorias disponíveis no cadastro e a área de ordenação.
  function renderSugestoesCategoria() {
    renderAdminCategorias();
    renderUnidadesCadastro();
    renderOrdemCategorias();
  }

  // Abre a prova virtual já com o produto escolhido
  function startTryOn(p) {
    openProduct(p);       // popula os dados do produto nas telas seguintes
    resetUploader();
    show('tryon');
  }

  // ─────────── Produto ───────────
  // Cada foto pode representar uma cor/variação. Produtos antigos, sem nomes,
  // continuam usando a galeria simples que já existia.
  function montaMiniaturas(p) {
    const box = $('#p-thumbs');
    if (!box) return;
    box.textContent = '';
    const fotos = (p.imgs && p.imgs.length ? p.imgs : [p.img]).filter(Boolean);
    const meta = (p.imageMeta && p.imageMeta.length ? p.imageMeta : fotos.map(u => ({ url: u, variantName: '' })));
    const temVariacoes = meta.some(x => x.variantName);
    const titulo = $('#p-variant-title');
    if (titulo) titulo.hidden = !temVariacoes;
    box.classList.toggle('com-variacoes', temVariacoes);
    box.hidden = fotos.length < 2 && !temVariacoes;
    if (box.hidden) return;
    fotos.forEach((u, i) => {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'p-thumb';
      const img = document.createElement('img');
      img.alt = (meta[i] && meta[i].variantName) || '';
      bindImg(img, u, p.name);
      t.appendChild(img);
      if (temVariacoes) {
        const nome = document.createElement('span');
        nome.textContent = (meta[i] && meta[i].variantName) || ('Foto ' + (i + 1));
        t.appendChild(nome);
      }
      if (i === 0) t.classList.add('sel');
      t.addEventListener('click', () => {
        fotoSel = i;   // a prova respeita a foto escolhida (ex.: outra cor do modelo)
        bindImg($('#p-img'), u, p.name);
        box.querySelectorAll('.p-thumb').forEach(x => x.classList.remove('sel'));
        t.classList.add('sel');
      });
      box.appendChild(t);
    });
  }

  // Link de UM produto: o lojista manda direto pro cliente e ele cai na página
  // daquele modelo, não no catálogo inteiro. É só isso que o `p` na URL faz.
  function linkProduto(prod) {
    return location.origin + location.pathname +
      '?loja=' + encodeURIComponent(STORE_SLUG) + '&p=' + encodeURIComponent(prod.id);
  }

  // Link de UMA categoria: o lojista manda "so os femininos" pra quem pediu
  // isso, em vez do catalogo inteiro.
  function linkCategoria(cat) {
    const base = location.origin + location.pathname + '?loja=' + encodeURIComponent(STORE_SLUG);
    return cat ? base + '&cat=' + encodeURIComponent(cat) : base;
  }

  // Página do kit: esconde o "Provar" do kit (o gerador prova 1 peça por vez)
  // e lista as peças, cada uma com o próprio "Provar". DOM seguro: nomes vêm
  // do lojista, nunca concatenar em HTML.
  function renderKitDoProduto(p) {
    const box = $('#p-kit'), lista = $('#p-kit-lista');
    if (!box || !lista) return;
    lista.innerHTML = '';
    const itens = ehKit(p) ? itensDoKit(p) : [];
    $('#btn-try').hidden = ehKit(p);
    box.hidden = !itens.length;
    itens.forEach(item => {
      const linha = document.createElement('div'); linha.className = 'p-kit-item';
      const foto = document.createElement('img'); foto.alt = '';
      const info = document.createElement('div'); info.className = 'p-kit-info';
      const nome = document.createElement('span'); nome.className = 'p-kit-nome'; nome.textContent = item.name;
      const preco = document.createElement('span'); preco.className = 'p-kit-preco';
      preco.textContent = numeroPositivo(precoProduto(item)) ? brl(precoProduto(item)) : '';
      info.append(nome, preco);
      const provar = document.createElement('button');
      provar.type = 'button'; provar.className = 'p-kit-provar'; provar.textContent = 'Provar';
      provar.addEventListener('click', ev => { ev.stopPropagation(); startTryOn(item); });
      linha.addEventListener('click', () => openProduct(item));
      linha.append(foto, info, provar);
      bindImg(foto, item.img, item.name);
      lista.appendChild(linha);
    });
  }

  // ─────────── Tamanhos (26/11/2026, Beulá) ───────────
  // Guardados em pl_catalog_products.tamanhos (jsonb): [{ t:'39', q:1 }, ...]. Sem tamanhos = produto como sempre foi.
  function normalizaTamanhos(v) {
    if (!Array.isArray(v)) return [];
    const vistos = new Set();
    return v.map(x => ({ t: String((x && (x.t != null ? x.t : x.tamanho)) || '').trim().slice(0, 12),
                         q: Math.max(0, Math.floor(Number(x && (x.q != null ? x.q : x.qtd)) || 0)) }))
      .filter(x => x.t && !vistos.has(x.t.toLowerCase()) && vistos.add(x.t.toLowerCase()));
  }
  let tamanhoSel = '', tamanhoDe = null;
  function temTamanhos(p) { return !!(p && p.tamanhos && p.tamanhos.length); }
  function renderTamanhosCliente() {
    ['#p-tamanhos', '#r-tamanhos', '#va-produto .vp-tam'].forEach(sel => {
      const box = $(sel); if (!box) return;
      const p = current;
      box.hidden = !temTamanhos(p);
      box.classList.remove('falta');
      if (box.hidden) return;
      box.querySelector('.p-tam-escolhido').textContent = tamanhoSel || 'escolha um';
      const lista = box.querySelector('.p-tam-opcoes'); lista.textContent = '';
      p.tamanhos.forEach(x => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'p-tam' + (x.t === tamanhoSel ? ' sel' : '');
        b.textContent = x.t; b.disabled = x.q <= 0;
        b.title = x.q <= 0 ? 'Esgotado' : (x.q === 1 ? 'Última peça' : x.q + ' disponíveis');
        b.setAttribute('aria-pressed', x.t === tamanhoSel ? 'true' : 'false');
        b.addEventListener('click', () => { tamanhoSel = x.t; gtmEvento('tamanho_escolhido', gtmProduto(current)); renderTamanhosCliente(); });
        lista.appendChild(b);
      });
    });
  }
  // Produto com tamanho disponível exige a escolha antes de abrir o WhatsApp.
  function faltaTamanho(p) {
    if (!temTamanhos(p) || tamanhoSel || !p.tamanhos.some(x => x.q > 0)) return false;
    ['#p-tamanhos', '#r-tamanhos', '#va-produto .vp-tam'].forEach(sel => { const box = $(sel); if (box && !box.hidden) box.classList.add('falta'); });
    toast('Escolha o tamanho antes de comprar');
    return true;
  }
  function textoTamanho() { return tamanhoSel ? ' Tamanho: ' + tamanhoSel + '.' : ''; }

  function openProduct(p, semHistorico) {
    current = p;
    if (tamanhoDe !== p.id) { tamanhoSel = ''; tamanhoDe = p.id; }   // trocou de produto: escolhe de novo
    pixelEvento('ViewContent', _pxProduto(p));
    gtmEvento('view_item', gtmProduto(p));
    if (STORE.name) document.title = p.name + ' · ' + STORE.name;
    fotoSel = 0;   // produto novo, galeria volta pra primeira foto
    $('#p-img').classList.toggle('inteira', fotoInteiraDe(p));
    bindImg($('#p-img'), p.img, p.name);
    $('#p-name').textContent = p.name;
    const precoOriginal = $('#p-old-price');
    precoOriginal.textContent = layoutApp() ? (temOferta(p) ? brl(p.originalPrice) : '') : precoOriginalTxt(p);
    precoOriginal.hidden = !precoOriginal.textContent;
    $('#p-price').textContent = layoutApp() ? brl(precoProduto(p)) : precoAtualTxt(p);
    $('#p-price').classList.toggle('offer', temOferta(p));
    // sem parcelamento informado o campo some, em vez de anunciar 12x que a
    // loja talvez não pratique
    const par = Number(p.parcelas) || 0;
    const juros = Number(p.installmentInterestRate) || 0;
    $('#p-install').textContent = par > 1 ? 'ou até ' + par + 'x de ' + brl(valorParcela(p, par)) +
                                  (juros ? ' com ' + String(juros).replace('.', ',') + '% de juros por parcela' : ' sem juros')
                                : (par === 1 ? 'à vista' : '');
    $('#p-desc').textContent = p.desc || '';
    $('#p-unit').textContent = p.unit ? 'Unidade: ' + p.unit : '';
    $('#p-unit').hidden = !p.unit;
    $('#btn-buy-direct').hidden = !(LOJAS_COMPRA_DIRETA.has(STORE_SLUG) || vendeOnline()); if (vendeOnline()) $('#btn-buy-direct').textContent = 'Comprar';
    renderKitDoProduto(p);
    montaMiniaturas(p);
    // Layout App: a página do produto é a da prévia (vitrine-app.js). Kit segue na página antiga.
    const pgApp = layoutApp() && !ehKit(p) && window.PLVitrineApp && window.PLVitrineApp.produto && window.PLVitrineApp.produto(p, {
      setFoto: i => { fotoSel = i; },
      provar: () => { resetUploader(); show('tryon'); },
      comprar: tel => comprarNoWhatsapp(tel),
      voltar: () => show('catalog'),
      valorParcela: valorParcela
    });
    if (!pgApp) { const sp = $('#screen-product'); if (sp) sp.classList.remove('va-pg'); }
    poeQuantidade();
    renderTamanhosCliente();   // depois da página App existir (ela tem o próprio bloco .vp-tam)
    show('product');
    // troca a URL sem recarregar, pra quem chegou pelo catálogo poder copiar da
    // barra de endereço e o "voltar" do navegador funcionar
    if (!semHistorico) {
      try { history.pushState({ p: p.id }, '', linkProduto(p)); } catch (e) {}
    }
  }

  // voltar do navegador: sai do produto pro catálogo em vez de sair do site
  window.addEventListener('popstate', ev => {
    const id = ev.state && ev.state.p;
    const prod = id && catalog.find(x => String(x.id) === String(id));
    if (prod) { openProduct(prod, true); return; }
    catFiltro = achaCategoria(new URLSearchParams(location.search).get('cat'));
    renderCatalog();
    show('catalog');
  });

  // Casa o que veio na URL com o que a loja tem, sem exigir acento e caixa
  // identicos: link com "feminino" tem que achar a categoria "Feminino".
  function achaCategoria(bruta) {
    if (!bruta) return '';
    const norm = t => String(t).trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const alvo = norm(bruta);
    return categoriasDaLoja().find(c => norm(c) === alvo) || '';
  }

  // ─────────── Try-on: upload ───────────
  function resetUploader() {
    userPhoto = '';
    $('#uploader-preview').hidden = true;
    $('#uploader-empty').style.display = '';
    $('#btn-generate').disabled = true;
    $('#photo-input').value = '';
    const g = $('#photo-gallery'); if (g) g.value = '';
    // O telefone continua digitado entre uma prova e outra, então o saldo tem
    // que ser repintado toda vez que a tela abre — inclusive na 4a tentativa.
    atualizaLimite();
    agendaConsultaLimite();
  }
  function recebeFoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const mostra = (dataUrl) => {
      userPhoto = dataUrl;
      const prev = $('#uploader-preview');
      prev.src = userPhoto; prev.hidden = false;
      $('#uploader-empty').style.display = 'none';
      atualizaBotaoProvar();   // só libera com foto, WhatsApp e aceite
    };
    // A selfie do celular vinha crua (1,5–3,5 MB) e levava 25–30s só de upload no
    // 4G, além de deixar o Vertex mais lento. Reduz pra 1024px/JPEG como o cadastro
    // de produto; se a compressão falhar, manda a original como antes.
    compressImage(file).then(b64 => {
      if (b64) { mostra('data:image/jpeg;base64,' + b64); return; }
      const reader = new FileReader();
      reader.onload = () => mostra(reader.result);
      reader.readAsDataURL(file);
    }).catch(() => {
      const reader = new FileReader();
      reader.onload = () => mostra(reader.result);
      reader.readAsDataURL(file);
    });
  }
  $('#photo-input').addEventListener('change', recebeFoto);
  {
    // Câmera e galeria são inputs distintos; cada gatilho abre o seu. Sem
    // preventDefault: os inputs estão fora da área clicável, então nada aqui
    // cancela a abertura do seletor de arquivo.
    const cam = $('#photo-input'), gal = $('#photo-gallery');
    if (gal) gal.addEventListener('change', recebeFoto);
    const btnCam = $('#btn-tirar-foto'), btnGal = $('#btn-galeria');
    // 28/10 (Lucas): "Tirar foto" abre a câmera aqui dentro, com o contorno do rosto pro
    // cliente se encaixar. Sem câmera (permissão negada, navegador velho) cai na câmera do sistema.
    if (btnCam && cam) btnCam.addEventListener('click', () => abreCameraRosto(recebeFoto, () => cam.click(), () => (gal || cam).click()));
    if (btnGal) btnGal.addEventListener('click', () => (gal || cam).click());
    const area = $('#uploader');
    if (area) {
      const abre = () => (gal || cam).click();
      area.addEventListener('click', abre);
      // a área virou <div>, então o teclado precisa ser ligado na mão
      area.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abre(); }
      });
    }
  }

  // ─────────── Câmera com contorno do rosto ───────────
  function abreCameraRosto(entrega, semCamera, galeria) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { semCamera(); return; }
    let stream = null;
    const el = document.createElement('div');
    el.className = 'cam-rosto';
    el.innerHTML =
      '<button type="button" class="cam-x" aria-label="Fechar">×</button>' +
      '<div class="cam-palco"><video playsinline autoplay muted></video>' +
        (lojaDeRoupa() ? '' : '<svg class="cam-mascara" viewBox="0 0 100 133" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
          '<defs><mask id="cam-furo"><rect width="100" height="133" fill="#fff"/><ellipse cx="50" cy="58" rx="27" ry="36" fill="#000"/></mask></defs>' +
          '<rect width="100" height="133" fill="rgba(0,0,0,.55)" mask="url(#cam-furo)"/>' +
          '<ellipse class="cam-oval" cx="50" cy="58" rx="27" ry="36"/>' +
        '</svg>') +
        (lojaDeRoupa() ? '<p class="cam-dica">Fique de frente para a câmera<br><small>De preferência de corpo inteiro e com boa luz</small></p>' : '<p class="cam-dica">Encaixe seu rosto no contorno<br><small>Olhe para a câmera, sem óculos e com boa luz</small></p>') +
      '</div>' +
      '<div class="cam-acoes"><button type="button" class="cam-disparo" aria-label="Tirar foto"><i></i></button>' +
      '<button type="button" class="cam-galeria">Enviar foto da galeria</button></div>';
    document.body.appendChild(el);
    const video = el.querySelector('video');
    const fecha = () => { if (stream) stream.getTracks().forEach(t => t.stop()); el.remove(); };
    el.querySelector('.cam-x').onclick = fecha;
    el.querySelector('.cam-galeria').onclick = () => { fecha(); galeria(); };
    el.querySelector('.cam-disparo').onclick = () => {
      if (!video.videoWidth) return;
      const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      c.toBlob(b => { fecha(); if (b) entrega({ target: { files: [new File([b], 'selfie.jpg', { type: 'image/jpeg' })] } }); }, 'image/jpeg', 0.92);
    };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then(s => { stream = s; video.srcObject = s; })
      .catch(() => { fecha(); semCamera(); });
  }

  // ─────────── Geração (REAL) ───────────
  // Os dois geradores de produção da frota. Ambos autenticam pelo SHA256 da
  // api_key contra provou_levou_stores e devolvem a IMAGEM no corpo da resposta.
  const WH_GER_OCULOS = 'https://n8n.segredosdodrop.com/webhook/gerador-oculos';
  const WH_GER_ROUPA = 'https://n8n.segredosdodrop.com/webhook/quantic-materialize';

  // Categoria do produto. Quando a coluna `categoria` existir em
  // pl_catalog_products ela manda; enquanto não existir, deduz pelo nome —
  // errar aqui só troca o gerador, e o de roupa aceita óculos (só fica pior).
  // O NOME manda quando ele diz "óculos". A coluna `categoria` tem default
  // 'roupa' no banco e o cadastro não pergunta nada, então confiar nela primeiro
  // mandava "Óculos de sol Alcázar" pro gerador de ROUPA — que não põe armação
  // no rosto. Só quando o texto não decide é que o valor gravado vale.
  const RE_OCULOS = /[óo]culos|armaç|armac|lente|solar|clip[- ]?on|de grau/i;
  // Deduzir pelo nome não basta: a For Eyes batizou os 45 produtos dela de
  // "Britney C2", "Madona Bordô", "Hexagonal Prata" — nenhum diz "óculos", e os
  // 45 foram parar no gerador de ROUPA, que vestia o cliente em vez de pôr a
  // armação no rosto. Toda loja do catálogo hoje é ótica, então o padrão é
  // óculos e a exceção é declarada. Quando entrar uma loja de roupa, o slug
  // dela entra aqui — até existir coluna de categoria na loja (é DDL).
  const LOJAS_ROUPA = ['lojateste', 'provoulevou', 'ayzo', 'intimissima', 'beula', 'dilauren', 'flordiliz', 'donnakah', 'infinitywear', 'gatamanhosa'];   // gatamanhosa (14/12): moda feminina, boutique & outlet   // infinitywear (08/12): roupa masculina e calçados;   // donnakah (07/12): moda feminina;   // flordiliz (01/12): moda feminina   // dilauren (25/11): bolsas; beula (25/11): roupa e calçados; óculos dela caem no RE_OCULOS pelo nome
  // Boné (22/10/2026): vai pro gerador de ROUPA com product_type 'bone', que troca o prompt de roupa
  // pelo de boné (mesmo boné/logo na cabeça; rosto, cabelo e fundo intactos).
  const RE_BONE = /\bbon[eé]s?\b|\bcap\b|trucker|snapback|aba reta|aba curva/i;
  // 03/12/2026 (Lucas, Beulá): tênis/calçado vai pro gerador de ROUPA com product_type 'calcado',
  // que troca o prompt (calça o produto nos pés em vez de trocar a roupa). Decide pelo NOME.
  const RE_CALCADO = /\b(t[eê]nis|sapat[eê]nis|sapatos?|sand[aá]lias?|chinelos?|botas?|coturnos?|rasteirinhas?|rasteiras?|mocassins?|scarpins?|sneakers?|slides?|papetes?|tamancos?|sapatilhas?|mules?|crocs|alpargatas?)\b/i;
  // loja real de roupa (as de demonstração misturam óculos, roupa e boné)
  function lojaDeRoupa() { return LOJAS_ROUPA.indexOf(STORE_SLUG) !== -1 && ['lojateste', 'provoulevou', 'ayzo'].indexOf(STORE_SLUG) === -1; }
  if (lojaDeRoupa()) { document.documentElement.classList.add('loja-de-roupa'); const an = document.getElementById('admin-name'); if (an) an.placeholder = 'Ex.: Camisa polo azul'; }
  function categoriaDe(row) {
    const t = ((row && row.name) || '') + ' ' + ((row && row.description) || '');
    if (String(row && row.categoria || '').toLowerCase().trim() === 'bone' || RE_BONE.test(t)) return 'bone';
    // loja de roupa: óculos só se o NOME disser (a descrição "excelente", "proteção solar" casava com RE_OCULOS)
    if (lojaDeRoupa() ? /(^|[^a-zà-ú])([óo]culos|arma[çc][ãa]o|clip[- ]?on)(?![a-zà-ú])/i.test((row && row.name) || '') : RE_OCULOS.test(t)) return 'oculos';
    if (LOJAS_ROUPA.indexOf(STORE_SLUG) !== -1 && RE_CALCADO.test((row && row.name) || '')) return 'calcado';
    if (STORE_SLUG === 'prevedelloacessorios' || STORE_SLUG === 'tulinda') return 'oculos'; // joias: usa o gerador de óculos (prompt) c/ bloco de joia por título
    const c = String(row && row.categoria || '').toLowerCase().trim();
    // 10/12/2026 (Infinity Wear): o painel grava categoria 'oculos' por padrão. Em loja de roupa isso mandava camisa e
    // calça pro gerador de ÓCULOS. Lá, óculos só pelo NOME (RE_OCULOS, acima).
    if ((c === 'oculos' || c === 'óculos') && !lojaDeRoupa()) return 'oculos';
    if (c === 'roupa' && LOJAS_ROUPA.indexOf(STORE_SLUG) === -1) return 'oculos';
    return 'roupa';
  }

  // 03/12/2026 (Lucas): loja de roupa/calçado não mostra tudo misturado no início — a vitrine
  // separa em seções pelo TIPO DE PEÇA, deduzido do nome (Tênis, Calças, Camisetas...).
  // Vale só para as lojas de LOJAS_ROUPA (menos as de demonstração, que têm o seletor de tipo).
  const SECOES_PECA = [
    ['Tênis e calçados', RE_CALCADO],
    ['Vestidos e macacões', /vestido|macac[aã]o|macaquinho|jardineira/i],
    ['Conjuntos', /^conjunto/i],
    ['Calças', /\bcal[cç]as?\b|pantalona|legging|jogger/i],
    ['Shorts e bermudas', /\bshorts?\b|bermudas?/i],
    ['Saias', /\bsaias?\b/i],
    ['Camisas', /\bcamisas?\b/i],
    ['Camisetas e regatas', /camisetas?|regatas?|t-?shirts?/i],
    ['Blusas e tops', /blusas?|cropped|\btops?\b|\bbody\b|\bbatas?\b/i],
    ['Jaquetas e casacos', /jaquetas?|casacos?|blazers?|moletons?|cardigans?|coletes?|su[eé]ter|tric[oô]/i],
    ['Bolsas', /bolsas?|mochilas?|carteiras?|necessaires?|clutch/i],
    ['Bonés e chapéus', /\bbon[eé]s?\b|chap[eé]us?|\bcap\b/i],
    ['Acessórios', /cintos?|colar|brincos?|pulseiras?|an[eé]is|anel|rel[oó]gios?|meias?|len[cç]os?/i]
  ];
  const usaSecoesPeca = () => LOJAS_ROUPA.indexOf(STORE_SLUG) !== -1 && !LOJAS_TIPOS.has(STORE_SLUG) && STORE_SLUG !== 'lojateste';
  function secaoDe(p) {
    const n = (p && p.name) || '';
    const s = SECOES_PECA.find(x => x[1].test(n));
    return s ? s[0] : 'Outros';
  }

  function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }

  function telefoneValido(nums) {
    const err = $('#phone-error');
    const set = m => { if (err) { err.textContent = m; err.hidden = !m; } };
    if (nums.length < 10) { set('Informe DDD + número'); return false; }
    if (nums.length > 11) { set('Número longo demais'); return false; }
    if (!/^[1-9][1-9]/.test(nums)) { set('DDD inválido'); return false; }
    if (nums.length === 11 && nums[2] !== '9') { set('Celular deve começar com 9 após o DDD'); return false; }
    set('');
    return true;
  }

  // ─────────── Limite de provas por cliente ───────────
  // Quem conta de verdade é o BANCO: pl_catalog_check_limit(slug, telefone)
  // devolve quantas provas aquele WhatsApp já fez nesta loja hoje. É uma função
  // SECURITY DEFINER que responde só CONTAGEM, então a chave ANON pode chamar
  // sem abrir geracoes_provou_levou (que continua fechada).
  //
  // O localStorage abaixo não sumiu: ele cobre a janela entre gerar a prova e o
  // servidor contá-la, e mantém o limite de pé quando a rede cai no meio. Onde
  // os dois discordam, vale o MAIOR — saldo a mais é prova que o lojista paga.
  function provasKey() { return PROVAS_KEY + ':' + STORE_SLUG; }
  // Data LOCAL do aparelho: toISOString() é UTC e viraria o dia às 21h no Brasil.
  function hojeStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function lerProvas() {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(provasKey()) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object' || o.dia !== hojeStr() || !o.tel || typeof o.tel !== 'object') {
      o = { dia: hojeStr(), tel: {} };   // virou o dia (ou nunca existiu): zera
    }
    return o;
  }
  function salvarProvas(o) {
    try { localStorage.setItem(provasKey(), JSON.stringify(o)); } catch (e) {}
  }
  function provasLocais(tel) {
    if (!tel) return 0;
    return Number(lerProvas().tel[tel]) || 0;
  }

  // O contador do navegador é a marca d'água do dia: ele SÓ SOBE, e a resposta
  // do banco o empurra pra cima quando vem maior. Nunca puxa pra baixo — o
  // banco pode responder antes de gravar a prova que acabou de sair, e aceitar
  // esse número devolveria ao cliente uma prova que ele já usou.
  function absorveServidor(tel, usadas) {
    if (!tel || !(usadas > provasLocais(tel))) return;
    const o = lerProvas();
    o.tel[tel] = usadas;
    salvarProvas(o);
  }
  function provasUsadas(tel) { return provasLocais(tel); }
  function provasRestantes(tel) { return Math.max(0, MAX_PROVAS_DIA - provasUsadas(tel)); }

  // Pergunta ao banco. Devolve o número de provas usadas, ou null se não deu
  // pra saber (rede fora, função ausente) — null NÃO é zero.
  let _provPausado = false;   // 16/10/2026: loja com provador pausado (fim da segunda chance sem pagamento)
  const _dddBloq = {};   // telefone -> DDDs aceitos pela loja, quando o DDD dele está fora
  function _dddTexto(l) { const a = String(l || '').split(', ').filter(Boolean); return a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a.join(''); }
  async function consultaServidor(tel) {
    if (!tel) return null;
    try {
      const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_check_limit', {
        method: 'POST',
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: STORE_SLUG, p_phone: tel, p_limite: MAX_PROVAS_DIA })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      // Telefone/loja que a função não reconheceu não zera o contador local.
      if (!d || d.erro) return null;
      // DDD fora da área atendida pela loja (14/10/2026, pl_catalog_stores.ddds_permitidos): não prova
      if (d.pausado) { _provPausado = true; return 999; }   // 09/11/2026: pausa NAO vira contador do dia (prendia o cliente depois que a loja voltava)
      if (d.ddd_bloqueado) { _dddBloq[tel] = (d.ddds || []).join(', '); return 999; }
      _provPausado = false;
      // 09/11/2026: limpa a marca 999 que versoes antigas gravavam na pausa ou no DDD bloqueado
      if (provasLocais(tel) >= 999) { const _o = lerProvas(); delete _o.tel[tel]; salvarProvas(_o); }
      delete _dddBloq[tel];
      // franquia definida no banco (por loja) vence a constante local.
      // ilimitado=true (limite_diario NULL na loja) = sem teto — Satika foi a 1ª.
      if (d.ilimitado === true) MAX_PROVAS_DIA = Infinity;
      else if (Number(d.limite) > 0) MAX_PROVAS_DIA = Number(d.limite);
      // o servidor tambem conta por IP: trocar um digito do telefone nao zera
      const usadas = Math.max(Number(d.usadas) || 0, Number(d.ip_usadas) || 0);
      // 01/12/2026 (ESM, DDD 88): recusa antiga (DDD fora, pausa) travava o aparelho o dia todo mesmo depois
      // de liberado. Se o saldo local veio de recusa e o banco agora diz que ainda há provas, volta ao número do banco.
      { const o = lerProvas(); if (o.lim && o.lim[tel] && usadas < MAX_PROVAS_DIA) { o.tel[tel] = usadas; delete o.lim[tel]; salvarProvas(o); } }
      absorveServidor(tel, usadas);
      return usadas;
    } catch (e) {
      console.warn('[Provou Catálogo] check de limite indisponível:', e);
      return null;
    }
  }

  // Consulta em segundo plano enquanto o cliente digita, pra que o saldo na
  // tela já esteja certo antes de ele mandar a foto.
  let _limiteDebounce, _ultimoTelConsultado = '';
  function agendaConsultaLimite() {
    const tel = telAtual();
    if (!tel || tel === _ultimoTelConsultado) return;
    clearTimeout(_limiteDebounce);
    _limiteDebounce = setTimeout(async () => {
      _ultimoTelConsultado = tel;
      const usadas = await consultaServidor(tel);
      if (usadas === null) { _ultimoTelConsultado = ''; return; }   // deu erro: tenta de novo depois
      if (telAtual() === tel) atualizaBotaoProvar();                // o campo pode ter mudado no meio
    }, 500);
  }
  function registraProva(tel) {
    if (!tel) return;
    const o = lerProvas();
    o.tel[tel] = (Number(o.tel[tel]) || 0) + 1;
    salvarProvas(o);
    _ultimoTelConsultado = '';   // o banco tem uma prova a mais: vale perguntar de novo
  }
  // O servidor recusou por limite: zera o saldo deste número aqui também, senão
  // a tela continua oferecendo provas que o gerador não vai entregar.
  function marcaLimite(tel) {
    if (!tel || !isFinite(MAX_PROVAS_DIA)) return;
    const o = lerProvas();
    o.tel[tel] = MAX_PROVAS_DIA;
    o.lim = o.lim || {}; o.lim[tel] = 1;   // 01/12: marca que veio de recusa do servidor (não de prova feita)
    salvarProvas(o);
    _ultimoTelConsultado = '';
  }

  // Telefone do campo, no formato usado como chave (55 + DDD + número).
  // Só devolve algo quando o número está completo — número pela metade não é
  // cliente identificado, e contar por ele daria saldo grátis a cada dígito.
  function telAtual() {
    const n = soDigitos($('#phone-input') && $('#phone-input').value);
    if (n.length < 10 || n.length > 11) return '';
    return '55' + n;
  }

  // Mostra saldo/limite e devolve se o cliente ainda pode provar.
  function atualizaLimite() {
    const tel = telAtual();
    const msg = $('#provas-restantes');
    const box = $('#limite-box');
    const btnW = $('#btn-limite-whats');
    const restantes = tel ? provasRestantes(tel) : MAX_PROVAS_DIA;
    const bloqueado = !!tel && restantes <= 0;

    if (msg) {
      // loja sem teto: não há saldo a mostrar (Infinity no texto assustaria)
      if (tel && !bloqueado && isFinite(restantes)) {
        msg.textContent = restantes + (restantes === 1 ? ' prova restante hoje' : ' provas restantes hoje');
        msg.classList.toggle('is-warn', restantes === 1);
        msg.hidden = false;
      } else {
        msg.textContent = '';
        msg.classList.remove('is-warn');
        msg.hidden = true;
      }
    }
    if (box) {
      box.hidden = !bloqueado;
      const tit = $('#limite-titulo');
      const ddd = tel && _dddBloq[tel];
      if (tit) tit.textContent = _provPausado ? 'Provador pausado no momento' : ddd ? 'Provador indisponível para o seu DDD' : 'Você já usou ' + provasTxt();
      const t = $('#limite-texto');
      if (t) {
        t.textContent = _provPausado
          ? 'O provador desta loja está pausado agora' + (temWhatsappLoja() ? '. Chame a loja no WhatsApp para ver os modelos.' : '.')
          : ddd
          ? 'Esta loja atende apenas os DDDs ' + _dddTexto(ddd) + (temWhatsappLoja() ? '. Fale com a loja para tirar dúvidas.' : '.')
          : 'Volte amanhã para provar outras peças' + (temWhatsappLoja() ? ' — ou chame a loja para tirar dúvidas.' : '.');
      }
      if (btnW) btnW.hidden = !temWhatsappLoja();
    }
    return !bloqueado;
  }

  function temWhatsappLoja() {
    return !!String((storeRow && storeRow.whatsapp) || '').replace(/\D/g, '');
  }

  // dataURL -> Blob sem passar por fetch() (evita CSP e é síncrono)
  function dataUrlParaBlob(d) {
    const [cab, b64] = String(d).split(',');
    const mime = (cab.match(/data:([^;]+)/) || [, 'image/jpeg'])[1];
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  let _gerando = false;

  // Tela de limite: repinta, avisa e leva o olho até o aviso.
  function mostraLimite() {
    atualizaBotaoProvar();
    toast('Você já usou ' + provasTxt());
    const box = $('#limite-box');
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
  }

  async function runGeneration() {
    if (_gerando) return;               // trava contra clique duplo (custa prova e dinheiro)
    const tel = soDigitos($('#phone-input') && $('#phone-input').value);
    if (!telefoneValido(tel)) { $('#phone-input').focus(); return; }
    if (!userPhoto) return;
    const telKey = '55' + tel;
    // Trava antes de gastar geração: o cliente já usou as 3 provas do dia.
    if (!atualizaLimite()) { mostraLimite(); return; }

    // Marca ANTES do await: o check no banco leva uns milissegundos, e sem isso
    // dois cliques rápidos passavam os dois pela verificação.
    _gerando = true;
    try {
      // Palavra final é do banco — este navegador pode ter sido limpo.
      // Se ele não responder, segue com a contagem local: rede caída não pode
      // impedir de provar quem ainda tem saldo.
      await consultaServidor(telKey);
      if (provasUsadas(telKey) >= MAX_PROVAS_DIA) { mostraLimite(); return; }

      // O catálogo renderiza do cache do localStorage, então a tela funciona mesmo
      // quando a leitura da loja falha — e aí storeRow fica nulo e a prova morria com
      // "loja sem chave". Antes de desistir, tenta buscar a loja de novo.
      let chave = storeRow && storeRow.store_api_key;
      if (!chave) {
        try { await loadStore(); } catch (e) {}
        chave = storeRow && storeRow.store_api_key;
      }
      if (!chave) { toast('Não consegui falar com o servidor. Tente de novo.'); return; }
      await geraProva(tel, chave);
    } finally {
      _gerando = false;
      atualizaBotaoProvar();   // repinta saldo/limite com a contagem já atualizada
    }
  }

  async function geraProva(tel, chave) {
    // Intimissima (06/11/2026): loja sem peca intima, segundo o Lucas. Se uma peca intima for cadastrada, nao gera prova.
    if (STORE_SLUG === 'intimissima' && /(lingerie|calcinha|suti[aã]|cueca|tanga|fio[ -]?dental|biqu[ií]ni|body|corpete|espartilho|camisola|baby[ -]?doll|sensual|er[oó]tic|cinta[ -]?liga)/i.test(String((current && current.name) || ''))) {
      toast('O provador não está disponível para esta peça.');
      return;
    }
    _telPixel = String(tel || '');
    pixelEvento('Lead', _pxProduto(current));
    gtmEvento('prova_iniciada', gtmProduto(current));
    show('loading');
    const bar = $('#progress-bar');
    let i = 0; bar.style.width = '8%';
    const iv = setInterval(() => {
      i++;
      bar.style.width = Math.min(92, 8 + i * 7) + '%';
    }, 1800);

    try {
      // Recalcula na hora em vez de confiar no campo: o catálogo pode ter vindo do
      // cache do localStorage gravado por uma versão anterior, sem `categoria` —
      // e aí "Oculos 2" caía no gerador de roupa por causa do fallback.
      const cat = categoriaDe(current);
      const url = cat === 'oculos' ? WH_GER_OCULOS : WH_GER_ROUPA;

      const fd = new FormData();
      fd.append('person_image', dataUrlParaBlob(userPhoto), 'pessoa.jpg');
      // Vai SÓ a foto que o cliente deixou selecionada na galeria. No catálogo as
      // fotos do mesmo produto costumam ser CORES diferentes (caso For Eyes), e
      // mandar as outras como referência fazia a IA misturar as cores na prova.
      const prodBlob = await fetch(fotoAtual() || current.img).then(r => r.blob());
      fd.append('product_image', prodBlob, 'produto.jpg');
      fd.append('whatsapp', '55' + tel);
      fd.append('phone_raw', $('#phone-input').value);
      fd.append('product_name', nomeProdutoAtual());
      fd.append('product_type', cat);
      // Unidade/loja do produto (só quem cadastra por unidade usa, ex.: Magrini):
      // vai pro disparo do grupo pra equipe saber de qual loja é o produto provado.
      if (current && current.unit) fd.append('product_unit', current.unit);
      fd.append('api_key', chave);
      // Sem isto toda prova de catálogo grava origin 'https://provoulevou.com.br',
      // igual pra todas as lojas — impossível saber de quem cobrar depois.
      fd.append('catalog_slug', STORE_SLUG);
      if (storeRow && storeRow.id) fd.append('catalog_store_id', storeRow.id);
      if (current && current.id) fd.append('catalog_product_id', current.id);

      const res = await fetch(url, { method: 'POST', body: fd });
      const ct = res.headers.get('content-type') || '';

      if (!ct.startsWith('image/')) {
        // limite diario e chave invalida voltam como JSON, nao como imagem
        let msg = 'Não consegui gerar sua prova agora. Tente de novo em instantes.';
        try {
          const j = await res.json();
          if (j.error === 'limite_diario' || j.error === 'limite_atingido' || j.limited) {
            msg = _provPausado || j.pausado ? 'O provador desta loja está pausado agora.' : _dddBloq['55' + tel] ? 'Esta loja atende apenas os DDDs ' + _dddTexto(_dddBloq['55' + tel]) + '.' : 'Você já usou suas provas de hoje. Volte amanhã!';
            marcaLimite('55' + tel);   // o servidor mandou parar: a tela para também
          }
        } catch (e) {}
        throw new Error(msg);
      }

      const blob = await res.blob();
      // Só conta o que o gerador entregou: prova que falhou não foi usada.
      registraProva('55' + tel);
      gtmEvento('prova_concluida', gtmProduto(current));
      clearInterval(iv); bar.style.width = '100%';
      guardaMinhaProva(blob, current, fotoSel);
      showResult(URL.createObjectURL(blob));
    } catch (e) {
      clearInterval(iv);
      gtmEvento('prova_erro', gtmProduto(current));
      toast((e && e.message) || 'Não consegui gerar sua prova agora.');
      show('tryon');
    }
  }

  // 27/10/2026 (Lucas): "Minhas provas" — cada prova fica guardada no aparelho do cliente
  // (foto reduzida, só neste navegador) pra ele rever e comprar depois pelo ícone da sacola.
  const MINHAS_KEY = 'pl_minhas_provas:' + STORE_SLUG;
  function minhasProvas() { try { return JSON.parse(localStorage.getItem(MINHAS_KEY) || '[]'); } catch (e) { return []; } }
  function guardaMinhaProva(blob, prod, foto) {
    if (!blob || !prod) return;
    const url = URL.createObjectURL(blob), im = new Image();
    im.onload = () => {
      try {
        const w = Math.min(540, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h);
        const item = { id: Date.now(), pid: prod.id, nome: nomeProdutoAtual(), preco: precoProduto(prod), foto: Number(foto) || 0, img: c.toDataURL('image/jpeg', 0.72), quando: new Date().toISOString() };
        let l = [item].concat(minhasProvas().filter(x => x && x.img)).slice(0, 15);
        for (;;) {
          try { localStorage.setItem(MINHAS_KEY, JSON.stringify(l)); break; }
          catch (e) { if (l.length <= 1) break; l = l.slice(0, -1); }   // sem espaço: some a mais antiga
        }
        document.dispatchEvent(new CustomEvent('pl-minhas-provas'));
      } catch (e) {} finally { URL.revokeObjectURL(url); }
    };
    im.src = url;
  }
  function comprarMinhaProva(item) {
    const p = catalog.find(x => String(x.id) === String(item && item.pid));
    if (!p) { toast(lojaDeRoupa() ? 'Essa peça não está mais no catálogo.' : 'Essa armação não está mais no catálogo.'); return; }
    current = p; fotoSel = Number(item.foto) || 0;
    comprarNoWhatsapp();
  }

  function showResult(urlProva) {
    const img = $('#result-img');
    img.onerror = null;
    img.src = urlProva || userPhoto || fallbackSvg('Sua prova');
    bindImg($('#result-thumb'), fotoAtual() || current.img, current.name);
    $('#result-name').textContent = nomeProdutoAtual();
    renderTamanhosCliente();
    const precoOriginal = $('#result-old-price');
    precoOriginal.textContent = precoOriginalTxt(current);
    precoOriginal.hidden = !precoOriginal.textContent;
    $('#result-price').textContent = precoAtualTxt(current);
    $('#result-price').classList.toggle('offer', temOferta(current));
    $('#btn-lentes').hidden = !lojaTemLentes();
    show('result');
  }

  // ─────────── Checkout ───────────
  function openCheckout() {
    bindImg($('#co-thumb'), fotoAtual() || current.img, current.name);
    $('#co-name').textContent = nomeProdutoAtual();
    $('#co-price').textContent = brl(precoProduto(current));
    show('checkout');
  }
  $$('.pay-method').forEach(b => b.addEventListener('click', () => {
    payMethod = b.dataset.pay;
    if (payMethod === 'pix') openPix(); else openCard();
  }));

  // ─────────── PIX (fake) ───────────
  function openPix() {
    $('#qr-wrap').innerHTML = fakeQr(current.id + '|' + precoProduto(current));
    $('#pix-amount').textContent = brl(precoProduto(current));
    const st = $('#pix-status');
    st.classList.remove('ok');
    st.innerHTML = '<span class="dot-pulse"></span> Aguardando pagamento…';
    show('pix');
    clearTimeout(pixTimer);
    pixTimer = setTimeout(() => confirmPixPaid(), 4000); // "pagamento" cai sozinho em 4s
  }
  function confirmPixPaid() {
    clearTimeout(pixTimer);
    const st = $('#pix-status');
    st.classList.add('ok');
    st.innerHTML = '<span class="dot-pulse"></span> Pagamento aprovado!';
    setTimeout(() => success('via PIX'), 900);
  }
  $('#btn-fake-pay-pix').addEventListener('click', confirmPixPaid);
  $('#btn-copy-pix').addEventListener('click', () => {
    const inp = $('#pix-code'); inp.select();
    try { navigator.clipboard.writeText(inp.value); } catch (e) {}
    toast('Código PIX copiado');
  });

  // QR fake: grid pseudo-aleatório determinístico + 3 finder patterns
  function fakeQr(seed) {
    const N = 25, cell = 8, pad = 0;
    let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffffffff;
    const rnd = () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; };
    let rects = '';
    const finder = (ox, oy) => {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (edge || core) rects += `<rect x="${(ox + x) * cell}" y="${(oy + y) * cell}" width="${cell}" height="${cell}"/>`;
      }
    };
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (inFinder(x, y)) continue;
      if (rnd() > 0.52) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}"/>`;
    }
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    const sz = N * cell;
    return `<svg viewBox="0 0 ${sz} ${sz}" xmlns="http://www.w3.org/2000/svg" fill="#14121a">${rects}</svg>`;
  }

  // ─────────── Cartão (fake) ───────────
  function buildInstallments() {
    const sel = $('#f-install'); sel.innerHTML = '';
    const max = Math.max(1, Number(current.parcelas) || 1);
    const juros = Number(current.installmentInterestRate) || 0;
    for (let n = 1; n <= max; n++) {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = n + 'x de ' + brl(valorParcela(current, n)) +
        (n === 1 ? ' à vista' : (juros ? ' com juros' : ' sem juros'));
      sel.appendChild(opt);
    }
  }
  function openCard() {
    buildInstallments();
    $('#card-form').reset();
    $('#cv-number').textContent = '•••• •••• •••• ••••';
    $('#cv-name').textContent = 'NOME NO CARTÃO';
    $('#cv-exp').textContent = 'MM/AA';
    $('#card-amount').textContent = brl(precoProduto(current));
    show('card');
  }
  $('#f-install').addEventListener('change', e => {
    const n = Math.max(1, Number(e.target.value) || 1);
    $('#card-amount').textContent = brl(valorParcela(current, n) * n);
  });
  $('#f-number').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = v.replace(/(.{4})/g, '$1 ').trim();
    $('#cv-number').textContent = (e.target.value || '•••• •••• •••• ••••').padEnd(19, '•');
  });
  $('#f-name').addEventListener('input', e => {
    $('#cv-name').textContent = (e.target.value || 'NOME NO CARTÃO').toUpperCase();
  });
  $('#f-exp').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2);
    e.target.value = v;
    $('#cv-exp').textContent = v || 'MM/AA';
  });
  $('#f-cvv').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });

  $('#card-form').addEventListener('submit', e => {
    e.preventDefault();
    const num = $('#f-number').value.replace(/\s/g, '');
    if (num.length < 16 || !$('#f-name').value.trim() || $('#f-exp').value.length < 5 || $('#f-cvv').value.length < 3) {
      toast('Preencha os dados do cartão');
      return;
    }
    show('processing');
    $('#processing-title').textContent = 'Processando pagamento…';
    setTimeout(() => success('via Cartão de crédito'), 2200);
  });

  // ─────────── Sucesso ───────────
  function success(payLabel) {
    bindImg($('#s-thumb'), fotoAtual() || current.img, current.name);
    $('#s-name').textContent = nomeProdutoAtual();
    $('#s-price').textContent = brl(precoProduto(current));
    $('#s-pay').textContent = payLabel;
    show('success');
  }

  // ─────────── Admin (lojista) ───────────
  let adminPhoto = '';
  let adminCatalog = [];
  const selecionados = new Set();
  let adminLoading = 0;
  async function catalogManage(action, data = {}, _jaTentou) {
    await garanteToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      await garanteToken().catch(() => {}); const response = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_manage', {
        method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (sessao && sessao.token),
          'Content-Type': 'application/json' },
        body: JSON.stringify({ p_store_id: storeRow.id, p_action: action, p_data: data }), signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok && !_jaTentou && /jwt|expired/i.test(String(result.message || ''))) {
        await garanteToken(true);
        return catalogManage(action, data, true);
      }
      if (!response.ok) throw new Error(/jwt|expired/i.test(String(result.message || '')) ? 'Sua sessão expirou. Saia e entre de novo no painel para continuar.' : (result.message || 'Não foi possível salvar'));
      return result;
    } finally { clearTimeout(timer); }
  }

  // ─────────── Aba Estoque ───────────
  // Quantidade por produto (coluna estoque). Vazio = a loja não controla aquele item.
  // Edita vários de uma vez e salva só o que mudou (ação 'estoque' do pl_catalog_manage).
  let estoqueFiltro = 'todos', estoqueBusca = '';
  const estoqueAlterado = new Map();
  const ESTOQUE_BAIXO = 2;
  function situacaoEstoque(v) {
    if (v === null || v === undefined || v === '') return 'sem';
    const n = Number(v);
    return n <= 0 ? 'esgotado' : n <= ESTOQUE_BAIXO ? 'baixo' : 'ok';
  }
  function valorEstoque(p) { return estoqueAlterado.has(p.id) ? estoqueAlterado.get(p.id) : (p.estoque == null ? '' : String(p.estoque)); }
  function renderEstoque() {
    const box = $('#estoque-lista'); if (!box) return;
    const itens = (adminCatalog || []).filter(p => !ehKit(p));
    const cont = { todos: itens.length, esgotado: 0, baixo: 0, sem: 0, ok: 0 };
    itens.forEach(p => { cont[situacaoEstoque(valorEstoque(p))]++; });
    const total = itens.reduce((s, p) => s + (Number(valorEstoque(p)) || 0), 0);
    $('#estoque-resumo').innerHTML =
      '<span><b>' + total + '</b> unidades</span><span class="esgotado"><b>' + cont.esgotado + '</b> esgotados</span>' +
      '<span class="baixo"><b>' + cont.baixo + '</b> acabando</span><span><b>' + cont.sem + '</b> sem controle</span>';
    $$('.estoque-filtro').forEach(b => {
      const k = b.dataset.filtro; b.classList.toggle('sel', k === estoqueFiltro);
      const n = b.querySelector('i'); if (n) n.textContent = cont[k] != null ? cont[k] : '';
    });
    const busca = textoBusca(estoqueBusca);
    const mostrar = itens.filter(p => (estoqueFiltro === 'todos' || situacaoEstoque(valorEstoque(p)) === estoqueFiltro) &&
      (!busca || textoBusca(p.name).includes(busca)));
    box.innerHTML = '';
    if (!mostrar.length) {
      box.innerHTML = '<p class="estoque-vazio">' + (itens.length ? 'Nenhum produto nesse filtro.' : 'Cadastre produtos para controlar o estoque.') + '</p>';
    }
    mostrar.forEach(p => {
      const linha = document.createElement('div');
      const sit = situacaoEstoque(valorEstoque(p));
      linha.className = 'estoque-item ' + sit + (estoqueAlterado.has(p.id) ? ' mudou' : '');
      const img = document.createElement('img'); bindImg(img, p.img, p.name); img.alt = '';
      const info = document.createElement('div'); info.className = 'estoque-info';
      const nome = document.createElement('b'); nome.textContent = p.name;
      const tag = document.createElement('small');
      tag.textContent = { esgotado: 'Esgotado', baixo: 'Acabando', ok: 'Em estoque', sem: 'Sem controle' }[sit] + (p.active ? '' : ' · rascunho');
      info.append(nome, tag);
      const ctl = document.createElement('div'); ctl.className = 'estoque-ctl';
      const menos = document.createElement('button'); menos.type = 'button'; menos.textContent = '−'; menos.setAttribute('aria-label', 'Diminuir');
      const campo = document.createElement('input'); campo.type = 'number'; campo.min = '0'; campo.max = '999999'; campo.step = '1';
      campo.inputMode = 'numeric'; campo.placeholder = '—'; campo.value = valorEstoque(p); campo.setAttribute('aria-label', 'Estoque de ' + p.name);
      const mais = document.createElement('button'); mais.type = 'button'; mais.textContent = '+'; mais.setAttribute('aria-label', 'Aumentar');
      const muda = v => {
        const orig = p.estoque == null ? '' : String(p.estoque);
        if (v === orig) estoqueAlterado.delete(p.id); else estoqueAlterado.set(p.id, v);
        atualizaBotaoEstoque();
      };
      campo.addEventListener('change', () => {
        const v = campo.value.trim(); const ok = v === '' || /^\d{1,6}$/.test(v);
        if (!ok) { toast('Use um número inteiro (0 ou mais) ou deixe vazio.'); campo.value = valorEstoque(p); return; }
        muda(v); renderEstoque();
      });
      menos.addEventListener('click', () => { const n = Math.max(0, (Number(valorEstoque(p)) || 0) - 1); muda(String(n)); renderEstoque(); });
      mais.addEventListener('click', () => { const n = Math.min(999999, (Number(valorEstoque(p)) || 0) + 1); muda(String(n)); renderEstoque(); });
      ctl.append(menos, campo, mais);
      linha.append(img, info, ctl);
      box.appendChild(linha);
    });
    atualizaBotaoEstoque();
  }
  function atualizaBotaoEstoque() {
    const b = $('#estoque-salvar'); if (!b) return;
    const n = estoqueAlterado.size;
    b.disabled = !n; b.textContent = n ? 'Salvar estoque (' + n + ')' : 'Salvar estoque';
  }
  {
    const b = $('#estoque-salvar');
    if (b) b.addEventListener('click', async () => {
      if (!estoqueAlterado.size) return;
      const itens = [...estoqueAlterado].map(([id, v]) => ({ id, estoque: v }));
      b.disabled = true; b.textContent = 'Salvando…';
      try {
        await catalogManage('estoque', { itens });
        itens.forEach(({ id, estoque }) => { const p = adminCatalog.find(x => x.id === id); if (p) p.estoque = estoque === '' ? null : Number(estoque); });
        estoqueAlterado.clear(); toast('Estoque salvo ✓'); renderEstoque();
      } catch (e) { toast('Não consegui salvar o estoque: ' + (e.message || 'tente de novo')); atualizaBotaoEstoque(); }
    });
    $$('.estoque-filtro').forEach(f => f.addEventListener('click', () => { estoqueFiltro = f.dataset.filtro; renderEstoque(); }));
    const busca = $('#estoque-busca');
    if (busca) busca.addEventListener('input', () => { estoqueBusca = busca.value; renderEstoque(); });
  }

  // ─────────── Aba Bloqueios ───────────
  function foneBonito(t) {
    t = String(t || '');
    return t.length === 11 ? '(' + t.slice(0, 2) + ') ' + t.slice(2, 7) + '-' + t.slice(7)
         : t.length === 10 ? '(' + t.slice(0, 2) + ') ' + t.slice(2, 6) + '-' + t.slice(6) : t;
  }
  async function bloqueios(acao, tel) {
    await garanteToken().catch(() => {}); const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_bloqueios', {
      method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (sessao && sessao.token),
        'Content-Type': 'application/json' },
      body: JSON.stringify({ p_store_id: storeRow.id, p_acao: acao, p_telefone: tel || null })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || 'Não foi possível salvar');
    renderBloqueios(d);
  }
  function renderBloqueios(lista) {
    const box = $('#bloq-lista'), vazio = $('#bloq-vazio'), tot = $('#bloq-total');
    if (!box) return;
    lista = lista || [];
    box.innerHTML = '';
    if (vazio) vazio.hidden = lista.length > 0;
    if (tot) tot.textContent = String(lista.length);
    lista.forEach(b => {
      const row = document.createElement('div');
      row.className = 'prov-item';
      const ico = document.createElement('span'); ico.className = 'prov-item-ico'; ico.textContent = '🚫';
      const txt = document.createElement('div'); txt.className = 'prov-item-txt';
      const fone = document.createElement('div'); fone.className = 'prov-item-fone'; fone.textContent = foneBonito(b.telefone);
      const dt = document.createElement('div'); dt.className = 'prov-item-data';
      dt.textContent = 'Bloqueado em ' + new Date(b.desde).toLocaleDateString('pt-BR');
      txt.appendChild(fone); txt.appendChild(dt);
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'btn-outline'; bt.textContent = 'Desbloquear';
      bt.addEventListener('click', async () => {
        if (!confirm('Desbloquear ' + foneBonito(b.telefone) + '?')) return;
        try { await bloqueios('desbloquear', b.telefone); toast('Cliente desbloqueado ✓'); }
        catch (e) { toast('Não consegui desbloquear. Tente de novo.'); }
      });
      row.appendChild(ico); row.appendChild(txt); row.appendChild(bt); box.appendChild(row);
    });
  }
  function telsDoCampo() {
    const inp = $('#bloq-tel');
    return [...new Set(String((inp && inp.value) || '').split(/[\n,;]+/)
      .map(t => t.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')).filter(Boolean))];
  }
  {
    const inp = $('#bloq-tel'), conta = $('#bloq-conta');
    if (inp && conta) inp.addEventListener('input', () => {
      const n = telsDoCampo().length;
      conta.textContent = n > 1 ? n + ' números' : '';
    });
  }

  // Limite de provas por cliente/dia (pl_catalog_limite: sem p_limite lê, com p_limite grava)
  async function limiteCatalogo(valor) {
    await garanteToken().catch(() => {}); const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_limite', {
      method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (sessao && sessao.token),
        'Content-Type': 'application/json' },
      body: JSON.stringify(valor == null ? { p_store_id: storeRow.id } : { p_store_id: storeRow.id, p_limite: valor })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || 'Não foi possível salvar');
    const inp = $('#lim-valor');
    if (inp) inp.value = d;
    return d;
  }
  {
    const inp = $('#lim-valor');
    const passo = n => { if (!inp) return; const v = (parseInt(inp.value, 10) || 3) + n; inp.value = Math.min(50, Math.max(1, v)); };
    const m = $('#lim-menos'), p = $('#lim-mais'), s = $('#btn-lim-salvar');
    if (m) m.addEventListener('click', () => passo(-1));
    if (p) p.addEventListener('click', () => passo(1));
    if (s) s.addEventListener('click', async () => {
      const v = parseInt(inp.value, 10);
      if (!(v >= 1)) { toast('Use um número de 1 a 50.'); return; }
      s.disabled = true;
      try { await limiteCatalogo(v); toast('Limite salvo ✓ Já vale para as próximas provas.'); }
      catch (e) { toast(e.message && /1 a 50/.test(e.message) ? 'Use um número de 1 a 50.' : 'Não consegui salvar. Tente de novo.'); }
      finally { s.disabled = false; }
    });
  }
  {
    const bb = $('#btn-bloquear');
    if (bb) bb.addEventListener('click', async () => {
      const inp = $('#bloq-tel');
      const tels = telsDoCampo();
      const ruins = tels.filter(t => t.length < 10 || t.length > 11);
      if (!tels.length) { toast('Digite o WhatsApp com DDD.'); return; }
      if (ruins.length) { toast('Confira estes números (precisam ter DDD): ' + ruins.join(', ')); return; }
      if (!confirm(tels.length === 1 ? 'Bloquear ' + foneBonito(tels[0]) + ' no seu catálogo?'
                   : 'Bloquear estes ' + tels.length + ' números no seu catálogo?\n\n' + tels.map(foneBonito).join('\n'))) return;
      bb.disabled = true;
      const falhas = [];
      for (const t of tels) { try { await bloqueios('bloquear', t); } catch (e) { falhas.push(t); } }
      bb.disabled = false;
      if (falhas.length) { inp.value = falhas.join('\n'); toast('Não consegui bloquear: ' + falhas.map(foneBonito).join(', ')); }
      else { inp.value = ''; const cc = $('#bloq-conta'); if (cc) cc.textContent = ''; toast(tels.length === 1 ? 'Cliente bloqueado ✓' : tels.length + ' clientes bloqueados ✓'); }
    });
  }

  // ─────────── Menu do painel (abas) ───────────
  // Cada .admin-aba é um bloco; o menu mostra um de cada vez. Guard: HTML em
  // cache sem as abas não tem .admin-aba e aí tudo continua visível como antes.
  // 14/12/2026: aba Pedidos (pedidos.js). Token renovado a cada chamada (garanteToken).
  window.PLSacolaSB = { url: SB_URL, anon: SB_ANON, slug: STORE_SLUG };   // usado pela sacola (lojas/intimissima.js); a chave anon é pública
  function plPedidosCtx() { return { store: storeRow && storeRow.id, url: SB_URL, anon: SB_ANON, toast: toast, slug: STORE_SLUG, nome: storeRow && storeRow.display_name, logo: storeRow && storeRow.logo_url, painel3: !!(storeRow && !(storeRow.tema && storeRow.tema.painel_v3 === false)), token: async () => { await garanteToken(); return sessao.token; } }; }
  function plPedidosLiga() { try { if (window.PLPedidos && storeRow && sessao) window.PLPedidos.liga(plPedidosCtx()); } catch (e) {} }
  // 14/12/2026: painel v3 (visual Vitrine) é o padrão; tema.painel_v3=false volta a loja para o painel antigo (painel3.js)
  window.__plMostraAba = (n) => mostraAba(n);
  function plPainel3Liga() { try { if (window.PLDominio && storeRow && sessao) window.PLDominio.liga(plPedidosCtx()); } catch (e) {} try { if (window.PLPainel3 && storeRow && sessao) window.PLPainel3.liga(plPedidosCtx()); } catch (e) {} }
  function mostraAba(nome) {
    const abas = $$('.admin-aba');
    if (!abas.length) return;
    if (!abas.some(a => a.dataset.aba === nome)) nome = 'produtos';
    if (nome === 'lentes' && !(storeRow && storeRow.fluxo_lentes)) nome = 'produtos';
    // produto novo: a caixinha "foto inteira" já vem no padrão da loja
    try { if (nome === 'cadastrar' && !editando && !adminFotoInteiraMexeu) { const ck = $('#admin-foto-inteira'); if (ck) { ck.checked = fotoInteiraDe(null); aplicaPreviaFotoInteira(); } } } catch (e) {}
    abas.forEach(a => { a.hidden = a.dataset.aba !== nome; });
    $$('.admin-menu-btn').forEach(b => {
      const on = b.dataset.aba === nome;
      b.classList.toggle('ativo', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    atualizaVaziosAbas();
    if (nome === 'bloqueios' && storeRow && sessao) { bloqueios('listar').catch(() => {}); limiteCatalogo().catch(() => {}); }
    if (nome === 'plano' && storeRow && sessao) meuPlano().catch(() => {});
    if (nome === 'lentes' && storeRow && storeRow.fluxo_lentes) lzaAbrirAba();
    if (nome === 'pedidos' && storeRow && sessao && window.PLPedidos) window.PLPedidos.abre(plPedidosCtx());
    try { if (window.PLPainel3) window.PLPainel3.abre(nome); } catch (e) {}
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }
  function atualizaVaziosAbas() {
    const cv = $('#categorias-vazio');
    if (cv) cv.hidden = categoriasDaLoja(true).length > 0;
  }
  // ─────────── Banners: upload pelo Personalizar da vitrine (30/11/2026, Lucas) ───────────
  // A imagem sobe na hora para o storage (pl-catalog-banner, só o dono); a lista vai em tema.slides ao Salvar.
  const WH_BANNER = 'https://n8n.segredosdodrop.com/webhook/pl-catalog-banner';
  function bnReduz(file) {   // banner pede mais resolução que foto de produto: até 1800 px de largura
    return new Promise(resolve => {
      const u = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(u);
        const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
        const k = Math.min(1, 1800 / w0), c = document.createElement('canvas');
        c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.86).split(',')[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(u); resolve(null); };
      img.src = u;
    });
  }
  async function subirBanner(file) {
    let b64 = await bnReduz(file);
    if (!b64) b64 = await compressImage(file);   // HEIC do iPhone etc.
    if (!b64) throw new Error('imagem inválida');
    await garanteToken().catch(() => {});
    const r = await fetch(WH_BANNER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ store_slug: STORE_SLUG, mime: 'image/jpeg', image_b64: b64 }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (!d || !d.logo_url) throw new Error('sem url');
    return d.logo_url;
  }

  // ─────────── Aba Conta: trocar senha (16/10/2026) ───────────
  {
    const btn = $('#btn-senha-salvar'), msg = $('#senha-msg');
    const diz = (t, erro) => { if (msg) { msg.textContent = t; msg.style.color = erro ? '#c0392b' : ''; } };
    if (btn) btn.addEventListener('click', async () => {
      const atual = ($('#senha-atual') || {}).value || '', nova = ($('#senha-nova') || {}).value || '', conf = ($('#senha-confirma') || {}).value || '';
      const email = String((sessao && sessao.email) || '').trim().toLowerCase();
      if (!email) { diz('Entre de novo no painel para trocar a senha.', true); return; }
      if (!atual) { diz('Digite a sua senha atual.', true); return; }
      if (nova.length < 8) { diz('A nova senha precisa ter pelo menos 8 caracteres.', true); return; }
      if (nova !== conf) { diz('As duas senhas novas não são iguais.', true); return; }
      if (nova === atual) { diz('A nova senha tem que ser diferente da atual.', true); return; }
      btn.disabled = true; diz('Salvando…');
      try {
        // confere a senha atual entrando de novo (e pega um token novo)
        const r1 = await fetch(SB_URL + '/auth/v1/token?grant_type=password', {
          method: 'POST', headers: { apikey: SB_ANON, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: atual }) });
        const j1 = await r1.json().catch(() => ({}));
        if (!r1.ok || !j1.access_token) { diz('A senha atual está errada.', true); return; }
        const r2 = await fetch(SB_URL + '/auth/v1/user', {
          method: 'PUT', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + j1.access_token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: nova }) });
        const j2 = await r2.json().catch(() => ({}));
        if (!r2.ok) { diz((j2 && (j2.msg || j2.error_description || j2.message)) || 'Não consegui trocar a senha. Tente de novo.', true); return; }
        sessao.token = j1.access_token; guardaSessao(sessao);
        ['#senha-atual', '#senha-nova', '#senha-confirma'].forEach(id => { const el = $(id); if (el) el.value = ''; });
        diz('Senha trocada ✓ Use a nova senha no próximo acesso.');
        toast('Senha trocada ✓');
      } catch (e) { diz('Sem conexão. Tente de novo.', true); }
      finally { btn.disabled = false; }
    });
  }
  // ─────────── Aba Meu plano: plano + provas avulsas por PIX (22/10/2026) ───────────
  // O plano vem da rpc pl_catalog_meu_plano (só o dono). A compra usa o mesmo fluxo
  // de avulsas da dash (n8n ZHsrPGMFvxbemVkT), que confere o token e o preço no servidor.
  const AVULSA_URL = 'https://n8n.segredosdodrop.com/webhook/pl-avulsas-pix';
  let planoInfo = null, avulsaTimer = null;
  const brlP = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dataBr = d => { if (!d) return '—'; const x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return isNaN(x) ? '—' : x.toLocaleDateString('pt-BR'); };
  async function meuPlano() {
    await garanteToken().catch(() => {}); const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_meu_plano', {
      method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (sessao && sessao.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_slug: storeRow.slug })
    });
    const d = await r.json().catch(() => ({}));
    const msg = $('#plano-msg');
    if (!r.ok || !d || !d.ok) { if (msg) msg.textContent = 'Não consegui carregar o seu plano agora. Tente de novo em instantes.'; return; }
    if (msg) msg.textContent = '';
    planoInfo = d;
    // o preço por prova vem da simulação do próprio fluxo de cobrança (mesma regra do PIX)
    try {
      await garanteToken().catch(() => {}); const rs = await fetch(AVULSA_URL, { method: 'POST', headers: { Authorization: 'Bearer ' + (sessao && sessao.token), 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantidade: 50, store_id: d.store_id, simular: true }) });
      const s = await rs.json().catch(() => ({}));
      if (s && s.ok) { d.preco_prova = s.preco_prova; if (d.provas == null) d.provas = s.provas_plano; if (d.valor == null) d.valor = s.valor_plano; }
    } catch (e) {}
    const prov = Number(d.provas || 0), usadas = Number(d.usadas || 0), avul = Number(d.avulsas || 0);
    const total = prov + avul, resta = Math.max(0, total - usadas);
    const set = (id, t) => { const el = $(id); if (el) el.textContent = t; };
    set('#plano-nome', d.plano || 'Plano');
    set('#plano-valor', Number(d.valor) > 0 ? brlP(d.valor) + ' por mês' : '');
    set('#plano-usadas', usadas.toLocaleString('pt-BR'));
    set('#plano-franquia', total.toLocaleString('pt-BR'));
    set('#plano-restam', usadas >= total && total > 0 ? 'Suas provas acabaram — compre avulsas abaixo para o provador continuar.' : 'Restam ' + resta.toLocaleString('pt-BR') + ' provas neste ciclo.');
    set('#plano-avulsas', avul.toLocaleString('pt-BR'));
    set('#plano-pago', dataBr(d.ultimo_pagamento));
    set('#plano-venc', dataBr(d.vencimento));
    const st = $('#plano-status');
    if (st) {
      const venc = d.vencimento && new Date(String(d.vencimento).slice(0, 10) + 'T23:59:59') < new Date();
      st.textContent = venc ? 'Vencido' : (d.status || 'Ativo');
      st.classList.toggle('alerta', !!venc);
    }
    const fill = $('#plano-barra-fill');
    if (fill) { const pct = total > 0 ? Math.min(100, usadas / total * 100) : 0; fill.style.width = pct + '%'; fill.classList.toggle('cheio', pct >= 90); }
    avulsaPreco();
  }
  function avulsaQtd() { const el = $('#avulsa-qtd'); return Math.max(50, Math.round(Number(el && el.value) || 50)); }
  function avulsaPreco() {
    const q = avulsaQtd(), p = planoInfo && Number(planoInfo.preco_prova);
    const pr = $('#avulsa-preco'), vl = $('#avulsa-valor');
    if (pr) pr.textContent = p ? q + ' provas × ' + brlP(p) + ' = ' : '';
    if (vl) vl.textContent = p ? brlP(Math.round(q * p * 100) / 100) : '—';
    $$('.avulsa-chip').forEach(c => c.classList.toggle('ativo', Number(c.dataset.q) === q));
  }
  {
    const inp = $('#avulsa-qtd');
    const muda = v => { if (inp) { inp.value = Math.max(50, v); avulsaPreco(); } };
    $$('.avulsa-chip').forEach(c => c.addEventListener('click', () => muda(Number(c.dataset.q))));
    const m = $('#avulsa-menos'), p = $('#avulsa-mais');
    if (m) m.addEventListener('click', () => muda(avulsaQtd() - 10));
    if (p) p.addEventListener('click', () => muda(avulsaQtd() + 10));
    if (inp) { inp.addEventListener('input', avulsaPreco); inp.addEventListener('change', () => muda(avulsaQtd())); }
    const cp = $('#btn-avulsa-copiar');
    if (cp) cp.addEventListener('click', async () => {
      const t = ($('#avulsa-copia') || {}).value || '';
      try { await navigator.clipboard.writeText(t); } catch (e) { const ta = $('#avulsa-copia'); if (ta) { ta.select(); try { document.execCommand('copy'); } catch (_) {} } }
      toast('Código PIX copiado ✓');
    });
    const btn = $('#btn-avulsa-pix'), msg = $('#avulsa-msg');
    const diz = (t, erro) => { if (msg) { msg.textContent = t; msg.style.color = erro ? '#c0392b' : ''; } };
    if (btn) btn.addEventListener('click', async () => {
      if (!planoInfo || !planoInfo.store_id) { diz('Abra de novo a aba Meu plano.', true); return; }
      const q = avulsaQtd();
      btn.disabled = true; diz('Gerando o PIX…');
      try {
        await garanteToken().catch(() => {}); const r = await fetch(AVULSA_URL, {
          method: 'POST', headers: { Authorization: 'Bearer ' + (sessao && sessao.token), 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantidade: q, store_id: planoInfo.store_id })
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok || !d.qr_code) { diz((d && (d.erro || d.error || d.message)) || 'Não consegui gerar o PIX. Tente de novo.', true); return; }
        diz('PIX de ' + brlP(d.valor_cobrado) + ' para ' + q + ' provas.');
        const box = $('#avulsa-pix'), img = $('#avulsa-qr'), ta = $('#avulsa-copia'), esp = $('#avulsa-espera');
        if (img) { img.hidden = !d.qr_code_base64; if (d.qr_code_base64) img.src = 'data:image/png;base64,' + d.qr_code_base64; }
        if (ta) ta.value = d.qr_code;
        if (esp) { esp.textContent = 'Aguardando o pagamento… esta tela atualiza sozinha.'; esp.classList.remove('ok'); }
        if (box) box.hidden = false;
        avulsaAcompanha(d.payment_id);
      } catch (e) { diz('Sem conexão. Tente de novo.', true); }
      finally { btn.disabled = false; }
    });
  }
  function avulsaAcompanha(pid) {
    clearInterval(avulsaTimer);
    const ini = Date.now();
    avulsaTimer = setInterval(async () => {
      if (Date.now() - ini > 30 * 60 * 1000) { clearInterval(avulsaTimer); return; }
      try {
        await garanteToken().catch(() => {}); const r = await fetch(AVULSA_URL + '-status?payment_id=' + encodeURIComponent(pid), { headers: { Authorization: 'Bearer ' + (sessao && sessao.token) } });
        const d = await r.json().catch(() => ({}));
        if (d.status === 'approved' && d.aplicado) {
          clearInterval(avulsaTimer);
          const esp = $('#avulsa-espera'); if (esp) { esp.textContent = 'Pagamento aprovado ✓ As provas já estão na sua conta.'; esp.classList.add('ok'); }
          toast('Provas avulsas adicionadas ✓');
          meuPlano().catch(() => {});
        } else if (d.status === 'rejected' || d.status === 'cancelled') {
          clearInterval(avulsaTimer);
          const esp = $('#avulsa-espera'); if (esp) esp.textContent = 'Este PIX expirou ou foi cancelado. Gere um novo.';
        }
      } catch (e) {}
    }, 5000);
  }
  $$('.admin-menu-btn').forEach(b => b.addEventListener('click', () => mostraAba(b.dataset.aba)));
  {
    const bn = $('#btn-aba-novo');
    if (bn) bn.addEventListener('click', () => {
      if (editando && !adminFotoOcupada && !$('#btn-add-product').disabled) saiEdicao();
      mostraAba('cadastrar');
    });
  }

  async function renderAdmin() {
    if (!ehDono()) return;
    const carga = ++adminLoading;
    try {
      const rows = await catalogManage('list');
      if (carga !== adminLoading || !ehDono()) return;
      adminCatalog = resolveKits(mapCatalogRows(rows), false);
    } catch (e) { toast('Não consegui carregar os produtos do painel. Tente abrir novamente.'); return; }
    for (const id of selecionados) if (!adminCatalog.some(p => p.id === id)) selecionados.delete(id);

    renderTema();
    renderAdminCategorias();
    renderUnidadesCadastro();
    renderOrdemCategorias();
    atualizaVaziosAbas();
    renderEstoque();
    $('#admin-count').textContent = adminCatalog.length + ' produtos · ' + adminCatalog.filter(p => !p.active).length + ' rascunhos';
    // Mostra na mesma ordem da vitrine (posição definida pelas setas ↑↓); sem posição = mais novo primeiro.
    adminCatalog.sort((a, b) => (a.position - b.position) || (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
    const list = $('#admin-list'); list.innerHTML = '';
    adminCatalog.forEach((p, indice) => {
      const item = document.createElement('div');
      item.className = 'admin-item';
      item.dataset.pid = p.id;
      const foto = document.createElement('img'); foto.alt = '';
      const nome = document.createElement('span'); nome.className = 'ai-name'; nome.textContent = p.name;
      const preco = document.createElement('span'); preco.className = 'ai-price'; preco.textContent = numeroPositivo(precoProduto(p)) ? brl(precoProduto(p)) : 'Sem preço';
      const editar = document.createElement('button');
      editar.type = 'button'; editar.className = 'ai-edit';
      editar.title = 'Editar produto';
      editar.setAttribute('aria-label', 'Editar ' + p.name);
      const tplLapis = $('#tpl-lapis');
      if (tplLapis) editar.appendChild(tplLapis.content.cloneNode(true)); else editar.textContent = '✎';
      editar.addEventListener('click', () => entraEdicao(p));
      const copiar = document.createElement('button');
      copiar.type = 'button'; copiar.className = 'ai-link';
      copiar.title = 'Copiar link deste produto';
      copiar.setAttribute('aria-label', 'Copiar link de ' + p.name);
      const tplLink = $('#tpl-link');
      if (tplLink) copiar.appendChild(tplLink.content.cloneNode(true)); else copiar.textContent = '🔗';
      copiar.addEventListener('click', async () => {
        const url = linkPublico(linkProduto(p));
        try { await navigator.clipboard.writeText(url); toast('Link copiado ✓'); }
        catch (e) {
          // clipboard bloqueado (http, permissão): seleciona pra copiar na mão
          const i = document.createElement('input');
          i.value = url; document.body.appendChild(i); i.select();
          try { document.execCommand('copy'); toast('Link copiado ✓'); }
          catch (_) { toast('Copie: ' + url); }
          i.remove();
        }
      });
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'ai-del';
      del.title = 'Excluir produto'; del.setAttribute('aria-label', 'Excluir ' + p.name);
      const tpl = $('#tpl-lixeira');
      if (tpl) del.appendChild(tpl.content.cloneNode(true));
      else del.textContent = '✕';   // guard: HTML em cache sem o template
      const selecionar = document.createElement('input');
      selecionar.type = 'checkbox'; selecionar.className = 'ai-select'; selecionar.checked = selecionados.has(p.id);
      selecionar.setAttribute('aria-label', 'Selecionar ' + p.name);
      selecionar.addEventListener('change', () => { selecionar.checked ? selecionados.add(p.id) : selecionados.delete(p.id); atualizaSelecao(); });
      if (!p.active || p.featured) {
        const badge = document.createElement('small'); badge.className = 'ai-status';
        badge.textContent = !p.active ? 'Rascunho' : 'Destaque'; nome.appendChild(badge);
      }
      if (ehKit(p)) {
        const badgeKit = document.createElement('small'); badgeKit.className = 'ai-status';
        badgeKit.textContent = 'Kit · ' + p.kit.length + ' peças'; nome.appendChild(badgeKit);
      }
      const duplicar = document.createElement('button');
      duplicar.type = 'button'; duplicar.className = 'ai-duplicate'; duplicar.textContent = 'Duplicar';
      duplicar.addEventListener('click', async () => {
        if (adminFotoOcupada || $('#btn-add-product').disabled) return;
        duplicar.disabled = true;
        try {
          const result = await catalogManage('duplicate', { id: p.id, request_id: duplicar.dataset.requestId || (duplicar.dataset.requestId = novoRequestId()) });
          await renderAdmin();
          const copia = adminCatalog.find(x => x.id === result.id);
          if (copia) entraEdicao(copia);
          toast('Cópia salva como rascunho. Revise e publique quando quiser.');
        } catch (e) { toast(e.message); } finally { duplicar.disabled = false; }
      });
      const ordem = document.createElement('div'); ordem.className = 'ai-order';
      const subir = document.createElement('button');
      subir.type = 'button'; subir.className = 'ai-order-btn'; subir.textContent = '↑';
      subir.title = 'Subir na vitrine'; subir.setAttribute('aria-label', 'Subir ' + p.name);
      subir.disabled = indice === 0;
      const descer = document.createElement('button');
      descer.type = 'button'; descer.className = 'ai-order-btn'; descer.textContent = '↓';
      descer.title = 'Descer na vitrine'; descer.setAttribute('aria-label', 'Descer ' + p.name);
      descer.disabled = indice === adminCatalog.length - 1;
      subir.addEventListener('click', () => moveProduct(indice, -1));
      descer.addEventListener('click', () => moveProduct(indice, 1));
      ordem.append(subir, descer);
      const acoes = document.createElement('div'); acoes.className = 'ai-actions';
      copiar.hidden = !p.active;
      acoes.append(editar, duplicar, copiar, del);
      item.append(selecionar, ordem, foto, nome, preco, acoes);
      bindImg(foto, p.img, p.name);
      del.addEventListener('click', () => {
        if (!confirm('Apagar "' + p.name + '" do catálogo? Isso não dá pra desfazer.')) return;
        del.disabled = true; removeProduct(p.id);
      });
      list.appendChild(item);
    });
    atualizaSelecao();
    aplicaFiltroAdmin();
  }
  // 09/11/2026: busca por nome/categoria e filtro Todos/Publicados/Rascunhos (só esconde; ordem e índices seguem iguais)
  let filtroAdmin = 'todos';
  function semAcento(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function aplicaFiltroAdmin() {
    const busca = $('#admin-busca'), lista = $('#admin-list'); if (!lista) return;
    const q = semAcento(busca ? busca.value.trim() : '');
    let visiveis = 0;
    lista.querySelectorAll('.admin-item').forEach(el => {
      const p = adminCatalog.find(x => String(x.id) === el.dataset.pid);
      let ok = !!p;
      if (ok && filtroAdmin === 'rascunhos') ok = !p.active;
      if (ok && filtroAdmin === 'publicados') ok = !!p.active;
      if (ok && q) ok = semAcento([p.name, p.category, p.categoria, p.categoria_vitrine].join(' ')).includes(q);
      el.hidden = !ok; if (ok) visiveis++;
    });
    const vazio = $('#admin-filtro-vazio'); if (vazio) vazio.hidden = visiveis > 0 || !adminCatalog.length;
  }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'admin-busca') aplicaFiltroAdmin(); });
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('.admin-filtro-status button'); if (!b) return;
    filtroAdmin = b.dataset.filtro || 'todos';
    document.querySelectorAll('.admin-filtro-status button').forEach(x => x.classList.toggle('on', x === b));
    aplicaFiltroAdmin();
  });
  let reordenando = false;
  async function moveProduct(indice, dir) {
    if (reordenando) return;
    const alvo = indice + dir;
    if (alvo < 0 || alvo >= adminCatalog.length) return;
    reordenando = true;
    document.querySelectorAll('.ai-order-btn').forEach(b => b.disabled = true);
    const ordenados = adminCatalog.slice();
    const tmp = ordenados[indice]; ordenados[indice] = ordenados[alvo]; ordenados[alvo] = tmp;
    try {
      await catalogManage('reorder', { ids: ordenados.map(p => p.id) });
      ordenados.forEach((p, i) => { p.position = i + 1; });   // reflete já, sem recarregar
      const porId = {}; ordenados.forEach(p => porId[p.id] = p.position);
      catalog.forEach(p => { if (porId[p.id] != null) p.position = porId[p.id]; });
      save();
      renderAdmin(); renderCatalog();
      toast('Ordem salva ✓');
    } catch (e) {
      toast(e.message || 'Não consegui salvar a ordem. Tente de novo.');
      renderAdmin();
    } finally { reordenando = false; }
  }
  async function removeProduct(id) {
    const antes = catalog.slice();
    const linha = $('#admin-list') && $('#admin-list').querySelector('[data-pid="' + id + '"]');
    if (linha) linha.classList.add('enviando');   // some só quando o servidor confirmar
    toast('Removendo…');
    try {
      // Apaga de verdade (fotos saem junto; provas ficam e seguem contando pra
      // loja). O webhook antigo só desativava: o produto voltava como rascunho
      // na lista e o lojista achava que o botão não funcionava.
      await catalogManage('delete', { id });
      catalog = catalog.filter(p => p.id !== id); save();
      renderAdmin(); renderCatalog();
      toast('Produto removido ✓');
    } catch (e) {
      console.warn('[Provou Catálogo] erro ao remover:', e);
      catalog = antes; save(); renderAdmin(); renderCatalog();
      toast('Não consegui remover. Tente de novo.');
    }
  }
  let adminPhotoB64 = '';   // base64 já comprimido, pronto pra subir
  let adminFotosB64 = [];   // todas as fotos escolhidas; a 1ª é a de capa
  let adminFotosPreview = [];
  let adminUploadRequestId = ''; // persiste se o lojista tocar novamente após uma falha
  let editando = null;      // produto em edição (null = cadastrando um novo)

  function atualizaCampoJuros() {
    const comJuros = $('#admin-interest-type').value === 'interest';
    $('#admin-interest-wrap').hidden = !comJuros;
    if (!comJuros) $('#admin-interest-rate').value = '';
  }
  $('#admin-interest-type').addEventListener('change', atualizaCampoJuros);

  let adminFotoOcupada = false;
  // Botão "Adicionar nova foto": aparece depois da 1ª foto e some ao chegar no limite.
  function atualizaBotaoNovaFoto() {
    const b = $('#admin-add-foto');
    if (b) b.hidden = !adminFotosPreview.some(f => f.url) || adminFotosPreview.length >= MAX_FOTOS_PRODUTO;
  }
  function sincronizaFotos() {
    adminFotosB64 = adminFotosPreview.map(f => f.b64 || '');
    adminPhotoB64 = adminFotosB64[0] || '';
    adminPhoto = (adminFotosPreview[0] || {}).url || '';
    const prev = $('#admin-up-preview');
    prev.src = adminPhoto; prev.hidden = !adminPhoto;
    $('#admin-up-empty').style.display = adminPhoto ? 'none' : '';
    const conta = $('#admin-up-conta');
    conta.textContent = adminFotosPreview.length + ' fotos';
    conta.hidden = adminFotosPreview.length < 2;
    atualizaBotaoNovaFoto();
  }

  async function escolheFotoVariante(foto, file) {
    if (!file || adminFotoOcupada || $('#btn-add-product').disabled) return;
    adminFotoOcupada = true;
    const btn = $('#btn-add-product'), texto = btn.textContent;
    btn.disabled = true; btn.textContent = 'Otimizando foto…';
    try {
      const b64 = await compressImage(file);
      if (!b64) throw new Error('Imagem inválida');
      foto.b64 = b64;
      delete foto.uploadId;
      foto.url = 'data:image/jpeg;base64,' + b64;
      delete foto.id;
      adminUploadRequestId = novoRequestId();
      sincronizaFotos();
      renderAdminVariacoes(adminFotosPreview);
    } catch (e) {
      console.warn('[Provou Catálogo] foto não abriu:', file && file.name, file && file.type, file && file.size);
      toast('Não consegui ler essa foto' + (file && file.type ? ' (' + file.type + ')' : '') +
            '. Tente outra, ou tire um print dela e envie o print.');
    } finally {
      adminFotoOcupada = false;
      btn.disabled = false; btn.textContent = texto;
    }
  }

  function renderAdminVariacoes(fotos) {
    adminFotosPreview = fotos;
    atualizaBotaoNovaFoto();
    const lista = $('#admin-variacoes-lista');
    lista.textContent = '';
    fotos.forEach((foto, i) => {
      const linha = document.createElement('div');
      linha.className = 'admin-variacao';
      const seletor = document.createElement('label');
      seletor.className = 'admin-variante-foto';
      const img = document.createElement('img');
      img.alt = 'Foto da variante ' + (i + 1);
      if (foto.url) img.src = foto.url;
      img.hidden = !foto.url;
      const legenda = document.createElement('span');
      legenda.textContent = foto.url ? 'Trocar foto' : 'Adicionar foto';
      const arquivo = document.createElement('input');
      arquivo.type = 'file'; arquivo.accept = 'image/*'; arquivo.className = 'file-oculto';
      arquivo.addEventListener('change', () => escolheFotoVariante(foto, arquivo.files[0]));
      seletor.append(img, legenda, arquivo);
      const campo = document.createElement('input');
      campo.type = 'text'; campo.maxLength = 50;
      campo.placeholder = 'Nome da variante (ex.: Preto)';
      campo.setAttribute('aria-label', 'Nome da variante ' + (i + 1));
      campo.value = foto.variantName || '';
      campo.dataset.imageId = foto.id || '';
      campo.addEventListener('input', () => { foto.variantName = campo.value; });
      const remover = document.createElement('button');
      remover.type = 'button'; remover.className = 'admin-variante-remover';
      remover.setAttribute('aria-label', 'Remover variante ' + (i + 1));
      remover.textContent = '×';
      remover.addEventListener('click', () => {
        if (adminFotoOcupada || $('#btn-add-product').disabled) return;
        adminFotosPreview.splice(i, 1);
        adminUploadRequestId = novoRequestId();
        sincronizaFotos(); renderAdminVariacoes(adminFotosPreview);
      });
      const ordem = document.createElement('div'); ordem.className = 'variant-order';
      const mover = (destino) => {
        if (adminFotoOcupada || $('#btn-add-product').disabled) return;
        const [movida] = adminFotosPreview.splice(i, 1); adminFotosPreview.splice(destino, 0, movida);
        sincronizaFotos(); renderAdminVariacoes(adminFotosPreview);
      };
      const capa = document.createElement('button'); capa.type = 'button';
      capa.textContent = i === 0 ? 'Capa' : 'Usar como capa'; capa.disabled = i === 0;
      capa.addEventListener('click', () => mover(0));
      const subir = document.createElement('button'); subir.type = 'button'; subir.textContent = '↑';
      subir.setAttribute('aria-label','Mover foto para cima'); subir.disabled = i === 0;
      subir.addEventListener('click', () => mover(i-1));
      const descer = document.createElement('button'); descer.type = 'button'; descer.textContent = '↓';
      descer.setAttribute('aria-label','Mover foto para baixo'); descer.disabled = i === fotos.length-1;
      descer.addEventListener('click', () => mover(i+1));
      ordem.append(capa,subir,descer);
      linha.append(seletor, campo, remover, ordem); lista.appendChild(linha);
    });
    $('#btn-add-variant').disabled = fotos.length >= MAX_FOTOS_PRODUTO;
  }

  $('#btn-add-variant').addEventListener('click', () => {
    if (adminFotoOcupada || $('#btn-add-product').disabled) return;
    if (adminFotosPreview.length >= MAX_FOTOS_PRODUTO) return;
    adminFotosPreview.push({ url: '', variantName: '' });
    renderAdminVariacoes(adminFotosPreview);
    $('#admin-variacoes-lista').lastElementChild.querySelector('input[type="text"]').focus();
  });

  function variacoesDigitadas() {
    return $$('#admin-variacoes-lista input[type="text"]').map(campo => ({
      id: campo.dataset.imageId || null,
      variant_name: campo.value.trim().slice(0, 50)
    }));
  }

  // Editar reaproveita o formulário de cadastro em vez de abrir outra tela: é o
  // mesmo par nome+preço, e o lojista já sabe onde ficam os campos.
  function renderUnidadesCadastro() {
    const lista = $('#admin-unit-options');
    lista.replaceChildren();
    const nomes = catalog.concat(adminCatalog).map(p => p.unit).filter(Boolean);
    if (typeof LOJAS_COMPRA_WHATSAPP !== 'undefined') {
      lojasCompra().forEach(loja => nomes.push(loja.rotulo));
    }
    [...new Set(nomes)].sort((a,b) => a.localeCompare(b, 'pt-BR')).forEach(nome => {
      const option = document.createElement('option'); option.value = nome; lista.appendChild(option);
    });
  }

  function entraEdicao(p) {
    if (adminFotoOcupada || $('#btn-add-product').disabled) return;
    stagedProductId = null;
    editando = p;
    $('#admin-featured').checked = !!p.featured;
    $('#admin-foto-inteira').checked = fotoInteiraDe(p); aplicaPreviaFotoInteira();
    adminPhoto = ''; adminPhotoB64 = ''; adminFotosB64 = []; adminFotosPreview = [];
    adminUploadRequestId = '';
    const fi = $('#admin-photo'); if (fi) fi.value = '';
    const cc = $('#admin-up-conta'); if (cc) cc.hidden = true;
    $('#admin-name').value = p.name;
    $('#admin-price').value = temOferta(p) ? Number(p.price).toFixed(2).replace('.', ',') : '';
    $('#admin-original-price').value = numeroPositivo(p.originalPrice)
      ? Number(p.originalPrice).toFixed(2).replace('.', ',')
      : (numeroPositivo(p.price) ? Number(p.price).toFixed(2).replace('.', ',') : '');
    $('#admin-desc').value = p.desc || '';
    $('#admin-unit').value = p.unit || '';
    $('#admin-estoque').value = p.estoque == null ? '' : String(p.estoque);
    adminTamanhos = (p.tamanhos || []).map(x => ({ t: x.t, q: x.q })); renderAdminTamanhos();
    adminOpcoes = (p.subvariantes || []).map(o => ({ nome: o.nome, valor: opTexto(o.valor), parcela: opTexto(o.parcela) })); renderAdminOpcoes();
    $('#admin-is-kit').checked = ehKit(p);
    adminKitSel = ehKit(p) ? p.kit.slice() : [];
    renderAdminKit();
    $('#admin-parcelas').value = p.parcelas ? String(p.parcelas) : '';
    $('#admin-interest-type').value = p.installmentInterestRate > 0 ? 'interest' : 'none';
    $('#admin-interest-rate').value = p.installmentInterestRate > 0
      ? String(p.installmentInterestRate).replace('.', ',') : '';
    atualizaCampoJuros();
    adminCategoriasSelecionadas = normalizaCategorias(p.cats && p.cats.length ? p.cats : [p.cat]);
    $('#admin-categoria').value = '';
    renderAdminCategorias();
    renderUnidadesCadastro();
    const prev = $('#admin-up-preview');
    prev.src = p.img || ''; prev.hidden = !p.img; $('#admin-up-empty').style.display = p.img ? 'none' : '';
    renderAdminVariacoes((p.imageMeta || []).map(x => ({ id: x.id, url: x.url, variantName: x.variantName })));
    $('#btn-add-product').textContent = p.active === false ? 'Publicar produto' : 'Salvar alterações';
    $('#btn-cancel-edit').hidden = false;
    { const t = $('#cad-titulo'), st = $('#cad-sub');
      if (t) t.textContent = 'Editando: ' + (p.name || 'produto');
      if (st) st.textContent = p.active === false ? 'Rascunho: ainda não aparece para os clientes.' : 'Publicado. As mudanças valem assim que você salvar.'; }
    mostraAba('cadastrar');
    $('#admin-name').focus();
    $('#admin-name').scrollIntoView({ block: 'center', behavior: 'smooth' });
    toast('Editando ' + p.name);
  }

  function saiEdicao() {
    editando = null; stagedProductId = null;
    $('#admin-featured').checked = false;
    $('#admin-foto-inteira').checked = fotoInteiraDe(null); adminFotoInteiraMexeu = false; aplicaPreviaFotoInteira();
    $('#admin-name').value = ''; $('#admin-price').value = ''; $('#admin-original-price').value = '';
    $('#admin-desc').value = ''; $('#admin-parcelas').value = '';
    $('#admin-unit').value = '';
    $('#admin-estoque').value = '';
    adminTamanhos = []; renderAdminTamanhos();
    adminOpcoes = []; renderAdminOpcoes();
    $('#admin-is-kit').checked = false; adminKitSel = []; renderAdminKit();
    $('#admin-interest-type').value = 'none'; $('#admin-interest-rate').value = '';
    atualizaCampoJuros();
    $('#admin-categoria').value = '';
    adminCategoriasSelecionadas = [];
    renderAdminCategorias();
    renderUnidadesCadastro();
    adminPhoto = ''; adminPhotoB64 = ''; adminFotosB64 = []; adminFotosPreview = [];
    adminUploadRequestId = '';
    renderAdminVariacoes([]);
    $('#admin-up-preview').hidden = true; $('#admin-up-empty').style.display = '';
    const cc0 = $('#admin-up-conta'); if (cc0) cc0.hidden = true;
    const f = $('#admin-photo'); if (f) f.value = '';
    $('#btn-add-product').textContent = 'Adicionar ao catálogo';
    $('#btn-cancel-edit').hidden = true;
    { const t = $('#cad-titulo'), st = $('#cad-sub');
      if (t) t.textContent = 'Novo produto';
      if (st) st.textContent = 'Só a foto e o nome são obrigatórios. O resto é opcional.'; }
  }
  {
    const c = $('#btn-cancel-edit');
    if (c) c.addEventListener('click', () => { if (!adminFotoOcupada && !$('#btn-add-product').disabled) { saiEdicao(); mostraAba('produtos'); } });
  }

  // ─────────── Kit no cadastro ───────────
  var adminKitSel = [];   // ids das peças, na ordem em que o lojista marcou (var: entraEdicao/saiEdicao podem rodar antes desta linha)
  function renderAdminKit() {
    const ligado = $('#admin-is-kit').checked;
    $('#admin-kit-box').hidden = !ligado;
    const lista = $('#admin-kit-lista');
    lista.innerHTML = '';
    if (!ligado) return;
    // Peças possíveis: produtos normais (kit dentro de kit não vale), menos o próprio.
    const opcoes = adminCatalog.filter(p => !ehKit(p) && (!editando || p.id !== editando.id));
    adminKitSel = adminKitSel.filter(id => opcoes.some(p => p.id === id));
    if (!opcoes.length) {
      const vazio = document.createElement('p'); vazio.className = 'admin-kit-ajuda';
      vazio.textContent = 'Cadastre pelo menos 2 produtos antes de montar um kit.';
      lista.appendChild(vazio);
    }
    opcoes.forEach(p => {
      const linha = document.createElement('label'); linha.className = 'admin-kit-item';
      const marca = document.createElement('input'); marca.type = 'checkbox';
      marca.checked = adminKitSel.includes(p.id);
      marca.addEventListener('change', () => {
        if (marca.checked) {
          if (adminKitSel.length >= 10) { marca.checked = false; toast('O kit pode ter no máximo 10 produtos'); return; }
          adminKitSel.push(p.id);
        } else adminKitSel = adminKitSel.filter(id => id !== p.id);
        atualizaSomaKit();
      });
      const foto = document.createElement('img'); foto.alt = '';
      const nome = document.createElement('span'); nome.className = 'admin-kit-nome'; nome.textContent = p.name;
      const preco = document.createElement('span'); preco.className = 'admin-kit-preco';
      preco.textContent = numeroPositivo(precoProduto(p)) ? brl(precoProduto(p)) : 'Sem preço';
      linha.append(marca, foto, nome, preco);
      bindImg(foto, p.img, p.name);
      lista.appendChild(linha);
    });
    atualizaSomaKit();
  }
  function atualizaSomaKit() {
    const el = $('#admin-kit-soma');
    if (!el) return;
    const n = adminKitSel.length;
    const soma = adminKitSel.reduce((t, id) => {
      const p = adminCatalog.find(x => x.id === id);
      return t + (p && numeroPositivo(precoProduto(p)) ? precoProduto(p) : 0);
    }, 0);
    el.textContent = n ? n + (n === 1 ? ' peça' : ' peças') + ' · soma separadas: ' + brl(soma) : 'Nenhuma peça marcada ainda.';
  }
  $('#admin-is-kit').addEventListener('change', renderAdminKit);
  $('#admin-photo').addEventListener('change', async e => {
    if (adminFotoOcupada || $('#btn-add-product').disabled) return;
    const livres = MAX_FOTOS_PRODUTO - adminFotosPreview.length;
    const files = Array.from(e.target.files || []).slice(0, livres);
    if (!files.length) { toast('Limite de ' + MAX_FOTOS_PRODUTO + ' fotos por produto'); return; }
    for (const file of files) {
      const foto = { url: '', variantName: '' };
      adminFotosPreview.push(foto);
      renderAdminVariacoes(adminFotosPreview);
      await escolheFotoVariante(foto, file);
    }
    e.target.value = '';
  });
  // ── Tamanhos no cadastro (26/11/2026): chips "39 [qtd] ×" + campo para adicionar, no padrão das categorias
  let adminTamanhos = [];
  function renderAdminTamanhos() {
    const box = $('#admin-tam-lista'); if (!box) return;
    box.textContent = '';
    adminTamanhos.forEach((x, i) => {
      const chip = document.createElement('span'); chip.className = 'admin-tam-chip' + (x.q <= 0 ? ' zerado' : '');
      const nome = document.createElement('span'); nome.textContent = x.t;
      const qtd = document.createElement('input'); qtd.type = 'number'; qtd.min = '0'; qtd.max = '9999'; qtd.inputMode = 'numeric';
      qtd.value = String(x.q); qtd.setAttribute('aria-label', 'Quantidade do tamanho ' + x.t);
      qtd.addEventListener('input', () => { x.q = Math.max(0, Math.floor(Number(qtd.value) || 0)); chip.classList.toggle('zerado', x.q <= 0); });
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '×'; del.title = 'Remover tamanho ' + x.t;
      del.addEventListener('click', () => { adminTamanhos.splice(i, 1); renderAdminTamanhos(); });
      chip.append(nome, qtd, del); box.appendChild(chip);
    });
  }
  function adicionaTamanhoDigitado() {
    const nome = $('#admin-tam-nome'), qtd = $('#admin-tam-qtd');
    if (!nome) return;
    // aceita vários de uma vez: "39, 40, 41" ou "P M G"
    const partes = nome.value.split(/[,;\s]+/).map(t => t.trim()).filter(Boolean);
    if (!partes.length) { nome.focus(); return; }
    const q = qtd.value === '' ? 1 : Math.max(0, Math.floor(Number(qtd.value) || 0));
    partes.forEach(t => {
      t = t.slice(0, 12);
      const ja = adminTamanhos.find(x => x.t.toLowerCase() === t.toLowerCase());
      if (ja) ja.q = q; else adminTamanhos.push({ t, q });
    });
    nome.value = ''; qtd.value = ''; nome.focus();
    renderAdminTamanhos();
  }
  document.addEventListener('click', ev => { if (ev.target && ev.target.id === 'admin-tam-add') adicionaTamanhoDigitado(); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && ev.target && (ev.target.id === 'admin-tam-nome' || ev.target.id === 'admin-tam-qtd')) { ev.preventDefault(); adicionaTamanhoDigitado(); }
  });
  // ── Opções com preço próprio (21/12/2026, kits da Intimíssima): só aparece para loja com sacola (painel3 mostra #cad-opcoes)
  var adminOpcoes = [];   // var: entraEdicao/saiEdicao podem rodar antes desta linha
  function opTexto(v) { return Number(v) > 0 ? Number(v).toFixed(2).replace('.', ',') : ''; }
  function renderAdminOpcoes() {
    const box = $('#admin-opcoes-lista'); if (!box) return;
    adminOpcoes = adminOpcoes || []; box.textContent = '';
    adminOpcoes.forEach((o, i) => {
      const linha = document.createElement('div'); linha.className = 'cad-op';
      const campo = (rot, k, dica, moeda) => {
        const l = document.createElement('label'); l.className = 'cad-campo';
        const s = document.createElement('span'); s.textContent = rot;
        const inp = document.createElement('input'); inp.type = 'text'; inp.value = o[k] || ''; inp.placeholder = dica; if (moeda) inp.inputMode = 'decimal'; else inp.maxLength = 60;
        inp.addEventListener('input', () => { o[k] = inp.value; });
        if (moeda) { const m = document.createElement('span'); m.className = 'cad-moeda'; const r = document.createElement('i'); r.textContent = 'R$'; m.append(r, inp); l.append(s, m); } else l.append(s, inp);
        return l;
      };
      const del = document.createElement('button'); del.type = 'button'; del.className = 'cad-op-x'; del.textContent = '×'; del.title = 'Remover a opção'; del.setAttribute('aria-label', 'Remover a opção ' + (i + 1));
      del.addEventListener('click', () => { adminOpcoes.splice(i, 1); renderAdminOpcoes(); });
      linha.append(campo('Nome', 'nome', 'Ex.: 3 meses'), campo('À vista', 'valor', '0,00', true), campo('Parcela em 12x', 'parcela', 'Opcional', true), del);
      box.appendChild(linha);
    });
    $('#admin-op-add').disabled = adminOpcoes.length >= 6;
  }
  document.addEventListener('click', ev => {
    if (!ev.target || ev.target.id !== 'admin-op-add' || adminOpcoes.length >= 6) return;
    adminOpcoes.push({ nome: '', valor: '', parcela: '' }); renderAdminOpcoes();
    const ult = $$('#admin-opcoes-lista .cad-op'); ult[ult.length - 1].querySelector('input').focus();
  });
  // devolve null quando há algo errado (e avisa)
  function leAdminOpcoes() {
    const n = t => { t = String(t || '').trim(); return t ? Number(t.replace(/\./g, '').replace(',', '.')) : 0; };
    const L = adminOpcoes.filter(o => o.nome.trim() || o.valor || o.parcela).map(o => ({ nome: o.nome.trim(), valor: Math.round(n(o.valor) * 100) / 100, parcela: Math.round(n(o.parcela) * 100) / 100 }));
    if (L.some(o => !o.nome || !(o.valor > 0) || !(o.parcela >= 0))) { toast('Opções: preencha o nome e o valor à vista'); return null; }
    if (new Set(L.map(o => o.nome.toLowerCase())).size !== L.length) { toast('Opções: use nomes diferentes'); return null; }
    return L.map(o => o.parcela ? o : { nome: o.nome, valor: o.valor });
  }
  let stagedProductId = null;
  function valorDigitado(id) {
    const raw = $(id).value.trim();
    if (!raw) return null;
    return Number(raw.replace(/\./g, '').replace(',', '.'));
  }
  async function salvarProduto(publicar) {
    const btn = $('#btn-add-product');
    if (btn.disabled || adminFotoOcupada || !ehDono()) return;
    const name = $('#admin-name').value.trim();
    const price = valorDigitado('#admin-price'), originalPrice = valorDigitado('#admin-original-price');
    const interestRate = $('#admin-interest-type').value === 'interest' ? Number($('#admin-interest-rate').value.replace(',', '.')) : null;
    const parcelas = Number($('#admin-parcelas').value) || null;
    if ($('#admin-categoria').value.trim()) adicionaCategoriaDigitada();
    const categorias = normalizaCategorias(adminCategoriasSelecionadas);
    if ([price,originalPrice].some(v => v !== null && (!Number.isFinite(v) || v <= 0))) { toast('Informe preços válidos'); return; }
    if (price !== null && originalPrice !== null && originalPrice <= price) { toast('O preço original deve ser maior que o promocional'); return; }
    if ($('#admin-interest-type').value === 'interest' && (!(interestRate > 0 && interestRate <= 20) || parcelas < 2)) { toast('Confira os juros e o parcelamento'); return; }
    const kitLigado = $('#admin-is-kit').checked;
    if (kitLigado && adminKitSel.length < 2) { toast('Marque pelo menos 2 produtos para montar o kit'); return; }
    // Kit pode ir sem foto própria (a vitrine usa a das peças); produto normal não.
    const faltaFoto = !adminFotosPreview.length && !kitLigado;
    // 23/11/2026 (Lucas): preço é opcional — publica sem preço
    if (publicar && (!name || faltaFoto || adminFotosPreview.some(f => !f.url))) {
      toast(kitLigado ? 'Para publicar o kit, informe o nome' : 'Para publicar, informe o nome e uma foto para cada variante'); return;
    }
    if (!publicar && adminFotosPreview.some(f => !f.url && f.variantName)) { toast('Adicione a foto da variante ou remova a opção vazia antes de salvar'); return; }
    const fotos = adminFotosPreview.filter(f => f.url);
    const estoqueTxt = $('#admin-estoque').value.trim();
    if (estoqueTxt && !/^\d{1,6}$/.test(estoqueTxt)) { toast('Estoque: use um número inteiro (0 ou mais) ou deixe vazio'); return; }
    const fields = { estoque: estoqueTxt, name, price, original_price:originalPrice, description:$('#admin-desc').value.trim(), unit_name:$('#admin-unit').value.trim(),
      parcelas, installment_interest_rate:interestRate, categories:categorias,
      is_featured:$('#admin-featured').checked, is_active:publicar, foto_inteira:$('#admin-foto-inteira').checked,
      kit_itens: kitLigado ? adminKitSel.slice() : [], tamanhos: normalizaTamanhos(adminTamanhos) };
    if ($('#cad-opcoes') && !$('#cad-opcoes').hidden) { const ops = leAdminOpcoes(); if (!ops) return; fields.subvariantes = ops; }
    const label = btn.textContent;
    const locked = $$('.admin-fields input, .admin-fields textarea, .admin-fields select, .admin-fields button, #admin-photo');
    const disabledBefore = locked.map(x => x.disabled);
    locked.forEach(x => x.disabled = true);
    btn.textContent = 'Salvando…';
    let saved = false;
    try {
      if (!editando && !stagedProductId) {
        const staged = await catalogManage('stage', { name, request_id:adminUploadRequestId || (adminUploadRequestId=novoRequestId()) });
        stagedProductId = staged.id;
      }
      const pid = editando ? editando.id : stagedProductId;
      // Stable IDs per photo survive reordering, retries and interrupted uploads.
      for (const [i, foto] of fotos.entries()) {
        if (!foto.b64) continue;
        btn.textContent = 'Enviando foto ' + (i+1) + ' de ' + fotos.length + '…';
        foto.uploadId = foto.uploadId || novoRequestId();
        await postJsonComRetry(WH_ADD_IMAGE, { store_slug:STORE_SLUG, product_id:pid,
          request_id:foto.uploadId, mime:'image/jpeg', image_b64:foto.b64, position:i+1,
          variant_name:foto.variantName || null }, 3, 45000);
      }
      // 03/12/2026 (Nara): antes chamava o 'list' da loja inteira (todas as fotos de todos os produtos) e estourava
      // o tempo com o banco cheio — o produto ficava oculto como rascunho. Agora lê só as fotos deste produto.
      let stored = null;
      try {
        const imgs = await sbGet('pl_catalog_product_images?product_id=eq.' + pid + '&select=id,client_request_id');
        if (Array.isArray(imgs)) stored = { id: pid, pl_catalog_product_images: imgs };
      } catch (e) {}
      if (!stored) { const rows = await catalogManage('list'); stored = rows.find(p => p.id === pid); }
      const images = fotos.map(f => {
        const image = f.b64 ? stored.pl_catalog_product_images.find(x => x.client_request_id === f.uploadId) :
          stored.pl_catalog_product_images.find(x => x.id === f.id);
        if (!image) throw new Error('Uma foto ainda não foi confirmada. Tente salvar novamente.');
        return { id:image.id, variant_name:f.variantName || '' };
      });
      await catalogManage('save', { ...fields, id:pid, images });
      saved = true;
      saiEdicao();
      toast(publicar ? 'Produto publicado ✓' : 'Rascunho salvo ✓');
      await loadCatalog(); renderCatalog(); await renderAdmin();
      mostraAba('produtos');   // mostra o produto recém-salvo na lista
    } catch(e) {
      toast(saved ? 'Produto salvo. Reabra o painel para atualizar a lista.' : (e.name === 'AbortError' ? 'Envio demorou. Seus dados foram mantidos; tente novamente.' : e.message));
    } finally {
      locked.forEach((x,i) => x.disabled = disabledBefore[i]);
      btn.disabled = false; btn.textContent = saved ? 'Adicionar ao catálogo' : label;
      $('#btn-add-variant').disabled = adminFotosPreview.length >= MAX_FOTOS_PRODUTO;
    }
  }
  $('#btn-add-product').addEventListener('click', () => salvarProduto(true));
  $('#btn-save-draft').addEventListener('click', () => salvarProduto(false));

  function atualizaSelecao() {
    $('#bulk-count').textContent = selecionados.size + ' selecionados';
    $('#bulk-open').disabled = !selecionados.size;
    $('#bulk-all').checked = !!adminCatalog.length && selecionados.size === adminCatalog.length;
  }
  $('#bulk-all').addEventListener('change', e => {
    selecionados.clear(); if(e.target.checked) adminCatalog.forEach(p => selecionados.add(p.id));
    $$('.ai-select').forEach(x => x.checked=e.target.checked); atualizaSelecao();
  });
  // 10/12/2026 (Jóia Dada): digitar a categoria já marca "Substituir categorias"; antes, sem marcar a caixinha, a troca era ignorada.
  $('#bulk-categories').addEventListener('input', e => { $('#bulk-change-categories').checked = !!e.target.value.trim(); });
  $('#bulk-open').addEventListener('click', () => $('#bulk-editor').hidden = !$('#bulk-editor').hidden);
  $('#bulk-apply').addEventListener('click', async () => {
    const changes = { ids:Array.from(selecionados) }, resumo=[];
    for (const [id,key,label] of [['#bulk-original','original_price','Preço original'],['#bulk-price','price','Preço promocional']]) {
      const value = valorDigitado(id);
      if (value !== null) {
        if (!Number.isFinite(value) || value<=0) { toast('Informe preços válidos'); return; }
        changes[key]=value; resumo.push(label+': '+brl(value));
      }
    }
    if ($('#bulk-clear-price').checked) { changes.price=null; resumo.push('Remover preço promocional'); }
    for (const [id,key,label] of [['#bulk-status','is_active','Publicação'],['#bulk-featured','is_featured','Destaque']]) {
      if ($(id).value !== '') { changes[key]=$(id).value==='true'; resumo.push(label+': '+$(id).selectedOptions[0].textContent); }
    }
    if ($('#bulk-change-categories').checked) {
      changes.categories=normalizaCategorias($('#bulk-categories').value.split(','));
      resumo.push('Substituir categorias por: '+(changes.categories.join(', ')||'nenhuma'));
    }
    if (!resumo.length || !changes.ids.length) { toast('Selecione produtos e ao menos uma alteração'); return; }
    if (!confirm('Aplicar a '+changes.ids.length+' produtos?\n\n'+resumo.join('\n'))) return;
    const btn=$('#bulk-apply'); btn.disabled=true;
    try {
      await catalogManage('bulk',changes);
      if (editando && changes.ids.includes(editando.id)) saiEdicao();
      selecionados.clear(); $('#bulk-editor').hidden=true;
      $('#bulk-editor').querySelectorAll('input').forEach(x=>{ if(x.type==='checkbox') x.checked=false; else x.value=''; });
      $('#bulk-editor').querySelectorAll('select').forEach(x=>x.value='');
      toast('Alterações aplicadas ✓');
      await loadCatalog(); renderCatalog(); await renderAdmin();
    } catch(e) { toast(e.message); } finally { btn.disabled=false; }
  });

  // ─────────── Navegação (botões fixos) ───────────
  // ─────────── Login do lojista ───────────
  // Antes, o botão de gerenciar e o "Cadastrar novo produto" apareciam para
  // QUALQUER visitante do catálogo — ou seja, o cliente da loja podia editar o
  // catálogo dela. Agora a área do lojista fica atrás do login, e só abre para
  // quem entrar com o e-mail dono da loja (pl_catalog_stores.owner_email).
  const SESSAO = 'pc_sess_v1';
  // 21/12/2026: navegador lotado (5 MB por site) fazia o login não ser gravado e a tela de senha voltava sem fim.
  // As listas pc_catalog_v2:* são só cópia para abrir mais rápido: apaga e grava de novo.
  function guardaSessao(s) {
    const v = JSON.stringify(s);
    try { localStorage.setItem(SESSAO, v); return true; } catch (e) {}
    try { Object.keys(localStorage).filter(k => k.indexOf('pc_catalog_') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { localStorage.setItem(SESSAO, v); return true; } catch (e) { return false; }
  }
  let sessao = null;
  let sessaoValidada = false;
  try { sessao = JSON.parse(localStorage.getItem(SESSAO) || 'null'); } catch (e) { sessao = null; }

  // 25/11/2026: o token do login vence em 1 h e ninguém renovava — depois disso salvar produto dava
  // "JWT expired" (Jóia Dada: digitou 7 armações, ficaram 2). Agora renova com o refresh_token.
  function jwtExp(t) { try { return JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch (e) { return 0; } }
  let renovandoToken = null;
  async function garanteToken(forcar) {
    if (!sessao || !sessao.token) return;
    if (!forcar && jwtExp(sessao.token) - Date.now() > 120000) return;
    if (!sessao.refresh) throw new Error('Sua sessão expirou. Saia e entre de novo no painel para continuar.');
    if (!renovandoToken) renovandoToken = (async () => {
      const r = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { apikey: SB_ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: sessao.refresh })
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.access_token) throw new Error('Sua sessão expirou. Saia e entre de novo no painel para continuar.');
      sessao.token = j.access_token; if (j.refresh_token) sessao.refresh = j.refresh_token;
      guardaSessao(sessao);
    })().finally(() => { renovandoToken = null; });
    return renovandoToken;
  }

  function ehAdminGeral() {
    return !!(sessaoValidada && sessao && sessao.admin);
  }

  // 23/11/2026: o e-mail do dono saiu da API pública; quem diz se a conta logada
  // é dona desta loja é o banco (rpc pl_catalog_sou_dono, com o token da sessão).
  let souDono = false, souDonoSlug = '';
  async function atualizaDono() {
    const slug = storeRow && storeRow.slug;
    if (!sessaoValidada || !sessao || !sessao.token || !slug) { souDono = false; souDonoSlug = ''; aplicaPermissoes(); return; }
    try {
      await garanteToken().catch(() => {}); const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_sou_dono', {
        method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + sessao.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: slug })
      });
      const resp = r.ok ? await r.json() : null; souDono = resp === true; souDonoSlug = slug;
      aplicaPermissoes(); return r.ok ? souDono : null;   // null = o servidor não respondeu
    } catch (e) { souDono = false; }
    aplicaPermissoes(); return null;
  }

  function ehDono() {
    return !!sessaoValidada && (ehAdminGeral() || (souDono && !!storeRow && souDonoSlug === storeRow.slug));
  }

  function temSessao() { return !!(sessaoValidada && sessao && sessao.email); }

  async function validaSessaoAtual() {
    if (!sessao || !sessao.token) return false;
    try {
      await garanteToken().catch(() => {});
      const r = await fetch(SB_URL + '/auth/v1/user', {
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + sessao.token }
      });
      const user = await r.json().catch(() => null);
      if (!r.ok || !user || !user.email) throw new Error('Sessão expirada');
      sessao.email = user.email;
      sessao.admin = !!(user.app_metadata && user.app_metadata.pl_catalog_admin);
      sessaoValidada = true;
      guardaSessao(sessao);
      aplicaPermissoes();
      await atualizaDono();
      return true;
    } catch (e) {
      sessao = null;
      sessaoValidada = false;
      try { localStorage.removeItem(SESSAO); } catch (e2) {}
      aplicaPermissoes();
      return false;
    }
  }

  // Sem sessão a área do lojista nem aparece — não adianta esconder só o botão
  // se o elemento continua clicável por quem inspeciona a página.
  // Com sessão a engrenagem aparece MESMO na loja errada: quem abre o catálogo
  // sem o ?loja= cai na loja default, deixa de ser dono e ficava sem nenhuma
  // porta pro painel — "a engrenagem sumiu". Nesse caso ela leva pro painel,
  // que resolve a loja certa pelo e-mail. Editar continua exigindo ser dono.
  function aplicaPermissoes() {
    const podeEditar = ehDono();
    const bAdmin = $('#btn-admin');
    const bNovo = $('#btn-new-product');
    if (bAdmin) bAdmin.hidden = !(podeEditar || temSessao());
    if (bNovo) bNovo.hidden = !podeEditar;
    document.documentElement.classList.toggle('is-lojista', podeEditar);
  }

  // O submit do login mora em painel/painel.js — o catalogo publico nao
  // autentica ninguem, so le a sessao que o painel deixou no localStorage.

  function sair() {
    adminCatalog = []; selecionados.clear(); $('#admin-list').textContent = '';
    sessao = null;
    sessaoValidada = false;
    try { localStorage.removeItem(SESSAO); } catch (e) {}
    aplicaPermissoes();
    show('catalog');
    toast('Você saiu do painel.');
  }
  const btnSair = $('#btn-logout');
  if (btnSair) btnSair.addEventListener('click', sair);

  $('#btn-admin').addEventListener('click', () => {
    if (!ehDono()) { location.href = 'painel/'; return; }
    renderAdmin(); show('admin'); mostraAba('produtos'); plPedidosLiga(); plPainel3Liga();
  });
  // guard: se o HTML em cache for antigo, não derruba o resto do app
  const btnNovo = $('#btn-new-product');
  if (btnNovo) btnNovo.addEventListener('click', () => {
    renderAdmin(); show('admin'); mostraAba('cadastrar'); plPedidosLiga(); plPainel3Liga();
    if (window.PLPainel3 && window.PLPainel3.ativo()) mostraAba('cadastrar');
    setTimeout(() => { const el = $('#admin-uploader'); if (el) el.focus(); }, 120);
  });
  $('#btn-try').addEventListener('click', () => { resetUploader(); show('tryon'); });
  $('#btn-generate').addEventListener('click', runGeneration);

  // Máscara do WhatsApp + habilita o botão só com foto E telefone preenchidos.
  (function ligaCampoTelefone() {
    const inp = $('#phone-input');
    if (!inp) return;
    inp.addEventListener('input', () => {
      const n = soDigitos(inp.value).slice(0, 11);
      inp.value = n.length <= 2 ? n
        : n.length <= 6 ? '(' + n.slice(0, 2) + ') ' + n.slice(2)
          : n.length <= 10 ? '(' + n.slice(0, 2) + ') ' + n.slice(2, 6) + '-' + n.slice(6)
            : '(' + n.slice(0, 2) + ') ' + n.slice(2, 7) + '-' + n.slice(7);
      const err = $('#phone-error'); if (err) err.hidden = true;
      atualizaBotaoProvar();
      agendaConsultaLimite();   // saldo real do banco enquanto ele ainda digita
    });
  })();

  function atualizaBotaoProvar() {
    const temFoto = !!userPhoto;
    const temTel = soDigitos($('#phone-input') && $('#phone-input').value).length >= 10;
    const ok = $('#accept-terms');
    const aceitou = !ok || ok.checked;   // guard: HTML em cache sem o checkbox
    const podeProvar = atualizaLimite();
    const b = $('#btn-generate');
    if (b) b.disabled = !(temFoto && temTel && aceitou && podeProvar);
  }
  {
    const ok = $('#accept-terms');
    if (ok) ok.addEventListener('change', atualizaBotaoProvar);
  }
  // Loja de catalogo nao tem carrinho: quem quer comprar fala com o lojista, ja
  // com o modelo provado no texto. So cai no checkout se a loja nao tiver WhatsApp.
  const LOJAS_COMPRA_WHATSAPP = {
    oticasprimemagrini: [
      { rotulo: 'Alkatraz', telefone: '5519992937315' },
      { rotulo: 'Magrini', telefone: '5519982970010' },
      { rotulo: 'Outlet Araras', telefone: '5519993308200' },
      { rotulo: 'Outlet Cordeiro', telefone: '5519997094282' }
    ],
    oticakadima: [
      { rotulo: 'Loja Várzea Paulista' },
      { rotulo: 'Campo Limpo Paulista', telefone: '5511942329445' }
    ],
    oticasoriginal: [
      { rotulo: 'Centro — Ramira Cabral', telefone: '551239614311' },
      { rotulo: 'Villa Branca', telefone: '5512996882935' },
      { rotulo: 'Centro — Barão de Jacareí', telefone: '5512992514276' }
    ],
    charmeprime: [
      { rotulo: 'Charme Prime', telefone: '5593992282999' },
      { rotulo: 'Órbita', telefone: '5593992282999' }
    ]
  };

  // Link por unidade: cada loja física compartilha o seu, e nele só aparece o
  // botão de compra dela. Sem o ?u= vale o comportamento antigo (todos os
  // botões), pra não quebrar link já divulgado.
  function slugUnidade(rotulo) {
    return String(rotulo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  // 26/11/2026 (Lucas, Óticas Original): loja com várias unidades cadastradas no banco (tema.whatsapps = [{nome, numero}]).
  function unidadesTema() {
    const l = storeRow && storeRow.tema && Array.isArray(storeRow.tema.whatsapps) ? storeRow.tema.whatsapps : [];
    const u = l.map(x => ({ rotulo: String((x && x.nome) || '').trim(), telefone: String((x && x.numero) || '').replace(/\D/g, '') }))
      .filter(x => x.rotulo && x.telefone.length >= 10);
    return u.length > 1 ? u : [];
  }
  function lojasCompra() { return LOJAS_COMPRA_WHATSAPP[STORE_SLUG] || unidadesTema(); }
  function unidadesDaLoja() { return LOJAS_COMPRA_WHATSAPP[STORE_SLUG] || []; }   // links por unidade: só as do código (alias)
  // Janela "Escolha a loja" (botões que não sabem a unidade: Minhas provas, limite, compra pela vitrine)
  function escolheUnidade(cb) {
    const uni = unidadesTema();
    if (uni.length < 2) return false;
    const ov = document.createElement('div'); ov.className = 'pl-esc-wa';
    const box = document.createElement('div');
    const h = document.createElement('h3'); h.textContent = 'Escolha a loja'; box.appendChild(h);
    const p = document.createElement('p'); p.textContent = 'Com qual unidade você quer comprar?'; box.appendChild(p);
    uni.forEach(u => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-esc-un';
      b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.24.69-1.42 1.32-1.96 1.36-.5.04-.97.23-3.27-.68-2.77-1.09-4.5-3.94-4.64-4.12-.13-.18-1.1-1.47-1.1-2.8 0-1.33.7-1.98.95-2.25.24-.27.53-.34.71-.34l.51.01c.16 0 .38-.06.6.46.24.55.79 1.9.86 2.04.07.14.11.3.02.48-.09.18-.13.3-.27.46-.13.16-.28.36-.4.48-.13.13-.27.28-.12.55.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.22.6-.13.25.09 1.58.75 1.85.88.27.14.45.2.52.32.07.11.07.66-.17 1.35Z"/></svg>');
      b.appendChild(document.createTextNode(u.rotulo));
      b.addEventListener('click', () => { ov.remove(); cb(u.telefone); });
      box.appendChild(b);
    });
    const x = document.createElement('button'); x.type = 'button'; x.className = 'pl-esc-x'; x.textContent = 'Cancelar';
    x.addEventListener('click', () => ov.remove()); box.appendChild(x);
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    ov.appendChild(box); document.body.appendChild(ov);
    return true;
  }
  function linkUnidade(u) {
    // Link limpo: ?loja=<slug-da-unidade> (o alias resolve pra loja + unidade).
    return location.origin + location.pathname + '?loja=' + slugUnidade(u.rotulo);
  }
  function unidadeFixa() {
    // 1º o alias do ?loja= (link limpo); depois o ?u= (link antigo, compatível).
    if (UNIDADE_FIXA_ALIAS) return unidadesDaLoja().find(u => u.rotulo === UNIDADE_FIXA_ALIAS) || null;
    const p = new URLSearchParams(location.search).get('u');
    if (!p) return null;
    const alvo = slugUnidade(p);
    return unidadesDaLoja().find(u => slugUnidade(u.rotulo) === alvo) || null;
  }

  function configuraBotoesCompra() {
    const principal = $('#btn-buy'), secundario = $('#btn-buy-secondary');
    const labelPrincipal = $('#btn-buy-label'), labelSecundario = $('#btn-buy-secondary-label');
    if (!principal || !secundario) return;
    // ?u= trava numa unidade só; sem ele, mostra todas (fallback)
    const fixa = unidadeFixa();
    const lojas = vendeOnline() ? [] : fixa ? [fixa] : lojasCompra();
    principal.dataset.telefone = lojas[0] && lojas[0].telefone || '';
    if (labelPrincipal) labelPrincipal.textContent = lojas.length
      ? 'Comprar — ' + lojas[0].rotulo : vendeOnline() ? 'Comprar' : 'Comprar no WhatsApp';
    if (lojas.length > 1) {
      secundario.dataset.telefone = lojas[1].telefone || '';
      if (labelSecundario) labelSecundario.textContent = 'Comprar — ' + lojas[1].rotulo;
      secundario.hidden = false;
    } else {
      secundario.dataset.telefone = '';
      secundario.hidden = true;
    }
    const container = principal.parentElement;
    container.querySelectorAll('[data-unidade-extra]').forEach(el => el.remove());
    lojas.slice(2).forEach(loja => {
      const botao = principal.cloneNode(true);
      botao.removeAttribute('id');
      botao.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      botao.dataset.unidadeExtra = 'true';
      botao.dataset.telefone = loja.telefone;
      botao.querySelector('span').textContent = 'Comprar — ' + loja.rotulo;
      botao.addEventListener('click', () => comprarNoWhatsapp(loja.telefone));
      container.appendChild(botao);
    });
  }

  // 11/12/2026: loja com venda online (loja.js) -> "Comprar" põe no carrinho. Sem preço, segue no WhatsApp.
  function vendeOnline() { return !!(window.PLLoja && window.PLLoja.ativa()); }
  // 15/12/2026 (Lucas): quantidade na página do produto, e o "Comprar" abre direto o fechamento
  function poeQuantidade() {
    if (!current || !vendeOnline() || !numeroPositivo(precoProduto(current))) return;
    const tela = $('#screen-product'), app = tela && tela.classList.contains('va-pg');
    const bs = app ? [...tela.querySelectorAll('#va-produto .vp-dir [data-vp="comprar"]')] : [$('#btn-buy-direct')];
    if (!bs[0]) return;
    bs.slice(1).forEach(b => b.remove());
    if (app) { bs[0].className = 'vp-wa vp-car'; bs[0].removeAttribute('data-tel'); } else bs[0].hidden = false;
    bs[0].textContent = 'Comprar';
    // acima dos dois botões (Provar e Comprar); sem provador, acima do Comprar
    const topo = (app ? tela.querySelector('#va-produto .vp-dir .vp-provar') : $('#btn-try')) || bs[0];
    window.PLLoja.quantidade(topo, current.id, current.estoque > 0 ? Number(current.estoque) : 0);
  }
  function vaiProCarrinho(p) {
    if (!p || !vendeOnline() || !numeroPositivo(precoProduto(p))) return false;
    const aberto = current === p;
    if (temTamanhos(p) && !(aberto && tamanhoSel)) { if (!aberto) openProduct(p); else faltaTamanho(p); return true; }
    const v = aberto ? String(nomeProdutoAtual() || '').replace(p.name, '').replace(/^[\s—-]+/, '') : '';
    window.PLLoja.direto({ id: p.id, nome: p.name, variante: v, tam: temTamanhos(p) ? tamanhoSel : '', preco: Number(precoProduto(p)), max: p.estoque > 0 ? Number(p.estoque) : 0, foto: (aberto && fotoAtual()) || p.img });
    return true;
  }
  function comprarNoWhatsapp(telefone) {
    if (vaiProCarrinho(current)) return;
    if (faltaTamanho(current)) return;
    if (!telefone && !unidadeFixa() && escolheUnidade(t => comprarNoWhatsapp(t))) return;
    const tel = String(telefone || (storeRow && storeRow.whatsapp) || '').replace(/\D/g, '');
    if (!tel) { openCheckout(); return; }
    pixelEvento('InitiateCheckout', _pxProduto(current));
    gtmEvento('begin_checkout', Object.assign({ origem: $('#screen-result') && $('#screen-result').classList.contains('active') ? 'depois_da_prova' : 'produto' }, gtmProduto(current)));
    const num = tel.length <= 11 ? '55' + tel : tel;
    const unidade = (STORE_SLUG === 'oticasprimemagrini' || unidadesTema().length)
      ? lojasCompra().find(loja => loja.telefone === num) : null;
    const txt = 'Oi! Provei o ' + nomeProdutoAtual() +
      (current && numeroPositivo(precoProduto(current)) ? ' (' + brl(precoProduto(current)) + ')' : '') +
      ' no provador virtual da ' + STORE.name + ' e quero comprar' +
      (unidade ? ' na unidade ' + unidade.rotulo : '') + '.' +
      (current && current.unit ? ' Unidade do produto: ' + current.unit + '.' : '') + textoTamanho();
    abreZap('https://wa.me/' + num + '?text=' + encodeURIComponent(txt));
  }
  // Compra SEM provar: as demais lojas só compram depois da prova (vira lead).
  // Aqui entra quem pediu botão de compra na vitrine e na página do produto.
  function comprarDireto(p, nome, telEscolhido) {
    if (vaiProCarrinho(p)) return;
    const fixa = unidadeFixa();
    if (!telEscolhido && !fixa && unidadesTema().length && escolheUnidade(t => comprarDireto(p, nome, t))) return;
    const lojas = fixa ? [fixa] : lojasCompra();
    const tel = String(telEscolhido || (lojas[0] && lojas[0].telefone) || (storeRow && storeRow.whatsapp) || '').replace(/\D/g, '');
    if (!tel) { toast('Esta loja ainda não tem WhatsApp cadastrado.'); return; }
    if (faltaTamanho(p)) return;
    pixelEvento('InitiateCheckout', _pxProduto(p));
    gtmEvento('begin_checkout', Object.assign({ origem: 'compra_direta' }, gtmProduto(p)));
    const num = tel.length <= 11 ? '55' + tel : tel;
    const txt = 'Oi! Vi o ' + (nome || p.name) +
      (numeroPositivo(precoProduto(p)) ? ' (' + brl(precoProduto(p)) + ')' : '') +
      ' no catálogo da ' + STORE.name + ' e quero comprar.' + textoTamanho();
    abreZap('https://wa.me/' + num + '?text=' + encodeURIComponent(txt));
  }
  $('#btn-buy-direct').addEventListener('click', () => { if (current) comprarDireto(current, nomeProdutoAtual()); });
  $('#btn-buy').addEventListener('click', e => comprarNoWhatsapp(e.currentTarget.dataset.telefone));
  $('#btn-buy-secondary').addEventListener('click', e => comprarNoWhatsapp(e.currentTarget.dataset.telefone));


  // ─────────── Aba Lentes do painel (30/11/2026) ───────────
  // Só aparece nas lojas com pl_catalog_stores.fluxo_lentes = true (pagam o fluxo de lentes).
  // Grava a lista inteira em pl_catalog_stores.lentes (rpc pl_catalog_lentes_save) e o fluxo
  // "Escolher lentes" do cliente lê dali (lentes.js → PLLentes.registra).
  const LZA_TIPOS = [
    { id: 'visao_simples', nome: 'Visão simples' },
    { id: 'multifocal', nome: 'Multifocal' },
    { id: 'ocupacional', nome: 'Ocupacional' },
    { id: 'sem_grau', nome: 'Sem grau' },
    { id: 'solar_grau', nome: 'Solar com grau' }
  ];
  const LZA_INDICES = ['1.50', '1.56', '1.59 Poli', '1.61', '1.67', '1.74'];
  const LZA_TRATS = [
    { id: 'antirreflexo', nome: 'Antirreflexo' },
    { id: 'luz_azul', nome: 'Filtro de luz azul' },
    { id: 'fotossensivel', nome: 'Fotossensível' },
    { id: 'antirrisco', nome: 'Antirrisco' },
    { id: 'tingivel', nome: 'Tingível (colorida)' },
    { id: 'polarizada', nome: 'Polarizada' }
  ];
  const lzaNomeTipo = id => (LZA_TIPOS.find(t => t.id === id) || {}).nome || id;
  const lzaNomeTrat = id => (LZA_TRATS.find(t => t.id === id) || {}).nome || id;

  const lzaEl = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  let lentes = [];
  let lzaSalvando = false;
  async function salva() {
    if (lzaSalvando) return; lzaSalvando = true;
    try {
      await garanteToken();
      const r = await fetch(SB_URL + '/rest/v1/rpc/pl_catalog_lentes_save', { method: 'POST',
        headers: { apikey: SB_ANON, Authorization: 'Bearer ' + (sessao && sessao.token), 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_store_id: storeRow.id, p_lentes: lentes }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Não foi possível salvar');
      storeRow.lentes = JSON.parse(JSON.stringify(lentes));
      if (window.PLLentes) window.PLLentes.registra(STORE_SLUG, storeRow.lentes);
      try { $('#btn-lentes').hidden = !lojaTemLentes(); } catch (e) {}
      toast('Lentes salvas');
    } catch (e) { toast(e.message || 'Não foi possível salvar'); }
    finally { lzaSalvando = false; }
  }

  // número BR: "-2,25" / "+1.5" / "2" -> -2.25 / 1.5 / 2 ; vazio -> null
  const lzaNum = v => {
    let s = String(v == null ? '' : v).replace(/[R$\s]/g, '');
    if (!s) return null;
    // "1.290,00" -> 1290.00 ; "1290.5" -> 1290.5 ; "-2,25" -> -2.25
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s); return isFinite(n) ? n : NaN;
  };
  const lzaGrauTxt = n => n == null ? '' : (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ',');
  const lzaR = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* ---------- lista ---------- */
  function lzaRenderLista() {
    const box = $('#lza-lista'); box.replaceChildren();
    $('#lza-vazio').hidden = lentes.length > 0;
    lentes.forEach((l, i) => {
      const it = lzaEl('div', 'cat-order-item lza-item' + (l.ativo ? '' : ' off'));
      const setas = lzaEl('div', 'lza-setas');
      const up = lzaEl('button', 'lza-seta', '▲'); up.type = 'button'; up.disabled = i === 0; up.title = 'Subir';
      const dn = lzaEl('button', 'lza-seta', '▼'); dn.type = 'button'; dn.disabled = i === lentes.length - 1; dn.title = 'Descer';
      up.onclick = () => { [lentes[i - 1], lentes[i]] = [lentes[i], lentes[i - 1]]; salva(); lzaRenderLista(); lzaTesta(); };
      dn.onclick = () => { [lentes[i + 1], lentes[i]] = [lentes[i], lentes[i + 1]]; salva(); lzaRenderLista(); lzaTesta(); };
      setas.append(up, dn);

      const ch = lzaEl('label', 'lza-chave'); ch.title = l.ativo ? 'Aparece para o cliente' : 'Escondida';
      const ck = lzaEl('input'); ck.type = 'checkbox'; ck.checked = !!l.ativo;
      ck.onchange = () => { l.ativo = ck.checked; salva(); lzaRenderLista(); lzaTesta(); };
      ch.append(ck, lzaEl('span'));

      const info = lzaEl('div', 'lza-info');
      const tit = lzaEl('div', 'lza-tit');
      if (l.img) { const im = lzaEl('img', 'lza-thumb'); im.src = l.img; im.alt = ''; tit.append(im); }
      tit.append(lzaEl('b', null, l.nome));
      info.append(tit);
      const tags = lzaEl('div', 'lza-tags');
      if (l.tipo) tags.append(lzaEl('span', 'lza-tag', lzaNomeTipo(l.tipo)));
      if (l.indice) tags.append(lzaEl('span', 'lza-tag', l.indice)); // 23/12/2026: espessura opcional
      (l.trat || []).forEach(t => tags.append(lzaEl('span', 'lza-tag cinza', lzaNomeTrat(t))));
      tags.append(lzaEl('span', 'lza-tag cinza', !(l.faixas || []).length ? 'Qualquer grau' : l.faixas.length + (l.faixas.length === 1 ? ' faixa de grau' : ' faixas de grau')));
      info.append(tags);
      const pr = lzaEl('div', 'lza-preco');
      if (l.preco && l.precoDe) pr.append(lzaEl('s', null, lzaR(l.precoDe)));
      pr.append(document.createTextNode((l.preco ? lzaR(l.preco) : 'Sem preço') + (l.prazo ? ' · ' + l.prazo : '')));
      info.append(pr);

      const ac = lzaEl('div', 'lza-acoes');
      const ed = lzaEl('button', 'lza-btn-edit', 'Editar'); ed.type = 'button'; ed.onclick = () => lzaAbreForm(l);
      const rm = lzaEl('button', 'cat-order-delete'); rm.type = 'button'; rm.title = 'Remover'; rm.setAttribute('aria-label', 'Remover lente');
      rm.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';
      rm.onclick = () => { if (rm.dataset.conf) { lentes.splice(i, 1); salva(); lzaRenderLista(); lzaTesta(); } else { rm.dataset.conf = '1'; rm.classList.add('conf'); rm.title = 'Clique de novo para remover'; setTimeout(() => { delete rm.dataset.conf; rm.classList.remove('conf'); }, 2500); } };
      ac.append(ed, rm);

      it.append(setas, ch, info, ac);
      box.append(it);
    });
  }

  /* ---------- chips ---------- */
  function lzaChips(boxSel, itens, sel, multi) {
    const box = $(boxSel); box.replaceChildren();
    itens.forEach(o => {
      const id = typeof o === 'string' ? o : o.id, nome = typeof o === 'string' ? o : o.nome;
      const b = lzaEl('button', 'admin-cat-chip' + (sel.includes(id) ? ' sel' : ''), nome); b.type = 'button'; b.dataset.v = id;
      b.onclick = () => {
        if (multi) b.classList.toggle('sel');
        else {
          const tira = b.classList.contains('sel'); // tipo e espessura são opcionais: clicar de novo desmarca
          box.querySelectorAll('.admin-cat-chip').forEach(x => x.classList.remove('sel'));
          if (!tira) b.classList.add('sel');
        }
        if (boxSel === '#lza-tipo') $('#lza-adicao').hidden = !lzaTemAdicao();
      };
      box.append(b);
    });
  }
  const lzaLidos = sel => [...document.querySelectorAll(sel + ' .admin-cat-chip.sel')].map(b => b.dataset.v);
  const lzaTemAdicao = () => ['multifocal', 'ocupacional'].includes(lzaLidos('#lza-tipo')[0]);

  /* ---------- faixas ---------- */
  function lzaLinhaFaixa(f) {
    const box = $('#lza-faixas');
    const row = lzaEl('div', 'lza-faixa');
    row.append(lzaEl('span', 'lza-fx-n', String(box.children.length + 1)));
    const campos = [['Esférico de', 'esfMin', '-6,00'], ['Esférico até', 'esfMax', '0,00'], ['Cilíndrico de', 'cilMax', '0,00'], ['Cilíndrico até', 'cilMin', '-2,00']];
    campos.forEach(([rot, k, ph]) => {
      const lb = lzaEl('label', null, rot); const inp = lzaEl('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.placeholder = ph; inp.dataset.k = k;
      if (f && f[k] != null) inp.value = lzaGrauTxt(f[k]);
      lb.append(inp); row.append(lb);
    });
    const rm = lzaEl('button', 'cat-order-delete'); rm.type = 'button'; rm.title = 'Tirar faixa';
    rm.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    rm.onclick = () => { row.remove(); [...box.children].forEach((r, i) => { r.querySelector('.lza-fx-n').textContent = i + 1; }); };
    row.append(rm);
    box.append(row);
  }

  /* ---------- foto (opcional) ---------- */
  let lzaFoto = null;
  function lzaMostraFoto() {
    const img = $('#lza-foto-img');
    img.hidden = !lzaFoto; $('#lza-foto-vazio').hidden = !!lzaFoto; $('#lza-foto-tirar').hidden = !lzaFoto;
    if (lzaFoto) img.src = lzaFoto; else img.removeAttribute('src');
    $('#lza-foto').value = '';
  }
  // reduz para 600 px (na versão real sobe pelo mesmo webhook das fotos de produto)
  function lzaLerFoto(file) {
    if (!file || !/^image\//.test(file.type)) return;
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 400 / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      lzaFoto = c.toDataURL('image/jpeg', 0.8); lzaMostraFoto();
    }; im.src = r.result; };
    r.readAsDataURL(file);
  }

  /* ---------- formulário ---------- */
  let lzaEditando = null;
  function lzaAbreForm(l) {
    lzaEditando = l || null;
    $('#lza-form-tit').textContent = l ? 'Editar lente' : 'Cadastrar lente';
    $('#lza-nome').value = l ? l.nome : '';
   lzaChips('#lza-tipo', LZA_TIPOS, l ? [l.tipo] : ['visao_simples'], false);
   lzaChips('#lza-indice', LZA_INDICES, l ? [l.indice] : [], false);
   lzaChips('#lza-trat', LZA_TRATS, l ? (l.trat || []) : [], true);
    $('#lza-faixas').replaceChildren();
    (l && l.faixas && l.faixas.length ? l.faixas : [null]).forEach(lzaLinhaFaixa);
    $('#lza-adicao').hidden = !lzaTemAdicao();
    $('#lza-add-min').value = l && l.add_min != null ? lzaGrauTxt(l.add_min) : '';
    $('#lza-add-max').value = l && l.add_max != null ? lzaGrauTxt(l.add_max) : '';
    $('#lza-preco').value = l && l.preco != null ? String(l.preco).replace('.', ',') : '';
    $('#lza-precode').value = l && l.precoDe ? String(l.precoDe).replace('.', ',') : '';
    $('#lza-prazo').value = l ? (l.prazo || '') : '';
    $('#lza-desc').value = l ? (l.desc || '') : '';
    lzaFoto = l ? (l.img || null) : null; lzaMostraFoto();
    $('#lza-ativo').checked = l ? !!l.ativo : true;
    $('#lza-form').hidden = false; $('#lza-lista-box').hidden = true;
    $('#lza-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function lzaFechaForm() { $('#lza-form').hidden = true; $('#lza-lista-box').hidden = false; lzaEditando = null; }

  function lzaAviso(msg) { const e = $('#lza-erro'); e.textContent = msg; e.hidden = false; }

  function lzaNomeAuto(tipo, indice, trat) {
    return ((tipo ? lzaNomeTipo(tipo) : 'Lente') + (indice ? ' ' + indice : '') + (trat.length ? ' com ' + trat.map(lzaNomeTrat).join(' + ') : '')).slice(0, 120);
  }

  function lzaSalvar() {
    $('#lza-erro').hidden = true;
    // 23/12/2026 (pedido do Lucas): nenhum campo é obrigatório; aqui só confere número digitado errado.
    const tipo = lzaLidos('#lza-tipo')[0] || '', indice = lzaLidos('#lza-indice')[0] || '', trat = lzaLidos('#lza-trat');
    const nome = $('#lza-nome').value.trim() || lzaNomeAuto(tipo, indice, trat);
    const faixas = [];
    for (const row of $('#lza-faixas').children) {
      const v = {}; row.querySelectorAll('input').forEach(i => { v[i.dataset.k] = lzaNum(i.value); });
      if (Object.values(v).every(x => x == null)) continue;
      if (Object.values(v).some(x => Number.isNaN(x))) return lzaAviso('Confira os números da faixa ' + row.querySelector('.lza-fx-n').textContent + '.');
      const e1 = v.esfMin == null ? 0 : v.esfMin, e2 = v.esfMax == null ? 0 : v.esfMax;
      let c1 = v.cilMin == null ? 0 : v.cilMin, c2 = v.cilMax == null ? 0 : v.cilMax;
      if (c1 > 0 || c2 > 0) return lzaAviso('Use o cilíndrico negativo (ex.: até -2,00).');
      faixas.push({ esfMin: Math.min(e1, e2), esfMax: Math.max(e1, e2), cilMin: Math.min(c1, c2), cilMax: Math.max(c1, c2) });
    }
    const preco = lzaNum($('#lza-preco').value) === 0 ? null : lzaNum($('#lza-preco').value), precoDe = lzaNum($('#lza-precode').value);
    if (Number.isNaN(preco) || preco < 0) return lzaAviso('Confira o preço do par.');
    if (Number.isNaN(precoDe)) return lzaAviso('Confira o preço "de".');
    if (preco && precoDe && precoDe <= preco) return lzaAviso('O preço "de" precisa ser maior que o preço.');
    const add_min = lzaTemAdicao() ? lzaNum($('#lza-add-min').value) : null, add_max = lzaTemAdicao() ? lzaNum($('#lza-add-max').value) : null;
    if (Number.isNaN(add_min) || Number.isNaN(add_max)) return lzaAviso('Confira os números da adição.');
    const l = { id: lzaEditando ? lzaEditando.id : 'l' + Date.now().toString(36), nome, tipo, indice, trat, faixas,
      add_min, add_max, preco, precoDe: precoDe || null, prazo: $('#lza-prazo').value.trim(), desc: $('#lza-desc').value.trim(), img: lzaFoto || null, ativo: $('#lza-ativo').checked };
    if (lzaEditando) lentes[lentes.indexOf(lzaEditando)] = l; else lentes.push(l);
    salva(); lzaFechaForm(); lzaRenderLista(); lzaTesta();
  }

  /* ---------- motor (igual ao fluxo) ---------- */
  function lzaTranspoe(esf, cil) { return cil > 0 ? { esf: esf + cil, cil: -cil } : { esf, cil }; }
  function lzaServe(l, olhos, add) {
    if (!l.ativo) return false;
    if (add > 0 && !['multifocal', 'ocupacional'].includes(l.tipo)) return false;
    if (!(add > 0) && ['multifocal', 'ocupacional'].includes(l.tipo)) return false;
    if (add > 0) { if (l.add_min != null && add < l.add_min) return false; if (l.add_max != null && add > l.add_max) return false; }
    if (!(l.faixas || []).length) return true; // sem faixa: aparece para qualquer grau, a ótica confirma
    return olhos.every(o => l.faixas.some(f => o.esf >= f.esfMin && o.esf <= f.esfMax && o.cil >= f.cilMin && o.cil <= f.cilMax));
  }
  function lzaTesta() {
    const box = $('#lza-resultado'); box.replaceChildren();
    const g = id => lzaNum($(id).value);
    const vals = ['#lza-t-od-esf', '#lza-t-od-cil', '#lza-t-oe-esf', '#lza-t-oe-cil'].map(g);
    if (vals.every(v => v == null)) { box.append(lzaEl('p', 'lza-res-vazio', 'Digite a receita acima para testar.')); return; }
    if (vals.some(v => Number.isNaN(v))) { box.append(lzaEl('p', 'lza-res-vazio', 'Confira os números da receita.')); return; }
    const olhos = [lzaTranspoe(vals[0] || 0, vals[1] || 0), lzaTranspoe(vals[2] || 0, vals[3] || 0)];
    const add = g('#lza-t-add') || 0;
    const ok = lentes.filter(l => lzaServe(l, olhos, add)).sort((a, b) => (a.preco || 1e9) - (b.preco || 1e9));
    if (!ok.length) { box.append(lzaEl('p', 'lza-res-vazio', 'Nenhuma lente cadastrada atende essa receita. O cliente vai ver o botão para falar com a loja no WhatsApp.')); return; }
    box.append(lzaEl('p', 'lza-res-ok', ok.length + (ok.length === 1 ? ' lente serve' : ' lentes servem') + ' para essa receita'));
    ok.forEach(l => { const r = lzaEl('div', 'lza-res-item'); const n = lzaEl('div', 'lza-res-nome'); if (l.img) { const im = lzaEl('img', 'lza-thumb lza-thumb-p'); im.src = l.img; im.alt = ''; n.append(im); } n.append(lzaEl('b', null, l.nome)); r.append(n, lzaEl('span', null, l.preco ? lzaR(l.preco) : 'Sem preço')); box.append(r); });
  }

  let lzaIniciado = false;
  function lzaAbrirAba() {
    lentes = Array.isArray(storeRow && storeRow.lentes) ? JSON.parse(JSON.stringify(storeRow.lentes)) : [];
    lzaFechaForm(); lzaRenderLista(); lzaTesta();
    if (lzaIniciado) return; lzaIniciado = true;
    $('#lza-btn-nova').onclick = () => lzaAbreForm(null);
    $('#lza-cancelar').onclick = lzaFechaForm;
    $('#lza-salvar').onclick = lzaSalvar;
    $('#lza-add-faixa').onclick = () => lzaLinhaFaixa(null);
    $('#lza-foto').onchange = e => lzaLerFoto(e.target.files[0]);
    $('#lza-foto-tirar').onclick = () => { lzaFoto = null; lzaMostraFoto(); };
    document.querySelectorAll('.lza-olho input').forEach(i => i.addEventListener('input', lzaTesta));
  }

  // ─────────── Escolher lentes (lentes da aba Lentes do painel; Magrini sem cadastro cai na grade fixa do lentes.js) ───────────
  // A loja do catálogo não tem carrinho: o fluxo termina no WhatsApp da unidade,
  // com armação + lente + receita no texto. A ótica confere o grau antes de montar.
  const WH_LER_RECEITA = 'https://n8n.segredosdodrop.com/webhook/pl-ler-receita';
  const lz = { passo: 'trat', trat: null, receita: null, lente: null, multifocal: false, lidoIA: null };
  function lojaTemLentes() { return !!(window.PLLentes && window.PLLentes.temLentes(STORE_SLUG)); }
  const lzTrats = () => (window.PLLentes ? window.PLLentes.tratamentos(STORE_SLUG) : []);
  function lzEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function lzGrau(v) { const n = Number(v) || 0; return (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ','); }
  function lzTratNome(id) { const t = lzTrats().find(x => x.id === id); return t ? t.nome : (window.PLLentes && id ? window.PLLentes.nomeTrat(id) : ''); }
  // Preço: se a lente tem preço próprio em lentes.js (tratamento que muda o valor, como
  // fotossensível, ou índice sem produto na vitrine), vale ele. Senão vem do PRODUTO de lente
  // cadastrado no catálogo (ex.: "Lente Monofocal 1.56"): o lojista muda no painel e o fluxo acompanha. Casa pelo índice no nome.
  function lzProduto(l) {
    if (!l || !l.indice) return null; // sem espessura não dá para casar com o produto pelo nome
    const idx = String(l.indice).slice(0, 4);
    const ok = p => p.active && /lente/i.test(p.name) && p.name.includes(idx) && numeroPositivo(precoProduto(p));
    return (catalog || []).find(ok) || null;
  }
  function lzValor(l) { if (l && numeroPositivo(l.preco)) return Number(l.preco); const p = lzProduto(l); return p ? precoProduto(p) : 0; }
  function lzPreco(l) { const v = lzValor(l); return v ? brl(v) : ''; }
  function lzPrecoDe(l) { if (l && numeroPositivo(l.precoDe) && Number(l.precoDe) > Number(l.preco || 0)) return brl(l.precoDe); if (l && numeroPositivo(l.preco)) return ''; const p = lzProduto(l); return p && temOferta(p) ? brl(p.originalPrice) : ''; }
  function lzOpcoes(de, ate, passo, marcado) {
    let h = '<option value="">—</option>';
    const n = Math.round((ate - de) / passo);
    for (let i = 0; i <= n; i++) {
      const v = de + i * passo;
      h += '<option value="' + v.toFixed(2) + '"' + (marcado != null && Math.abs(Number(marcado) - v) < 1e-6 ? ' selected' : '') + '>' + lzGrau(v) + '</option>';
    }
    return h;
  }
  function lzEixos(marcado) {
    let h = '<option value="">—</option>';
    for (let v = 0; v <= 180; v++) h += '<option value="' + v + '"' + (marcado != null && Number(marcado) === v ? ' selected' : '') + '>' + v + '°</option>';
    return h;
  }
  function lzResumoReceita(r) {
    if (!r) return '';
    const olho = (e, c, x) => lzGrau(e) + (Number(c) ? ' ' + lzGrau(c) + (x != null && x !== '' ? ' ' + x + '°' : '') : '');
    return 'OD ' + olho(r.odEsf, r.odCil, r.odEixo) + ' | OE ' + olho(r.oeEsf, r.oeCil, r.oeEixo) + (Number(r.adicao) ? ' | Adição ' + lzGrau(r.adicao) : '');
  }
  function lzNomeLente() {
    if (lz.lente) return lz.lente.nome;
    if (lz.multifocal) return 'Multifocal (sob medida)';
    if (!lz.trat) return '';
    return lzTratNome(lz.trat) + (lz.receita ? ' (sob medida — meu grau não tem pronta)' : '');
  }

  function lzAbrir() {
    gtmEvento('lentes_abertas', gtmProduto(current));
    Object.assign(lz, { passo: 'trat', trat: null, lente: null, multifocal: false, lidoIA: null });
    lzRender(); show('lentes');
  }
  function lzIr(passo) { lz.passo = passo; lzRender(); document.getElementById('app').scrollTop = 0; window.scrollTo(0, 0); }

  function lzRender() {
    const box = $('#lz');
    const armacao = '<div class="lz-armacao"><img src="' + lzEsc(fotoAtual() || (current && current.img) || '') + '" alt="">' +
      '<div><b>' + lzEsc(nomeProdutoAtual()) + '</b>' +
      (current && numeroPositivo(precoProduto(current)) ? '<span>' + brl(precoProduto(current)) + '</span>' : '') + '</div></div>';
    const soArmacao = '<button class="lz-link" data-lz="so-armacao">Prefiro comprar só a armação</button>';
    let h = '';
    if (lz.passo === 'trat') {
      h = armacao + '<h2 class="lz-titulo">Que lente você quer?</h2><div class="lz-opcoes">' +
        lzTrats().map(t => '<button class="lz-opcao" data-lz-trat="' + lzEsc(t.id) + '"><b>' + lzEsc(t.nome) + '</b>' + (t.desc ? '<small>' + lzEsc(t.desc) + '</small>' : '') + '</button>').join('') +
        (window.PLLentes.temMultifocal(STORE_SLUG)
          ? '<button class="lz-opcao" data-lz="multifocal-grau"><b>Multifocal (longe e perto)</b><small>Enxerga de longe, no meio e de perto com um óculos só.</small></button>'
          : '<button class="lz-opcao" data-lz="multifocal"><b>Multifocal (longe e perto)</b><small>Feita sob medida pela ótica.</small></button>') +
        '</div>' + soArmacao;
    } else if (lz.passo === 'receita') {
      h = '<h2 class="lz-titulo">Agora a sua receita</h2><p class="lz-sub">Com ela a gente mostra só as lentes que servem no seu grau.</p>' +
        '<div class="lz-opcoes">' +
        '<label class="lz-opcao"><input type="file" id="lz-arquivo" accept="image/*,application/pdf" hidden><b>📷 Enviar foto da receita</b><small>A gente lê e preenche pra você conferir.</small></label>' +
        '<button class="lz-opcao" data-lz="digitar"><b>✍️ Digitar a receita</b><small>Esférico, cilíndrico e eixo de cada olho.</small></button>' +
        '<button class="lz-opcao" data-lz="sem-receita"><b>Não tenho a receita agora</b><small>Você manda depois, direto pra ótica.</small></button>' +
        '</div><p class="lz-status" id="lz-status" hidden></p>' + soArmacao;
    } else if (lz.passo === 'form') {
      const r = lz.receita || {};
      const linha = (olho, rot) => '<div class="lz-olho"><b>' + rot + '</b><div class="lz-campos">' +
        '<label>Esférico<select data-lz-r="' + olho + 'Esf">' + lzOpcoes(-15, 8, 0.25, r[olho + 'Esf']) + '</select></label>' +
        '<label>Cilíndrico<select data-lz-r="' + olho + 'Cil">' + lzOpcoes(-6, 6, 0.25, r[olho + 'Cil'] != null ? r[olho + 'Cil'] : 0) + '</select></label>' +
        '<label>Eixo<select data-lz-r="' + olho + 'Eixo">' + lzEixos(r[olho + 'Eixo']) + '</select></label></div></div>';
      const adicao = lz.multifocal ? '<div class="lz-olho"><b>Adição (perto)</b><div class="lz-campos"><label>Adição<select data-lz-r="adicao">' + lzOpcoes(0.75, 4, 0.25, r.adicao) + '</select></label></div></div>' : '';
      h = '<h2 class="lz-titulo">' + (lz.lidoIA ? 'Confira sua receita' : 'Digite sua receita') + '</h2>' +
        (lz.lidoIA ? '<p class="lz-aviso">' + (lz.lidoIA === 'baixa'
          ? '⚠️ A imagem ficou difícil de ler. <b>Confira cada número com atenção.</b>'
          : '✨ Preenchemos com o que lemos na sua receita. <b>Confira e corrija se precisar.</b>') + '</p>' : '') +
        linha('od', 'Olho direito (OD)') + linha('oe', 'Olho esquerdo (OE)') + adicao +
        '<p class="lz-status" id="lz-status" hidden></p>' +
        '<button class="btn-primary big" data-lz="ver-lentes">Ver lentes pro meu grau</button>' + soArmacao;
    } else if (lz.passo === 'lista') {
      const lista = window.PLLentes.lentesQueServem(STORE_SLUG, lz.multifocal ? 'multifocal' : lz.trat, lz.receita);
      if (!lz.lente || !lista.some(l => l.id === lz.lente.id)) lz.lente = lista[0] || null;
      if (!lista.length && lz.multifocal) {
        h = '<h2 class="lz-titulo">Sua multifocal sai sob medida</h2>' +
          '<p class="lz-sub">As multifocais prontas da loja não chegam no seu grau (' + lzEsc(lzResumoReceita(lz.receita)) + '). A ótica faz sob medida e te passa o valor no WhatsApp.</p>' +
          '<button class="btn-primary big" data-lz="fim">Continuar com a ótica</button>';
      } else if (!lista.length) {
        const outras = window.PLLentes.tratamentosQueServem(STORE_SLUG, lz.receita);
        h = '<h2 class="lz-titulo">Sua lente sai sob medida</h2>' +
          '<p class="lz-sub">A lente ' + lzEsc(lzTratNome(lz.trat)) + ' pronta não chega no seu grau (' + lzEsc(lzResumoReceita(lz.receita)) +
          '). A ótica faz sob medida e te passa o valor no WhatsApp.</p>' +
          (outras.length ? '<p class="lz-sub">Pro seu grau tem pronta:</p><div class="lz-opcoes">' +
            outras.map(id => '<button class="lz-opcao" data-lz-trat2="' + lzEsc(id) + '"><b>' + lzEsc(lzTratNome(id)) + '</b></button>').join('') + '</div>' : '') +
          '<button class="btn-primary big" data-lz="fim">Continuar com a ótica</button>';
      } else {
        h = '<h2 class="lz-titulo">' + (lista.some(l => l.faixas.length) ? 'Lentes que servem no seu grau' : 'Lentes disponíveis') + '</h2>' +
          '<p class="lz-sub">' + lzEsc(lz.multifocal ? 'Multifocal' : lzTratNome(lz.trat)) + ' · ' + lzEsc(lzResumoReceita(lz.receita)) + '</p><div class="lz-opcoes">' +
          lista.map((l, i) => '<button class="lz-opcao lz-lente' + (lz.lente && lz.lente.id === l.id ? ' sel' : '') + '" data-lz-lente="' + lzEsc(l.id) + '">' +
            (i === 0 && l.faixas.length ? '<em>Indicada</em>' : '') + (l.img ? '<img class="lz-lente-foto" src="' + lzEsc(l.img) + '" alt="">' : '') + '<b>' + lzEsc(l.nome) + '</b>' +
            (l.indice || l.prazo ? '<small>' + [l.indice ? 'Índice ' + lzEsc(l.indice) + (/^1\.(67|74)/.test(l.indice) ? ' · mais fina, boa pra grau alto' : /Poli/.test(l.indice) ? ' · mais resistente a impacto' : '') : '', l.prazo ? lzEsc(l.prazo) : ''].filter(Boolean).join(' · ') + '</small>' : '') +
            (l.desc && l.trats ? '<small>' + lzEsc(l.desc) + '</small>' : '') +
            (l.faixas.length ? '' : '<small>A ótica confirma se atende o seu grau</small>') +
            (lzPreco(l) ? '<span class="lz-preco">' + (lzPrecoDe(l) ? '<s>' + lzPrecoDe(l) + '</s> ' : '') + lzPreco(l) + '</span>'
              : '<small>Valor com a ótica</small>') + '</button>').join('') +
          '</div><p class="lz-disclaimer">Indicação pelo que você informou. <b>A ótica confere a receita</b> antes de montar.</p>' +
          '<button class="btn-primary big" data-lz="fim">Continuar com essa lente</button>';
      }
      h += soArmacao;
    } else if (lz.passo === 'fim') {
      const fixa = unidadeFixa();
      const lojas = (fixa ? [fixa] : unidadesDaLoja()).filter(u => u.telefone);
      h = '<h2 class="lz-titulo">Tudo certo!</h2>' + armacao +
        '<div class="lz-resumo"><p><span>Lente</span><b>' + lzEsc(lzNomeLente()) + (lzPreco(lz.lente) ? ' · ' + lzPreco(lz.lente) : '') + '</b></p>' +
        '<p><span>Receita</span><b>' + (lz.receita ? lzEsc(lzResumoReceita(lz.receita)) : 'vou enviar pra ótica') + '</b></p>' +
        (lzValor(lz.lente) && current && numeroPositivo(precoProduto(current))
          ? '<p class="lz-total"><span>Total armação + lente</span><b>' + brl(precoProduto(current) + lzValor(lz.lente)) + '</b></p>' : '') + '</div>' +
        // Observação livre do cliente (09/10/2026, igual ao widget da Koros): vai na mensagem pra ótica
        '<label for="lz-obs" style="display:block;font-size:12px;font-weight:600;margin:12px 0 5px;text-align:left">Observação <span style="font-weight:400;opacity:.7">(opcional)</span></label>' +
        '<textarea id="lz-obs" maxlength="300" rows="2" placeholder="Algo que a ótica precisa saber? Ex.: prefiro lente mais fina, tenho dúvida no grau…" ' +
        'style="width:100%;box-sizing:border-box;min-height:58px;resize:vertical;font:inherit;font-size:13.5px;border:1px solid rgba(0,0,0,.15);border-radius:10px;padding:9px 11px;margin:0 0 10px;background:#fff;color:#111">' +
        lzEsc(lz.obs || '') + '</textarea>' +
        '<p class="lz-sub">' + (lzPreco(lz.lente) ? 'Finalize com a ótica no WhatsApp.' : 'A ótica te passa o valor da lente e finaliza com você no WhatsApp.') + '</p>' +
        '<div class="result-buy-actions">' + (lojas.length ? lojas.map(u =>
          '<button class="btn-primary big" data-lz-comprar="' + lzEsc(u.telefone) + '">Comprar — ' + lzEsc(u.rotulo) + '</button>').join('')
          : '<button class="btn-primary big" data-lz-comprar="">Comprar no WhatsApp</button>') + '</div>';
    }
    box.innerHTML = h;
    const arq = $('#lz-arquivo');
    if (arq) arq.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) lzLerReceita(f); });
  }

  function lzStatus(msg) { const el = $('#lz-status'); if (el) { el.innerHTML = msg; el.hidden = !msg; } }
  function lzLerCampos() {
    const g = k => { const el = document.querySelector('[data-lz-r="' + k + '"]'); return el && el.value !== '' ? Number(el.value) : null; };
    const r = { odEsf: g('odEsf'), odCil: g('odCil') || 0, odEixo: g('odEixo'), oeEsf: g('oeEsf'), oeCil: g('oeCil') || 0, oeEixo: g('oeEixo'), adicao: g('adicao') };
    if (lz.multifocal && !r.adicao) return { falta: 'Preencha a adição (o número de perto da sua receita).' };
    if (r.odEsf === null || r.oeEsf === null) return { falta: 'Preencha o esférico dos dois olhos (se não tiver grau, escolha +0,00).' };
    if ((r.odCil && r.odEixo === null) || (r.oeCil && r.oeEixo === null)) return { falta: 'Tem cilíndrico: preencha o eixo desse olho.' };
    return { receita: r };
  }
  function lzArredonda(v, passo) { return v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) / passo) * passo; }
  async function lzLerReceita(file) {
    lzStatus('Lendo sua receita…');
    try {
      const b64 = await new Promise((ok, err) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = err; fr.readAsDataURL(file); });
      const resp = await fetch(WH_LER_RECEITA, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: b64, mime: file.type || 'image/png' }) });
      const r = await resp.json();
      if (!r || !r.ok || !r.dados) {
        lzStatus((r && r.erro === 'nao_e_receita' ? 'Não identifiquei uma receita nessa imagem.' : 'Não consegui ler sua receita.') + ' Tente outra foto ou <a href="#" data-lz="digitar">digite os dados</a>.');
        return;
      }
      const d = r.dados;
      lz.receita = { odEsf: lzArredonda(d.odEsf, 0.25), odCil: lzArredonda(d.odCil, 0.25) || 0, odEixo: lzArredonda(d.odEixo, 1),
                     oeEsf: lzArredonda(d.oeEsf, 0.25), oeCil: lzArredonda(d.oeCil, 0.25) || 0, oeEixo: lzArredonda(d.oeEixo, 1),
                     adicao: lzArredonda(d.adicao != null ? d.adicao : (d.odAdicao != null ? d.odAdicao : d.add), 0.25) };
      lz.lidoIA = d.confianca === 'baixa' ? 'baixa' : 'ok';
      lzIr('form');   // o lido SEMPRE cai nos campos: receita é manuscrita, a IA erra número
    } catch (e) {
      lzStatus('A leitura falhou — pode ser a conexão. Tente de novo ou <a href="#" data-lz="digitar">digite os dados</a>.');
    }
  }

  function lzComprar(telefone) {
    const tel = String(telefone || (storeRow && storeRow.whatsapp) || '').replace(/\D/g, '');
    if (!tel) { toast('Esta loja ainda não tem WhatsApp cadastrado.'); return; }
    const num = tel.length <= 11 ? '55' + tel : tel;
    const unidade = unidadesDaLoja().find(u => u.telefone === num);
    const linhas = ['Oi! Provei o ' + nomeProdutoAtual() +
      (current && numeroPositivo(precoProduto(current)) ? ' (' + brl(precoProduto(current)) + ')' : '') +
      ' no provador virtual da ' + STORE.name + ' e quero comprar com lente' + (unidade ? ' na unidade ' + unidade.rotulo : '') + '.',
      '', '*Lente:* ' + lzNomeLente() + (lzPreco(lz.lente) ? ' (' + lzPreco(lz.lente) + ')' : '') + (lz.lente && lz.receita && !lz.lente.faixas.length ? ' (confirmar se atende o meu grau)' : ''),
      '*Receita:* ' + (lz.receita ? lzResumoReceita(lz.receita) : 'vou enviar aqui')];
    if (lzValor(lz.lente) && current && numeroPositivo(precoProduto(current)))
      linhas.push('*Total:* ' + brl(precoProduto(current) + lzValor(lz.lente)));
    const obsEl = document.getElementById('lz-obs');
    lz.obs = obsEl ? String(obsEl.value || '').trim().slice(0, 300) : (lz.obs || '');
    if (lz.obs) linhas.push('*Observação:* ' + lz.obs);
    abreZap('https://wa.me/' + num + '?text=' + encodeURIComponent(linhas.join('\n')));
  }

  $('#btn-lentes').addEventListener('click', lzAbrir);
  $('#lz-voltar').addEventListener('click', () => {
    const volta = { receita: 'trat', form: 'receita', lista: 'form', fim: (lz.receita ? 'lista' : (lz.multifocal && !window.PLLentes.temMultifocal(STORE_SLUG) ? 'trat' : 'receita')) }[lz.passo];
    if (!volta) show('result'); else lzIr(volta);
  });
  $('#lz').addEventListener('click', e => {
    const t = e.target.closest('[data-lz],[data-lz-trat],[data-lz-trat2],[data-lz-lente],[data-lz-comprar]');
    if (!t) return;
    if (t.tagName === 'A') e.preventDefault();
    const a = t.dataset.lz;
    if (t.dataset.lzTrat) { lz.trat = t.dataset.lzTrat; lz.multifocal = false; lz.lente = null; lzIr('receita'); return; }
    if (t.dataset.lzTrat2) { lz.trat = t.dataset.lzTrat2; lz.lente = null; lzIr('lista'); return; }
    if (t.dataset.lzLente) { lz.lente = window.PLLentes.lente(STORE_SLUG, t.dataset.lzLente); lzRender(); return; }
    if (t.dataset.lzComprar !== undefined) { lzComprar(t.dataset.lzComprar); return; }
    if (a === 'so-armacao') { show('result'); return; }
    if (a === 'multifocal') { lz.multifocal = true; lz.trat = null; lz.lente = null; lz.receita = null; lzIr('fim'); return; }
    if (a === 'multifocal-grau') { lz.multifocal = true; lz.trat = null; lz.lente = null; lzIr('receita'); return; }
    if (a === 'digitar') { lz.lidoIA = null; lzIr('form'); return; }
    if (a === 'sem-receita') { lz.receita = null; lz.lente = null; lzIr('fim'); return; }
    if (a === 'ver-lentes') {
      const r = lzLerCampos();
      if (r.falta) { lzStatus(r.falta); return; }
      lz.receita = r.receita; lz.lente = null; lzIr('lista'); return;
    }
    if (a === 'fim') { lzIr('fim'); return; }
  });
  // Limite atingido: a conversa com a loja é a única saída hoje, então o texto
  // já vai pronto — sem isso o cliente sai da página e não volta.
  {
    const bw = $('#btn-limite-whats');
    if (bw) bw.addEventListener('click', function abre(ev, telEscolhido) {
      if (!telEscolhido && escolheUnidade(t => abre(null, t))) return;
      const tel = String(telEscolhido || (storeRow && storeRow.whatsapp) || '').replace(/\D/g, '');
      if (!tel) return;
      const num = tel.length <= 11 ? '55' + tel : tel;
      const txt = 'Oi! Usei minhas provas de hoje no provador virtual da ' + STORE.name +
        (current && current.name ? ' e fiquei interessado no ' + nomeProdutoAtual() : '') + '.';
      abreZap('https://wa.me/' + num + '?text=' + encodeURIComponent(txt));
    });
  }
  $('#btn-tryother').addEventListener('click', () => show('catalog'));
  $('#btn-back-catalog').addEventListener('click', () => { clearTimeout(pixTimer); show('catalog'); });
  $$('[data-back]').forEach(b => b.addEventListener('click', () => { clearTimeout(pixTimer); show(b.dataset.back); }));

  // ─────────── Modo demo: loop da animação de geração (?#gen) ───────────
  function demoLoadingLoop() {
    show('loading');
    const bar = $('#progress-bar');
    let i = 0;
    if (window.__genDemo) clearInterval(window.__genDemo);
    window.__genDemo = setInterval(() => {
      bar.style.width = Math.min(100, (i % 5) * 26) + '%';
      i++;
    }, 650);
  }

  // ─────────── Init ───────────
  const pedido = (location.hash === '#admin' || location.hash === '#login')
    ? null : new URLSearchParams(location.search).get('p');
  // lido aqui em cima pelo mesmo motivo do `pedido`: o show('catalog') do init
  // reescreve a URL e o ?cat= ja teria sumido
  const catPedida = new URLSearchParams(location.search).get('cat');
  const sessaoPronta = validaSessaoAtual();
  aplicaTema(null);       // aplica a paleta conhecida antes da primeira consulta ao banco
  aplicaPermissoes();   // esconde a area do lojista antes de pintar a tela
  renderStore();
  renderCatalog();          // pinta na hora com o cache
  cargaInicial = refreshFromServer();   // e busca o catálogo real do Supabase
  setTimeout(checaVersaoNova, 4000);    // página velha em cache? recarrega na versão nova
  if (location.hash === '#gen') demoLoadingLoop();
  // Volta do painel unico: /catalogo/painel/ manda pra ca com #admin depois de
  // autenticar. Se a sessao nao servir pra esta loja, devolve pro painel em vez
  // de mostrar um catalogo publico sem explicacao.
  else if (location.hash === '#admin' || location.hash === '#login') {
    Promise.all([cargaInicial || Promise.resolve(), sessaoPronta]).then(async () => {
      // 21/12/2026: espera o banco dizer se é o dono; antes decidia cedo demais e devolvia o lojista ao login, em ciclo
      let dono = ehDono();
      if (!dono && temSessao()) dono = storeRow ? await atualizaDono() : null;
      if (dono === null) { show('catalog'); toast('Conexão lenta. Se o painel não aparecer, atualize a página.'); return; }
      // 28/10 (Lucas): depois do login o lojista cai na home do catálogo (com o Personalizar);
      // as configurações ficam no menu "Área do lojista".
      if (dono) show('catalog');
      else location.href = 'painel/';
    });
  }
  else show('catalog');

  // Chegou por um link de produto: espera o catálogo carregar e abre nele.
  // `pedido` é lido lá em cima, ANTES de qualquer show(): o show('catalog') do
  // init limpa o ?p= da URL, e lendo aqui ele já teria sumido.
  // Chegou por um link de categoria: aplica o filtro assim que o catalogo carrega.
  if (catPedida) {
    const filtra = () => {
      catFiltro = achaCategoria(catPedida);
      if (!catFiltro) { toast('Essa categoria nao existe mais'); return; }
      renderCatalog();
      try { history.replaceState({ cat: catFiltro }, '', linkCategoria(catFiltro)); } catch (e) {}
    };
    if (cargaInicial) cargaInicial.then(filtra); else filtra();
  }

  if (pedido) {
    const abre = () => {
      const prod = catalog.find(x => String(x.id) === String(pedido));
      if (prod) openProduct(prod, true);
      else toast('Esse produto não está mais disponível');
    };
    if (cargaInicial) cargaInicial.then(abre); else abre();
  }
})();
