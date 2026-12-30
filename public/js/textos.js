/* Textos prontos para acompanhar o cartão. O que só a pessoa sabe fica entre colchetes. */
(function (raiz) {
  'use strict';
  const P = raiz.Planilha = raiz.Planilha || {};

  const ESTILOS = { direto: 'Direto', aprendizado: 'O que aprendi', vaga: 'Busco vaga' };

  function linhas(n) {
    const { porExtenso, inteiro, decimal } = P.metricas, l = [];
    if (n.impressoes) l.push(porExtenso(n.impressoes, 'impressões'));
    if (n.alcance) l.push(porExtenso(n.alcance, 'pessoas alcançadas'));
    if (n.engajamentos > 0) l.push(porExtenso(n.engajamentos, 'reações, comentários e outras interações'));
    if (n.totalSeguidores) l.push(inteiro(n.totalSeguidores) + ' seguidores');
    if (n.taxaEngajamento > 0) l.push(decimal(n.taxaEngajamento, 2) + '% de engajamento');
    return l.slice(0, 4).map((x) => '• ' + x).join('\n');
  }

  const MODELOS = {
    direto: (m, numeros) => `Meu ${m.ano} no LinkedIn em números:\n\n${numeros}\n\nValeu a quem leu, comentou e compartilhou.\n\nE o seu ano por aqui, como foi?`,
    aprendizado: (m, numeros) => `Abri a planilha do meu ${m.ano} no LinkedIn. O resultado:\n\n${numeros}\n\nO que mais funcionou: [tema ou formato que rendeu mais].\nO que não funcionou: [o que você tentou e não rendeu].\nO que vou fazer diferente: [uma mudança concreta].\n\nQual foi o seu maior aprendizado por aqui?`,
    vaga: (m, numeros) => `Estou em busca de uma oportunidade como [cargo].\n\nO que eu faço: [problema que você resolve, em uma frase].\nUm resultado: [o que você entregou, com número].\n\nMeu ${m.ano} no LinkedIn:\n\n${numeros}\n\nSe souber de uma vaga ou puder me indicar, me chame por mensagem.`
  };

  function post(m, estilo) {
    const numeros = linhas(m.numeros);
    return numeros ? MODELOS[estilo](m, numeros) : '';
  }

  P.textos = { ESTILOS, post };
})(typeof globalThis !== 'undefined' ? globalThis : this);
