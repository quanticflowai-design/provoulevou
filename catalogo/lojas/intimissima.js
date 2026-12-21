/* =====================================================================
   Funções próprias do catálogo da INTIMÍSSIMA.
   Este é o ÚNICO arquivo que vai para o ar. Ele só é carregado quando
   o catálogo abre com ?loja=intimissima; as outras lojas nem baixam.

   Regras (o arquivo é conferido antes de publicar):
   - não ler nem gravar localStorage/sessionStorage/cookies de login;
   - não chamar o n8n nem URLs de outras lojas;
   - não usar chaves/senhas no código (a página é pública);
   - não mexer em outros arquivos: se precisar de algo no código geral,
     peça para o Lucas.

   O que este arquivo faz:
   1. Busca: o campo mostra "Digite o que você procura".
   2. Cards da vitrine e página do produto: o botão de compra vira
      "Adicionar à sacola", com ícone de sacola, e coloca o produto na
      sacola (não abre o WhatsApp direto).
   2b. Modelos/cores: se as fotos do produto têm nome de variante no
      cadastro (ex.: "Clarisse", "Preto"), a página do produto mostra a
      grade "Selecione os itens desejados" com foto, nome e quantidade
      (− / +) de cada modelo, "Itens selecionados" e "Subtotal". O botão
      "Adicionar à sacola" coloca cada modelo escolhido como uma linha.
   3. Busca sem resultado: "Ups! Não encontramos esse produto" com botão
      para falar com a vendedora no WhatsApp da loja.
   4. Sacola (ícone no canto superior direito), com título "Meus produtos":
      foto, quantidade e valor de cada item, total, campo de cupom e
      "Finalizar compra", que abre o checkout em outra tela: 1) nome e sobrenome + telefone, 2) entrega
      "A combinar", 3) pagamento Pix ou Cartão de crédito. O botão
      "Enviar pedido pelo WhatsApp" manda a lista, o total e esses dados
      para o WhatsApp da loja (nada é salvo no navegador).
   5. Cupons são criados na aba Cupons do painel (compra toda ou um
      produto só) e conferidos no servidor (rpc pl_sacola_cupom).
      O pedido enviado entra na aba Vendas (rpc pl_sacola_pedido).
   6. Kits / tratamentos (chave "kits"): se o produto tem o campo
      "subvariantes" no cadastro — [{ nome, valor, parcela }], até 6 —
      a página mostra as opções logo abaixo do preço, com a parcela em
      12x em destaque e o à vista menor. O kit escolhido vai para a sacola
      com o valor à vista dele.
   7. Atendimento: "Tire dúvidas direto com a loja."
   8. Área do lojista: sem as abas "Meu plano" e "Provador" (a loja não
      tem provas virtuais).
   9. Depoimentos (chave "depoimentos"): faixa horizontal depois da linha
      dos 3 primeiros produtos, com prints de conversa e fotos de clientes
      do mesmo tamanho das fotos dos produtos. Passa sozinha a cada 4 s,
      tem setas, pontinhos, arrastar com o dedo e foto ampliada ao tocar.
      As fotos ficam na lista DEPOIMENTOS (vazia = a faixa não aparece).

   Cada função tem uma chave liga/desliga logo abaixo (bloco CHAVES).

   Limite atual: a sacola fica só nesta página. Se o cliente fechar o
   catálogo, ela some. O aviso de sacola abandonada precisa de uma rota
   do Lucas no servidor (não dá para fazer só neste arquivo).
   ===================================================================== */
(function () {
  'use strict';

  // ═══════════ CHAVES DE ATIVAÇÃO (Lucas) ═══════════
  // true = ligado no catálogo, false = desligado (a função some e o catálogo fica como antes).
  // Pode mudar aqui à mão ou pela página "painel-autorizacao-lucas.html", que gera este arquivo.
  /*<CHAVES>*/
  var LIGAR = {
    textos: true,    // busca, "Ups! não encontramos", "Meus produtos", frase do atendimento
    sacola: true,    // botão "Adicionar à sacola", sacola, "Finalizar pedido" e envio no WhatsApp
    modelos: true,   // grade de modelos/cores com quantidade (fotos com nome de variante)
    cupons: true,    // campo de cupom na sacola (cupons criados na aba Cupons do painel; quem confere é o servidor)
    kits: true,      // kits/tratamentos com preço próprio (precisa do campo "subvariantes" no cadastro)
    depoimentos: true // faixa de depoimentos de clientes depois dos 3 primeiros produtos (só aparece com fotos na lista)
  };
  /*</CHAVES>*/

  // ═══════════ DEPOIMENTOS DE CLIENTES ═══════════
  // Prints de conversa agradecendo a entrega, fotos do produto que chegou, elogios à qualidade.
  // Aparecem numa faixa na vitrine, logo depois da linha dos 3 primeiros produtos,
  // do mesmo tamanho das fotos dos produtos, e passam sozinhos a cada 4 segundos.
  // Cada item: { foto: 'https://.../print.jpg', nome: 'Ana', texto: 'Chegou rapidinho!' }
  // (nome e texto são opcionais). As fotos precisam estar num endereço público,
  // como a pasta de fotos do catálogo. Lista vazia = a faixa não aparece.
  var DEPOIMENTOS = [
    /*<DEPOIMENTOS>*/
    /*</DEPOIMENTOS>*/
  ];
  var DEPO = {
    titulo: 'Quem comprou, amou 💗',
    sub: 'Prints e fotos enviados pelas nossas clientes',
    segundos: 4
  };
  // modelos, cupons e kits dependem da sacola
  if (!LIGAR.sacola) { LIGAR.modelos = false; LIGAR.cupons = false; LIGAR.kits = false; }

  var TEXTO = {
    busca: 'Digite o que você procura',
    semResultado: 'Ups! Não encontramos esse produto.',
    semResultadoSub: 'Fale direto com a loja e verifique com a vendedora.',
    semResultadoBotao: 'Falar com a vendedora',
    titulo: 'Meus produtos',
    vazio: 'Você ainda não adicionou nenhum produto. Escolha o produto e toque em comprar: suas compras ficam guardadas aqui.',
    checkout: 'Finalizar compra',
    finalizar: 'Enviar pedido pelo WhatsApp',
    kits: 'Escolha a opção'
  };


  // Lojas que usam este arquivo (21/12/2026: Lily Presentes entrou com as mesmas funções).
  var SLUG = (new URLSearchParams(location.search).get('loja') || '').toLowerCase();
  var NOME_LOJA = { intimissima: 'Intimíssima', lilypresentes: 'Lily Presentes' }[SLUG] || 'loja';

  // Estado da sacola (só na memória desta página)
  var CAT = null;          // contexto da vitrine (lista de produtos, preço, formatação)
  var PRODUTO = null;      // produto aberto na página do produto
  var itens = [];          // {id, nome, img, preco, qtd, cupom}
  var cupomTexto = '';     // o que o cliente digitou no campo de cupom

  // ───────── utilidades ─────────
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function brl(v) {
    return 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function txt(el) { return el ? el.textContent.trim() : ''; }
  function parsePreco(t) {
    var m = String(t).match(/R\$\s*([\d.]*\d(?:,\d{1,2})?)/);
    if (!m) return 0;
    return Number(m[1].replace(/\./g, '').replace(',', '.')) || 0;
  }
  function hojeLocal() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function whatsappDaLoja() {
    var a = document.querySelector('a[href*="wa.me"]');
    var m = a && a.getAttribute('href').match(/wa\.me\/(\d+)/);
    return m ? m[1] : '';
  }

  // Captura o contexto da vitrine (lista de produtos com cupom e preço).
  function instalaCaptura() {
    var v = window.PLVitrineApp;
    if (!v || v.__plSacola) return;
    var render = v.render;
    v.render = function (ctx) { CAT = ctx; return render.apply(this, arguments); };
    // link direto para um produto abre a página sem passar pela vitrine: guarda o produto aberto
    var produto = v.produto;
    if (typeof produto === 'function') {
      v.produto = function (p) { PRODUTO = p; return produto.apply(this, arguments); };
    }
    v.__plSacola = true;
  }

  // ───────── dados do produto ─────────
  function dadosDoCard(card) {
    var img = card.querySelector('img');
    return {
      id: card.getAttribute('data-p'),
      nome: txt(card.querySelector('.nm')),
      img: img ? img.getAttribute('src') : '',
      preco: parsePreco(txt(card.querySelector('.pr')))
    };
  }
  function dadosDaPagina() {
    var foto = document.querySelector('.vp-foto');
    return {
      id: new URLSearchParams(location.search).get('p') || ((produtoAtual() || {}).id),
      nome: txt(document.querySelector('.vp-barra small')),
      img: foto ? foto.getAttribute('src') : '',
      preco: parsePreco(txt(document.querySelector('.vp-barra b'))),
      kit: kitEscolhido
    };
  }
  // Completa com o cadastro (preço atual e cupom) quando a vitrine já carregou.
  function completaComCadastro(d) {
    var p = CAT && CAT.catalog && CAT.catalog.find(function (x) { return String(x.id) === String(d.id); });
    if (!p && PRODUTO && String(PRODUTO.id) === String(d.id)) p = PRODUTO;
    if (p) {
      d.nome = p.name || d.nome;
      if (CAT && typeof CAT.preco === 'function') d.preco = Number(CAT.preco(p)) || d.preco;
    }
    return d;
  }

  // ───────── sacola ─────────
  function adiciona(d, silencioso) {
    if (!d.id) d.id = d.nome;
    completaComCadastro(d);
    d.pid = d.id;
    // kit escolhido na página: entra com o nome e o valor à vista do kit
    if (d.kit) {
      d.nome = d.nome + ' — ' + d.kit.nome;
      d.preco = Number(d.kit.valor) || d.preco;
      d.id = d.id + '|' + d.kit.nome;
    }
    // modelo/cor escolhido na grade: vira uma linha própria, com a foto do modelo
    if (d.modelo) {
      d.nome = d.nome + ' — ' + d.modelo;
      d.id = d.id + '|' + d.modelo;
      if (d.imgModelo) d.img = d.imgModelo;
    }
    var n = d.qtd > 0 ? d.qtd : 1;
    var ja = itens.find(function (i) { return String(i.id) === String(d.id); });
    if (ja) ja.qtd += n;
    else itens.push({ id: d.id, nome: d.nome, img: d.img, preco: d.preco, qtd: n, pid: d.pid, kit: d.kit ? d.kit.nome : null, modelo: d.modelo || null });
    atualizaBotao();
    if (!silencioso) avisa('Adicionado à sacola');
  }

  // ───────── servidor: cupom e registro do pedido (21/12/2026) ─────────
  // O código do cupom nunca vem para o navegador: quem confere e calcula é o banco, com o preço do cadastro.
  var CUPOM = { ok: false, desconto: 0, texto: '', msg: '' }, cupomVez = 0, cupomChave = '';
  var REF = null;   // identifica o pedido: reenviar a mesma sacola atualiza, não duplica
  function rpc(fn, corpo) {
    var s = window.PLSacolaSB; if (!s) return Promise.reject(new Error('sem conexão'));
    return fetch(s.url + '/rest/v1/rpc/' + fn, { method: 'POST', keepalive: true, headers: { apikey: s.anon, Authorization: 'Bearer ' + s.anon, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'erro'); return j; }); });
  }
  function itensServidor() { return itens.map(function (i) { return { id: i.pid, kit: i.kit || null, modelo: i.modelo || null, q: i.qtd }; }); }
  function novoRef() { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); }); }
  function confereCupom() {
    var codigo = cupomTexto.trim().toUpperCase(), chave = codigo + JSON.stringify(itensServidor());
    if (!codigo || !itens.length) { cupomVez++; cupomChave = ''; CUPOM = { ok: false, desconto: 0, texto: '', msg: '' }; return; }
    if (chave === cupomChave) return;
    cupomChave = chave; var n = ++cupomVez;
    CUPOM = { ok: false, desconto: 0, texto: '', msg: 'Conferindo o cupom…', espera: true };
    rpc('pl_sacola_cupom', { p_slug: SLUG, p_codigo: codigo, p_itens: itensServidor() }).then(function (r) {
      if (n !== cupomVez) return;
      CUPOM = r.ok ? { ok: true, codigo: r.codigo, desconto: Number(r.desconto) || 0, texto: r.texto, msg: 'Cupom aplicado!' } : { ok: false, desconto: 0, texto: '', msg: r.motivo };
      montaPainel();
    }).catch(function (e) { if (n !== cupomVez) return; cupomChave = ''; CUPOM = { ok: false, desconto: 0, texto: '', msg: /sacola|disponível|mudou/.test(e.message) ? e.message : 'Não deu para conferir o cupom. Toque em Aplicar de novo.' }; montaPainel(); });
  }
  // Grava o pedido na aba Vendas da loja como "Aguardando pagamento". Falhou? O WhatsApp já abriu: o pedido não se perde.
  function registraPedido() {
    REF = REF || novoRef();
    rpc('pl_sacola_pedido', { p_slug: SLUG, p: { ref: REF, nome: cliente.nome.trim(), telefone: soDigitos(cliente.tel), forma: cliente.pag === 'Pix' ? 'pix' : 'cartao', cupom: CUPOM.ok ? CUPOM.codigo : null, itens: itensServidor() } }).catch(function () {});
  }

  function calcula() {
    var subtotal = itens.reduce(function (s, i) { return s + i.preco * i.qtd; }, 0);
    var desc = LIGAR.cupons && CUPOM.ok ? Math.min(CUPOM.desconto, subtotal) : 0;
    return { subtotal: subtotal, descontos: desc ? [{ texto: CUPOM.texto, valor: desc }] : [], total: Math.round((subtotal - desc) * 100) / 100, ok: CUPOM.ok, msg: LIGAR.cupons ? CUPOM.msg : '' };
  }

  // ───────── interface ─────────
  var CSS = [
    '#pl-sacola-btn{position:fixed;top:12px;right:12px;z-index:9990;width:46px;height:46px;border-radius:50%;border:0;background:#111;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)}',
    // a sacola é do cliente: não aparece na área do lojista
    'body:has(#screen-admin.active) #pl-sacola-btn,body.va-ed #pl-sacola-btn{display:none}',   // va-ed = modo Personalizar: cobria o botão Salvar
    '#pl-sacola-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '#pl-sacola-btn b{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:999px;background:#e11d48;color:#fff;font:700 11px/20px system-ui,sans-serif;text-align:center;padding:0 5px}',
    '#pl-sacola-ov{position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.5);display:none;align-items:flex-end;justify-content:center}',
    '#pl-sacola-ov.on{display:flex}',
    '#pl-sheet{background:#fff;color:#17171b;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px 22px;font:14px/1.4 system-ui,sans-serif;box-sizing:border-box}',
    '@media(min-width:720px){#pl-sacola-ov{align-items:center}#pl-sheet{border-radius:18px}}',
    '#pl-sheet .pl-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}',
    '#pl-sheet h2{margin:0;font-size:20px}',
    '#pl-sheet .pl-x{border:0;background:#f1f1f3;border-radius:999px;width:34px;height:34px;font-size:18px;cursor:pointer}',
    '.pl-linha{display:grid;grid-template-columns:64px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #eee}',
    '.pl-linha img{width:64px;height:64px;object-fit:cover;border-radius:10px;background:#f4f4f6}',
    '.pl-linha b{display:block;font-size:14px}',
    '.pl-linha small{color:#666}',
    '.pl-qtd{display:flex;align-items:center;gap:8px;margin-top:6px}',
    '.pl-qtd button,.pl-rm{border:1px solid #ddd;background:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;font:inherit}',
    '.pl-rm{border:0;color:#b91c1c;padding:4px 0;margin-left:6px;text-decoration:underline}',
    '.pl-cupom{display:flex;gap:8px;margin-top:16px}',
    '.pl-cupom input{flex:1;padding:10px 12px;border:1px solid #ccc;border-radius:10px;font:inherit;text-transform:uppercase}',
    '.pl-cupom button{border:1px solid #111;background:#fff;border-radius:10px;padding:9px 14px;cursor:pointer;font:600 13px system-ui,sans-serif}',
    '.pl-msg{margin:6px 0 0;font-size:13px;color:#b91c1c;min-height:0}',
    '.pl-msg.ok{color:#15803d}',
    '.pl-tot{margin-top:14px;border-top:1px solid #eee;padding-top:10px}',
    '.pl-tot div{display:flex;justify-content:space-between;gap:10px;padding:3px 0}',
    '.pl-tot .pl-desc{color:#15803d;font-size:13px}',
    '.pl-tot .pl-total{font-weight:800;font-size:17px;border-top:1px solid #eee;margin-top:6px;padding-top:8px}',
    '.pl-fin{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-top:16px;padding:14px;border:0;border-radius:14px;background:#25d366;color:#fff;font:700 16px system-ui,sans-serif;cursor:pointer}',
    '.pl-fin svg{width:22px;height:22px;fill:currentColor}',
    // checkout em tela própria (21/12/2026, pedido do Lucas)
    '.pl-fin.pl-ir{background:#111}',
    '#pl-sacola-ov.ck{background:#fff;align-items:stretch}',
    '#pl-sacola-ov.ck #pl-sheet{max-width:none;max-height:none;height:100%;border-radius:0;padding:0 18px 40px}',
    '.pl-ck-top{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #eee;margin:0 -18px;padding:14px 18px}',
    '.pl-ck-top>div,.pl-ck{max-width:980px;margin:0 auto}',
    '.pl-ck-top>div{display:flex;align-items:center;gap:14px}',
    '#pl-sheet .pl-volta{border:1px solid #ddd;background:#fff;color:#17171b;border-radius:10px;padding:9px 14px;font:600 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
    '.pl-ck{display:grid;gap:22px;padding-top:20px}',
    '.pl-ck #pl-pedido{margin:0;border:0;padding:0}',
    '.pl-resumo{border:1px solid #e5e5e5;border-radius:16px;padding:16px;align-self:start}',
    '.pl-resumo h3{margin:0 0 6px;font-size:17px}',
    '.pl-resumo .pl-linha{grid-template-columns:48px 1fr auto}.pl-resumo .pl-linha img{width:48px;height:48px}',
    '@media(min-width:860px){.pl-ck{grid-template-columns:minmax(0,1fr) 380px;gap:36px;padding-top:28px}.pl-resumo{position:sticky;top:86px}}',
    // finalizar pedido: dados, entrega, pagamento
    '#pl-pedido{margin-top:18px;border-top:1px solid #eee;padding-top:14px}',
    '#pl-pedido h3{margin:0;font-size:19px}',
    '#pl-pedido .plp-sub{margin:2px 0 14px;color:#666;font-size:13px}',
    '.plp-etapa{display:grid;grid-template-columns:30px 1fr;gap:12px;position:relative;padding-bottom:16px}',
    '.plp-etapa:not(:nth-last-of-type(1)):before{content:"";position:absolute;left:14px;top:30px;bottom:0;width:2px;background:#f9a8d4}',
    '.plp-etapa > i{width:30px;height:30px;position:relative;border-radius:50%;background:#ec4899;color:#fff;display:grid;place-items:center;font:800 14px system-ui,sans-serif;font-style:normal}',
    '.plp-etapa.ok > i{font-size:0}',
    '.plp-etapa.ok > i:after{content:"";position:absolute;left:7px;top:7px;width:16px;height:16px;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27white%27 stroke-width=%273.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M4.5 12.5l5 5 10-11%27/%3E%3C/svg%3E") center/contain no-repeat}',
    '.plp-etapa b{display:block;font-size:16px;margin:4px 0 8px}',
    '.plp-etapa small{display:block;color:#555;letter-spacing:.04em;margin-bottom:8px}',
    '.plp-etapa small em{color:#e11d48;font-style:normal}',
    '#pl-pedido input#pl-nome,#pl-pedido input#pl-tel{display:block;width:100%;box-sizing:border-box;padding:11px 12px;margin-bottom:8px;border:1px solid #ddd;border-radius:12px;background:#fafafa;font:inherit}',
    '.plp-caixa{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #e5e5e5;border-radius:12px;background:#fafafa;font-weight:700}',
    '.plp-caixa svg,.plp-opc svg{width:20px;height:20px;fill:none;stroke:#ec4899;stroke-width:2;flex:none}',
    '.plp-opc{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:8px;border:1px solid #e5e5e5;border-radius:12px;cursor:pointer}',
    '.plp-opc.on{border-color:#ec4899;background:#fdf2f8}',
    '.plp-opc input{accent-color:#ec4899;width:18px;height:18px;margin:0}',
    '.plp-nota{color:#666;font-size:12.5px;margin:0}',
    '.pl-vazio{color:#555;text-align:center;padding:26px 6px}',
    '#pl-toast{position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:9999;background:#111;color:#fff;padding:9px 14px;border-radius:999px;font:600 13px system-ui,sans-serif}',
    // grade de modelos/cores na página do produto
    '#pl-modelos{margin:14px 0 16px}',
    '#pl-modelos .plm-tit{display:block;font:800 14px system-ui,sans-serif;margin-bottom:8px}',
    '#pl-modelos .plm-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}',
    '#pl-modelos .plm-item{border:2px solid #3f3f46;border-radius:14px;padding:8px;display:grid;gap:6px;justify-items:center;background:#18181b;color:#fff}',
    '#pl-modelos .plm-item.on{border-color:#ec4899}',
    '#pl-modelos img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;border-radius:10px}',
    '#pl-modelos .plm-nome{font:700 13px system-ui,sans-serif}',
    '#pl-modelos .plm-qtd{display:flex;align-items:center;gap:12px}',
    '#pl-modelos .plm-qtd button{width:34px;height:34px;border-radius:10px;border:1px solid #52525b;background:#27272a;color:#fff;font:700 18px system-ui,sans-serif;cursor:pointer}',
    '#pl-modelos .plm-qtd b{min-width:20px;text-align:center;font:800 16px system-ui,sans-serif}',
    '#pl-modelos .plm-resumo{margin-top:12px;padding:12px 14px;border-left:4px solid #ec4899;background:#2a0f1f;border-radius:10px;color:#fbcfe8;font:600 15px/1.6 system-ui,sans-serif}'
  ].join('');

  function montaUI() {
    if (document.getElementById('pl-sacola-btn')) return;
    var st = document.createElement('style');
    st.id = 'pl-sacola-css';
    st.textContent = CSS;
    document.head.appendChild(st);

    var botao = document.createElement('button');
    botao.id = 'pl-sacola-btn';
    botao.type = 'button';
    botao.setAttribute('aria-label', TEXTO.titulo);
    botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l1 13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg><b hidden></b>';
    document.body.appendChild(botao);

    var ov = document.createElement('div');
    ov.id = 'pl-sacola-ov';
    ov.innerHTML = '<div id="pl-sheet" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(ov);
    atualizaBotao();
  }

  function atualizaBotao() {
    var botao = document.getElementById('pl-sacola-btn');
    if (!botao) return;
    var n = itens.reduce(function (s, i) { return s + i.qtd; }, 0);
    var b = botao.querySelector('b');
    b.hidden = !n;
    b.textContent = n;
  }

  // Sacola e checkout são telas separadas. O "voltar" do celular sai do checkout para a sacola, sem fechar o produto.
  var tela = 'sacola';
  function vaiCheckout() {
    if (!itens.length) return;
    tela = 'checkout';
    try { history.pushState({ plCheckout: 1 }, '', location.href); } catch (e) {}
    montaPainel(); document.getElementById('pl-sheet').scrollTop = 0;
  }
  function voltaSacola() { tela = 'sacola'; montaPainel(); document.getElementById('pl-sheet').scrollTop = 0; }
  window.addEventListener('popstate', function (e) {
    if (tela !== 'checkout') return;
    e.stopImmediatePropagation(); voltaSacola();
  }, true);
  function montaCheckout(sheet) {
    var c = calcula();
    sheet.innerHTML = '<div class="pl-ck-top"><div><button type="button" class="pl-volta" data-pl="voltar">‹ Voltar para a sacola</button><h2>Checkout</h2></div></div>' +
      '<div class="pl-ck">' + painelPedido() +
      '<div class="pl-resumo"><h3>Resumo do pedido</h3>' +
        itens.map(function (i) { return '<div class="pl-linha"><img src="' + esc(i.img) + '" alt=""><div><b>' + esc(i.nome) + '</b><small>' + i.qtd + ' × ' + brl(i.preco) + '</small></div><strong>' + brl(i.preco * i.qtd) + '</strong></div>'; }).join('') +
        '<div class="pl-tot"><div><span>Subtotal</span><span>' + brl(c.subtotal) + '</span></div>' +
        c.descontos.map(function (d) { return '<div class="pl-desc"><span>' + esc(d.texto) + '</span><span>− ' + brl(d.valor) + '</span></div>'; }).join('') +
        '<div class="pl-total"><span>Total</span><span>' + brl(c.total) + '</span></div></div>' +
        '<button type="button" class="pl-fin" data-pl="finalizar">' + ICONE_WA + esc(TEXTO.finalizar) + '</button>' +
      '</div></div>';
    marcaEtapas();
  }

  function abre() {
    tela = 'sacola';
    montaPainel();
    document.getElementById('pl-sacola-ov').classList.add('on');
  }
  function fecha() {
    var ov = document.getElementById('pl-sacola-ov');
    if (ov) ov.classList.remove('on');
  }

  function montaPainel() {
    var sheet = document.getElementById('pl-sheet');
    if (!sheet) return;
    if (!itens.length) tela = 'sacola';
    sheet.parentNode.classList.toggle('ck', tela === 'checkout');
    if (tela === 'checkout') { montaCheckout(sheet); return; }
    var topo = '<div class="pl-top"><h2>' + esc(TEXTO.titulo) + '</h2><button type="button" class="pl-x" data-pl="fechar" aria-label="Fechar">×</button></div>';

    if (!itens.length) {
      sheet.innerHTML = topo + '<p class="pl-vazio">' + esc(TEXTO.vazio) + '</p>';
      return;
    }

    if (LIGAR.cupons && (CUPOM.ok || CUPOM.espera)) confereCupom();   // sacola mudou: confere de novo
    var c = calcula();
    var linhas = itens.map(function (i) {
      return '<div class="pl-linha">' +
        '<img src="' + esc(i.img) + '" alt="">' +
        '<div><b>' + esc(i.nome) + '</b><small>' + brl(i.preco) + ' cada</small>' +
          '<div class="pl-qtd"><button type="button" data-pl="menos" data-id="' + esc(i.id) + '">−</button>' +
          '<span>' + i.qtd + '</span>' +
          '<button type="button" data-pl="mais" data-id="' + esc(i.id) + '">+</button>' +
          '<button type="button" class="pl-rm" data-pl="remover" data-id="' + esc(i.id) + '">remover</button></div></div>' +
        '<strong>' + brl(i.preco * i.qtd) + '</strong></div>';
    }).join('');

    var descs = c.descontos.map(function (d) {
      return '<div class="pl-desc"><span>' + esc(d.texto) + '</span><span>− ' + brl(d.valor) + '</span></div>';
    }).join('');

    var cupom = !LIGAR.cupons ? '' :
      '<div class="pl-cupom"><input id="pl-cupom-in" placeholder="Cupom de desconto" value="' + esc(cupomTexto) + '" autocomplete="off">' +
        '<button type="button" data-pl="aplicar">Aplicar</button></div>' +
      '<p class="pl-msg' + (c.ok ? ' ok' : '') + '">' + esc(c.msg) + '</p>';
    sheet.innerHTML = topo + linhas + cupom +
      '<div class="pl-tot">' +
        '<div><span>Subtotal</span><span>' + brl(c.subtotal) + '</span></div>' + descs +
        '<div class="pl-total"><span>Total</span><span>' + brl(c.total) + '</span></div>' +
      '</div>' +
      '<button type="button" class="pl-fin pl-ir" data-pl="checkout">' + esc(TEXTO.checkout) + '</button>';
  }

  // ───────── finalizar pedido: dados, entrega e pagamento ─────────
  // Fica só na memória desta página (nada é salvo no navegador).
  var cliente = { nome: '', tel: '', pag: 'Pix' };
  var PAGAMENTOS = ['Pix', 'Cartão de crédito'];
  var ICONE_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.6 4.1 1.6 5.9L0 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.5c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.4-8.4zM12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.9 9.9 0 1 1 8.3 4.6zm5.4-7.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8.1 8.1 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1.1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.5 13.5 0 0 0 5.2 4.6c1.9.8 2.7.9 3.6.8a3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.1-.3-.2-.6-.3z"/></svg>';

  function soDigitos(s) { return String(s || '').replace(/\D/g, ''); }
  function mascaraTel(s) {
    var d = soDigitos(s).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 3) + ' ' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function nomeOk() { return cliente.nome.trim().split(/\s+/).filter(function (p) { return p.length > 1; }).length >= 2; }
  function telOk() { var n = soDigitos(cliente.tel).length; return n === 10 || n === 11; }

  function painelPedido() {
    var pags = PAGAMENTOS.map(function (p) {
      var icone = p === 'Pix'
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M8 12l4-4 4 4-4 4z"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/></svg>';
      return '<label class="plp-opc' + (cliente.pag === p ? ' on' : '') + '">' +
        '<input type="radio" name="pl-pag" value="' + esc(p) + '"' + (cliente.pag === p ? ' checked' : '') + '>' +
        icone + '<span>' + esc(p) + '</span></label>';
    }).join('');
    return '<div id="pl-pedido">' +
      '<h3>Finalizar pedido</h3><p class="plp-sub">Preencha os dados abaixo para continuar</p>' +
      '<div class="plp-etapa"><i>1</i><div><b>Seus dados</b>' +
        '<input id="pl-nome" placeholder="Nome e sobrenome" autocomplete="name" value="' + esc(cliente.nome) + '">' +
        '<input id="pl-tel" type="tel" inputmode="numeric" placeholder="Telefone com DDD" autocomplete="tel" value="' + esc(cliente.tel) + '">' +
      '</div></div>' +
      '<div class="plp-etapa"><i>2</i><div><b>Entrega</b>' +
        '<div class="plp-caixa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>A COMBINAR</div>' +
      '</div></div>' +
      '<div class="plp-etapa"><i>3</i><div><b>Pagamento</b><small>FORMA DE PAGAMENTO <em>*</em></small>' + pags + '</div></div>' +
      '<p class="plp-nota">Essas informações são usadas apenas para suporte e acompanhamento do seu pedido.</p>' +
      '<p class="pl-msg" id="pl-pedido-msg"></p>' +
    '</div>';
  }

  function marcaEtapas() {
    var et = document.querySelectorAll('#pl-pedido .plp-etapa');
    if (et.length < 3) return;
    et[0].classList.toggle('ok', nomeOk() && telOk());
    et[1].classList.add('ok');
    et[2].classList.toggle('ok', !!cliente.pag);
  }

  function mensagemWhatsapp() {
    var c = calcula();
    var linhas = ['Olá! Quero finalizar minha compra pelo catálogo da ' + NOME_LOJA + ':', ''];
    itens.forEach(function (i) {
      linhas.push(i.qtd + 'x ' + i.nome + ' — ' + brl(i.preco * i.qtd));
    });
    linhas.push('', 'Subtotal: ' + brl(c.subtotal));
    c.descontos.forEach(function (d) { linhas.push('- ' + d.texto + ': −' + brl(d.valor)); });
    if (c.ok) linhas.push('Cupom: ' + CUPOM.codigo);
    linhas.push('Total: ' + brl(c.total));
    linhas.push('', '*Seus dados*', 'Nome: ' + cliente.nome.trim(), 'Telefone: ' + mascaraTel(cliente.tel));
    linhas.push('', '*Entrega:* A combinar');
    linhas.push('*Pagamento:* ' + cliente.pag);
    // página do pedido com a foto de cada produto (21/12/2026, pedido da Dione): o WhatsApp não leva imagem por link
    if (REF) linhas.push('', '*Ver o pedido com as fotos:*', new URL('pedido/?p=' + REF, location.href.split(/[?#]/)[0]).href);
    return linhas.join('\n');
  }

  function finaliza() {
    var aviso = !nomeOk() ? 'Preencha seu nome e sobrenome.'
      : !telOk() ? 'Preencha seu telefone com DDD.'
      : !cliente.pag ? 'Escolha a forma de pagamento.' : '';
    if (aviso) {
      var m = document.getElementById('pl-pedido-msg');
      if (m) m.textContent = aviso;
      var campo = !nomeOk() ? document.getElementById('pl-nome') : !telOk() ? document.getElementById('pl-tel') : null;
      if (campo) { campo.focus(); campo.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    var numero = whatsappDaLoja();
    if (!numero) { avisa('Não foi possível abrir o WhatsApp da loja'); return; }
    if (CUPOM.espera) { avisa('Conferindo o cupom, só um instante'); return; }
    registraPedido();
    window.open('https://wa.me/' + numero + '?text=' + encodeURIComponent(mensagemWhatsapp()), '_blank', 'noopener');
  }

  function avisa(msg) {
    var antigo = document.getElementById('pl-toast');
    if (antigo) antigo.remove();
    var t = document.createElement('div');
    t.id = 'pl-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  // ───────── cliques ─────────
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    // Painel da sacola
    var ov = t.closest('#pl-sacola-ov');
    if (ov) {
      e.stopPropagation();
      if (t === ov) { fecha(); return; }
      var b = t.closest('[data-pl]');
      if (!b) return;
      var acao = b.getAttribute('data-pl');
      var id = b.getAttribute('data-id');
      var item = id != null ? itens.find(function (i) { return String(i.id) === String(id); }) : null;
      if (acao === 'checkout') { if (CUPOM.espera) { avisa('Conferindo o cupom, só um instante'); return; } vaiCheckout(); return; }
      if (acao === 'voltar') { if (history.state && history.state.plCheckout) history.back(); else voltaSacola(); return; }
      if (acao === 'fechar') fecha();
      else if (acao === 'mais' && item) item.qtd += 1;
      else if (acao === 'menos' && item) { item.qtd -= 1; if (item.qtd < 1) itens = itens.filter(function (i) { return i !== item; }); }
      else if (acao === 'remover' && item) itens = itens.filter(function (i) { return i !== item; });
      else if (acao === 'aplicar') { var campo = document.getElementById('pl-cupom-in'); if (campo) { cupomTexto = campo.value; cupomChave = ''; confereCupom(); } }
      else if (acao === 'finalizar') { finaliza(); return; }
      atualizaBotao();
      montaPainel();
      return;
    }

    // Botão da sacola
    if (t.closest('#pl-sacola-btn')) { e.stopPropagation(); e.preventDefault(); abre(); return; }

    // "Comprar" nos cards da vitrine: adiciona à sacola
    var bt = t.closest('.va-card .bt');
    if (bt && bt.getAttribute('data-pl-sacola')) {
      e.stopPropagation(); e.preventDefault();
      var cd = bt.closest('.va-card'), idc = cd.getAttribute('data-p');
      var pc = CAT && CAT.catalog && CAT.catalog.find(function (x) { return String(x.id) === String(idc); });
      if (LIGAR.kits && kitsDe(pc).length) { cd.querySelector('.ft').click(); return; }   // tem opções: abre o produto para escolher
      adiciona(dadosDoCard(cd));
      return;
    }

    // "Comprar" na página do produto: adiciona à sacola
    if (LIGAR.sacola && t.closest('[data-vp="comprar"]')) {
      e.stopPropagation(); e.preventDefault();
      if (!adicionaModelos()) adiciona(dadosDaPagina());
    }
  }, true);

  // Campo de cupom: digitar não redesenha; Enter aplica.
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'pl-cupom-in') cupomTexto = t.value;
    if (t.id === 'pl-nome') cliente.nome = t.value;
    if (t.id === 'pl-tel') { t.value = mascaraTel(t.value); cliente.tel = t.value; }
    if (t.name === 'pl-pag') {
      cliente.pag = t.value;
      document.querySelectorAll('#pl-pedido .plp-opc').forEach(function (l) {
        l.classList.toggle('on', l.querySelector('input').checked);
      });
    }
    if (t.closest && t.closest('#pl-pedido')) {
      var m = document.getElementById('pl-pedido-msg');
      if (m) m.textContent = '';
      marcaEtapas();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'pl-cupom-in') {
      cupomTexto = e.target.value; cupomChave = ''; confereCupom();
      montaPainel();
    }
  });

  // ───────── textos e aparência (roda de novo quando a vitrine redesenha) ─────────
  function ajustaBusca() {
    document.querySelectorAll('input[type="search"]').forEach(function (campo) {
      if (campo.placeholder !== TEXTO.busca) campo.placeholder = TEXTO.busca;
    });
  }
  // Ícone de sacola usado nos botões de compra
  var ICONE_SACOLA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M6 7h12l1 13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg>';
  var ROTULO_BOTAO = 'Adicionar à sacola';
  function botaoSacola(el) {
    if (el.getAttribute('data-pl-sacola')) return;
    el.setAttribute('data-pl-sacola', '1');
    var cd = el.closest('.va-card'), idc = cd && cd.getAttribute('data-p');
    var temOp = idc && LIGAR.kits && CAT && CAT.catalog && kitsDe(CAT.catalog.find(function (x) { return String(x.id) === String(idc); })).length;
    el.innerHTML = '<span style="display:inline-flex;align-items:center;justify-content:center;gap:6px">' + ICONE_SACOLA + '<span>' + (temOp ? 'Escolher opção' : ROTULO_BOTAO) + '</span></span>';
  }

  // Botão dos cards da vitrine: "Ver peça" vira "Adicionar à sacola" com ícone
  function ajustaBotoesCard() {
    document.querySelectorAll('.va-card .bt').forEach(function (bt) {
      var t = bt.textContent.trim();
      if (t === 'Ver peça' || t === 'Comprar') botaoSacola(bt);
    });
  }
  function ajustaSemResultado() {
    document.querySelectorAll('.va-vazio').forEach(function (el) {
      if (el.classList.contains('pl-ups')) return;
      if (!/^Nenhum[ae]? (armação|peça|produto)s? encontrad/.test(el.textContent.trim())) return;
      el.classList.add('pl-ups');
      el.innerHTML =
        '<div style="margin:24px 16px;padding:22px 18px;border-radius:14px;background:#fff;color:#17171b;text-align:center;font-family:inherit">' +
          '<b style="display:block;font-size:17px;margin-bottom:6px"></b>' +
          '<span style="display:block;font-size:14px;color:#555;margin-bottom:14px"></span>' +
          '<a href="" target="_blank" rel="noopener" style="display:inline-block;padding:11px 18px;border-radius:999px;background:#111;color:#fff;font-weight:700;text-decoration:none"></a>' +
        '</div>';
      el.querySelector('b').textContent = TEXTO.semResultado;
      el.querySelector('span').textContent = TEXTO.semResultadoSub;
      var link = el.querySelector('a');
      var a = document.querySelector('a[href*="wa.me"]');
      link.href = a ? a.getAttribute('href') : '#';
      link.textContent = TEXTO.semResultadoBotao;
    });
  }
  function ajustaMeusProdutos() {
    var caminho = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var no;
    while ((no = caminho.nextNode())) {
      if (no.nodeValue.trim() === 'Minhas provas') no.nodeValue = no.nodeValue.replace('Minhas provas', TEXTO.titulo);
    }
    document.querySelectorAll('.vazio').forEach(function (el) {
      if (el.textContent.indexOf('Você ainda não provou nenhuma armação') < 0) return;
      var botao = el.querySelector('button');
      el.innerHTML = '';
      el.appendChild(document.createTextNode(TEXTO.vazio));
      if (botao) { el.appendChild(document.createElement('br')); el.appendChild(botao); }
    });
  }

  // Botões da página do produto ("Comprar pelo WhatsApp" e "Comprar"): viram "Adicionar à sacola" com ícone
  function ajustaBotaoPagina() {
    document.querySelectorAll('[data-vp="comprar"]').forEach(botaoSacola);
  }

  // ───────── modelos / cores na página do produto ─────────
  // Usa as fotos do produto que têm nome de variante no cadastro (ex.: "Clarisse", "Preto").
  // O cliente escolhe a quantidade de cada modelo e tudo entra na sacola de uma vez.
  var qtdModelos = {};
  var modelosDoProduto = '';

  // Produto aberto na página: pelo ?p= do endereço ou, se o catálogo já tirou o ?p=, pelo título da página.
  function produtoAtual() {
    var h1p = document.querySelector('.vp-dir h1');
    if (PRODUTO && h1p && (PRODUTO.name || '').trim() === h1p.textContent.trim()) return PRODUTO;
    if (!CAT || !CAT.catalog) return null;
    var id = new URLSearchParams(location.search).get('p');
    var p = id ? CAT.catalog.find(function (x) { return String(x.id) === String(id); }) : null;
    if (p) return p;
    var h1 = document.querySelector('.vp-dir h1');
    var nome = h1 ? h1.textContent.trim() : '';
    return nome ? (CAT.catalog.find(function (x) { return (x.name || '').trim() === nome; }) || null) : null;
  }
  // Modelos lidos das miniaturas da página (o catálogo mostra o nome da variante embaixo de cada foto).
  function modelosDaPagina() {
    var lista = [];
    document.querySelectorAll('.vp-thumbs button').forEach(function (b) {
      var nome = txt(b.querySelector('small'));
      var img = b.querySelector('img');
      if (!nome || /^Foto \d+$/.test(nome) || !img) return;
      lista.push({ variantName: nome, url: img.getAttribute('data-full') || img.getAttribute('src') });
    });
    return lista;
  }
  function precoDaPagina() {
    return parsePreco(txt(document.querySelector('.vp-barra b')));
  }

  function montaModelos() {
    var dir = document.querySelector('.vp-dir');
    var atual = document.getElementById('pl-modelos');
    var lista = dir ? modelosDaPagina() : [];
    // Chave do cadastro (opcional): com a grade desligada no produto, o catálogo marca data-grade-modelos="0".
    if (dir && dir.getAttribute('data-grade-modelos') === '0') lista = [];
    var chave = dir ? txt(dir.querySelector('h1')) : '';
    if (!dir || !lista.length) { if (atual) atual.remove(); return; }
    if (atual && dir.contains(atual) && atual.getAttribute('data-p') === chave) return;
    if (atual) atual.remove();
    if (modelosDoProduto !== chave) { qtdModelos = {}; modelosDoProduto = chave; }

    var box = document.createElement('div');
    box.id = 'pl-modelos';
    box.setAttribute('data-p', chave);
    box.innerHTML = '<span class="plm-tit">Selecione os itens desejados</span><div class="plm-lista">' +
      lista.map(function (f, i) {
        return '<div class="plm-item"><img src="' + esc(f.url) + '" alt="" loading="lazy">' +
          '<span class="plm-nome">' + esc(f.variantName) + '</span>' +
          '<div class="plm-qtd"><button type="button" data-plm="menos" data-i="' + i + '" aria-label="Menos">−</button>' +
          '<b data-plm-n="' + i + '">0</b>' +
          '<button type="button" data-plm="mais" data-i="' + i + '" aria-label="Mais">+</button></div></div>';
      }).join('') + '</div>' +
      '<div class="plm-resumo"><div>Itens selecionados: <b id="plm-total-n">0</b></div><div>Subtotal: <b id="plm-total-v">R$ 0,00</b></div></div>';

    var ref = dir.querySelector('#pl-kits') || dir.querySelector('.vp-parc') || dir.querySelector('.vp-precos');
    if (ref) ref.parentNode.insertBefore(box, ref.nextSibling);
    else dir.appendChild(box);

    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plm]');
      if (!b) return;
      var f = lista[Number(b.getAttribute('data-i'))];
      var n = qtdModelos[f.variantName] || 0;
      qtdModelos[f.variantName] = b.getAttribute('data-plm') === 'mais' ? n + 1 : Math.max(0, n - 1);
      atualizaResumoModelos();
    });
    atualizaResumoModelos();
  }

  function atualizaResumoModelos() {
    var box = document.getElementById('pl-modelos');
    if (!box) return;
    var lista = modelosDaPagina(), total = 0;
    lista.forEach(function (f, i) {
      var n = qtdModelos[f.variantName] || 0;
      total += n;
      var el = box.querySelector('[data-plm-n="' + i + '"]');
      if (el) { el.textContent = n; el.closest('.plm-item').classList.toggle('on', n > 0); }
    });
    box.querySelector('#plm-total-n').textContent = total;
    box.querySelector('#plm-total-v').textContent = brl(total * precoDaPagina());
  }

  // Chamado pelo botão "Adicionar à sacola" da página. Devolve false se o produto não tem modelos.
  function adicionaModelos() {
    var box = document.getElementById('pl-modelos');
    if (!box) return false;
    var escolhidos = modelosDaPagina().filter(function (f) { return (qtdModelos[f.variantName] || 0) > 0; });
    if (!escolhidos.length) {
      avisa('Escolha o modelo e a quantidade');
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return true;
    }
    var base = dadosDaPagina(), total = 0;
    escolhidos.forEach(function (f) {
      var q = qtdModelos[f.variantName];
      total += q;
      adiciona(Object.assign({}, base, { modelo: f.variantName, imgModelo: f.url, qtd: q }), true);
    });
    qtdModelos = {};
    atualizaResumoModelos();
    avisa(total + (total === 1 ? ' item adicionado' : ' itens adicionados') + ' à sacola');
    return true;
  }

  // Página do produto: frase abaixo de "Atendimento pelo WhatsApp"
  function ajustaAtendimento() {
    document.querySelectorAll('.vp-gar span').forEach(function (s) {
      s.childNodes.forEach(function (n) {
        if (n.nodeType === 3 && n.nodeValue.indexOf('Tire dúvidas de tamanho e entrega direto com a loja') >= 0) {
          n.nodeValue = 'Tire dúvidas direto com a loja.';
        }
      });
    });
  }

  // ───────── kits / tratamentos com preço próprio ─────────
  // Lê do cadastro do produto o campo "subvariantes": [{ nome, valor (à vista), parcela (12x, opcional) }], até 6.
  // A parcela é digitada no cadastro (tem juros), não é calculada aqui.
  var kitEscolhido = null;
  var CSS_KITS =
    '#pl-kits{margin:14px 0 16px}' +
    '#pl-kits .plk-tit{display:block;font:800 14px system-ui,sans-serif;margin-bottom:8px}' +
    '#pl-kits .plk-grade{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '#pl-kits button{text-align:left;border:2px solid #3f3f46;background:#18181b;color:#fff;border-radius:14px;padding:12px;cursor:pointer;font:inherit}' +
    '#pl-kits button.on{border-color:#ec4899;background:#2a0f1f}' +
    '#pl-kits .plk-nome{display:block;font:700 13px system-ui,sans-serif;opacity:.9}' +
    '.plk-parc{display:block;font:800 22px/1.15 system-ui,sans-serif;color:#f472b6;margin-top:4px}' +
    '.plk-vista{display:block;font:500 12px system-ui,sans-serif;opacity:.75;margin-top:2px}' +
    '#pl-kit-preco .plk-parc{font-size:30px;margin-top:6px}' +
    '#pl-kit-preco .plk-vista{font-size:14px}' +
    '.vp-barra .plk-barra .plk-parc{font-size:20px;margin:0}' +
    'html.pl-com-kit .vp-precos,html.pl-com-kit .vp-parc,html.pl-com-kit .vp-barra > div > b{display:none!important}';

  function kitsDe(p) {
    var l = p && p.subvariantes;
    if (typeof l === 'string') { try { l = JSON.parse(l); } catch (e) { l = null; } }
    if (!Array.isArray(l)) return [];
    return l.filter(function (k) { return k && k.nome && Number(k.valor) > 0; }).slice(0, 6);
  }
  function textoParc(k) { return Number(k.parcela) > 0 ? '12x de ' + brl(k.parcela) : brl(k.valor); }
  function textoVista(k) { return Number(k.parcela) > 0 ? 'ou ' + brl(k.valor) + ' à vista' : 'à vista'; }
  function precoKitHtml(k) {
    return '<span class="plk-parc">' + esc(textoParc(k)) + '</span><span class="plk-vista">' + esc(textoVista(k)) + '</span>';
  }

  function aplicaKit(k) {
    kitEscolhido = { nome: k.nome, valor: Number(k.valor) || 0, parcela: Number(k.parcela) || 0 };
    var pp = document.getElementById('pl-kit-preco');
    if (pp) pp.innerHTML = precoKitHtml(k);
    var b = document.querySelector('.vp-barra > div > b');
    if (b) {
      b.textContent = brl(k.valor); // escondido; é o valor que vai para a sacola e o subtotal da grade
      var bp = b.parentNode.querySelector('.plk-barra');
      if (!bp) { bp = document.createElement('div'); bp.className = 'plk-barra'; b.parentNode.appendChild(bp); }
      bp.innerHTML = precoKitHtml(k);
    }
    atualizaResumoModelos();
  }

  function limpaKits() {
    document.documentElement.classList.remove('pl-com-kit');
    ['pl-kits', 'pl-kit-preco'].forEach(function (id) { var el = document.getElementById(id); if (el) el.remove(); });
    var bp = document.querySelector('.plk-barra'); if (bp) bp.remove();
    kitEscolhido = null;
  }

  function montaKits() {
    var dir = document.querySelector('.vp-dir');
    var p = dir ? produtoAtual() : null;
    var lista = kitsDe(p);
    var atual = document.getElementById('pl-kits');
    if (!lista.length) { if (atual || kitEscolhido) limpaKits(); return; }
    if (atual && dir.contains(atual) && atual.getAttribute('data-p') === String(p.id)) {
      // a vitrine pode redesenhar a barra de baixo: recoloca o preço do kit
      if (kitEscolhido && !document.querySelector('.plk-barra')) aplicaKit(kitEscolhido);
      return;
    }
    limpaKits();
    if (!document.getElementById('pl-kits-css')) {
      var st = document.createElement('style'); st.id = 'pl-kits-css'; st.textContent = CSS_KITS; document.head.appendChild(st);
    }
    document.documentElement.classList.add('pl-com-kit');

    var precos = dir.querySelector('.vp-precos');
    var pp = document.createElement('div');
    pp.id = 'pl-kit-preco';
    var titulo = dir.querySelector('h1');
    if (precos) precos.parentNode.insertBefore(pp, precos);
    else if (titulo) titulo.parentNode.insertBefore(pp, titulo.nextSibling);
    else dir.appendChild(pp);

    var box = document.createElement('div');
    box.id = 'pl-kits';
    box.setAttribute('data-p', String(p.id));
    box.innerHTML = '<span class="plk-tit">' + esc(TEXTO.kits) + '</span><div class="plk-grade">' + lista.map(function (k, i) {
      return '<button type="button" data-plk="' + i + '"><span class="plk-nome">' + esc(k.nome) + '</span>' + precoKitHtml(k) + '</button>';
    }).join('') + '</div>';
    var depois = dir.querySelector('.vp-parc') || precos || pp;
    depois.parentNode.insertBefore(box, depois.nextSibling);

    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plk]');
      if (!b) return;
      box.querySelectorAll('[data-plk]').forEach(function (x) { x.classList.toggle('on', x === b); });
      aplicaKit(lista[Number(b.getAttribute('data-plk'))]);
    });
    box.querySelector('[data-plk]').click(); // começa com a primeira opção
  }

  // ── Faixa de depoimentos ──────────────────────────────────────────────
  // Entra na grade como uma linha inteira, depois da linha que tem o 3º produto
  // (no celular com 2 por linha fica depois do 4º, para não deixar buraco).
  var depoPausaAte = 0;

  function estiloDepo() {
    if (document.getElementById('pl-depo-css')) return;
    var st = document.createElement('style');
    st.id = 'pl-depo-css';
    st.textContent =
      '#pl-depo{grid-column:1/-1;margin:6px 0 10px;padding:16px 0 4px;border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1)}' +
      '#pl-depo .pld-topo{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:12px}' +
      '#pl-depo h3{margin:0;font:700 19px/1.2 "Bricolage Grotesque",system-ui,sans-serif;color:inherit}' +
      '#pl-depo p{margin:3px 0 0;font:500 13px/1.3 "Plus Jakarta Sans",system-ui,sans-serif;opacity:.7}' +
      '#pl-depo .pld-setas{display:flex;gap:8px;flex:none}' +
      '#pl-depo .pld-setas button{width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:transparent;color:inherit;font:600 22px/1 system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;padding:0 0 3px}' +
      '#pl-depo .pld-setas button:hover{background:rgba(255,255,255,.1)}' +
      '#pl-depo .pld-trilho{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:10px}' +
      '#pl-depo .pld-trilho::-webkit-scrollbar{display:none}' +
      '#pl-depo .pld-item{flex:0 0 var(--pld-w,220px);margin:0;scroll-snap-align:start;background:#141014;border-radius:16px;overflow:hidden;cursor:zoom-in}' +
      '#pl-depo .pld-item img{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;object-position:top}' +
      '#pl-depo figcaption{padding:10px 12px 12px;font:500 13px/1.35 "Plus Jakarta Sans",system-ui,sans-serif}' +
      '#pl-depo figcaption span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '#pl-depo figcaption b{display:block;margin-top:4px;font-weight:700;color:#f9a8d4}' +
      '#pl-depo .pld-pontos{display:flex;justify-content:center;gap:6px;margin:2px 0 6px}' +
      '#pl-depo .pld-pontos i{width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.3);transition:all .3s}' +
      '#pl-depo .pld-pontos i.on{width:18px;background:#ec4899}' +
      '#pl-depo-zoom{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.88);display:grid;place-items:center;padding:20px;cursor:zoom-out}' +
      '#pl-depo-zoom img{max-width:min(92vw,560px);max-height:88vh;border-radius:14px}' +
      '@media (max-width:600px){#pl-depo .pld-setas{display:none}#pl-depo h3{font-size:17px}}';
    document.head.appendChild(st);
  }

  function criaFaixa() {
    estiloDepo();
    var f = document.createElement('section');
    f.id = 'pl-depo';
    f.setAttribute('aria-label', 'Depoimentos de clientes');
    f.innerHTML =
      '<div class="pld-topo"><div><h3>' + esc(DEPO.titulo) + '</h3><p>' + esc(DEPO.sub) + '</p></div>' +
      '<div class="pld-setas"><button type="button" data-pld="-1" aria-label="Anterior">‹</button>' +
      '<button type="button" data-pld="1" aria-label="Próximo">›</button></div></div>' +
      '<div class="pld-trilho">' + DEPOIMENTOS.map(function (d, i) {
        var leg = (d.texto ? '<span>“' + esc(d.texto) + '”</span>' : '') + (d.nome ? '<b>' + esc(d.nome) + '</b>' : '');
        return '<figure class="pld-item" data-pld-i="' + i + '"><img loading="lazy" decoding="async" src="' + esc(d.foto) +
          '" alt="' + esc(d.nome ? 'Depoimento de ' + d.nome : 'Depoimento de cliente') + '">' +
          (leg ? '<figcaption>' + leg + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>' +
      '<div class="pld-pontos">' + DEPOIMENTOS.map(function (d, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>';

    f.addEventListener('click', function (e) {
      var seta = e.target.closest('[data-pld]');
      if (seta) { e.stopPropagation(); depoPausaAte = Date.now() + 8000; andaFaixa(f, +seta.getAttribute('data-pld')); return; }
      var item = e.target.closest('[data-pld-i]');
      if (item) { e.stopPropagation(); abreDepo(DEPOIMENTOS[+item.getAttribute('data-pld-i')]); }
    });
    // pausa enquanto a cliente mexe na faixa
    f.addEventListener('mouseenter', function () { depoPausaAte = Infinity; });
    f.addEventListener('mouseleave', function () { depoPausaAte = 0; });
    f.addEventListener('touchstart', function () { depoPausaAte = Date.now() + 8000; }, { passive: true });
    var trilho = f.querySelector('.pld-trilho');
    trilho.addEventListener('scroll', function () { marcaPonto(f); }, { passive: true });
    return f;
  }

  function passoFaixa(f) {
    var item = f.querySelector('.pld-item');
    return item ? item.getBoundingClientRect().width + 16 : 0;
  }

  function andaFaixa(f, dir) {
    var t = f.querySelector('.pld-trilho');
    var max = t.scrollWidth - t.clientWidth;
    var suave = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    var alvo;
    if (dir > 0 && t.scrollLeft >= max - 4) alvo = 0;          // chegou ao fim: volta ao começo
    else if (dir < 0 && t.scrollLeft <= 4) alvo = max;         // no começo e voltou: vai ao fim
    else alvo = Math.round(t.scrollLeft / passoFaixa(f) + dir) * passoFaixa(f);
    t.scrollTo({ left: alvo, behavior: suave });
  }

  function marcaPonto(f) {
    var t = f.querySelector('.pld-trilho');
    var pontos = f.querySelectorAll('.pld-pontos i');
    var max = t.scrollWidth - t.clientWidth;
    var n = t.scrollLeft >= max - 4 ? pontos.length - 1 : Math.round(t.scrollLeft / (passoFaixa(f) || 1));
    for (var i = 0; i < pontos.length; i++) pontos[i].classList.toggle('on', i === n);
  }

  function abreDepo(d) {
    if (!d) return;
    var z = document.createElement('div');
    z.id = 'pl-depo-zoom';
    z.innerHTML = '<img src="' + esc(d.foto) + '" alt="">';
    function fecha() { z.remove(); document.removeEventListener('keydown', tecla); }
    function tecla(e) { if (e.key === 'Escape') fecha(); }
    z.addEventListener('click', fecha);
    document.addEventListener('keydown', tecla);
    document.body.appendChild(z);
  }

  function montaDepoimentos() {
    var faixa = document.getElementById('pl-depo');
    var grade = document.querySelector('.va-grade');
    if (!DEPOIMENTOS.length || !grade) { if (faixa) faixa.remove(); return; }
    var cards = grade.querySelectorAll(':scope > .va-card');
    var cols = getComputedStyle(grade).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    var depois = Math.ceil(3 / cols) * cols;
    if (cards.length <= depois) { if (faixa) faixa.remove(); return; } // poucos produtos (ex.: busca)
    if (!faixa) faixa = criaFaixa();
    var alvo = cards[depois - 1];
    if (alvo.nextElementSibling !== faixa) alvo.after(faixa);
    var foto = cards[0].querySelector('.ft') || cards[0];
    var w = Math.round(foto.getBoundingClientRect().width);
    if (w && faixa.style.getPropertyValue('--pld-w') !== w + 'px') faixa.style.setProperty('--pld-w', w + 'px');
  }

  // passa sozinho a cada DEPO.segundos (para quando a aba está escondida ou a cliente está mexendo)
  if (LIGAR.depoimentos && DEPOIMENTOS.length) {
    setInterval(function () {
      var f = document.getElementById('pl-depo');
      if (!f || document.hidden || Date.now() < depoPausaAte || !f.offsetParent) return;
      andaFaixa(f, 1);
    }, DEPO.segundos * 1000);
  }

  // Área do lojista: a Intimíssima não tem provas virtuais, então somem "Meu plano" e "Provador".
  function escondePlano() {
    if (!document.getElementById('pl-sem-plano')) {
      var st = document.createElement('style');
      st.id = 'pl-sem-plano';
      st.textContent = '.admin-menu-btn[data-aba="plano"],.admin-aba[data-aba="plano"],' +
        '.admin-menu-btn[data-aba="bloqueios"],.admin-aba[data-aba="bloqueios"]{display:none!important}';
      document.head.appendChild(st);
    }
    // se uma dessas abas estiver aberta, volta para "Produtos"
    var ativo = document.querySelector('.admin-menu-btn.ativo[data-aba="plano"],.admin-menu-btn.ativo[data-aba="bloqueios"]');
    var produtos = document.querySelector('.admin-menu-btn[data-aba="produtos"]');
    if (ativo && produtos) produtos.click();
  }

  function ajustaTudo() {
    instalaCaptura();
    if (SLUG === 'intimissima') escondePlano();   // Lily paga plano: mantém a aba dela
    if (LIGAR.textos) {
      ajustaAtendimento();
      ajustaBusca();
      ajustaSemResultado();
      ajustaMeusProdutos();
    }
    if (LIGAR.depoimentos) montaDepoimentos();
    if (LIGAR.kits) montaKits();
    if (LIGAR.modelos) montaModelos();
    if (LIGAR.sacola) {
      ajustaBotaoPagina();
      montaUI();
      ajustaBotoesCard();
    }
  }

  // A vitrine redesenha ao filtrar e trocar de tela, então reaplica os ajustes.
  // Cada ajuste só mexe no que ainda está diferente, então não entra em loop.
  var agendado = false;
  function agenda() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(function () { agendado = false; ajustaTudo(); });
  }
  new MutationObserver(agenda).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  agenda();
})();
