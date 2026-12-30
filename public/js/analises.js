/* Comparação de períodos, meta de seguidores e ranking de posts. Só contas, sem tela. */
(function (raiz) {
  'use strict';
  const P = raiz.Planilha = raiz.Planilha || {};
  const DIA = 864e5;
  const soma = (lista, campo) => lista.reduce((a, x) => a + x[campo], 0);
  const entre = (lista, de, ate) => lista.filter((x) => +x.data >= de && +x.data <= ate);
  const extremos = (lista) => { const d = lista.map((x) => +x.data); return [Math.min(...d), Math.max(...d)]; };
  const variacao = (agora, antes) => (antes > 0 ? (agora / antes - 1) * 100 : null);

  /* Últimos N dias contra os N anteriores. Sem dados para os dois lados, não compara. */
  function comparar({ diario = [], seguidores = [] }, dias) {
    if (!diario.length) return null;
    const [inicio, fim] = extremos(diario), meio = fim - (dias - 1) * DIA, comeco = meio - dias * DIA;
    if (inicio > comeco) return null;
    const lado = (de, ate) => {
      const d = entre(diario, de, ate), impressoes = soma(d, 'impressoes'), engajamentos = soma(d, 'engajamentos');
      return { impressoes, engajamentos, taxa: impressoes > 0 ? engajamentos / impressoes * 100 : null, seguidores: seguidores.length ? soma(entre(seguidores, de, ate), 'novos') : null };
    };
    const agora = lado(meio, fim), antes = lado(comeco, meio - DIA);
    const linhas = [['Impressões', 'impressoes'], ['Engajamentos', 'engajamentos'], ['Taxa de engajamento', 'taxa'], ['Novos seguidores', 'seguidores']]
      .filter(([, c]) => agora[c] != null && antes[c] != null)
      .map(([nome, c]) => ({ nome, chave: c, agora: agora[c], antes: antes[c], variacao: variacao(agora[c], antes[c]) }));
    return { linhas, agora: [new Date(meio), new Date(fim)], antes: [new Date(comeco), new Date(meio - DIA)] };
  }

  /* Projeta a data da meta pelo ritmo dos últimos 90 dias (ou do que houver, a partir de 28). */
  function meta({ seguidores = [], total }, alvo) {
    if (total == null || seguidores.length < 28) return { situacao: 'sem-dados' };
    if (!(alvo > 0)) return { situacao: 'sem-alvo' };
    if (alvo <= total) return { situacao: 'atingida' };
    const [inicio, fim] = extremos(seguidores), de = Math.max(inicio, fim - 89 * DIA), dias = Math.round((fim - de) / DIA) + 1;
    const porDia = soma(entre(seguidores, de, fim), 'novos') / dias, faltam = alvo - total;
    if (porDia <= 0) return { situacao: 'parado', faltam };
    const espera = Math.ceil(faltam / porDia);
    return { situacao: espera > 3650 ? 'longe' : 'prevista', faltam, porDia, espera, base: dias, data: new Date(fim + espera * DIA) };
  }

  function ranking(publicacoes = [], ordem = 'impressoes', quantos = 10) {
    return publicacoes
      .map((x) => ({ ...x, taxa: x.impressoes > 0 && x.engajamentos != null ? x.engajamentos / x.impressoes * 100 : null }))
      .filter((x) => x[ordem] != null)
      .sort((a, b) => b[ordem] - a[ordem])
      .slice(0, quantos);
  }

  /* Em que dia da semana saíram os posts de melhor resultado (0 = domingo). */
  function diaDosPosts(publicacoes = []) {
    const melhores = ranking(publicacoes);
    if (melhores.length < 8) return null;
    const conta = Array(7).fill(0);
    for (const x of melhores) conta[x.data.getUTCDay()]++;
    const quantos = Math.max(...conta), empate = conta.filter((n) => n === quantos).length > 1;
    return empate || quantos < melhores.length * .4 ? null : { dia: conta.indexOf(quantos), quantos, de: melhores.length };
  }

  /* Que parte das impressões veio dos 10 melhores dias. Com menos de 90 dias a conta não diz nada. */
  function concentracao(diario = []) {
    const total = soma(diario, 'impressoes'); if (diario.length < 90 || total <= 0) return null;
    return soma([...diario].sort((a, b) => b.impressoes - a.impressoes).slice(0, 10), 'impressoes') / total * 100;
  }

  P.analises = { concentracao, comparar, meta, ranking, diaDosPosts };
})(typeof globalThis !== 'undefined' ? globalThis : this);
