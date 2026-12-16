// Provou Catálogo — vitrine no visual "App" (27/10/2026, Lucas).
// Mesmo desenho do tema App da prévia (catalogo-opcoes/c-app.html): perfil, banner em carrossel,
// categorias em bolinhas, busca com filtros, chamada do provador, Top 10 mais provados, grade e
// barra de navegação. Liga por loja com tema.layout = 'app'. Os dados e as ações (abrir produto,
// provar, WhatsApp) vêm do app.js por PLVitrineApp.render(ctx) — aqui é só a vitrine.
(function () {
  'use strict';
  // Lojas de roupa (07/11/2026, Lucas): a vitrine nasceu para ótica. Aqui os textos de armação viram peça.
  function _VEND() { return !!(window.PLLoja && window.PLLoja.ativa()); }
  var _ROUPA = ['intimissima', 'beula', 'dilauren', 'flordiliz', 'donnakah', 'infinitywear'].indexOf(new URLSearchParams(location.search).get('loja') || '') >= 0;
  // Catálogo sem provador (17/11/2026, Lucas): Intimíssima virou catálogo normal — sem botão de prova, selo,
  // "Minhas provas" e Top 10; o produto vende direto pelo WhatsApp.
  var _SEM_PROV = ['intimissima', 'lilypresentes'].indexOf(new URLSearchParams(location.search).get('loja') || '') >= 0;
  if (_SEM_PROV) document.documentElement.classList.add('sem-provador');
  var _tx = function (s) {
    if (!_ROUPA) return s;
    return s.replace(/Provar no meu rosto/g, 'Provar em mim').replace(/no seu rosto/g, 'em você')
      .replace(/medida, lente e entrega direto com a ótica/g, 'tamanho e entrega direto com a loja')
      .replace(/armações/g, 'peças').replace(/armação/g, 'peça')
      .replace(/Armações/g, 'Peças').replace(/Armação/g, 'Peça').replace(/Semana do óculos de sol/g, 'Semana da camiseta');
  };
  var CSS = [
    'html.sem-provador .va-sacola,html.sem-provador .va-top,html.sem-provador .va-selo,html.sem-provador .fire,html.sem-provador [data-m="provas"],html.sem-provador .vp-selo-pv,html.sem-provador .vp-prova{display:none!important}',
    'html.layout-app #app{max-width:560px}',
    'html.layout-app #screen-catalog{padding:0 0 92px}',
    'html.layout-app #screen-catalog>.store-head,html.layout-app #screen-catalog>.catalogo-painel{display:none!important}',
    'html.layout-app #screen-catalog>.admin-cta{margin:12px 16px 0}',
    'html.layout-app #screen-catalog>.powered-by{margin-top:28px}',
    '.va{font-family:"Plus Jakarta Sans","Hanken Grotesk",system-ui,sans-serif;color:#111827;background:#fff}',
    '.va *{box-sizing:border-box}.va img{display:block;max-width:100%}.va button{font:inherit;cursor:pointer}',
    '.va-perfil{position:relative;padding:18px 16px 12px;display:flex;gap:14px;align-items:center}',
    '.va-av{flex:0 0 74px;width:74px;height:74px;border-radius:50%;padding:3px;background:linear-gradient(45deg,var(--brand-dark),var(--brand))}',
    '.va-av img{width:100%;height:100%;border-radius:50%;object-fit:contain;background:#fff;border:3px solid #fff}',
    '.va-perfil.so-logo{justify-content:center;padding:16px 56px 12px}.va-logo{display:block;width:auto;max-width:100%;object-fit:contain}',
    '.va-perfil h1{font-family:"Bricolage Grotesque",sans-serif;font-size:19px;margin:0;padding-right:70px;line-height:1.2}',
    '.va-perfil p{margin:3px 0 0;font-size:12.5px;color:#6b7280}',
    '.va-acoes{position:absolute;top:12px;right:10px;display:flex;gap:2px}',
    '.va-acoes a,.va-acoes button{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;color:#6b7280;border:0;background:none;padding:0}',
    '.va-acoes a:hover,.va-acoes button:hover{background:#f3f4f6;color:#111827}.va-acoes svg{width:16px;height:16px}',
    '.va-banner{position:relative;margin:12px 16px 8px;border-radius:18px;overflow:hidden;aspect-ratio:3/1;background:#f6f7f9}',
    '.va-trilho{display:flex;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;cursor:grab}.va-trilho::-webkit-scrollbar{display:none}.va-trilho.arrastando{scroll-snap-type:none;cursor:grabbing;user-select:none}',
    '.va-slide{flex:0 0 100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;align-items:center;gap:10px;padding:0 16px;color:#fff;background:linear-gradient(120deg,var(--brand-dark),var(--brand))}',
    '.va-slide .t{flex:1;min-width:0}.va-slide b{display:block;font-family:"Bricolage Grotesque",sans-serif;font-size:17px;line-height:1.15}.va-slide small{opacity:.88;font-size:12px}',
    '.va-slide .fs{display:flex;gap:6px}.va-slide .fs img{width:60px;height:60px;border-radius:12px;object-fit:cover;background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.2)}',
    '.va-slide.img{padding:0}.va-slide.img img{width:100%;height:100%;object-fit:cover}',
    '.va-banner img{-webkit-user-drag:none;user-select:none;pointer-events:none}.va-pts i{cursor:pointer}',
    '.va-pts{position:absolute;bottom:7px;left:0;right:0;display:flex;justify-content:center;gap:5px}.va-pts i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.5)}.va-pts i.on{background:#fff;width:16px;border-radius:6px}',
    '.va-stories{display:flex;align-items:flex-start;gap:14px;overflow-x:auto;padding:6px 16px 14px;scrollbar-width:none;border-bottom:1px solid #eef0f3}.va-stories::-webkit-scrollbar{display:none}',
    '.va-stories button{flex:0 0 auto;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11.5px;font-weight:600;width:84px;padding:0;color:#111827}',
    '.va-stories button span:not(.r){max-width:84px;white-space:normal;text-align:center;line-height:1.2;overflow-wrap:break-word}',
    '.va-stories .r{width:64px;height:64px;border-radius:50%;padding:2.5px;background:linear-gradient(45deg,var(--brand-dark),var(--brand))}',
    '.va-stories .r img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2.5px solid #fff;background:#fff}',
    '.va-stories .mosaico{display:grid;grid-template-columns:1fr 1fr;width:100%;height:100%;border-radius:50%;overflow:hidden;border:2.5px solid #fff;background:#fff}.va-stories .mosaico img{width:100%;height:100%;border:0;border-radius:0;object-fit:cover}',
    'body.va-ed .va-stories button.ed-foto .r{position:relative;outline:2px dashed var(--brand);outline-offset:3px;cursor:pointer}',
    'body.va-ed .va-stories button.ed-foto .r:after{content:"Trocar";position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);background:#111;color:#fff;font-size:9.5px;font-weight:700;border-radius:999px;padding:2px 7px}',
    '.va-stories button.on .r{background:#111827}.va-stories button.on{font-weight:800}',
    // 27/11/2026 (Lucas/Fernando, Óticas Original): categorias em blocos com ícone (tema.catsFixas) e letra maior (tema.fonteGrande)
    '.va.cat-blocos .va-stories{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:8px;overflow:visible;padding:8px 16px 16px}',
    '.va.cat-blocos .va-stories button{width:auto;min-width:0;background:var(--brand-soft,#f3f4f6);border-radius:16px;padding:14px 4px 12px;gap:8px;justify-content:flex-start;color:var(--brand)}',
    '.va.cat-blocos .va-stories button span:not(.r){max-width:100%;font-size:12.5px;font-weight:700;color:#111827;overflow-wrap:normal;word-break:normal;hyphens:none;letter-spacing:-.01em}',
    '.va.cat-blocos .va-stories .r{width:36px;height:36px;border-radius:0;padding:0;background:none}',
    '.va.cat-blocos .va-stories .r img{border:0;border-radius:0;background:none;object-fit:contain}',
    '.va.cat-blocos .va-stories button.on{background:var(--brand);box-shadow:none}.va.cat-blocos .va-stories button.on span:not(.r){color:#fff}.va.cat-blocos .va-stories button.on .r{background:none}.va.cat-blocos .va-stories button.on .r img{filter:brightness(0) invert(1)}',
    'html.tema-escuro .va.cat-blocos .va-stories button span:not(.r){color:var(--ink)}html.tema-escuro .va.cat-blocos .va-stories button.on span:not(.r){color:var(--on-brand,#111)}html.tema-escuro .va.cat-blocos .va-stories button.on .r img{filter:brightness(0)}',
    '.va.fonte-grande .va-busca input{font-size:16px;padding-top:14px;padding-bottom:14px}',
    '.va.fonte-grande .va-sec h2{font-size:21px}.va.fonte-grande .va-sec h2 small{font-size:14px}',
    '.va.fonte-grande .va-card .nm{font-size:15px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25}',
    '.va.fonte-grande .va-card .pr{font-size:18px}.va.fonte-grande .va-card .de{font-size:13px}.va.fonte-grande .va-card .bt{font-size:14.5px;padding:10px}',
    '.va.fonte-grande .va-vazio{font-size:16px}.va.fonte-grande .va-tab a{font-size:12.5px}.va.fonte-grande .va-zap{font-size:15px}',
    '.va.fonte-grande.cat-blocos .va-stories button span:not(.r){font-size:13px}@media(max-width:360px){.va.cat-blocos .va-stories button span:not(.r){font-size:11.5px}}.va.fonte-grande .va-stories button{font-size:13px}',
    '.va-busca{position:sticky;top:0;z-index:10;background:#fff;padding:10px 16px;border-bottom:1px solid #eef0f3}',
    '.va-busca input{width:100%;border:0;background:#f3f4f6 no-repeat 13px center/17px url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%239ca3af\' stroke-width=\'2\' stroke-linecap=\'round\'%3E%3Ccircle cx=\'11\' cy=\'11\' r=\'8\'/%3E%3Cpath d=\'m21 21-4.3-4.3\'/%3E%3C/svg%3E");border-radius:12px;padding:12px 14px 12px 38px;font:inherit;font-size:14px;outline:0;color:#111827}',
    '.va-chips{display:none !important;gap:8px;overflow-x:auto;margin-top:10px;scrollbar-width:none}.va-chips::-webkit-scrollbar{display:none}',
    '.va-chips button{border:0;background:#f3f4f6;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:600;white-space:nowrap;color:#111827}',
    '.va-chips button.on{background:#111827;color:#fff}',
    '.va-dest{margin:14px 16px 0;border-radius:18px;background:linear-gradient(135deg,var(--brand-dark),var(--brand));color:#fff;padding:16px;display:flex;gap:12px;align-items:center;cursor:pointer}',
    '.va-dest img{flex:0 0 84px;width:84px;height:84px;border-radius:14px;object-fit:cover;background:#fff}.va-dest b{font-size:16px;display:flex;align-items:center;gap:6px}.va-dest small{opacity:.88;font-size:12.5px;display:block;margin-top:2px}',
    '.va-dest span.bt{display:inline-block;margin-top:8px;background:#fff;color:var(--brand-dark);border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:800}',
    '.va-sec{padding:20px 16px 4px}.va-sec h2{font-family:"Bricolage Grotesque",sans-serif;font-size:17px;margin:0 0 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}',
    '.va-sec h2 span{display:flex;align-items:center;gap:6px}.va-sec h2 small{font-family:"Hanken Grotesk",sans-serif;font-size:12px;color:#6b7280;font-weight:600}',
    '.va-rank{display:grid;grid-auto-flow:column;grid-auto-columns:42%;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:6px}.va-rank::-webkit-scrollbar{display:none}',
    '.va-top{margin:14px 16px 0;border-radius:18px;background:#F2F2F4;color:#1c1826;padding:16px 0 14px;overflow:hidden}.va-top h2 svg{color:var(--brand)}.va-top h2 small{color:#6b6577}',
    '.va-top h2{font-family:"Plus Jakarta Sans",sans-serif;font-size:17px;margin:0 16px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}.va-top h2 span{display:flex;align-items:center;gap:6px}.va-top h2 small{font-size:12px;font-weight:600;opacity:.85}',
    '.va-top .va-rank{padding:2px 16px 4px;scroll-padding:0 16px}',
    '.va-grade,.va-grade2,.va-grade3{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.va-grade[hidden],.va-sec h2[hidden]{display:none}.va-vertodos{border:0;background:none;padding:0;font:inherit;color:var(--brand,#111);font-weight:700;cursor:pointer}',
    '.va-card{border:0;background:#fff;padding:0;text-align:left;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px var(--brand);color:#111827;display:flex;flex-direction:column}',
    '.va-card .ft{position:relative;aspect-ratio:1;min-height:0;flex:0 0 auto;overflow:hidden;background:#fff}.va-card .ft img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.va-card .ft.inteira img{object-fit:contain;padding:8%;box-sizing:border-box}',
    // iPad/iPhone antigo (Safari < 15): sem suporte a proporcao por CSS a foto ficava com altura zero e o cartao sem imagem.
    // 02/12/2026: iPhone 16 (Safari/WhatsApp) mostrava o cartão sem a foto: a caixa só tinha aspect-ratio dentro de um <button>.
    // Agora a altura vem do padding (vale em qualquer navegador) e o botão perde a aparência nativa do iOS.
    '.va-card{-webkit-appearance:none;appearance:none;width:100%;align-items:stretch}.va-card .ft{width:100%;height:0;padding-top:100%;aspect-ratio:auto}.va-card .ft img{top:0;left:0}.va-card .in{width:100%;box-sizing:border-box}',
    '.va-card .pos{position:absolute;left:8px;top:8px;background:#111827;color:#fff;font-size:12px;font-weight:800;border-radius:8px;padding:3px 8px}',
    '.va-card .fire{position:absolute;left:8px;bottom:8px;background:rgba(17,24,39,.75);color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:4px 8px;display:flex;align-items:center;gap:4px}',
    '.va-card .off{position:absolute;right:8px;top:8px;background:#ef4444;color:#fff;font-size:11px;font-weight:800;border-radius:8px;padding:3px 7px}',
    '.va-card .in{padding:10px;display:flex;flex-direction:column;flex:1}.va-card .nm{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.va-card .pr{font-weight:800;font-size:15px;margin-top:3px}.va-card .de{font-size:11.5px;color:#6b7280;text-decoration:line-through;font-weight:500;margin-left:4px}',
    '.va-card .bt{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:auto;width:100%;line-height:1.2;border:0;background:var(--cta,var(--brand));color:var(--on-cta,var(--on-brand,#fff));border-radius:10px;padding:8px;font-size:12.5px;font-weight:800}',
    '.va-card .in .bt{margin-top:8px}',
    '.va-card .in .bt.sec{margin-top:6px;background:transparent;color:var(--brand);box-shadow:inset 0 0 0 1.5px var(--brand)}',
    '.va-vazio{grid-column:1/-1;text-align:center;color:#6b7280;font-size:14px;padding:30px 0}',
    '.va-tab{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(560px,100%);background:#fff;border-top:1px solid #eef0f3;display:grid;grid-template-columns:repeat(3,1fr);padding:8px 6px calc(8px + env(safe-area-inset-bottom));z-index:30}',
    '.va-tab a{text-align:center;text-decoration:none;color:#6b7280;font-size:11px;font-weight:600;cursor:pointer}.va-tab a.on{color:var(--brand)}',
    '.va-tab a svg,.va .va-tab a svg.i{width:22px;height:22px;display:block;margin:2px auto 1px}',
    '.va-tab.c4{grid-template-columns:repeat(4,1fr)}',
    '.va-tab a.ig i{display:block;background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285aeb 90%);border-radius:50%;width:34px;height:34px;margin:0 auto}.va .va-tab a.ig svg.i{width:18px;height:18px;margin:0 auto;position:relative;top:8px;color:#fff}',
    '.va-tab a.wa i{display:block;background:#25d366;border-radius:50%;width:34px;height:34px;margin:0 auto}.va-tab a.wa svg{width:18px;height:18px;margin:0 auto;position:relative;top:8px;fill:#fff}',
    // 28/10 (Lucas): com Instagram, Instagram e WhatsApp ficam cinza como Início/Buscar
    '.va-tab.c4 a.ig i,.va-tab.c4 a.wa i{display:block;background:none;border-radius:0;width:auto;height:auto}.va .va-tab.c4 a.ig svg.i{width:22px;height:22px;margin:2px auto 1px;top:0;color:inherit}.va-tab.c4 a.wa svg{width:22px;height:22px;margin:2px auto 1px;top:0;fill:currentColor}',
    'html.layout-app body:not(.va-na-vitrine) .va-tab{display:none}',
    '.va svg.i{width:1.05em;height:1.05em;flex-shrink:0}',
    '.va-head{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;padding:12px 10px 10px}',
    '.va-marca{display:flex;align-items:center;justify-content:center;gap:10px;min-width:0}.va-marca h1{font-family:"Plus Jakarta Sans",sans-serif;font-size:18px;font-weight:800;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.va-marca .va-av{flex:0 0 40px;width:40px;height:40px;padding:2px}',
    '.va-logo{height:calc(52px * var(--logo-escala,1));max-height:120px}',
    '.va-ico{position:relative;width:44px;height:44px;border:0;background:none;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#111827;padding:0}.va-ico:hover{background:#f3f4f6}.va .va-ico svg.i{width:24px;height:24px}',
    '.va-qtd{position:absolute;top:4px;right:3px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--brand);color:#fff;font-size:10.5px;font-weight:800;line-height:18px;text-align:center}',
    '.va-menu{position:fixed;inset:0;z-index:80;display:none}.va-menu.on{display:block}.va-menu .fundo{position:absolute;inset:0;background:rgba(0,0,0,.4)}',
    '.va-menu .caixa{position:absolute;left:0;top:0;bottom:0;width:min(320px,86vw);background:#fff;overflow:auto;padding:14px 14px 28px;font-family:"Plus Jakarta Sans",system-ui,sans-serif;animation:va-entra .2s ease}',
    '@keyframes va-entra{from{transform:translateX(-30px);opacity:.4}}',
    '.va-menu .topo{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.va-menu .topo img{height:40px;width:auto;max-width:200px;object-fit:contain}',
    '.va-menu .it{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;text-align:left;padding:12px 8px;border-radius:10px;font:600 15px inherit;color:#111827;text-decoration:none;cursor:pointer}.va-menu .it:hover{background:#f3f4f6}.va-menu .it svg.i{width:20px;height:20px;color:var(--brand)}',
    '.va-menu .it small{margin-left:auto;font-size:12px;color:#6b7280}',
    '.va-menu .sep{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#9ca3af;margin:14px 8px 4px}',
    '.va-menu .cat{padding:9px 8px;font-weight:500;font-size:14px}',
    '.va-provas{position:fixed;inset:0;z-index:75;background:#fff;overflow:auto;display:none;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#111827}.va-provas.on{display:block}',
    '.va-provas .topo{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(255,255,255,.94);border-bottom:1px solid #eef0f3;backdrop-filter:blur(10px)}.va-provas .topo h2{flex:1;margin:0;font-size:17px}',
    '.va-provas .lista{max-width:1120px;margin:0 auto;padding:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
    '.va-pv{border:1px solid #eef0f3;border-radius:16px;overflow:hidden;background:#fff;display:flex;flex-direction:column;position:relative}',
    '.va-pv .rm{position:absolute;top:8px;right:8px;z-index:2;width:34px;height:34px;border-radius:50%;border:0;background:rgba(17,17,17,.6);color:#fff;display:grid;place-items:center;cursor:pointer;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}.va-pv .rm:hover{background:rgba(220,38,38,.9)}',
    '.va-pv img{width:100%;aspect-ratio:3/4;object-fit:cover;background:#f6f7f9;cursor:pointer}.va-pv .in{padding:10px;display:flex;flex-direction:column;gap:2px;flex:1}',
    '.va-pv .nm{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.va-pv .pr{font-size:15px;font-weight:800}.va-pv .qd{font-size:11.5px;color:#9ca3af}',
    '.va-pv .comprar{margin-top:8px;border:0;border-radius:10px;padding:10px;background:#25d366;color:#fff;font:800 13.5px inherit;cursor:pointer}',
    '.va-provas .vazio{text-align:center;color:#6b7280;padding:60px 24px;font-size:14.5px}.va-provas .vazio button{margin-top:14px;border:0;border-radius:999px;padding:11px 18px;background:var(--brand);color:#fff;font:800 14px inherit;cursor:pointer}',
    '@media(min-width:900px){.va-head{padding:18px 26px 12px;grid-template-columns:48px 1fr 48px}.va-logo{height:calc(70px * var(--logo-escala,1));max-height:150px}.va-provas .lista{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:24px}}',
    // selo "Provador Virtual" (o mesmo das lojas) sobre as fotos
    '@keyframes va-tremida{0%,50%,100%{transform:rotate(0)}10%,30%{transform:rotate(-10deg)}20%,40%{transform:rotate(10deg)}}',
    '.va-selo{position:absolute;right:7px;bottom:7px;width:40px;height:40px;z-index:2;pointer-events:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,.25))}',
    '.va-selo img{width:100%;height:100%;object-fit:contain}',
    '.vp-selo-pv{position:absolute;right:12px;top:12px;width:88px;height:88px;z-index:3;border:0;background:none;padding:0;cursor:pointer;filter:drop-shadow(0 3px 10px rgba(0,0,0,.22));animation:va-tremida 3s infinite}',
    '.vp-selo-pv img{width:100%;height:100%;object-fit:contain;padding:0!important;background:none!important}',
    '@media(min-width:900px){.va-selo{width:46px;height:46px}.vp-selo-pv{width:88px;height:88px;right:18px;top:18px}}',
    // 01/12/2026 (Lucas): Flor Di Liz com selo menor (roupa: o selo grande cobria a peça)
    'html.loja-flordiliz .va-selo{width:35px;height:35px}html.loja-flordiliz .vp-selo-pv{width:68px;height:68px}@media(min-width:900px){html.loja-flordiliz .va-selo{width:39px;height:39px}html.loja-flordiliz .vp-selo-pv{width:72px;height:72px}}',
    // 01/12/2026 (Lucas): Flor Di Liz com foto ocupando o cartão todo em 3:4 (as fotos foram preparadas em 3:4, sem cortar a peça)
    'html.loja-flordiliz .va-card .ft{aspect-ratio:auto;padding-top:133.33%}html.loja-flordiliz .vp-principal img,html.loja-flordiliz .vp-relg img{aspect-ratio:3/4}@supports not (aspect-ratio:1/1){html.loja-flordiliz .va-card .ft{padding-top:133.33%}}',
    '.va-gear{display:none!important;position:absolute;left:62px;top:calc(50% - 21px)}@media(min-width:900px){.va-gear{left:82px}}html.is-lojista .va-gear{display:none!important}.va-ico.va-gear svg,.va-ico.va-gear svg.i{width:19px;height:19px}body.va-ed .va-gear{display:none!important}',
    '.va-head{position:relative}body.va-ed .va-marca{cursor:pointer;outline:2px dashed var(--brand);outline-offset:4px;border-radius:10px}',
    'body.va-ed .va-head{padding-bottom:34px}body.va-ed .va-marca:after{content:"Toque no logo para mudar o tamanho";position:absolute;left:50%;bottom:6px;transform:translateX(-50%);font-size:11px;font-weight:700;line-height:1;color:#fff;background:#111;padding:5px 10px;border-radius:999px;white-space:nowrap}',
    '.va-logo-tam{position:absolute;left:50%;top:100%;transform:translateX(-50%);z-index:20;display:flex;align-items:center;gap:6px;background:#111;color:#fff;border-radius:999px;padding:6px 6px 6px 14px;box-shadow:0 10px 24px rgba(0,0,0,.25);font:700 12px "Plus Jakarta Sans",system-ui,sans-serif;white-space:nowrap}',
    '.va-logo-tam button{border:0;border-radius:999px;padding:7px 12px;background:rgba(255,255,255,.14);color:#fff;font:700 12.5px inherit;cursor:pointer}.va-logo-tam button.sel{background:#fff;color:#111}',
    '.va-oculto{display:none!important}body.va-ed .va-oculto{display:block!important;opacity:.35}body.va-ed .va-stories.va-oculto{display:flex!important}body.va-ed .va-busca.va-oculto{display:block!important}',
    '.va-ed-btn{position:fixed;right:max(14px,calc(50% - 266px));bottom:calc(84px + env(safe-area-inset-bottom));z-index:31;border:0;background:#111;color:#fff;border-radius:999px;padding:10px 15px;font:700 13px/1 "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);display:flex;align-items:center;gap:7px}',
    // só aparece pro dono logado (o app.js marca html.is-lojista quando valida a sessão)
    'html:not(.is-lojista) .va-ed-btn,html.layout-app body:not(.va-na-vitrine) .va-ed-btn,body.va-ed .va-ed-btn{display:none!important}',
    'body.va-ed .va-tab,body.va-ed .va-zap,body.va-ed .va-ig{display:none!important}body.va-ed #screen-catalog{padding-top:56px}body.va-ed .va-busca{position:static}',
    '.va-ed-bar{position:fixed;top:0;left:0;right:0;z-index:70;display:flex;align-items:center;gap:10px;background:#111;color:#fff;padding:10px 14px;font:13px/1.3 "Plus Jakarta Sans",system-ui,sans-serif}',
    '.va-ed-bar span{flex:1;opacity:.75;font-size:12.5px}.va-ed-bar button{border:0;border-radius:999px;padding:8px 13px;font:700 12.5px/1 inherit;background:rgba(255,255,255,.15);color:#fff;cursor:pointer}.va-ed-bar .ok{background:#22c55e}',
    '@media(max-width:600px){.va-ed-bar span{display:none}}',
    '.va-edt{display:flex;align-items:center;gap:6px;margin:14px 16px 4px;padding:7px 8px 7px 12px;border:1px dashed #c7c9d9;border-radius:12px;background:#fafafa;font-size:12.5px;font-weight:700}',
    '.va-edt .nm{flex:1;min-width:0}.va-edt em{font-style:normal;font-weight:600;color:#ef4444}',
    '.va-edt button{display:flex;align-items:center;gap:5px;border:1px solid #e5e7eb;background:#fff;border-radius:8px;height:30px;min-width:30px;justify-content:center;padding:0 8px;font-size:12px;font-weight:700;color:#374151}',
    '.va-edt button svg.i{width:15px;height:15px}.va-edt.oc .olho{border-color:var(--brand);color:var(--brand)}',
    // faixas que rolam de lado: somem num degradê na borda em vez de cortar o item seco
    '.va-stories.mais-dir,.va-chips.mais-dir,.va-rank.mais-dir{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 56px),transparent)}',
    '.va-stories.mais-esq.mais-dir,.va-chips.mais-esq.mais-dir,.va-rank.mais-esq.mais-dir{-webkit-mask-image:linear-gradient(to right,transparent,#000 56px,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(to right,transparent,#000 56px,#000 calc(100% - 56px),transparent)}',
    '.va-stories.mais-esq:not(.mais-dir),.va-chips.mais-esq:not(.mais-dir),.va-rank.mais-esq:not(.mais-dir){-webkit-mask-image:linear-gradient(to right,transparent,#000 56px);mask-image:linear-gradient(to right,transparent,#000 56px)}',
    // ── página do produto (igual à prévia) ──
    'html.layout-app #screen-product.va-pg{padding:0}',
    // a animação de entrada da tela deixa um transform que prende as barras fixas dentro dela
    'html.layout-app #screen-product.va-pg,html.layout-app #screen-catalog{animation:none;transform:none}',
    'html.layout-app #screen-product.va-pg>:not(#va-produto){display:none!important}',
    '.vp{font-family:"Plus Jakarta Sans","Hanken Grotesk",system-ui,sans-serif;color:#111827;background:#fff;min-height:100dvh}',
    '.vp *{box-sizing:border-box}.vp img{display:block;max-width:100%}.vp button{font:inherit;cursor:pointer}',
    '.vp-cab{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.95);border-bottom:1px solid #eef0f3;backdrop-filter:blur(10px)}',
    '.vp-topo{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;padding:8px 10px 4px}',
    '.vp-marca{display:flex;justify-content:center;cursor:pointer}.vp-marca img{height:calc(40px * var(--logo-escala,1));max-height:90px;width:auto;max-width:100%;object-fit:contain}.vp-marca b{font-size:17px}',
    '.vp .va-ico{position:relative;width:44px;height:44px;border:0;background:none;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#111827;padding:0}.vp .va-ico svg{width:24px;height:24px}',
    '.vp-busca{padding:4px 16px 10px;margin:0}.vp-busca input{width:100%;border:0;background:#f3f4f6 no-repeat 13px center/17px url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%239ca3af\' stroke-width=\'2\' stroke-linecap=\'round\'%3E%3Ccircle cx=\'11\' cy=\'11\' r=\'8\'/%3E%3Cpath d=\'m21 21-4.3-4.3\'/%3E%3C/svg%3E");border-radius:12px;padding:11px 14px 11px 38px;font:inherit;font-size:14px;outline:0;color:#111827}',
    '@media(min-width:900px){.vp-topo{padding:10px 24px 4px}.vp-busca{max-width:560px;margin:0 auto;padding:4px 24px 12px}.vp-marca img{height:calc(52px * var(--logo-escala,1))}}',
    '.vp-volta{display:flex;align-items:center;gap:4px;border:0;background:none;font-weight:700;font-size:14px;padding:6px 2px;color:inherit}.vp-volta svg{width:20px;height:20px}',
    '.vp-corpo{max-width:1120px;margin:0 auto}',
    '.vp-trilha{font-size:12.5px;color:#6b7280;padding:12px 16px 0}.vp-trilha a{color:inherit;text-decoration:none;cursor:pointer}.vp-trilha span{margin:0 6px;opacity:.6}',
    '.vp-gal{padding:12px 16px 0}.vp-principal{position:relative;border-radius:18px;overflow:hidden;background:#f6f7f9}',
    '.vp-principal img{width:100%;aspect-ratio:1;object-fit:cover}',
    '.vp-gal.inteira .vp-principal,.vp-gal.inteira .vp-thumbs img,.vp-relg img.inteira{background:#fff}.vp-gal.inteira .vp-principal img,.vp-gal.inteira .vp-thumbs img,.vp-relg img.inteira{object-fit:contain;padding:8%;box-sizing:border-box}',
    '.vp-selo{position:absolute;left:12px;top:12px;background:#ef4444;color:#fff;font-weight:800;font-size:12.5px;border-radius:8px;padding:4px 9px}',
    '.vp-thumbs{display:flex;gap:8px;margin-top:10px;overflow-x:auto;scrollbar-width:none}.vp-thumbs button{flex:0 0 64px;border:2px solid transparent;border-radius:12px;overflow:hidden;padding:0;background:none;opacity:.7}',
    '.vp-thumbs button.on{border-color:var(--brand);opacity:1}.vp-thumbs img{width:100%;height:64px;object-fit:cover}.vp-thumbs small{display:block;font-size:10.5px;font-weight:700;padding:3px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.vp-dir{padding:18px 16px 0}',
    '.vp-cat{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--brand)}',
    '.vp-dir h1{font-size:24px;line-height:1.2;margin:6px 0 8px;font-weight:800}',
    '.vp-prova{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#6b7280;background:#f6f7f9;border-radius:999px;padding:5px 10px}.vp-prova svg{width:14px;height:14px}',
    '.vp-precos{margin:16px 0 4px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.vp-p{font-size:30px;font-weight:800;letter-spacing:-.01em}',
    '.vp-d{font-size:15px;color:#6b7280;text-decoration:line-through}.vp-eco{font-size:12.5px;font-weight:800;color:#16a34a;background:#dcfce7;border-radius:6px;padding:3px 7px}',
    '.vp-parc{font-size:14px;color:#6b7280;margin-bottom:18px}.vp-parc b{color:#111827}',
    '.vp-provar{width:100%;border:0;background:var(--cta,var(--brand));color:var(--on-cta,var(--on-brand,#fff));border-radius:14px;padding:16px;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}.vp-provar svg{width:18px;height:18px}',
    '.vp-wa{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:10px;border:0;background:#25d366;color:#fff;border-radius:14px;padding:14px;font-weight:800;font-size:15px}.vp-wa svg{width:20px;height:20px;flex:0 0 auto}',
    '.vp-wa+.vp-wa{margin-top:8px}.vp-wa-un span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:380px){.vp-wa-un{font-size:14px}}',
    '.pl-esc-wa{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.pl-esc-wa>div{background:#fff;color:#17171b;width:100%;max-width:440px;border-radius:18px 18px 0 0;padding:18px 16px 22px;box-shadow:0 -8px 30px rgba(0,0,0,.18)}@media(min-width:600px){.pl-esc-wa{align-items:center}.pl-esc-wa>div{border-radius:18px}}.pl-esc-wa h3{margin:0 0 4px;font-size:17px}.pl-esc-wa p{margin:0 0 14px;font-size:13.5px;color:#6b6577}.pl-esc-wa .pl-esc-un{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;background:#25d366;color:#fff;border-radius:14px;padding:14px;margin:0 0 8px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}.pl-esc-wa .pl-esc-un svg{width:20px;height:20px;flex:0 0 auto}.pl-esc-wa .pl-esc-x{display:block;width:100%;border:0;background:none;color:#6b6577;font:inherit;font-weight:500;padding:10px;cursor:pointer}',
    '.vp-gar{display:grid;gap:10px;margin:20px 0 4px;padding:14px;border:1px solid #eef0f3;border-radius:14px}',
    '.vp-gar div{display:flex;gap:10px;align-items:flex-start;font-size:15px;color:#6b7280;line-height:1.4}.vp-gar b{display:block;color:#111827;font-size:16px}',
    '.vp-gar svg{flex:0 0 20px;width:20px;height:20px;color:var(--brand);margin-top:1px}',
    '.vp-sec{border-top:1px solid #eef0f3;margin-top:18px}.vp-sec summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:16px 0;font-weight:800;font-size:15px}',
    '.vp-sec summary::-webkit-details-marker{display:none}.vp-sec summary:after{content:"+";font-size:20px;font-weight:400;color:#6b7280}.vp-sec[open] summary:after{content:"−"}',
    '.vp-txt{font-size:16px;line-height:1.65;color:#4b5563;white-space:pre-line;padding-bottom:14px}',
    '.vp-tab{width:100%;border-collapse:collapse;font-size:16px;margin-bottom:14px}.vp-tab td{padding:9px 0;border-bottom:1px solid #eef0f3}.vp-tab td:first-child{color:#6b7280;width:45%}',
    '.vp-passos{display:grid;gap:12px;padding-bottom:14px}.vp-passos div{display:flex;gap:12px;align-items:center;font-size:16px;line-height:1.45;color:#4b5563}',
    '.vp-passos i{flex:0 0 28px;height:28px;border-radius:50%;background:var(--brand);color:#fff;font-style:normal;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:13px}',
    '.vp-relw{max-width:1120px;margin:0 auto;padding:8px 16px 110px}.vp-relw h3{font-size:18px;margin:18px 0 12px}',
    '.vp-relg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
    '.vp-relg button{border:1px solid #eef0f3;background:#fff;border-radius:14px;overflow:hidden;padding:0;text-align:left;color:inherit}',
    '.vp-relg img{width:100%;aspect-ratio:1;object-fit:cover}.vp-relg span{display:block;padding:8px 10px 0;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vp-relg b{display:block;padding:2px 10px 10px;font-size:14px}',
    '.vp-barra{position:fixed;left:50%;transform:translateX(-50%);width:min(560px,100%);bottom:0;z-index:6;display:flex;align-items:center;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #eef0f3;box-shadow:0 -6px 20px rgba(0,0,0,.06)}',
    '.vp-barra div{flex:1;min-width:0}.vp-barra small{display:block;font-size:11.5px;color:#6b7280}.vp-barra b{font-size:18px}',
    '.vp-barra .vp-provar{width:auto;flex:0 0 auto;padding:13px 18px}',
    'html.layout-app body:not(.va-no-produto) .vp-barra{display:none}',
    // ── modo computador (27/10, Lucas) ──
    '.va-zap,.va-ig{display:none}',
    '@media(min-width:900px){',
    'html.layout-app #app{max-width:1240px}',
    'html.layout-app #screen-catalog{padding-bottom:40px}',
    'html.layout-app .screen:not(#screen-catalog):not(#screen-product):not(#screen-admin){max-width:560px;margin-left:auto;margin-right:auto}',
    '.va-perfil.so-logo{padding:24px 80px 16px}.va-perfil{padding:28px 32px 18px;gap:18px}.va-av{flex-basis:92px;width:92px;height:92px}.va-perfil h1{font-size:26px}.va-perfil p{font-size:14px}.va-acoes{top:26px;right:28px}',
    '.va-banner{margin:18px 32px 14px}.va-slide{padding:0 48px;gap:24px}.va-slide b{font-size:34px}.va-slide small{font-size:16px}.va-slide .fs{gap:12px}.va-slide .fs img{width:150px;height:150px;border-radius:18px}',
    '.va-stories{gap:22px;padding:10px 0 20px;margin:0 32px}.va-stories button{width:104px}.va-stories button span:not(.r){max-width:104px;font-size:12.5px}.va-stories .r{width:80px;height:80px}',
    '.va-busca{padding:14px 32px}.va-busca input{width:100%}',
    '.va-top{margin:22px 32px 0;padding:22px 0 18px}.va-top h2{font-size:22px;margin:0 24px 14px}.va-top .va-rank{padding:2px 24px 4px}',
    '.va-sec{padding:28px 32px 6px}.va-sec h2{font-size:22px}',
    '.va-rank{grid-auto-columns:220px;gap:14px}',
    '.va-grade,.va-grade2,.va-grade3{grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}',
    '.va-card{transition:transform .15s,box-shadow .2s}.va-card:hover{transform:translateY(-3px);box-shadow:0 0 0 1px var(--brand),0 10px 24px rgba(0,0,0,.08)}',
    '.va-card .nm{font-size:14px}.va-card .pr{font-size:16.5px}.va-card .bt{padding:10px;font-size:13.5px}.va-card .bt:hover{background:var(--brand);color:#fff}',
    '.va-tab{display:none!important}',
    '.va-zap{display:flex;position:fixed;right:28px;bottom:28px;z-index:30;align-items:center;gap:8px;background:#25d366;color:#fff;border-radius:999px;padding:13px 18px;font-weight:800;font-size:14px;text-decoration:none;box-shadow:0 8px 24px rgba(0,0,0,.18)}',
    '.va-zap svg{width:20px;height:20px;fill:#fff}',
    '.va-ig{display:flex;position:fixed;right:28px;bottom:92px;z-index:30;width:50px;height:50px;border-radius:50%;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285aeb 90%);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.18)}',
    '.va .va-ig svg.i{width:24px;height:24px}',
    'html.layout-app body:not(.va-na-vitrine) .va-ig{display:none}',
    '.va-ed-btn{right:28px;bottom:92px}.va-edt{margin:18px 32px 4px}',
    '.va-ig ~ .va-ed-btn{bottom:156px}',
    'html.layout-app body:not(.va-na-vitrine) .va-zap{display:none}',
    '.vp-corpo{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:44px;padding:8px 24px 40px;align-items:start}',
    '.vp-trilha{grid-column:1/-1;padding:16px 0 0}.vp-gal{padding:0;position:sticky;top:150px}.vp-dir{padding:0}.vp-dir h1{font-size:30px}',
    '.vp-relw{padding:0 24px 60px}.vp-relg{grid-template-columns:repeat(4,minmax(0,1fr))}.vp-barra{display:none!important}',
    '}',
    // ── tema escuro (fundo da loja com luminância < 60, ex.: oticaeva, oticamoon) ──
    // o CSS acima é todo claro fixo; aqui ele passa a seguir as variáveis do tema (--bg/--card/--line/--ink)
    'html.tema-escuro .va,html.tema-escuro .vp,html.tema-escuro .va-provas,html.tema-escuro .va-menu .caixa{background:var(--bg);color:var(--ink)}',
    'html.tema-escuro .va-busca,html.tema-escuro .va-tab,html.tema-escuro .vp-barra{background:var(--bg);border-color:var(--line)}',
    'html.tema-escuro .vp-cab,html.tema-escuro .va-provas .topo{background:var(--bg);background:color-mix(in srgb,var(--bg) 94%,transparent);border-color:var(--line)}',
    'html.tema-escuro .va-stories,html.tema-escuro .vp-gar,html.tema-escuro .vp-sec,html.tema-escuro .vp-tab td{border-color:var(--line)}',
    'html.tema-escuro .va-card,html.tema-escuro .va-pv,html.tema-escuro .vp-relg button,html.tema-escuro .va-top{background:var(--card);color:var(--ink);border-color:var(--line)}',
    'html.tema-escuro .va-stories button,html.tema-escuro .va-ico,html.tema-escuro .vp .va-ico,html.tema-escuro .va-menu .it,html.tema-escuro .vp-parc b,html.tema-escuro .vp-gar b,html.tema-escuro .va-chips button,html.tema-escuro .va-busca input,html.tema-escuro .vp-busca input{color:var(--ink)}',
    'html.tema-escuro .va-perfil p,html.tema-escuro .va-acoes a,html.tema-escuro .va-acoes button,html.tema-escuro .va-sec h2 small,html.tema-escuro .va-top h2 small,html.tema-escuro .va-card .de,html.tema-escuro .va-vazio,html.tema-escuro .va-tab a,html.tema-escuro .va-menu .it small,html.tema-escuro .va-provas .vazio,html.tema-escuro .vp-trilha,html.tema-escuro .vp-prova,html.tema-escuro .vp-d,html.tema-escuro .vp-parc,html.tema-escuro .vp-gar div,html.tema-escuro .vp-sec summary:after,html.tema-escuro .vp-tab td:first-child,html.tema-escuro .vp-barra small{color:var(--ink-2)}',
    'html.tema-escuro .va-tab a.on{color:var(--brand)}',
    'html.tema-escuro .va-busca input,html.tema-escuro .vp-busca input,html.tema-escuro .va-chips button,html.tema-escuro .va-acoes a:hover,html.tema-escuro .va-acoes button:hover,html.tema-escuro .va-ico:hover,html.tema-escuro .va-menu .it:hover,html.tema-escuro .va-banner,html.tema-escuro .vp-principal,html.tema-escuro .vp-prova,html.tema-escuro .va-pv img{background-color:rgba(255,255,255,.08)}',
    'html.tema-escuro .va-chips button.on,html.tema-escuro .va-stories button.on .r{background:var(--ink);color:var(--bg)}',
    'html.tema-escuro .va-av img,html.tema-escuro .va-stories .r img,html.tema-escuro .va-stories .mosaico{border-color:var(--bg)}',
    'html.tema-escuro .va-slide,html.tema-escuro .va-dest,html.tema-escuro .va-card .bt:hover,html.tema-escuro .va-qtd,html.tema-escuro .vp-passos i,html.tema-escuro .va-provas .vazio button{color:var(--on-brand)}',
    'html.tema-escuro .va-dest span.bt{background:var(--on-brand);color:var(--brand)}',
    'html.tema-escuro .va-edt{background:var(--card);border-color:var(--line)}',
    'html.tema-escuro .va-edt button{background:var(--bg);border-color:var(--line);color:var(--ink)}',
    // Personalizar v2 — editor no padrão Shopify (30/11/2026)
    'body.va-ed .va-ed-btn{display:none!important}',
    '.va-ed-bar{position:fixed;top:0;left:0;right:0;height:56px;z-index:80;display:flex;align-items:center;gap:10px;padding:0 12px;background:#fff;color:#303030;border-bottom:1px solid #e3e3e3;font:600 14px/1 Inter,"Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.06)}',
    '.va-ed-bar .esp{flex:1;display:block!important}.va-ed-bar b{font-weight:650;font-size:14px;white-space:nowrap}',
    '.va-ed-bar button{height:34px;border:0;border-radius:8px;padding:0 14px;font:600 13.5px/1 inherit;cursor:pointer;background:#fff;color:#303030;box-shadow:0 -1px 0 0 #b5b5b5 inset,0 0 0 1px rgba(0,0,0,.1) inset}',
    '.va-ed-bar .sair{width:34px;padding:0;display:grid;place-items:center;box-shadow:none}.va-ed-bar .sair:hover{background:#f1f1f1}.va-ed-bar .sair svg{width:18px;height:18px}',
    '.va-ed-bar .ok{background:#303030;color:#fff;box-shadow:0 -1px 0 1px rgba(0,0,0,.8) inset,0 0 0 1px #303030 inset,0 .5px 0 1.5px rgba(255,255,255,.25) inset}.va-ed-bar .ok:disabled{opacity:.6}',
    '.va-ed-painel{position:fixed;z-index:79;background:#fff;color:#303030;font:400 13.5px/1.4 Inter,"Plus Jakarta Sans",system-ui,sans-serif;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.va-ed-painel *{box-sizing:border-box}.va-ed-painel .pn-in{padding:12px}',
    '.va-ed-painel .pn-puxa{display:none}',
    '@media(min-width:1000px){.va-ed-painel{top:56px;left:0;bottom:0;width:340px;border-right:1px solid #e3e3e3}body.va-ed{padding-left:340px}}',
    '@media(max-width:999px){.va-ed-painel{left:0;right:0;bottom:0;max-height:48vh;border-radius:16px 16px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.18);transition:max-height .2s}.va-ed-painel.min{max-height:64px;overflow:hidden}.va-ed-painel .pn-puxa{display:block;width:40px;height:5px;border-radius:9px;background:#d4d4d4;margin:8px auto 0;cursor:pointer;padding:0}.va-ed-painel .pn-puxa::before{content:"";display:block;height:24px;margin-top:-10px}body.va-ed{padding-bottom:50vh}.va-ed-bar .desc{display:none}}',
    '.pn-cab{padding:4px 4px 10px}.pn-cab b{display:block;font-size:14px;font-weight:650}.pn-cab small{display:block;margin-top:4px;color:#616161;font-size:12.5px}',
    '.pn-lista{display:flex;flex-direction:column;gap:2px}',
    '.pn-row{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 6px 4px 10px;border-radius:8px;cursor:pointer;user-select:none}.pn-row:hover{background:#f7f7f7}.pn-row.sel{background:#f1f1f1}',
    '.pn-ic{width:20px;height:20px;color:#616161;flex:none}.pn-ic svg{width:20px;height:20px;display:block}',
    '.pn-nm{flex:1;min-width:0;font-weight:550;font-size:13.5px}.pn-nm small{display:block;font-weight:400;font-size:12px;color:#8a8a8a}.pn-row.oc .pn-nm{color:#8a8a8a}',
    '.pn-bts{display:flex;gap:2px;opacity:.55}.pn-row:hover .pn-bts,.pn-row.sel .pn-bts{opacity:1}',
    '.pn-bts button{width:30px;height:30px;border:0;border-radius:8px;background:none;color:#4a4a4a;display:grid;place-items:center;cursor:pointer;padding:0}.pn-bts button:hover{background:#e3e3e3}.pn-bts button:disabled{opacity:.3;cursor:default;background:none}.pn-bts svg{width:16px;height:16px}',
    '.pn-seta{color:#8a8a8a;font-size:18px;width:14px;text-align:center}',
    '.pn-volta{display:flex;align-items:center;gap:6px;height:36px;margin:0 0 8px;padding:0 8px;border:0;border-radius:8px;background:none;color:#303030;font:650 14px/1 inherit;cursor:pointer}.pn-volta:hover{background:#f1f1f1}',
    '.pn-bloco{padding:8px 4px 12px}.pn-rot{margin:0 0 8px;font-weight:600;font-size:13px}.pn-ajuda{margin:0;color:#616161;font-size:12.5px}',
    '.pn-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:3px;background:#f1f1f1;border-radius:10px}.pn-seg button{height:32px;border:0;border-radius:8px;background:none;color:#4a4a4a;font:600 13px inherit;cursor:pointer}.pn-seg button.on{background:#fff;color:#303030;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
    '.pn-cats{display:flex;flex-direction:column;gap:6px}.pn-cat{display:flex;align-items:center;gap:10px;padding:6px;border:1px solid #e3e3e3;border-radius:10px}.pn-cat .th{width:40px;height:40px;border-radius:50%;background:#f1f1f1;overflow:hidden;flex:none}.pn-cat .th img{width:100%;height:100%;object-fit:cover}.pn-cat .nm{flex:1;font-weight:550}',
    '.pn-cat button,.va-ed-painel .va-bned button{height:30px;border:0;border-radius:8px;padding:0 10px;background:#fff;color:#303030;font:600 12.5px/1 inherit;cursor:pointer;box-shadow:0 -1px 0 0 #b5b5b5 inset,0 0 0 1px rgba(0,0,0,.1) inset}',
    'body.va-ed .va-ed-sel{outline:2px solid #005bd3;outline-offset:4px;border-radius:12px}',
    'body.va-ed .va-blocos > [data-bl]{cursor:pointer;transition:outline-color .15s}body.va-ed .va-blocos > [data-bl]:hover:not(.va-ed-sel){outline:1px dashed #8a8a8a;outline-offset:4px;border-radius:12px}',
    'body.va-ed .va-head{padding-bottom:10px}body.va-ed .va-marca:after{content:none}body.va-ed .va-marca{outline:none}',
    '.va-ed-aviso{position:fixed;inset:0;z-index:95;background:rgba(17,17,17,.45);display:grid;place-items:center;padding:20px;animation:vaAv .18s ease}@keyframes vaAv{from{opacity:0}to{opacity:1}}',
    '.va-ed-aviso .cx{width:min(360px,100%);background:#fff;color:#303030;border-radius:18px;padding:24px 22px 18px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.3);font:400 14px/1.45 Inter,"Plus Jakarta Sans",system-ui,sans-serif}',
    '.va-ed-aviso .ic{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:16px;background:#f1f1f1;color:#303030;margin-bottom:12px}',
    '.va-ed-aviso b{display:block;font-size:17px;font-weight:700;margin-bottom:6px}.va-ed-aviso p{margin:0 0 18px;color:#616161;font-size:13.5px}',
    '.va-ed-aviso button{width:100%;height:44px;border:0;border-radius:11px;background:#303030;color:#fff;font:600 14.5px/1 Inter,system-ui,sans-serif;cursor:pointer}',
    // 30/11/2026 (Óticas Original): descrição do produto em cinza fixo sumia no fundo escuro
    'html.tema-escuro .vp-txt{color:#ffffff!important}',
    // 30/11/2026 (Lucas/Óticas Original): no tema escuro os textos da página do produto em branco
    'html.tema-escuro .vp-passos div,html.tema-escuro .vp-tab td,html.tema-escuro .vp-tab td:first-child,html.tema-escuro .vp-gar div,html.tema-escuro .vp-gar b{color:#ffffff!important}',
    // 30/11 v3: gaveta do item (embaixo, só aberta com item escolhido)
    '.va-ed-painel{top:auto!important;left:50%!important;right:auto!important;bottom:0!important;width:min(560px,100%)!important;max-height:58vh!important;transform:translate(-50%,105%);transition:transform .22s ease;border-right:0!important;border-radius:18px 18px 0 0!important;box-shadow:0 -10px 34px rgba(0,0,0,.25)!important;display:flex;flex-direction:column;overflow:hidden!important}',
    '.va-ed-painel.on{transform:translate(-50%,0)}.va-ed-painel .pn-puxa{display:none!important}',
    'body.va-ed{padding-left:0!important;padding-bottom:0!important}body.va-ed.va-ed-aberto{padding-bottom:60vh!important}',
    '.pn-cab2{display:flex;align-items:center;gap:10px;padding:14px 14px 10px;border-bottom:1px solid #eee}.pn-cab2 b{flex:1;font-size:15px;font-weight:700}.pn-cab2 b small{font-weight:500;color:#8a8a8a;font-size:12px}',
    '.pn-pronto{height:34px;border:0;border-radius:9px;padding:0 16px;background:#303030;color:#fff;font:600 13.5px/1 Inter,system-ui,sans-serif;cursor:pointer}',
    '.va-ed-painel .pn-in{flex:1;overflow-y:auto;padding:14px}',
    '.pn-pe{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:10px 14px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #eee;background:#fafafa}',
    '.pn-pe button{height:38px;border:0;border-radius:9px;background:#fff;color:#303030;font:600 12.5px/1 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;box-shadow:0 -1px 0 0 #b5b5b5 inset,0 0 0 1px rgba(0,0,0,.1) inset}.pn-pe button:disabled{opacity:.35;cursor:default}.pn-pe svg{width:15px;height:15px}',
    '.va-ed-bar .dica{font-weight:500;font-size:12.5px;color:#616161;text-align:center;display:block!important;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    'body.va-ed .va-blocos > [data-bl]{outline:1px dashed rgba(128,128,128,.55);outline-offset:3px;border-radius:12px}body.va-ed .va-blocos > [data-bl].va-ed-sel{outline:2.5px solid #005bd3;outline-offset:3px}',
    // editor de banners dentro do painel
    '.va-ed-painel .va-bned{display:block;margin:0;padding:0 4px;border:0;background:none;font-weight:400;color:#303030}',
    '.va-ed-painel .va-bned .cab{margin:0 0 8px}.va-ed-painel .va-bned .cab b{font-size:13px;font-weight:600}',
    '.va-ed-painel .va-bned .lista{flex-direction:column;overflow:visible;gap:6px}',
    '.va-ed-painel .va-bned .it{flex:none;flex-direction:row;align-items:center;gap:10px;padding:6px;border:1px solid #e3e3e3;border-radius:10px;background:#fff}.va-ed-painel .va-bned .it.sel{border-color:#005bd3;box-shadow:0 0 0 1px #005bd3}',
    '.va-ed-painel .va-bned .mini{width:96px;flex:none;border-radius:6px}',
    '.va-ed-painel .va-bned .bts{flex:1;justify-content:flex-end;gap:4px}.va-ed-painel .va-bned .bts button{min-width:30px;padding:0 8px}.va-ed-painel .va-bned .bts button:nth-child(3){flex:none}',
    '.va-ed-painel .va-bned .bts .rm{color:#8e1f0b}.va-ed-painel .va-bned .bts .rm.conf{background:#c70a24;color:#fff;box-shadow:none}',
    '.va-ed-painel .va-bned .add{margin-top:10px;gap:6px}.va-ed-painel .va-bned .add>button{flex:1;height:36px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0!important;color:#303030!important;background:#fff!important}',
    '.va-ed-painel .va-bned .frm{border-radius:10px;border:1px solid #e3e3e3;background:#fafafa}.va-ed-painel .va-bned .frm .ok2 .pri{background:#303030;color:#fff;box-shadow:none}',
    '.va-ed-painel .va-bned .frm input[type=text],.va-ed-painel .va-bned .frm select{height:36px;border:1px solid #8a8a8a66;border-radius:8px;font:400 13.5px inherit}',
    '.va-ed-painel .va-bned .frm input:focus,.va-ed-painel .va-bned .frm select:focus{outline:2px solid #005bd3;outline-offset:1px;border-color:#8a8a8a}',
    '.va-ed-painel .va-bned .dica{color:#616161}',
    // editor de banners no Personalizar (30/11/2026)
    '.va-edt.va-bned{display:block;margin-top:6px;padding:12px;font-weight:600;color:#111827}',
    '.va-bned .cab{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}.va-bned .cab span{font-size:11.5px;color:#6b7280;font-weight:600}',
    '.va-bned .lista{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}',
    '.va-bned .it{flex:0 0 150px;display:flex;flex-direction:column;gap:5px;padding:5px;border:1.5px solid #e5e7eb;border-radius:12px;background:#fff}.va-bned .it.sel{border-color:var(--brand)}',
    '.va-bned .mini{position:relative;display:flex;align-items:center;width:100%;border-radius:8px;overflow:hidden;background:#f3f4f6;padding:0 8px;box-sizing:border-box}.va-bned .mini img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.va-bned .mini.txt b{color:#fff;font-size:11px;line-height:1.15;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
    '.va-bned .mini i{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.5);color:#fff;font-style:normal;font-size:11px;font-weight:700}',
    '.va-bned .bts{display:flex;gap:4px}.va-bned .bts button{height:28px;min-width:28px;padding:0 6px;font-size:12px}.va-bned .bts button:nth-child(3){flex:1}',
    '.va-bned .bts .rm{color:#ef4444}.va-bned .bts .rm.conf{background:#ef4444;border-color:#ef4444;color:#fff;flex:1}',
    '.va-bned button:disabled{opacity:.35;cursor:default}',
    '.va-bned .add{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px}.va-bned .add > button{border:1.5px dashed var(--brand);color:var(--brand);background:#fff}',
    '.va-bned .alt{margin-left:auto;display:flex;align-items:center;gap:4px;font-size:12px;color:#6b7280}.va-bned .alt button.on{border-color:var(--brand);color:var(--brand);background:var(--brand-soft,#f3f4f6)}',
    '.va-bned .frm{display:flex;flex-direction:column;gap:8px;margin-top:12px;padding:12px;border-radius:12px;background:#fff;border:1px solid #e5e7eb}.va-bned .frm .ft{font-size:13px}',
    '.va-bned .frm label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#374151;font-weight:700}',
    '.va-bned .frm input[type=text],.va-bned .frm select{height:42px;border:1.5px solid #e5e7eb;border-radius:10px;padding:0 10px;font:500 14px inherit;background:#fff;color:#111827;width:100%;box-sizing:border-box}',
    '.va-bned .frm input:focus,.va-bned .frm select:focus{outline:none;border-color:var(--brand)}',
    '.va-bned .frm .dupla{display:grid;grid-template-columns:auto 1fr;gap:8px}.va-bned .frm .cor input{width:52px;height:42px;padding:2px;border:1.5px solid #e5e7eb;border-radius:10px;background:#fff}',
    '.va-bned .frm .ok2{display:grid;grid-template-columns:1fr 1.4fr;gap:8px}.va-bned .frm .ok2 button{height:42px;font-size:13px}.va-bned .frm .ok2 .pri{background:var(--brand);border-color:var(--brand);color:var(--on-brand,#fff)}',
    '.va-bned .dica{margin:8px 0 0;font-size:11.5px;color:#6b7280;font-weight:500}',
    'html.tema-escuro .va-bned{color:var(--ink)}html.tema-escuro .va-bned .it,html.tema-escuro .va-bned .frm,html.tema-escuro .va-bned .add>button{background:var(--card)}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  // fonte do tema App (a da prévia)
  var fn = document.createElement('link'); fn.rel = 'stylesheet'; fn.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'; document.head.appendChild(fn);

  var I = function (d, fill) { return '<svg class="i" viewBox="0 0 24 24" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="' + (fill ? 'none' : 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    oculos: I(_ROUPA ? '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>' : '<circle cx="6" cy="14" r="3.5"/><circle cx="18" cy="14" r="3.5"/><path d="M9.5 14h5"/><path d="M2.5 14 4 7.5A1.5 1.5 0 0 1 5.5 6.5H7"/><path d="M21.5 14 20 7.5a1.5 1.5 0 0 0-1.5-1h-1.5"/>'),
    spark: I('<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>'),
    trend: I('<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>'),
    home: I('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    menu: I('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    volta: I('<path d="m15 18-6-6 6-6"/>'),
    sacola: I('<path d="M6 7h12l1 13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>'),
    fechar: I('<path d="M18 6 6 18M6 6l12 12"/>'),
    lapis: I('<path d="M21.17 6.81a1 1 0 0 0-3.98-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>'),
    olho: I('<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>'),
    olhoX: I('<path d="M10.73 5.08a10.74 10.74 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/>'),
    cima: I('<path d="m18 15-6-6-6 6"/>'), baixo: I('<path d="m6 9 6 6 6-6"/>'),
    insta: I('<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'),
    busca: I('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.5c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8.4z"/></svg>'
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

  var X = null;          // contexto vindo do app.js
  var root = null, estado = { cat: '', q: '' }, contagem = null, contagemDe = '', ban = { i: 0, n: 1, t: null };

  function desconto(p) { if (!X.temOferta(p)) return 0; var d = Math.round((1 - X.preco(p) / Number(p.originalPrice)) * 100); return d > 0 && d <= 85 ? d : 0; }
  function provas(p) { return (contagem && contagem[p.id]) || 0; }
  function maisProvados() {
    var l = X.catalog.filter(function (p) { return p.img && !ehLente(p); });
    if (contagem) l = l.filter(provas).sort(function (a, b) { return provas(b) - provas(a); });
    return l.slice(0, 10);
  }
  function novidades() { return X.catalog.filter(function (p) { return p.img && !ehLente(p); }).slice().sort(function (a, b) { return (a.createdAt < b.createdAt) ? 1 : -1; }).slice(0, 10); }
  function promo() { return X.catalog.filter(function (p) { return p.img && desconto(p) && !ehLente(p); }).sort(function (a, b) { return desconto(b) - desconto(a); }).slice(0, 10); }
  // 28/11/2026 (Lucas): lente (categoria "Lentes…" ou produto que começa com "Lente") não entra no meio das armações:
  // no início fica numa seção própria "Lentes", sem botão Provar. Na categoria Lentes ou na busca aparece normal.
  function ehLente(p) {
    if ((p.cats || [p.cat]).some(function (c) { return /^lentes?\b/.test(norm(c)); })) return true;
    var n = norm(p.name); return /^lentes?\b/.test(n) && !/oculos|armac/.test(n);
  }
  function inicio() { return !estado.cat && !norm(estado.q); }
  // 28/11/2026 (Lucas, Óticas Original): loja com bloco fixo "Óculos de Sol" ganha a seção Óculos de Sol no início
  // (antes de Lentes) e os blocos Óculos de Sol / Lentes / Armações filtram pelo tipo, mesmo com outro nome de categoria.
  function ehSol(p) { return (p.cats || [p.cat]).some(function (c) { return /^(oculos (de )?sol|oculos solar(es)?|solar(es)?|sol)$/.test(norm(c)); }); }
  function catSol(c) { return /^(oculos (de )?sol|oculos solar(es)?|solar(es)?|sol)$/.test(norm(c)); }
  function catLente(c) { return /^lentes?\b/.test(norm(c)); }
  function catArm(c) { return /^armac(ao|oes)$/.test(norm(c)); }
  function temSolFixa() { return catsFixas().some(function (c) { return catSol(typeof c.cat === 'string' ? c.cat : c.nome); }); }
  function solares() { return X.catalog.filter(function (p) { return ehSol(p) && !ehLente(p); }); }
  function lentes() { return X.catalog.filter(ehLente); }
  function lista() {
    var q = norm(estado.q);
    return X.catalog.filter(function (p) {
      if (!estado.cat && !q && (ehLente(p) || (temSolFixa() && ehSol(p)))) return false;
      if (estado.cat === '__promo') { if (!desconto(p)) return false; }
      else if (estado.cat === '__novos') { if (novidades().indexOf(p) < 0) return false; }
      else if (estado.cat === '__alta') { if (maisProvados().indexOf(p) < 0) return false; }
      else if (estado.cat.indexOf('__sec:') === 0) { if (!X.secaoDe || X.secaoDe(p) !== estado.cat.slice(6)) return false; }
      else if (estado.cat && !X.temCat(p, estado.cat) &&
        !(catSol(estado.cat) && ehSol(p)) && !(catLente(estado.cat) && ehLente(p)) &&
        !(catArm(estado.cat) && !ehSol(p) && !ehLente(p) && !X.catalog.some(function (x) { return X.temCat(x, estado.cat); }))) return false;
      return !q || norm(p.name).indexOf(q) >= 0 || (p.cats || []).some(function (c) { return norm(c).indexOf(q) >= 0; });
    });
  }
  // textos trocados por loja: tema.textos = { busca, todas }
  function texto(k, padrao) { var t = X && X.tema && X.tema.textos; return t && typeof t[k] === 'string' && t[k].trim() ? t[k].trim() : padrao; }
  function titulo() { if (estado.q && !estado.cat) return 'Busca: “' + estado.q + '”'; if (estado.cat.indexOf('__sec:') === 0) return estado.cat.slice(6); return { '': texto('todas', 'Todas'), __promo: 'Promoções', __novos: 'Novidades', __alta: 'Em alta' }[estado.cat] || estado.cat; }

  var SELO = 'selo-provador.png?v=1';
  // 28/10 (Lucas): foto pesada demorava a carregar — usa a versão redimensionada do Supabase (≈ 4x menor)
  function MINI(u, w) {
    u = String(u || ''); if (u.indexOf('/storage/v1/object/public/') < 0) return u;
    return u.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/') + (u.indexOf('?') < 0 ? '?' : '&') + 'width=' + w + '&quality=72';
  }
  var SELO_MINI = '<span class="va-selo"><img src="' + SELO + '" alt="Provador virtual" loading="lazy"></span>';
  // 23/11/2026 (Lucas): foto inteira é escolha de cada produto (cadastro); sem escolha, segue o tema da loja
  function FI(p) { return X && typeof X.fotoInteira === 'function' ? X.fotoInteira(p) : !!(X && X.tema && X.tema.fotoInteira); }
  function card(p, i) {
    var d = desconto(p), n = provas(p), cp = _VEND() && X.comprar && !ehLente(p) && !X.ehKit(p) && Number(X.preco(p)) > 0;
    return '<button class="va-card" data-p="' + esc(p.id) + '"><div class="ft' + (FI(p) ? ' inteira' : '') + '"><img loading="lazy" decoding="async" src="' + esc(MINI(p.img, 480)) + '" alt="">' +
      (i != null ? '<span class="pos">#' + (i + 1) + '</span>' : '') + (d ? '<span class="off">-' + d + '%</span>' : '') +
      (n >= 3 && !_SEM_PROV ? '<span class="fire">' + IC.trend + ' ' + n + ' provaram</span>' : '') + '</div>' +
      '<div class="in"><div class="nm">' + esc(p.name) + '</div><div class="pr">' + X.brl(X.preco(p)) + (d ? '<span class="de">' + X.brl(p.originalPrice) + '</span>' : '') + '</div>' +
      // 15/12/2026 (Lucas, Centro Visual): loja que vende online também compra direto do cartão (Comprar em cima, Provar contornado)
      (cp ? '<span class="bt" data-comprar="' + esc(p.id) + '">Comprar</span>' : '') +
      (ehLente(p) ? '<span class="bt">Ver lente</span>' : _SEM_PROV ? '<span class="bt' + (cp ? ' sec' : '') + '">Ver peça</span>' : '<span class="bt' + (cp ? ' sec' : '') + '" data-provar="' + esc(p.id) + '">' + IC.spark + ' ' + (X.ehKit(p) ? 'Ver o kit' : 'Provar') + '</span>') + '</div></button>';
  }

  function slides() {
    if (ED.on && ED.sl) return ED.sl.length ? ED.sl : slidesPadrao();
    var t = (X.tema && Array.isArray(X.tema.slides) && X.tema.slides.length) ? X.tema.slides : null;
    return t || slidesPadrao();
  }
  function slidesPadrao() {
    var l = [{ tipo: 'texto', titulo: 'Prove antes de comprar', sub: _tx('Veja a armação no seu rosto em segundos'), auto: 'mais' },
             { tipo: 'texto', titulo: 'Novidades na loja', sub: X.catalog.length + _tx(' armações para provar'), auto: 'novos', fundo: 'linear-gradient(120deg,#111,var(--brand-dark))' }];
    var pr = promo(); if (pr.length) l.push({ tipo: 'texto', titulo: 'Até ' + desconto(pr[0]) + '% off', sub: 'Aproveite as promoções', auto: 'promo', fundo: 'linear-gradient(120deg,#b91c1c,#ef4444)' });
    return l;
  }
  function slideHTML(x) {
    if (x.tipo === 'img') return x.img ? '<div class="va-slide img"><img src="' + esc(x.img) + '" alt=""></div>' : '';
    var fotos = (x.auto === 'novos' ? novidades() : x.auto === 'promo' ? promo() : maisProvados()).slice(0, 2);
    var lado = x.img ? '<div class="fs"><img src="' + esc(x.img) + '" alt="" style="width:72px;height:72px"></div>' : '<div class="fs">' + fotos.map(function (p) { return '<img src="' + esc(MINI(p.img, 300)) + '" alt="">'; }).join('') + '</div>';
    return '<div class="va-slide"' + (x.fundo ? ' style="background:' + esc(x.fundo) + '"' : '') + '><div class="t"><b>' + esc(x.titulo) + '</b><small>' + esc(x.sub) + '</small></div>' + lado + '</div>';
  }
  // Banner = faixa com rolagem lateral nativa e "encaixe" (scroll-snap): no celular o dedo desliza como
  // em qualquer carrossel, sem depender de evento de toque (o arrasto por pointer falhava no iPhone).
  function pintaPts() {
    var pts = root.querySelector('.va-pts'); if (!pts) return;
    pts.innerHTML = Array.apply(null, { length: ban.n }).map(function (_, j) { return '<i class="' + (j === ban.i ? 'on' : '') + '"></i>'; }).join('');
  }
  function vaiBanner(i, instantaneo) {
    var tri = root.querySelector('.va-trilho'); if (!tri) return;
    ban.i = (i + ban.n) % ban.n;
    tri.scrollTo({ left: ban.i * tri.clientWidth, behavior: instantaneo ? 'auto' : 'smooth' });
    pintaPts();
  }
  function autoBanner() { clearInterval(ban.t); if (ban.n > 1 && !ED.on) ban.t = setInterval(function () { vaiBanner(ban.i + 1); }, 4500); }
  function arrastaBanner() {
    var b = root.querySelector('.va-banner'), tri = b && b.querySelector('.va-trilho'); if (!b) return;
    var fim = null;
    // dedo ou rolagem: atualiza a bolinha e pausa a troca automática enquanto a pessoa mexe
    tri.addEventListener('scroll', function () {
      var i = Math.round(tri.scrollLeft / Math.max(1, tri.clientWidth));
      if (i !== ban.i && i >= 0 && i < ban.n) { ban.i = i; pintaPts(); }
      clearTimeout(fim); fim = setTimeout(autoBanner, 600);
    }, { passive: true });
    tri.addEventListener('touchstart', function () { clearInterval(ban.t); }, { passive: true });
    window.addEventListener('resize', function () { vaiBanner(ban.i, true); });
    // mouse (computador): arrasta e solta encaixando no slide mais perto
    var x0 = 0, s0 = 0, ativo = false, moveu = false;
    tri.addEventListener('mousedown', function (e) { if (e.button !== 0) return; ativo = true; moveu = false; x0 = e.clientX; s0 = tri.scrollLeft; clearInterval(ban.t); e.preventDefault(); });
    window.addEventListener('mousemove', function (e) {
      if (!ativo) return; var dx = e.clientX - x0;
      if (!moveu && Math.abs(dx) > 5) { moveu = true; tri.classList.add('arrastando'); }
      if (moveu) tri.scrollLeft = s0 - dx;
    });
    window.addEventListener('mouseup', function (e) {
      if (!ativo) return; ativo = false; tri.classList.remove('arrastando');
      if (moveu) { var dx = e.clientX - x0, w = tri.clientWidth; vaiBanner(Math.abs(dx) > Math.min(60, w * 0.15) ? ban.i + (dx < 0 ? 1 : -1) : ban.i); }
      autoBanner();
    });
    b.querySelector('.va-pts').addEventListener('click', function (e) { var i = [].indexOf.call(this.children, e.target); if (i >= 0) { vaiBanner(i); autoBanner(); } });
  }
  // tema.bannerProporcao = '2/1' (banner mais alto, texto legível no celular). Padrão 3/1.
  function propBanner() { var v = ED.on && ED.prop != null ? ED.prop : X && X.tema && X.tema.bannerProporcao; return typeof v === 'string' && /^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(v) ? v : ''; }
  function multiUni() { return X && Array.isArray(X.unidades) && X.unidades.length > 1; }
  function monta() {
    var L = X.loja, wa = L.whatsapp && !multiUni() ? 'https://wa.me/' + String(L.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent((X.tema && X.tema.msgWhats) || ('Olá! Vim pelo catálogo da ' + L.nome + '.')) : '';
    // 28/10 (Lucas): Instagram da loja no rodapé, antes do WhatsApp (tema.instagram)
    var ig = X.tema && typeof X.tema.instagram === 'string' && /^https:\/\/(www\.)?instagram\.com\//.test(X.tema.instagram) ? X.tema.instagram : '';
    var sl = slides().map(slideHTML).filter(Boolean); ban.n = Math.max(sl.length, 1);
    var topo = maisProvados()[0] || X.catalog[0];
    root.innerHTML =
      '<div class="va-blocos">' +
      // 27/10 (Lucas): topo = menu (esquerda) · logo (meio) · sacola com as provas do cliente (direita)
      '<div class="va-head" data-bl="perfil">' +
        '<button type="button" class="va-ico" data-acao="menu" aria-label="Abrir menu">' + IC.menu + '</button>' +
        // 30/11/2026 (Lucas): engrenagem ao lado do menu leva direto à área do lojista (só aparece logado)
        '<button type="button" class="va-ico va-gear" data-acao="admin" aria-label="Área do lojista" title="Área do lojista">' + IC.gear + '</button>' +
        '<div class="va-marca" data-acao="ed-logo">' + (L.logo
          ? '<img class="va-logo" src="' + esc(X.tema && typeof X.tema.soLogo === 'string' ? X.tema.soLogo : L.logo) + '" alt="' + esc(L.nome) + '">'
          : (L.logo ? '<span class="va-av"><img src="' + esc(L.logo) + '" alt=""></span>' : '') + '<h1>' + esc(L.nome) + '</h1>') + '</div>' +
        '<button type="button" class="va-ico va-sacola" data-acao="provas" aria-label="Minhas provas">' + IC.sacola + '<b class="va-qtd" hidden></b></button>' +
      '</div>' +
      (sl.length ? '<div class="va-banner" data-bl="banner"' + (propBanner() ? ' style="aspect-ratio:' + propBanner() + '"' : '') + '><div class="va-trilho">' + sl.join('') + '</div><div class="va-pts"></div></div>' : '') +
      '<div class="va-stories" data-bl="categorias"></div>' +
      _tx('<div class="va-busca" data-bl="busca"><input type="search" placeholder="' + esc(texto('busca', 'Buscar armação')) + '" aria-label="Buscar armação" autocomplete="off"><div class="va-chips"></div></div>') +
      '<div class="va-top" data-bl="top"><h2><span>' + IC.trend + ' Top 10 mais provados</span><small>últimos 30 dias</small></h2><div class="va-rank"></div></div>' +
      '<div class="va-sec" data-bl="grade"><h2><span class="va-tit">Todas</span><small class="va-n"></small></h2><div class="va-grade"></div>' +
      '<div class="va-sol" hidden><h2 style="margin-top:22px"><span>Óculos de Sol</span><small class="va-sn"></small></h2><div class="va-grade3"></div></div>' +
      '<div class="va-lentes" hidden><h2 style="margin-top:22px"><span>Lentes</span><small class="va-ln"></small></h2><div class="va-grade2"></div></div>' +
      '<div class="va-secoes" hidden></div></div>' +
      '</div>' +
      '<nav class="va-tab' + (ig ? ' c4' : '') + '"><a class="on" data-acao="inicio">' + IC.home + 'Início</a><a data-acao="busca">' + IC.busca + 'Buscar</a>' +
        (ig ? '<a class="ig" href="' + esc(ig) + '" target="_blank" rel="noopener"><i>' + IC.insta + '</i>Instagram</a>' : '') +
        (wa ? '<a class="wa" href="' + esc(wa) + '" target="_blank" rel="noopener"><i>' + IC.wa + '</i>WhatsApp</a>' : '<a data-acao="inicio"></a>') + '</nav>' +
      (ig ? '<a class="va-ig" href="' + esc(ig) + '" target="_blank" rel="noopener" aria-label="Instagram">' + IC.insta + '</a>' : '') +
      (wa ? '<a class="va-zap" href="' + esc(wa) + '" target="_blank" rel="noopener">' + IC.wa + ' Fale com a loja</a>' : '') +
      '<button type="button" class="va-ed-btn" data-acao="editar">' + IC.lapis + ' Personalizar</button>';
    root.classList.toggle('cat-blocos', catsFixas().length > 0);
    root.classList.toggle('fonte-grande', !!(X.tema && X.tema.fonteGrande));
    root.querySelector('.va-busca input').value = estado.q;
    root.querySelector('.va-busca input').addEventListener('input', function () { estado.q = this.value; pintaGrade(); });
    root.addEventListener('click', clique);
    vaiBanner(0, true); autoBanner(); arrastaBanner();
    pintaStories(); pintaRank(); pintaGrade(); ligaArrastar();
    aplicaBlocos(); if (ED.on) ferramentas(); pintaQtd();
  }
  // Foto da bolinha: ícone escolhido pra loja (tema.catImgs) ou, sem ele, a armação DAQUELA categoria
  // mais provada nos últimos 30 dias (sem provas, a primeira da vitrine).
  function capaCategoria(c) {
    var m = Object.assign({}, (X.tema && X.tema.catImgs) || {}, ED.catImgs || {});
    var k = Object.keys(m).find(function (x) { return norm(x) === norm(c); });
    if (k) return m[k];
    var l = X.catalog.filter(function (p) { return p.img && X.temCat(p, c); });
    if (!l.length) return '';
    return l.slice().sort(function (a, b) { return provas(b) - provas(a); })[0].img;
  }
  // "Todas" sem foto escolhida = mosaico de 4 armações de categorias diferentes (não repete a capa de Novidades)
  function mosaicoTodas() {
    var vistos = {}, out = [], capas = {}, nv = novidades()[0];
    if (nv) capas[nv.img] = 1;
    X.catalog.forEach(function (p) { if (out.length < 4 && p.img && !capas[p.img] && !vistos[p.cat || p.id]) { vistos[p.cat || p.id] = 1; out.push(p.img); } });
    X.catalog.forEach(function (p) { if (out.length < 4 && p.img && out.indexOf(p.img) < 0 && !capas[p.img]) out.push(p.img); });
    while (out.length < 4 && out.length) out.push(out[out.length % out.length]);
    return out;
  }
  // tema.catsFixas = [{ nome, cat, icone }]: sempre aparecem (mesmo sem produto), na ordem dada; cat '__promo' = promoções
  function catsFixas() {
    var l = X && X.tema && Array.isArray(X.tema.catsFixas) ? X.tema.catsFixas : [];
    return l.filter(function (c) { return c && typeof c.nome === 'string' && c.nome.trim(); });
  }
  function pintaStories() {
    var fx = catsFixas();
    if (fx.length) {
      root.querySelector('.va-stories').innerHTML = fx.map(function (c) {
        var cat = typeof c.cat === 'string' ? c.cat : c.nome;
        var ic = typeof c.icone === 'string' && c.icone ? '<img src="' + esc(c.icone) + '" alt="">' : '';
        return '<button type="button" class="' + (estado.cat === cat ? 'on' : '') + '" data-cat="' + esc(cat) + '"><i class="r">' + ic + '</i><span>' + esc(c.nome) + '</span></button>';
      }).join('');
      return;
    }
    var a = maisProvados(), n = novidades(), pr = promo();
    // 28/10 (Lucas): todo catálogo tem "Todas" como 1ª categoria (mostra todas as armações)
    var mT = (X.tema && X.tema.catImgs) || {}, capaTodas = (ED.catImgs && ED.catImgs['']) || mT[''] || mT['Todas'] || (X.catalog.length ? '__mosaico' : '');
    var itens = [['', 'Todas', capaTodas], ['__alta', 'Em alta', a[0] && a[0].img], ['__novos', 'Novidades', n[0] && n[0].img], ['__promo', 'Promoções', pr[0] && pr[0].img]]
      .concat(X.cats.map(function (c) { return [c, c, capaCategoria(c)]; })).filter(function (s) { return s[2]; });
    root.querySelector('.va-stories').innerHTML = itens.map(function (s) {
      var dentro = '<img loading="lazy" decoding="async" src="' + esc(MINI(s[2], 160)) + '" alt="">';
      if (s[0] === '' && s[2] === '__mosaico') dentro = '<span class="mosaico">' + mosaicoTodas().map(function (u) { return '<img loading="lazy" decoding="async" src="' + esc(MINI(u, 80)) + '" alt="">'; }).join('') + '</span>';
      return '<button type="button" class="' + (estado.cat === s[0] ? 'on' : '') + (s[0].indexOf('__') ? ' ed-foto' : '') + '" data-cat="' + esc(s[0]) + '"><i class="r">' + dentro + '</i><span>' + esc(s[1]) + '</span></button>';
    }).join('');
  }
  function pintaRank() {
    var l = maisProvados(), box = root.querySelector('.va-top');
    box.hidden = l.length < 3;
    box.querySelector('.va-rank').innerHTML = l.map(card).join('');
    bordas(box.querySelector('.va-rank'));
  }
  function pintaGrade() {
    var l = lista();
    var sz = inicio() && temSolFixa() ? solares() : [], bs = root.querySelector('.va-sol');
    if (bs) { bs.hidden = !sz.length; bs.querySelector('.va-grade3').innerHTML = sz.map(function (p) { return card(p); }).join(''); bs.querySelector('.va-sn').textContent = sz.length + (sz.length === 1 ? ' item' : ' itens'); }
    var lz = inicio() ? lentes() : [], bl = root.querySelector('.va-lentes');
    if (bl) { bl.hidden = !lz.length; bl.querySelector('.va-grade2').innerHTML = lz.map(function (p) { return card(p); }).join(''); bl.querySelector('.va-ln').textContent = lz.length + (lz.length === 1 ? ' item' : ' itens'); }
    root.querySelector('.va-grade').innerHTML = l.length ? l.map(function (p) { return card(p); }).join('') : _tx('<p class="va-vazio">Nenhuma armação encontrada.</p>');
    pintaSecoes(l);
    root.querySelector('.va-n').textContent = l.length + (l.length === 1 ? ' item' : ' itens');
    root.querySelector('.va-tit').textContent = titulo();
    root.querySelector('.va-chips').innerHTML = [''].concat(X.cats).map(function (c) {
      return '<button type="button" class="' + (c === estado.cat ? 'on' : '') + '" data-cat="' + esc(c) + '">' + esc(c || 'Todas') + '</button>';
    }).join('');
    [].forEach.call(root.querySelectorAll('.va-stories button'), function (b) { b.classList.toggle('on', b.getAttribute('data-cat') === estado.cat); });
    bordas(root.querySelector('.va-chips'));
  }
  // 03/12/2026 (Lucas, Beulá): loja de roupa/calçado — no início, em vez de tudo misturado em "Todas",
  // uma seção por tipo de peça (Tênis e calçados, Calças, Camisetas...). Cada seção mostra até 6
  // e "Ver todos" filtra só aquele tipo. Busca e categoria continuam com a grade única de sempre.
  var SEC_MAX = 6;
  function pintaSecoes(l) {
    var box = root.querySelector('.va-secoes'); if (!box) return;
    var grade = root.querySelector('.va-grade'), h2 = grade.previousElementSibling;
    var grupos = {}, nomes = [];
    if (X.secaoDe && inicio()) l.forEach(function (p) { var s = X.secaoDe(p); if (!grupos[s]) { grupos[s] = []; nomes.push(s); } grupos[s].push(p); });
    var ordem = (X.ordemSecoes || []).filter(function (s) { return grupos[s]; }).concat(nomes.filter(function (s) { return (X.ordemSecoes || []).indexOf(s) < 0; }));
    var liga = ordem.length >= 2;
    box.hidden = !liga; grade.hidden = liga; if (h2) h2.hidden = liga;
    if (!liga) { box.innerHTML = ''; return; }
    box.innerHTML = ordem.map(function (s, i) {
      var g = grupos[s];
      return '<h2' + (i ? ' style="margin-top:22px"' : '') + '><span>' + esc(s) + '</span>' +
        (g.length > SEC_MAX ? '<small><button type="button" class="va-vertodos" data-cat="__sec:' + esc(s) + '">Ver todos (' + g.length + ')</button></small>' : '<small>' + g.length + (g.length === 1 ? ' item' : ' itens') + '</small>') +
        '</h2><div class="va-grade">' + g.slice(0, SEC_MAX).map(function (p) { return card(p); }).join('') + '</div>';
    }).join('');
  }
  // ─────────── Personalizar (só o dono da loja) ───────────
  // 27/10/2026 (Lucas): seção nunca é apagada — só escondida (olho) e reordenada (setas).
  // Fica salvo na loja em tema.blocos = { ordem: [...], ocultos: [...] }.
  var BLOCOS = [['perfil', 'Perfil da loja'], ['banner', 'Banner'], ['busca', 'Busca'], ['categorias', 'Categorias'], ['top', 'Top 10 mais provados'], ['grade', _tx('Todas as armações')]];
  var ED = { on: false, cfg: null, catImgs: {} };
  function cfgBlocos() {
    if (ED.cfg) return ED.cfg;
    var b = (X.tema && X.tema.blocos) || {};
    var ordem = (b.ordem || []).filter(function (id) { return BLOCOS.some(function (x) { return x[0] === id; }); });
    BLOCOS.forEach(function (x) { if (ordem.indexOf(x[0]) < 0) ordem.push(x[0]); });
    // 31/10/2026 (Lucas): padrão = banner, busca, categorias, todas (Top 10 escondido até o lojista ligar).
    return { ordem: ordem, ocultos: (b.ocultos || ['top']).slice() };
  }
  function aplicaBlocos() {
    var box = root && root.querySelector('.va-blocos'); if (!box) return;
    var c = cfgBlocos();
    c.ordem.forEach(function (id) { var s = box.querySelector(':scope > [data-bl="' + id + '"]'); if (s) box.appendChild(s); });
    [].forEach.call(box.querySelectorAll(':scope > [data-bl]'), function (s) { s.classList.toggle('va-oculto', c.ocultos.indexOf(s.getAttribute('data-bl')) >= 0); });
  }
  // ─────────── Personalizar v2 (30/11/2026, Lucas): editor de tema no padrão Shopify ───────────
  // Painel fixo (lateral no computador, gaveta embaixo no celular) com as seções da página. Clicar numa
  // seção destaca ela na prévia e abre as opções dela (Perfil = logo, Banner = banners, Categorias = fotos).
  var PN_IC = {
    perfil: '<path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/><circle cx="12" cy="8" r="4"/>',
    banner: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    categorias: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><circle cx="12" cy="12" r="3"/>',
    top: '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    grade: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
  };
  var PN_OPC = { perfil: 1, banner: 1, categorias: 1 };
  function svgPn(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function nomeBloco(id) { return (BLOCOS.find(function (x) { return x[0] === id; }) || [id, id])[1]; }
  function ferramentas() {
    var box = root.querySelector('.va-blocos'); if (!box) return;
    [].forEach.call(box.querySelectorAll('.va-edt'), function (e) { e.remove(); });
    [].forEach.call(box.querySelectorAll(':scope > [data-bl]'), function (s) { s.classList.toggle('va-ed-sel', s.getAttribute('data-bl') === ED.sel); });
    pintaPainel();
  }
  // 30/11/2026 (Lucas): "clicar no item e abrir embaixo para editar o item". Sem lista de seções:
  // o lojista toca na parte da loja e sobe uma gaveta só dela (opções + mover/esconder + Pronto).
  var PN_DICA = { busca: 'A barra de busca da loja.', top: 'Os 10 produtos mais provados dos últimos 30 dias.', grade: 'A lista com todos os seus produtos.' };
  function pintaPainel() {
    var p = document.getElementById('va-ed-painel'); if (!p || !ED.on) return;
    var id = ED.sel;
    p.classList.toggle('on', !!id); document.body.classList.toggle('va-ed-aberto', !!id);
    if (!id) { p.innerHTML = ''; return; }
    var c = cfgBlocos(), k = c.ordem.indexOf(id), oc = c.ocultos.indexOf(id) >= 0, h = '';
    if (id === 'perfil') {
      var atual = ED.logo != null ? ED.logo : X.escalaLogo();
      h = '<p class="pn-rot">Tamanho do logo</p><div class="pn-seg">' + TAM_LOGO.map(function (x) {
        var sel = Math.abs(atual - x[1]) < 0.13 || (x[1] === 0.75 && atual < 0.85) || (x[1] === 1.5 && atual > 1.25);
        return '<button type="button" class="' + (sel ? 'on' : '') + '" data-acao="ed-logo-tam" data-v="' + x[1] + '">' + x[0] + '</button>';
      }).join('') + '</div><p class="pn-ajuda" style="margin-top:10px">Para trocar a imagem do logo ou as cores, use a Área do lojista → Aparência.</p>';
    } else if (id === 'banner') {
      h = '<div class="va-bned">' + edBannerHTML() + '</div>';
    } else if (id === 'categorias') {
      var cats = [''].concat(X.cats || []);
      h = '<p class="pn-ajuda" style="margin-bottom:10px">Toque em "Trocar foto" para mudar a foto da bolinha.</p><div class="pn-cats">' +
        cats.map(function (ct) {
          var im = ct ? capaCategoria(ct) : ((ED.catImgs && ED.catImgs['']) || (X.tema && X.tema.catImgs && (X.tema.catImgs[''] || X.tema.catImgs['Todas'])) || '');
          var url = im && im !== '__mosaico' ? (/^data:/.test(im) ? im : MINI(im, 120)) : '';
          return '<div class="pn-cat"><span class="th">' + (url ? '<img src="' + esc(url) + '" alt="">' : '') + '</span><span class="nm">' + esc(ct || texto('todas', 'Todas')) + '</span>' +
            '<button type="button" data-acao="ed-cat-foto" data-c="' + esc(ct) + '">Trocar foto</button></div>';
        }).join('') + '</div>';
    } else {
      h = '<p class="pn-ajuda">' + esc(PN_DICA[id] || '') + '</p>';
    }
    p.innerHTML = '<div class="pn-cab2"><span class="pn-ic">' + svgPn(PN_IC[id] || PN_IC.grade) + '</span><b>' + esc(nomeBloco(id)) + (oc ? ' <small>· escondido</small>' : '') + '</b>' +
      '<button type="button" class="pn-pronto" data-acao="ed-volta">Pronto</button></div>' +
      '<div class="pn-in">' + h + '</div>' +
      '<div class="pn-pe">' +
        '<button type="button" data-acao="ed-sobe" data-id="' + id + '"' + (k <= 0 ? ' disabled' : '') + '>' + IC.cima + ' Subir</button>' +
        '<button type="button" data-acao="ed-desce" data-id="' + id + '"' + (k >= c.ordem.length - 1 ? ' disabled' : '') + '>' + IC.baixo + ' Descer</button>' +
        '<button type="button" data-acao="ed-olho" data-id="' + id + '">' + (oc ? IC.olhoX + ' Mostrar' : IC.olho + ' Esconder') + '</button>' +
      '</div>';
  }
  function selBloco(id) {
    ED.sel = id; ED.vista = id; ED.bnForm = null;
    ferramentas();
    var s = root.querySelector('.va-blocos > [data-bl="' + id + '"]');
    if (s) { var y = s.getBoundingClientRect().top + window.pageYOffset - 70; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
  }

  // ─────────── Banners no Personalizar (30/11/2026, Lucas) ───────────
  // O lojista troca os banners ali mesmo, vendo o banner de verdade em cima. Vale ao tocar em Salvar.
  var BN_AUTO = { mais: 'Mais provados', novos: 'Novidades', promo: 'Em promoção' };
  function bnIni() {
    if (ED.sl) return;
    var t = (X.tema && Array.isArray(X.tema.slides) && X.tema.slides.length) ? X.tema.slides : slidesPadrao();
    ED.sl = t.map(function (x) { var y = Object.assign({}, x); if (y.tipo !== 'img' && /(armações|peças) para provar$/.test(y.sub || '')) y.sub = _tx('Armações novas para provar'); return y; });
    ED.prop = (X.tema && X.tema.bannerProporcao) || '';
  }
  function edBannerHTML() {
    bnIni();
    var f = ED.bnForm;
    var lista = ED.sl.map(function (x, i) {
      var mini = x.tipo === 'img'
        ? '<span class="mini" style="aspect-ratio:' + (ED.prop || '3/1') + '"><img src="' + esc(x.img) + '" alt="">' + (x._env ? '<i>Enviando…</i>' : '') + '</span>'
        : '<span class="mini txt" style="aspect-ratio:' + (ED.prop || '3/1') + ';background:' + esc(x.fundo || 'linear-gradient(120deg,var(--brand-dark),var(--brand))') + '"><b>' + esc(x.titulo || '') + '</b></span>';
      return '<div class="it' + (ED.bnSel === i ? ' sel' : '') + '">' + mini + '<div class="bts">' +
        '<button type="button" data-acao="ed-bn-mov" data-i="' + i + '" data-d="-1" title="Mover para a esquerda"' + (i === 0 ? ' disabled' : '') + '>‹</button>' +
        '<button type="button" data-acao="ed-bn-mov" data-i="' + i + '" data-d="1" title="Mover para a direita"' + (i === ED.sl.length - 1 ? ' disabled' : '') + '>›</button>' +
        '<button type="button" data-acao="ed-bn-troca" data-i="' + i + '">' + (x.tipo === 'img' ? 'Trocar' : 'Editar') + '</button>' +
        '<button type="button" class="rm' + (ED.bnRm === i ? ' conf' : '') + '" data-acao="ed-bn-rm" data-i="' + i + '" title="Remover">' + (ED.bnRm === i ? 'Remover?' : '✕') + '</button>' +
        '</div></div>';
    }).join('');
    var form = f ? '<div class="frm"><b class="ft">' + (f.i >= 0 ? 'Editar banner de texto' : 'Novo banner de texto') + '</b>' +
      '<label>Título<input type="text" data-bn="titulo" maxlength="40" value="' + esc(f.titulo) + '" placeholder="' + _tx('Ex.: Semana do óculos de sol') + '"></label>' +
      '<label>Frase de baixo<input type="text" data-bn="sub" maxlength="70" value="' + esc(f.sub) + '" placeholder="Ex.: Até 30% off em toda a loja"></label>' +
      '<div class="dupla"><label>Cor do fundo<span class="cor"><input type="color" data-bn="fundo" value="' + esc(f.fundo) + '"></span></label>' +
      '<label>Fotos ao lado<select data-bn="auto">' + Object.keys(BN_AUTO).map(function (k) { return '<option value="' + k + '"' + (f.auto === k ? ' selected' : '') + '>' + BN_AUTO[k] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="ok2"><button type="button" data-acao="ed-bn-form-x">Cancelar</button><button type="button" class="pri" data-acao="ed-bn-form-ok">Usar este banner</button></div></div>' : '';
    return '<div class="cab"><b>Seus banners</b><span>' + ED.sl.length + ' de 8</span></div>' +
      '<div class="lista">' + lista + '</div>' +
      '<div class="add"><button type="button" data-acao="ed-bn-img"' + (ED.sl.length >= 8 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-8 8"/></svg> Adicionar imagem</button><button type="button" data-acao="ed-bn-txt"' + (ED.sl.length >= 8 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg> Adicionar texto</button>' + '</div>' +
      form + '<p class="dica">Imagem ideal: ' + (ED.prop === '2/1' ? '1800 × 900' : '1800 × 600') + ' px. Deixe o texto no centro da arte.</p>';
  }
  function repintaBanner() {
    var b = root.querySelector('.va-banner'), tri = b && b.querySelector('.va-trilho'); if (!tri) return;
    var sl = slides().map(slideHTML).filter(Boolean); ban.n = Math.max(sl.length, 1);
    tri.innerHTML = sl.join(''); b.style.aspectRatio = propBanner() || '';
    ban.i = Math.min(ban.i, ban.n - 1); vaiBanner(ban.i, true);
    var p = document.querySelector('#va-ed-painel .va-bned'); if (p) p.innerHTML = edBannerHTML();
  }
  function bnMexeu() { ED.slMexeu = true; ED.bnRm = -1; repintaBanner(); }
  function bnEscolheImg(idx) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f || !X.subirBanner) return;
      var tmp = { tipo: 'img', img: URL.createObjectURL(f), _env: true };
      if (idx >= 0) ED.sl[idx] = tmp; else ED.sl.push(tmp);
      ED.bnSel = ED.sl.indexOf(tmp); bnMexeu(); vaiBanner(ED.bnSel);
      X.subirBanner(f).then(function (url) {
        var i = ED.sl.indexOf(tmp); if (i >= 0) ED.sl[i] = { tipo: 'img', img: url }; repintaBanner();
      }).catch(function () {
        var i = ED.sl.indexOf(tmp); if (i >= 0) ED.sl.splice(i, 1); repintaBanner(); X.aviso('Não consegui enviar essa imagem. Tente outra.');
      });
    };
    inp.click();
  }
  function bnCliques(a, el) {
    var i = Number(el.getAttribute('data-i'));
    if (a === 'ed-bn-mov') { var j = i + Number(el.getAttribute('data-d')); if (j < 0 || j >= ED.sl.length) return; var m = ED.sl.splice(i, 1)[0]; ED.sl.splice(j, 0, m); ED.bnSel = j; bnMexeu(); vaiBanner(j); }
    else if (a === 'ed-bn-rm') { if (ED.bnRm !== i) { ED.bnRm = i; repintaBanner(); return; } ED.sl.splice(i, 1); ED.bnSel = -1; bnMexeu(); }
    else if (a === 'ed-bn-troca') { var x = ED.sl[i]; ED.bnSel = i; vaiBanner(i); if (x.tipo === 'img') bnEscolheImg(i); else { ED.bnForm = { i: i, titulo: x.titulo || '', sub: x.sub || '', fundo: /^#[0-9a-f]{6}$/i.test(x.fundo || '') ? x.fundo : '#6d3bef', auto: x.auto || 'mais' }; repintaBanner(); } }
    else if (a === 'ed-bn-img') bnEscolheImg(-1);
    else if (a === 'ed-bn-txt') { ED.bnForm = { i: -1, titulo: '', sub: '', fundo: '#6d3bef', auto: 'mais' }; repintaBanner(); var t = document.querySelector('.va-bned [data-bn="titulo"]'); if (t) t.focus(); }
    else if (a === 'ed-bn-prop') { ED.prop = el.getAttribute('data-v') || ''; bnMexeu(); }
    else if (a === 'ed-bn-form-x') { ED.bnForm = null; repintaBanner(); }
    else if (a === 'ed-bn-form-ok') {
      var f = ED.bnForm; if (!f) return;
      if (!f.titulo.trim()) { X.aviso('Escreva o título do banner.'); return; }
      var nv = { tipo: 'texto', titulo: f.titulo.trim(), sub: f.sub.trim(), fundo: f.fundo, auto: f.auto };
      if (f.i >= 0) ED.sl[f.i] = nv; else ED.sl.push(nv);
      ED.bnSel = f.i >= 0 ? f.i : ED.sl.length - 1; ED.bnForm = null; bnMexeu(); vaiBanner(ED.bnSel);
    }
  }
  // digitar no formulário de texto atualiza o banner de cima na hora (sem redesenhar o formulário)
  document.addEventListener('input', function (ev) {
    var el = ev.target; if (!ED.on || !ED.bnForm || !el.closest || !el.closest('.va-bned')) return;
    var k = el.getAttribute('data-bn'); if (!k) return; ED.bnForm[k] = el.value;
    var f = ED.bnForm, prev = { tipo: 'texto', titulo: f.titulo || 'Título do banner', sub: f.sub, fundo: f.fundo, auto: f.auto };
    var tri = root.querySelector('.va-trilho'); if (!tri) return;
    var lista = slides().slice(); var pos = f.i >= 0 ? f.i : lista.length; lista[pos] = prev;
    tri.innerHTML = lista.map(slideHTML).join(''); ban.n = lista.length; vaiBanner(pos, true);
  });
  document.addEventListener('change', function (ev) { var el = ev.target; if (ED.on && ED.bnForm && el.matches && el.matches('.va-bned select')) { ED.bnForm.auto = el.value; el.dispatchEvent(new Event('input', { bubbles: true })); } });
  // 27/10 (Lucas): no Personalizar, tocar no logo escolhe Pequeno / Médio / Grande (vale ao Salvar)
  var TAM_LOGO = [['Pequeno', 0.75], ['Médio', 1], ['Grande', 1.5]];
  function menuLogo() {
    var head = root.querySelector('.va-head'); if (!head) return;
    var m = head.querySelector('.va-logo-tam');
    if (!m) { m = document.createElement('div'); m.className = 'va-logo-tam'; head.appendChild(m); }
    var atual = ED.logo != null ? ED.logo : X.escalaLogo();
    m.innerHTML = '<span>Tamanho do logo</span>' + TAM_LOGO.map(function (x) {
      var sel = Math.abs(atual - x[1]) < 0.13 || (x[1] === 0.75 && atual < 0.85) || (x[1] === 1.5 && atual > 1.25);
      return '<button type="button" class="' + (sel ? 'sel' : '') + '" data-acao="ed-logo-tam" data-v="' + x[1] + '">' + x[0] + '</button>';
    }).join('');
  }
  function ligaEdicao(on) {
    ED.on = on; if (on) { ED.cfg = cfgBlocos(); ED.vista = null; ED.sel = null; }
    document.body.classList.toggle('va-ed', on);
    var bar = document.getElementById('va-ed-bar'), pn = document.getElementById('va-ed-painel');
    if (on && !bar) {
      bar = document.createElement('div'); bar.id = 'va-ed-bar'; bar.className = 'va-ed-bar';
      bar.innerHTML = '<button type="button" class="sair" data-acao="ed-cancelar" title="Sair sem salvar">' + IC.volta + '</button><b>Personalizar</b><span class="esp dica">Toque no que quer mudar</span><button type="button" class="desc" data-acao="ed-cancelar">Descartar</button><button type="button" class="ok" data-acao="ed-salvar">Salvar</button>';
      bar.addEventListener('click', clique); document.body.appendChild(bar);
    } else if (!on && bar) bar.remove();
    if (on && !pn) {
      pn = document.createElement('aside'); pn.id = 'va-ed-painel'; pn.className = 'va-ed-painel'; pn.setAttribute('aria-label', 'Seções do catálogo');
      pn.addEventListener('click', clique); document.body.appendChild(pn);
    } else if (!on && pn) pn.remove();
    if (on) { ferramentas(); window.scrollTo({ top: 0 }); var a = document.getElementById('app'); if (a) a.scrollTop = 0; avisoEdicao(); }
    else { var av = document.getElementById('va-ed-aviso'); if (av) av.remove(); [].forEach.call(root.querySelectorAll('.va-edt,.va-logo-tam,.va-ed-sel'), function (e) { if (e.classList.contains('va-ed-sel')) e.classList.remove('va-ed-sel'); else e.remove(); }); }
    autoBanner();
  }
  // 30/11/2026 (Lucas): ao entrar no Personalizar, um aviso explica que é só tocar no item para editar.
  function avisoEdicao() {
    var av = document.getElementById('va-ed-aviso'); if (av) av.remove();
    av = document.createElement('div'); av.id = 'va-ed-aviso'; av.className = 'va-ed-aviso';
    av.innerHTML = '<div class="cx" role="dialog" aria-modal="true" aria-labelledby="va-ed-aviso-t"><span class="ic"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 15.5a1.5 1.5 0 0 1 2.5-1.6L9 16"/></svg></span>' +
      '<b id="va-ed-aviso-t">Clique em qualquer item para editar</b><p>Toque no banner, no logo, nas categorias ou em qualquer parte da sua loja. As opções daquele item aparecem embaixo. No fim, toque em Salvar.</p>' +
      '<button type="button">Entendi</button></div>';
    av.addEventListener('click', function (e) { if (e.target === av || e.target.closest('button')) av.remove(); });
    document.body.appendChild(av);
    var b = av.querySelector('button'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
  }
  function moveBloco(id, d) {
    var o = ED.cfg.ordem, i = o.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= o.length) return;
    o.splice(i, 1); o.splice(j, 0, id); aplicaBlocos(); ferramentas();
    var s = root.querySelector('.va-blocos > [data-bl="' + id + '"]'); if (s && s.previousElementSibling) s.previousElementSibling.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function olhoBloco(id) {
    var oc = ED.cfg.ocultos, i = oc.indexOf(id);
    if (i >= 0) oc.splice(i, 1); else oc.push(id);
    aplicaBlocos(); ferramentas();
  }
  // 28/10 (Lucas): no Personalizar, tocar na bolinha da categoria troca a foto dela.
  // A foto vai reduzida (240 px) direto no tema.catImgs, junto com o Salvar.
  function escolheFotoCat(cat) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var n = 240, c = document.createElement('canvas'); c.width = c.height = n;
        var lado = Math.min(img.width, img.height), g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
        g.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, n, n);
        URL.revokeObjectURL(url);
        ED.catImgs[cat] = c.toDataURL('image/jpeg', 0.82); pintaStories(); pintaPainel();
      };
      img.onerror = function () { X.aviso('Não consegui abrir essa imagem.'); };
      img.src = url;
    };
    inp.click();
  }
  function salvaEdicao() {
    var cfg = { ordem: ED.cfg.ordem.slice(), ocultos: ED.cfg.ocultos.slice() };
    var b = document.querySelector('#va-ed-bar .ok'); if (b) { b.disabled = true; b.textContent = 'Salvando…'; }
    var extra = ED.logo != null ? { logoEscala: ED.logo } : null;
    if (Object.keys(ED.catImgs).length) extra = Object.assign(extra || {}, { catImgs: Object.assign({}, (X.tema && X.tema.catImgs) || {}, ED.catImgs) });
    if (ED.sl && ED.sl.some(function (x) { return x._env; })) { if (b) { b.disabled = false; b.textContent = 'Salvar'; } X.aviso('Espere a imagem do banner terminar de enviar.'); return; }
    if (ED.slMexeu && ED.sl) extra = Object.assign(extra || {}, { slides: ED.sl.map(function (x) { return x.tipo === 'img' ? { tipo: 'img', img: x.img } : { tipo: 'texto', titulo: x.titulo, sub: x.sub || '', fundo: x.fundo, auto: x.auto || 'mais' }; }), bannerProporcao: ED.prop || '' });
    Promise.resolve(X.salvarBlocos(cfg, extra)).then(function () {
      X.tema = Object.assign({}, X.tema, { blocos: cfg }, extra || {}); ED.cfg = null; ED.logo = null; ED.catImgs = {}; ED.sl = null; ED.prop = null; ED.bnForm = null; ED.slMexeu = false; ligaEdicao(false); monta(); X.aviso('Catálogo salvo ✓');
    }).catch(function () { if (b) { b.disabled = false; b.textContent = 'Salvar'; } X.aviso('Não consegui salvar. Tente de novo.'); });
  }

  // ─────────── Menu lateral e "Minhas provas" ───────────
  function waLink() { var L = X.loja; return L.whatsapp && !multiUni() ? 'https://wa.me/' + String(L.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent((X.tema && X.tema.msgWhats) || ('Olá! Vim pelo catálogo da ' + L.nome + '.')) : ''; }
  function minhas() { try { return (X.minhasProvas && X.minhasProvas()) || []; } catch (e) { return []; } }
  function pintaQtd() {
    var n = minhas().length;
    [].forEach.call(document.querySelectorAll('.va-qtd'), function (b) { b.textContent = n > 9 ? '9+' : String(n); b.hidden = !n; });
  }
  function abreMenu() {
    var m = document.getElementById('va-menu'), L = X.loja, wa = waLink();
    if (!m) { m = document.createElement('div'); m.id = 'va-menu'; m.className = 'va-menu'; document.body.appendChild(m); m.addEventListener('click', cliqueMenu); }
    m.innerHTML = '<div class="fundo" data-m="fechar"></div><div class="caixa" role="dialog" aria-label="Menu">' +
      '<div class="topo">' + (L.logo ? '<img src="' + esc(typeof X.tema.soLogo === 'string' ? X.tema.soLogo : L.logo) + '" alt="">' : '<b>' + esc(L.nome) + '</b>') + '<button type="button" class="va-ico" data-m="fechar" aria-label="Fechar">' + IC.fechar + '</button></div>' +
      '<button type="button" class="it" data-m="inicio">' + IC.home + ' Início</button>' +
      '<button type="button" class="it" data-m="provas">' + IC.sacola + ' Minhas provas <small>' + minhas().length + '</small></button>' +
      '<button type="button" class="it" data-m="busca">' + IC.busca + ' ' + esc(_tx(texto('busca', 'Buscar armação'))) + '</button>' +
      (wa ? '<a class="it" href="' + esc(wa) + '" target="_blank" rel="noopener">' + IC.wa.replace('<svg', '<svg class="i" fill="currentColor"') + ' Falar com a loja</a>' : '') +
      (X.cats.length ? '<div class="sep">Categorias</div>' + X.cats.map(function (c) { return '<button type="button" class="it cat" data-m="cat" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') : '') +
      '<div class="sep">Loja</div><button type="button" class="it cat" data-m="admin">' + IC.gear + ' Área do lojista</button>' +
      '</div>';
    m.classList.add('on'); document.body.style.overflow = 'hidden';
  }
  function fechaMenu() { var m = document.getElementById('va-menu'); if (m) m.classList.remove('on'); document.body.style.overflow = ''; }
  function cliqueMenu(ev) {
    var el = ev.target.closest('[data-m]'); if (!el) return;
    var a = el.getAttribute('data-m');
    if (a === 'fechar') return fechaMenu();
    fechaMenu();
    if (a === 'provas') return abreProvas();
    if (a === 'admin') return X.admin();
    X.irVitrine();
    if (a === 'inicio') { estado.cat = ''; estado.q = ''; var inp = root.querySelector('.va-busca input'); if (inp) inp.value = ''; pintaGrade(); setTimeout(function () { window.scrollTo({ top: 0 }); var ap = document.getElementById('app'); if (ap) ap.scrollTop = 0; }, 30); }
    else if (a === 'busca') { var b = root.querySelector('.va-busca input'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } b.scrollIntoView({ block: 'center' }); } }
    else if (a === 'cat') { estado.cat = el.getAttribute('data-c'); X.mudouCategoria(estado.cat); pintaGrade(); setTimeout(function () { root.querySelector('.va-grade').closest('.va-sec').scrollIntoView({ block: 'start' }); }, 50); }
  }
  function abreProvas() {
    var p = document.getElementById('va-provas');
    if (!p) { p = document.createElement('div'); p.id = 'va-provas'; p.className = 'va-provas'; document.body.appendChild(p); p.addEventListener('click', cliqueProvas); }
    var l = minhas();
    p.innerHTML = '<div class="topo"><button type="button" class="va-ico" data-pv="fechar" aria-label="Voltar">' + IC.volta + '</button><h2>Minhas provas</h2></div>' +
      (l.length ? '<div class="lista">' + l.map(function (x, i) {
        var d = new Date(x.quando);
        return '<div class="va-pv"><button type="button" class="rm" data-pv="remover" data-i="' + i + '" aria-label="Remover esta prova" title="Remover"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button><img src="' + esc(x.img) + '" alt="Prova de ' + esc(x.nome) + '" data-pv="ver" data-i="' + i + '"><div class="in"><span class="nm">' + esc(x.nome) + '</span>' +
          (x.preco ? '<span class="pr">' + X.brl(x.preco) + '</span>' : '') + '<span class="qd">Provado em ' + d.toLocaleDateString('pt-BR') + '</span>' +
          '<button type="button" class="comprar" data-pv="comprar" data-i="' + i + '">Comprar</button></div></div>';
      }).join('') + '</div>'
        : _tx('<div class="vazio"><b>Você ainda não provou nenhuma armação.</b><br>Escolha uma armação e toque em Provar: suas provas ficam guardadas aqui.<br><button type="button" data-pv="fechar">Ver armações</button></div>'));
    p.classList.add('on'); p.scrollTop = 0; document.body.style.overflow = 'hidden';
  }
  function fechaProvas() { var p = document.getElementById('va-provas'); if (p) p.classList.remove('on'); document.body.style.overflow = ''; }
  function cliqueProvas(ev) {
    var el = ev.target.closest('[data-pv]'); if (!el) return;
    var a = el.getAttribute('data-pv'), item = minhas()[Number(el.getAttribute('data-i'))];
    if (a === 'fechar') return fechaProvas();
    if (a === 'comprar' && item) return X.comprarProva(item);
    if (a === 'remover' && item) {   // 25/11/2026: apaga só deste aparelho (a prova nunca sai do celular do cliente)
      if (!window.confirm('Remover esta prova? Ela some só deste celular.')) return;
      if (X.removerProva) X.removerProva(item.id);
      pintaQtd(); return abreProvas();
    }
    if (a === 'ver' && item) { fechaProvas(); X.verProdutoProva(item); }
  }
  document.addEventListener('pl-minhas-provas', function () { pintaQtd(); });

  function produto(id) { return X.catalog.find(function (p) { return String(p.id) === String(id); }); }
  function clique(ev) {
    var el = ev.target.closest('[data-provar],[data-comprar],[data-p],[data-cat],[data-acao]'); if (ED.on && root.contains(ev.target) && !(el && /^ed-/.test(el.getAttribute('data-acao') || '')) && !(el && el.hasAttribute('data-cat'))) {
      var sb = ev.target.closest('.va-blocos > [data-bl]'); ev.preventDefault();
      if (sb) selBloco(sb.getAttribute('data-bl'), true); return;
    }
    if (!el || !(root.contains(el) || el.closest('#va-ed-bar') || el.closest('#va-ed-painel'))) return;
    if (ED.on && el.hasAttribute('data-cat') && el.getAttribute('data-cat').indexOf('__')) { ev.preventDefault(); selBloco('categorias', true); escolheFotoCat(el.getAttribute('data-cat')); return; }
    if (ED.on && !/^(ed-|editar)/.test(el.getAttribute('data-acao') || '')) { ev.preventDefault(); return; }
    if (el.hasAttribute('data-provar')) { ev.preventDefault(); ev.stopPropagation(); var pp = produto(el.getAttribute('data-provar')); if (pp) X.provar(pp); return; }
    if (el.hasAttribute('data-comprar')) { ev.preventDefault(); ev.stopPropagation(); var pc = produto(el.getAttribute('data-comprar')); if (pc) X.comprar(pc); return; }
    if (el.hasAttribute('data-p')) { var p = produto(el.getAttribute('data-p')); if (p) X.abrir(p); return; }
    if (el.hasAttribute('data-cat')) {
      var _c = el.getAttribute('data-cat');
      // blocos fixos não têm "Todas": tocar de novo no bloco escolhido volta para todas
      estado.cat = (catsFixas().length && el.closest('.va-stories') && estado.cat === _c) ? '' : _c;
      if (estado.cat.indexOf('__') !== 0) X.mudouCategoria(estado.cat);
      pintaGrade(); root.querySelector('.va-grade').closest('.va-sec').scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    var a = el.getAttribute('data-acao');
    if (a === 'admin') { fechaMenu(); X.admin(); }
    else if (a === 'menu') abreMenu();
    else if (a === 'provas') { fechaMenu(); abreProvas(); }
    else if (a === 'editar') { if (document.documentElement.classList.contains('is-lojista')) ligaEdicao(true); }
    else if (a === 'ed-sobe' || a === 'ed-desce') moveBloco(el.getAttribute('data-id'), a === 'ed-sobe' ? -1 : 1);
    else if (a === 'ed-olho') olhoBloco(el.getAttribute('data-id'));
    else if (a === 'ed-salvar') salvaEdicao();
    else if (/^ed-bn-/.test(a)) bnCliques(a, el);
    else if (a === 'ed-logo') { if (ED.on) selBloco('perfil', true); }
    else if (a === 'ed-logo-tam') { ED.logo = Number(el.getAttribute('data-v')); document.documentElement.style.setProperty('--logo-escala', String(ED.logo)); pintaPainel(); }
    else if (a === 'ed-sel') selBloco(el.getAttribute('data-id'));
    else if (a === 'ed-volta') { ED.sel = null; ED.vista = null; ED.bnForm = null; ferramentas(); }
    else if (a === 'ed-gaveta') { var pg = document.getElementById('va-ed-painel'); if (pg) pg.classList.toggle('min'); }
    else if (a === 'ed-cat-foto') escolheFotoCat(el.getAttribute('data-c'));
    else if (a === 'ed-cancelar') { ED.cfg = null; ED.logo = null; ED.catImgs = {}; ED.sl = null; ED.prop = null; ED.bnForm = null; ED.slMexeu = false; document.documentElement.style.setProperty('--logo-escala', String(X.escalaLogo())); ligaEdicao(false); monta(); }
    else if (a === 'inicio') { estado.cat = ''; estado.q = ''; root.querySelector('.va-busca input').value = ''; pintaGrade(); window.scrollTo({ top: 0, behavior: 'smooth' }); document.getElementById('app').scrollTop = 0; }
    // 28/10 (Lucas): a lupa do rodapé já abre o teclado na busca. O foco tem que ser no próprio toque
    // (iPhone não abre teclado em focus() dentro de setTimeout).
    else if (a === 'busca') { var inp = root.querySelector('.va-busca input'); try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } inp.scrollIntoView({ block: 'center' }); }
    // "Em alta" filtra a vitrine pelas armações mais provadas e leva até elas (o Top 10 fica escondido)
    else if (a === 'alta') {
      var t = root.querySelector('.va-top');
      if (t && !t.hidden && !t.classList.contains('va-oculto')) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      estado.cat = '__alta'; estado.q = ''; var bi = root.querySelector('.va-busca input'); if (bi) bi.value = '';
      pintaGrade(); pintaStories(); root.querySelector('.va-grade').closest('.va-sec').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function buscaContagem() {
    if (contagemDe === X.loja.slug) return;
    contagemDe = X.loja.slug;
    fetch(X.sb.url + '/rest/v1/rpc/pl_catalog_mais_provados', {
      method: 'POST', headers: { apikey: X.sb.key, Authorization: 'Bearer ' + X.sb.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_slug: X.loja.slug, p_dias: 30 })
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      contagem = {}; (rows || []).forEach(function (r) { contagem[r.product_id] = Number(r.provas) || 0; });
      if (root && X) { pintaStories(); pintaRank(); pintaGrade(); }
    }).catch(function () {});
  }

  // ─────────── Página do produto (igual à prévia) ───────────
  var IP = {
    volta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    olho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    balao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-4-1L3 20l1.2-4.6A8.4 8.4 0 1 1 21 11.5z"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };
  var PG = null;   // { p, el, ctx }
  function produtoPagina(p, ctx) {
    if (!X) return false;
    var tela = document.getElementById('screen-product'); if (!tela) return false;
    var el = document.getElementById('va-produto');
    if (!el) { el = document.createElement('div'); el.id = 'va-produto'; el.className = 'vp'; tela.appendChild(el); el.addEventListener('click', cliqueProduto); }
    tela.classList.add('va-pg');
    PG = { p: p, el: el, ctx: ctx };
    var L = X.loja, d = desconto(p), n = provas(p);
    var fotos = (p.imageMeta && p.imageMeta.length ? p.imageMeta : (p.imgs && p.imgs.length ? p.imgs : [p.img]).map(function (u) { return { url: u, variantName: '' }; })).filter(function (f) { return f.url; });
    var temVar = fotos.some(function (f) { return f.variantName; });
    var cat = (p.cats && p.cats[0]) || p.cat || '';
    var par = Number(p.parcelas) || 0, juros = Number(p.installmentInterestRate) || 0;
    var parcTxt = par > 1 ? 'ou <b>' + par + 'x de ' + X.brl(ctx.valorParcela(p, par)) + '</b> ' + (juros ? 'com juros' : 'sem juros') : (par === 1 ? 'à vista' : '&nbsp;');
    var rel = X.catalog.filter(function (x) { return x.id !== p.id && x.img && cat && X.temCat(x, cat); }).slice(0, 8);
    if (rel.length < 4) rel = rel.concat(X.catalog.filter(function (x) { return x.id !== p.id && x.img && rel.indexOf(x) < 0; }).slice(0, 8 - rel.length));
    var GAR = [[IP.olho, 'Prove antes de comprar', _tx('Veja a armação no seu rosto com uma foto, sem sair de casa.')],
               [IP.balao, 'Atendimento pelo WhatsApp', _tx('Tire dúvidas de medida, lente e entrega direto com a ótica.')],
               [IP.escudo, 'Compra direto com a ' + esc(L.nome), 'Você combina pagamento e entrega com a própria loja.']];
    el.innerHTML =
      '<div class="vp-cab"><div class="vp-topo"><button type="button" class="va-ico" data-vp="volta" aria-label="Voltar">' + IP.volta + '</button>' +
        '<div class="vp-marca" data-vp="volta">' + (L.logo ? '<img src="' + esc(typeof X.tema.soLogo === 'string' ? X.tema.soLogo : L.logo) + '" alt="' + esc(L.nome) + '">' : '<b>' + esc(L.nome) + '</b>') + '</div>' +
        '<button type="button" class="va-ico va-sacola" data-vp="provas" aria-label="Minhas provas">' + IC.sacola + '<b class="va-qtd" hidden></b></button></div>' +
        // busca só na página do produto (27/10, Lucas): Enter leva pra vitrine filtrada
        '<form class="vp-busca" data-vp-form><input type="search" enterkeyhint="search" placeholder="' + esc(_tx(texto('busca', 'Buscar armação'))) + '" aria-label="' + esc(_tx(texto('busca', 'Buscar armação'))) + '"></form></div>' +
      '<div class="vp-corpo">' +
        '<div class="vp-trilha"><a data-vp="volta">Início</a>' + (cat ? '<span>›</span><a data-vp="cat">' + esc(cat) + '</a>' : '') + '<span>›</span>' + esc(p.name) + '</div>' +
        '<div class="vp-gal' + (FI(p) ? ' inteira' : '') + '"><div class="vp-principal"><img class="vp-foto" src="' + esc(MINI(fotos[0] ? fotos[0].url : p.img, 900)) + '" alt="' + esc(p.name) + '">' + (d ? '<span class="vp-selo">-' + d + '%</span>' : '') + '<button type="button" class="vp-selo-pv" data-vp="provar" aria-label="Abrir o provador virtual"><img src="' + SELO + '" alt="Provador virtual"></button></div>' +
          (fotos.length > 1 || temVar ? '<div class="vp-thumbs">' + fotos.map(function (f, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-foto="' + i + '"><img src="' + esc(MINI(f.url, 160)) + '" data-full="' + esc(MINI(f.url, 900)) + '" alt="">' + (temVar ? '<small>' + esc(f.variantName || ('Foto ' + (i + 1))) + '</small>' : '') + '</button>'; }).join('') + '</div>' : '') +
        '</div>' +
        '<div class="vp-dir">' + (cat ? '<div class="vp-cat">' + esc(cat) + '</div>' : '') + '<h1>' + esc(p.name) + '</h1>' +
          (n ? '<span class="vp-prova">' + IC.trend + ' ' + n + (n === 1 ? ' pessoa já provou' : ' pessoas já provaram') + '</span>' : '') +
          '<div class="vp-precos"><span class="vp-p">' + X.brl(X.preco(p)) + '</span>' + (d ? '<span class="vp-d">' + X.brl(p.originalPrice) + '</span><span class="vp-eco">Economize ' + X.brl(Number(p.originalPrice) - X.preco(p)) + '</span>' : '') + '</div>' +
          '<div class="vp-parc">' + parcTxt + '</div>' +
          // 26/11/2026 (Beulá): tamanhos — o app.js preenche (renderTamanhosCliente)
          '<div class="p-tamanhos vp-tam" hidden><p class="p-tam-titulo">Tamanho: <b class="p-tam-escolhido"></b></p><div class="p-tam-opcoes"></div></div>' +
          (_SEM_PROV ? '' : '<button type="button" class="vp-provar" data-vp="provar">' + IC.oculos + _tx(' Provar no meu rosto</button>')) +
          (multiUni() && !_VEND()
            // 26/11/2026 (Lucas, Óticas Original): um botão de compra por unidade
            ? X.unidades.map(function (u) { return '<button type="button" class="vp-wa vp-wa-un" data-vp="comprar" data-tel="' + esc(u.telefone) + '">' + IC.wa + '<span>Comprar · ' + esc(u.rotulo) + '</span></button>'; }).join('')
            : (_VEND() && Number(X.preco(p)) > 0 ? '<button type="button" class="vp-wa vp-car" data-vp="comprar">Comprar</button>' : L.whatsapp ? '<button type="button" class="vp-wa" data-vp="comprar">Comprar pelo WhatsApp ' + IC.wa + '</button>' : '')) +
          '<div class="vp-gar">' + GAR.filter(function (g) { return !_SEM_PROV || !/Prove antes/.test(g[1]); }).map(function (g) { return '<div>' + g[0] + '<span><b>' + g[1] + '</b>' + g[2] + '</span></div>'; }).join('') + '</div>' +
          (p.desc ? '<details class="vp-sec" open><summary>Descrição</summary><div class="vp-txt">' + esc(p.desc) + '</div></details>' : '') +
          '<details class="vp-sec"' + (p.desc ? '' : ' open') + '><summary>Detalhes do produto</summary><table class="vp-tab">' +
            (cat ? '<tr><td>Categoria</td><td>' + esc((p.cats && p.cats.length ? p.cats : [cat]).join(', ')) + '</td></tr>' : '') +
            '<tr><td>Preço</td><td>' + X.brl(X.preco(p)) + '</td></tr>' +
            (par > 1 ? '<tr><td>Parcelamento</td><td>até ' + par + 'x ' + (juros ? 'com juros' : 'sem juros') + '</td></tr>' : '') +
            (p.unit ? '<tr><td>Unidade</td><td>' + esc(p.unit) + '</td></tr>' : '') +
            '<tr><td>Vendido por</td><td>' + esc(L.nome) + '</td></tr></table></details>' +
          (_SEM_PROV ? '' : '<details class="vp-sec"><summary>Como funciona a prova virtual</summary><div class="vp-passos">' +
            _tx('<div><i>1</i>Toque em “Provar no meu rosto”.</div><div><i>2</i>Tire ou envie uma foto de frente.</div><div><i>3</i>Veja a armação em você e chame a loja no WhatsApp.</div></div></details>')) +
        '</div>' +
      '</div>' +
      (rel.length ? '<div class="vp-relw"><h3>Você também pode gostar</h3><div class="vp-relg">' + rel.map(function (r) {
        return '<button type="button" data-rel="' + esc(r.id) + '"><img' + (FI(r) ? ' class="inteira"' : '') + ' src="' + esc(MINI(r.img, 400)) + '" alt="" loading="lazy" decoding="async"><span>' + esc(r.name) + '</span><b>' + X.brl(X.preco(r)) + '</b></button>';
      }).join('') + '</div></div>' : '') +
      '<div class="vp-barra"><div><small>' + (par > 1 ? par + 'x de ' + X.brl(ctx.valorParcela(p, par)) : esc(p.name)) + '</small><b>' + X.brl(X.preco(p)) + '</b></div>' + (_SEM_PROV ? (L.whatsapp ? '<button type="button" class="vp-provar" data-vp="comprar">Comprar ' + IC.wa + '</button>' : '') : '<button type="button" class="vp-provar" data-vp="provar">' + IC.oculos + ' Provar</button>') + '</div>';
    el.scrollTop = 0;
    el.querySelector('[data-vp-form]').addEventListener('submit', function (e) {
      e.preventDefault(); var q = this.querySelector('input').value.trim(); if (!q) return;
      estado.q = q; estado.cat = ''; PG.ctx.voltar();
      if (root) { var inp = root.querySelector('.va-busca input'); if (inp) inp.value = q; pintaGrade(); setTimeout(function () { root.querySelector('.va-grade').closest('.va-sec').scrollIntoView({ block: 'start' }); }, 60); }
    });
    pintaQtd();
    return true;
  }
  function cliqueProduto(ev) {
    if (!PG) return;
    var el = ev.target.closest('[data-vp],[data-foto],[data-rel]'); if (!el) return;
    if (el.hasAttribute('data-foto')) {
      var i = Number(el.getAttribute('data-foto'));
      PG.ctx.setFoto(i);
      var mi = el.querySelector('img'); PG.el.querySelector('.vp-foto').src = mi.getAttribute('data-full') || mi.src;
      [].forEach.call(PG.el.querySelectorAll('.vp-thumbs button'), function (b, j) { b.classList.toggle('on', j === i); });
      return;
    }
    if (el.hasAttribute('data-rel')) { var r = produto(el.getAttribute('data-rel')); if (r) X.abrir(r); return; }
    var a = el.getAttribute('data-vp');
    if (a === 'provar') PG.ctx.provar();
    else if (a === 'comprar') PG.ctx.comprar(el.getAttribute('data-tel') || '');
    else if (a === 'provas') abreProvas();
    else if (a === 'volta') PG.ctx.voltar();
    else if (a === 'cat') { var c = (PG.p.cats && PG.p.cats[0]) || PG.p.cat; estado.cat = c; X.mudouCategoria(c); PG.ctx.voltar(true); if (root) { pintaGrade(); setTimeout(function () { root.querySelector('.va-grade').closest('.va-sec').scrollIntoView({ block: 'start' }); }, 50); } }
  }

  window.PLVitrineApp = {
    render: function (ctx) {
      X = ctx;
      var tela = document.getElementById('screen-catalog'); if (!tela) return;
      if (!root) { root = document.createElement('div'); root.className = 'va'; root.id = 'vitrine-app'; tela.insertBefore(root, tela.firstChild); }
      if (ctx.catInicial && X.cats.indexOf(ctx.catInicial) >= 0 && !estado.tocou) estado.cat = ctx.catInicial;
      estado.tocou = true;
      // 28/10 (Lucas): foto do produto inteira (menor) só nas lojas com tema.fotoInteira — hoje a Prime Magrini
      root.classList.toggle('foto-inteira', !!(X.tema && X.tema.fotoInteira));
      document.documentElement.classList.toggle('foto-inteira', !!(X.tema && X.tema.fotoInteira)); // página do produto também
      monta(); buscaContagem();
    },
    produto: produtoPagina,
    remove: function () { if (root) { root.remove(); root = null; } clearInterval(ban.t); }
      
  };
  // a barra de baixo só aparece na vitrine (some no produto, na prova e no painel)
  // No computador não tem dedo: as faixas que rolam de lado (categorias, filtros, Top 10)
  // passam a ser arrastadas com o mouse. Arrastou = não conta como clique no item.
  function arrastavel(el) {
    if (!el || el._arr) return; el._arr = true;
    var x0 = 0, s0 = 0, ativo = false, moveu = false;
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; ativo = true; moveu = false; x0 = e.clientX; s0 = el.scrollLeft; });
    window.addEventListener('pointermove', function (e) {
      if (!ativo) return; var dx = e.clientX - x0;
      if (!moveu && Math.abs(dx) > 5) { moveu = true; el.style.cursor = 'grabbing'; el.style.scrollBehavior = 'auto'; el.style.userSelect = 'none'; }
      if (moveu) { el.scrollLeft = s0 - dx; e.preventDefault(); }
    });
    window.addEventListener('pointerup', function () { if (!ativo) return; ativo = false; el.style.cursor = 'grab'; el.style.userSelect = ''; });
    el.addEventListener('click', function (e) { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  function bordas(el) {
    if (!el) return;
    var f = function () { el.classList.toggle('mais-esq', el.scrollLeft > 4); el.classList.toggle('mais-dir', el.scrollLeft + el.clientWidth < el.scrollWidth - 4); };
    if (!el._bd) { el._bd = true; el.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f); }
    f(); setTimeout(f, 300);
  }
  function ligaArrastar() { ['.va-stories', '.va-chips', '.va-rank'].forEach(function (s) { var el = root && root.querySelector(s); arrastavel(el); bordas(el); }); }

  var olhaTela = function () {
    var c = document.getElementById('screen-catalog'), pr = document.getElementById('screen-product');
    document.body.classList.toggle('va-na-vitrine', !!(c && c.classList.contains('active')));
    document.body.classList.toggle('va-no-produto', !!(pr && pr.classList.contains('active') && pr.classList.contains('va-pg')));
  };
  var appEl = document.getElementById('app');
  if (appEl) new MutationObserver(olhaTela).observe(appEl, { subtree: true, attributes: true, attributeFilter: ['class'] });
  olhaTela();
})();
