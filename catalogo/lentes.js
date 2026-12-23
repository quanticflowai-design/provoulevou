/* Lentes por loja do catálogo + regra de grau (função pura, sem DOM).
   Hoje só a Magrini (Haytek, visão simples acabada). Grade = faixas em que a
   lente existe pronta; cada linha da tabela do fornecedor vira uma faixa.
   Convenção: cilíndrico NEGATIVO (receita com cil + é transposta antes). */
(function () {
  // faixa: esférico de a..b, cilíndrico de c..d (ordem tanto faz)
  function f(esfA, esfB, cilA, cilB) {
    return { esfMin: Math.min(esfA, esfB), esfMax: Math.max(esfA, esfB),
             cilMin: Math.min(cilA, cilB), cilMax: Math.max(cilA, cilB) };
  }
  // tratamentos que a cliente escolhe
  const TRATAMENTOS = [
    { id: 'antirreflexo', nome: 'Antirreflexo', desc: 'Menos reflexo e brilho. O básico bem feito.' },
    { id: 'blue', nome: 'Antirreflexo + filtro de luz azul', desc: 'Menos reflexo e proteção contra a luz das telas (celular e computador).' },
    { id: 'foto', nome: 'Fotossensível', desc: 'Escurece no sol e clareia dentro de casa.' },
    { id: 'foto_blue', nome: 'Fotossensível + luz azul', desc: 'Escurece no sol e filtra a luz das telas.' },
    { id: 'basica', nome: 'Básica antirrisco', desc: 'Sem antirreflexo. Pode ser tingida (lente colorida).' }
  ];

  const MAIS_POS = f(0.25, 6, 0, -4);       // +0,25 a +6,00 | cil até -4,00
  const MAGRINI = [
    { id: 'h156-ar-verde', trat: 'antirreflexo', indice: '1.56', nome: 'Haytek 1.56 com Antirreflexo (reflexo verde)',
      faixas: [MAIS_POS, f(0, -6, -2.25, -4), f(0, -6, 0, -2)] },
    { id: 'h156-fa-verde', trat: 'blue', indice: '1.56', nome: 'Haytek 1.56 Filtro Azul com Antirreflexo (reflexo verde)',
      faixas: [MAIS_POS, f(0, -6, 0, -4)] },
    { id: 'h156-sc-fa-verde', trat: 'blue', indice: '1.56', nome: 'Haytek 1.56 Super Cilindro Filtro Azul com Antirreflexo (reflexo verde)',
      faixas: [f(0, -6, -4.25, -6)] },
    { id: 'h156-fa-azul', trat: 'blue', indice: '1.56', nome: 'Haytek 1.56 Filtro Azul com Antirreflexo (reflexo azul)',
      faixas: [f(0.25, 4, 0, -4), f(0, -4, 0, -4)] },
    { id: 'h156-foto-verde', trat: 'foto', indice: '1.56', nome: 'Haytek 1.56 Fotossensível com Antirreflexo (reflexo verde)',
      faixas: [f(0.25, 4, 0, -4), f(0, -4, 0, -4)] },
    { id: 'h156-fa-foto-azul', trat: 'foto_blue', indice: '1.56', nome: 'Haytek 1.56 Filtro Azul Fotossensível com Antirreflexo (reflexo azul)',
      faixas: [f(0.25, 4, 0, -4), f(0, -4, 0, -4)] },
    { id: 'h159-poli-tingivel', trat: 'basica', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato Antirrisco Tingível',
      faixas: [MAIS_POS, f(0, -6, 0, -4)] },
    { id: 'h159-poli-ar-verde', trat: 'antirreflexo', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato com Antirreflexo (reflexo verde)',
      faixas: [MAIS_POS, f(0, -6, 0, -4)] },
    { id: 'h159-poli-fa-verde', trat: 'blue', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato Filtro Azul com Antirreflexo (reflexo verde)',
      faixas: [MAIS_POS, f(0, -6, 0, -4)] },
    { id: 'h159-poli-fa-azul', trat: 'blue', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato Filtro Azul com Antirreflexo (reflexo azul)',
      faixas: [MAIS_POS, f(0, -6, 0, -4)] },
    { id: 'h159-poli-foto-verde', trat: 'foto', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato Fotossensível com Antirreflexo (reflexo verde)',
      faixas: [f(0.25, 4, 0, -4), f(0, -4, 0, -4)] },
    { id: 'h159-poli-fa-foto-azul', trat: 'foto_blue', indice: '1.59 Poli', nome: 'Haytek 1.59 Policarbonato Filtro Azul Fotossensível com Antirreflexo (reflexo azul)',
      faixas: [f(0.25, 4, 0, -4), f(0, -4, 0, -4)] },
    { id: 'h161-ar-verde', trat: 'antirreflexo', indice: '1.61', nome: 'Haytek 1.61 com Antirreflexo (reflexo verde)',
      faixas: [f(0.25, 4, 0, -4), f(0, -6, 0, -4)] },
    { id: 'h161-fa-azul', trat: 'blue', indice: '1.61', nome: 'Haytek 1.61 Filtro Azul com Antirreflexo (reflexo azul)',
      faixas: [f(0.25, 4, 0, -4), f(0, -6, 0, -4)] }
  ];
  // 1.67 asférica: mesma grade nas 4 versões
  const G167 = [f(0.25, 6, 0, -4), f(0, -8, 0, -4), f(-8.25, -10, 0, -3)];
  [['h167-ar-verde', 'antirreflexo', 'com Antirreflexo (reflexo verde)'],
   ['h167-fa-verde', 'blue', 'Filtro Azul com Antirreflexo Super-hidrofóbico (reflexo verde)'],
   ['h167-fa-azul', 'blue', 'Filtro Azul com Antirreflexo Super-hidrofóbico (reflexo azul)'],
   ['h167-foto-verde', 'foto', 'Fotossensível com Antirreflexo Super-hidrofóbico (reflexo verde)']
  ].forEach(([id, trat, resto]) => MAGRINI.push({ id, trat, indice: '1.67', nome: 'Haytek 1.67 Asférica ' + resto, faixas: G167 }));
  MAGRINI.push({ id: 'h174-fa-verde', trat: 'blue', indice: '1.74', nome: 'Haytek 1.74 Asférica Filtro Azul com Antirreflexo Super-hidrofóbico (reflexo verde)',
    faixas: [f(-10.25, -13, 0, -2), f(-13.25, -15, 0, 0), f(-6.25, -10, 0, -3), f(-1, -6, 0, -3)] });
  // preço: null = usa o produto de lente cadastrado no catálogo (ex.: "Lente Monofocal 1.56").
  // Aqui só o que muda por tratamento ou não tem produto (tabela da Magrini, 29/09/2026):
  // fotossensível (fotocromática, sozinha ou com luz azul) custa mais; a 1.61 não está na vitrine.
  const PRECO_FOTO = { '1.56': 250, '1.59 Poli': 320, '1.67': 520 };
  MAGRINI.forEach(l => {
    if (l.preco === undefined) l.preco = null;
    if (/foto/.test(l.trat) && PRECO_FOTO[l.indice]) l.preco = PRECO_FOTO[l.indice];
    if (l.indice === '1.61') l.preco = 390;
  });

  const LENTES_POR_LOJA = { oticasprimemagrini: MAGRINI };
  const ORDEM_INDICE = { '1.50': 0, '1.56': 1, '1.59 Poli': 2, '1.61': 3, '1.67': 4, '1.74': 5 };
  // 30/11/2026: lentes cadastradas pelo lojista na aba Lentes do painel (pl_catalog_stores.lentes).
  // Quando a loja tem cadastro, ele vale no lugar da grade fixa acima.
  const TRAT_NOME = { antirreflexo: 'Antirreflexo', luz_azul: 'Filtro de luz azul', fotossensivel: 'Fotossensível',
    antirrisco: 'Antirrisco', tingivel: 'Tingível', polarizada: 'Polarizada' };
  const COMBO = {
    'antirreflexo': ['Antirreflexo', 'Menos reflexo e brilho. O básico bem feito.'],
    'antirreflexo+luz_azul': ['Antirreflexo + filtro de luz azul', 'Menos reflexo e proteção contra a luz das telas (celular e computador).'],
    'antirreflexo+fotossensivel': ['Fotossensível', 'Escurece no sol e clareia dentro de casa.'],
    'antirreflexo+luz_azul+fotossensivel': ['Fotossensível + luz azul', 'Escurece no sol e filtra a luz das telas.'],
    'antirrisco+tingivel': ['Básica antirrisco', 'Sem antirreflexo. Pode ser tingida (lente colorida).']
  };
  const ORDEM_TRAT = ['antirreflexo', 'luz_azul', 'fotossensivel', 'antirrisco', 'tingivel', 'polarizada'];
  const DB = {};          // slug -> lentes normalizadas
  const TRAT_LOJA = {};   // slug -> [{id,nome,desc}]
  function chaveTrat(arr) {
    const a = (arr || []).slice().sort((x, y) => ORDEM_TRAT.indexOf(x) - ORDEM_TRAT.indexOf(y));
    return a.length ? a.join('+') : 'sem_tratamento';
  }
  function nomeTrat(k) {
    if (COMBO[k]) return COMBO[k][0];
    if (k === 'sem_tratamento') return 'Lente simples';
    return k.split('+').map(t => TRAT_NOME[t] || t).join(' + ');
  }
  function registra(slug, lista) {
    if (!Array.isArray(lista)) { delete DB[slug]; delete TRAT_LOJA[slug]; return; }
    const ok = lista.filter(l => l && l.ativo !== false && Array.isArray(l.faixas)).map(l => ({
      id: String(l.id), nome: String(l.nome || ''), tipo: l.tipo || 'visao_simples', indice: String(l.indice || ''),
      trat: chaveTrat(l.trat), trats: l.trat || [], faixas: l.faixas.map(f => ({ esfMin: +f.esfMin, esfMax: +f.esfMax, cilMin: +f.cilMin, cilMax: +f.cilMax })),
      add_min: l.add_min == null ? null : +l.add_min, add_max: l.add_max == null ? null : +l.add_max,
      preco: l.preco == null ? null : +l.preco, precoDe: l.precoDe ? +l.precoDe : null,
      prazo: l.prazo || '', desc: l.desc || '', img: l.img || null }));
    DB[slug] = ok;
    const vistos = {};
    ok.filter(l => l.tipo === 'visao_simples').forEach(l => {
      if (!vistos[l.trat]) vistos[l.trat] = { id: l.trat, nome: nomeTrat(l.trat), desc: COMBO[l.trat] ? COMBO[l.trat][1] : '', min: Infinity };
      if (l.preco != null) vistos[l.trat].min = Math.min(vistos[l.trat].min, l.preco);
    });
    TRAT_LOJA[slug] = Object.values(vistos).sort((a, b) => a.min === b.min ? 0 : a.min - b.min);
  }
  const usaDB = slug => Object.prototype.hasOwnProperty.call(DB, slug);
  function todas(slug) { return usaDB(slug) ? DB[slug] : (LENTES_POR_LOJA[slug] || []); }
  function tratamentos(slug) { return usaDB(slug) ? TRAT_LOJA[slug] : (LENTES_POR_LOJA[slug] ? TRATAMENTOS : []); }
  function temLentes(slug) { return todas(slug).length > 0; }
  function temMultifocal(slug) { return todas(slug).some(l => l.tipo === 'multifocal' || l.tipo === 'ocupacional'); }
  function lente(slug, id) { return todas(slug).find(l => l.id === id) || null; }

  // receita com cilíndrico positivo -> forma negativa (mesma lente, outra escrita)
  function transpoe(esf, cil) {
    esf = Number(esf) || 0; cil = Number(cil) || 0;
    return cil > 0 ? { esf: esf + cil, cil: -cil } : { esf, cil };
  }
  function olhoCabe(lente, esf, cil) {
    if (!lente.faixas.length) return true; // 23/12/2026: lente sem faixa serve para qualquer grau (a ótica confirma)
    const o = transpoe(esf, cil);
    return lente.faixas.some(x => o.esf >= x.esfMin - 1e-9 && o.esf <= x.esfMax + 1e-9 &&
                                  o.cil >= x.cilMin - 1e-9 && o.cil <= x.cilMax + 1e-9);
  }
  function cabe(lente, r) {
    if (!(olhoCabe(lente, r.odEsf, r.odCil) && olhoCabe(lente, r.oeEsf, r.oeCil))) return false;
    if (lente.tipo === 'multifocal' || lente.tipo === 'ocupacional') {
      const ad = Number(r.adicao) || 0;
      if (!ad) return false;
      if (lente.add_min != null && ad < lente.add_min - 1e-9) return false;
      if (lente.add_max != null && ad > lente.add_max + 1e-9) return false;
    }
    return true;
  }
  const ehMulti = l => l.tipo === 'multifocal' || l.tipo === 'ocupacional';
  /* Lentes que servem nos DOIS olhos: no tratamento escolhido (visão simples) ou todas
     as multifocais (trat = 'multifocal'). Da mais simples (índice menor) pra mais fina. */
  function lentesQueServem(slug, trat, receita) {
    return todas(slug).filter(l => (trat === 'multifocal' ? ehMulti(l) : (!ehMulti(l) && l.tipo !== 'sem_grau' && l.trat === trat)) && cabe(l, receita))
      .sort((a, b) => (a.faixas.length ? 0 : 1) - (b.faixas.length ? 0 : 1) || (ORDEM_INDICE[a.indice] ?? 9) - (ORDEM_INDICE[b.indice] ?? 9) || (a.preco || 0) - (b.preco || 0));
  }
  /* Tratamentos que têm pelo menos 1 lente pra esse grau (pra avisar antes). */
  function tratamentosQueServem(slug, receita) {
    const ls = todas(slug);
    return tratamentos(slug).filter(t => ls.some(l => !ehMulti(l) && l.trat === t.id && l.faixas.length && cabe(l, receita))).map(t => t.id);
  }

  const api = { LENTES_POR_LOJA, TRATAMENTOS, registra, tratamentos, temLentes, temMultifocal, lente, nomeTrat,
    lentesQueServem, tratamentosQueServem, transpoe, cabe };
  if (typeof window !== 'undefined') window.PLLentes = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
