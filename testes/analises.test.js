'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['leitor', 'analises', 'metricas', 'textos', 'excel']) require(`../public/js/${f}.js`);
const { leitor, analises, metricas, textos, excel } = Planilha;

const dia = (n) => new Date(Date.UTC(2026, 0, 1) + n * 864e5);
const serie = (quantos, impressoes, novos = () => 1) => ({
  diario: Array.from({ length: quantos }, (_, i) => ({ data: dia(i), impressoes: impressoes(i), engajamentos: 2 })),
  seguidores: Array.from({ length: quantos }, (_, i) => ({ data: dia(i), novos: novos(i) }))
});
const post = (n, impressoes, engajamentos = 1) => ({ endereco: 'https://www.linkedin.com/x' + n, data: dia(n), impressoes, engajamentos });

test('compara os últimos dias com os anteriores, sem misturar as pontas', () => {
  const r = analises.comparar(serie(60, (i) => (i < 30 ? 10 : 20)), 30);
  const imp = r.linhas.find((l) => l.chave === 'impressoes');
  assert.deepEqual([imp.antes, imp.agora, imp.variacao], [300, 600, 100]);
  assert.equal(r.linhas.find((l) => l.chave === 'engajamentos').variacao, 0);
  assert.equal(+r.agora[0], +dia(30)); assert.equal(+r.agora[1], +dia(59)); assert.equal(+r.antes[0], +dia(0)); assert.equal(+r.antes[1], +dia(29));
});

test('não compara sem dados dos dois lados nem inventa variação sobre zero', () => {
  assert.equal(analises.comparar(serie(59, () => 1), 30), null);
  assert.equal(analises.comparar({}, 30), null);
  assert.equal(analises.comparar(serie(60, (i) => (i < 30 ? 0 : 5)), 30).linhas[0].variacao, null);
});

test('a meta usa o ritmo recente e trata cada situação', () => {
  const { seguidores } = serie(200, () => 1, (i) => (i < 110 ? 50 : 2)), meta = (alvo, s = seguidores) => analises.meta({ seguidores: s, total: 1000 }, alvo);
  const r = meta(1100);
  assert.deepEqual([r.situacao, r.faltam, r.porDia, r.espera, r.base], ['prevista', 100, 2, 50, 90]); assert.equal(+r.data, +dia(249));
  assert.equal(meta(1000).situacao, 'atingida'); assert.equal(meta(0).situacao, 'sem-alvo'); assert.equal(meta(NaN).situacao, 'sem-alvo');
  assert.equal(meta(9000).situacao, 'longe'); assert.equal(meta(2000, serie(60, () => 1, () => 0).seguidores).situacao, 'parado');
  assert.equal(meta(2000, seguidores.slice(0, 27)).situacao, 'sem-dados');
});

test('ordena os posts e não inventa taxa sem impressões', () => {
  const lista = [post(1, 100, 5), post(2, 300, 3), { ...post(3, null, 9) }];
  assert.deepEqual(analises.ranking(lista).map((x) => x.impressoes), [300, 100]);
  assert.deepEqual(analises.ranking(lista, 'taxa').map((x) => x.taxa), [5, 1]);
  assert.equal(analises.ranking(lista, 'engajamentos')[0].engajamentos, 9);
});

test('só aponta o dia dos melhores posts quando ele se destaca', () => {
  const semanas = (dias) => dias.map((d, i) => post(d + i * 7, 100 + i));
  assert.deepEqual(analises.diaDosPosts(semanas([0, 0, 0, 0, 0, 1, 2, 3, 4, 5])), { dia: 4, quantos: 5, de: 10 });
  assert.equal(analises.diaDosPosts(semanas([0, 0, 0, 1, 1, 2, 2, 3, 4, 5])), null);
  assert.equal(analises.diaDosPosts(semanas([0, 0, 0, 0, 1, 1, 1, 1, 4, 5])), null);
  assert.equal(analises.diaDosPosts(semanas([0, 0, 0, 0, 0])), null);
});

test('avisa quando poucos dias carregaram o ano', () => {
  assert.equal(analises.concentracao(serie(100, (i) => (i < 10 ? 90 : 10)).diario), 50);
  assert.equal(analises.concentracao(serie(50, () => 10).diario), null);
  const titulos = (f) => metricas.calcular({ estatisticas: { ...serie(200, f), publico: {} } }).dicas.map((d) => d.titulo);
  assert.ok(titulos((i) => (i < 10 ? 900 : 10)).includes('Poucos dias carregaram o ano'));
  assert.ok(!titulos(() => 10).includes('Poucos dias carregaram o ano'));
});

test('as dicas não se contradizem', () => {
  const dicas = (funil) => metricas.calcular({ funil }).dicas.map((d) => d.titulo);
  assert.deepEqual(dicas({ candidaturas: 2, respostas: 2, entrevistas: 2 }), []);
  assert.deepEqual(dicas({ candidaturas: 10, respostas: 0, entrevistas: 0 }), ['Onde a busca trava']);
  const e = { ...serie(70, () => 100), publicacoes: [], publico: { senioridade: [{ nome: 'Diretor', valor: 0, menosDeUm: true }] } };
  const m = metricas.calcular({ estatisticas: e });
  assert.equal(m.numeros.diaForte, undefined); assert.ok(!m.dicas.some((d) => /Quem decide/.test(d.titulo)));
});

test('milhão no singular até 1,9 e plural a partir de 2', () => {
  const f = (n) => metricas.porExtenso(n, 'impressões');
  assert.equal(f(1300000), '1,3 milhão de impressões'); assert.equal(f(2000000), '2 milhões de impressões'); assert.equal(f(1500000000), '1,5 bilhão de impressões');
  assert.equal(f(12400), '12,4 mil impressões'); assert.equal(f(950), '950 impressões');
});

test('os textos usam só números que existem', () => {
  const m = metricas.calcular({ estatisticas: { ...serie(70, () => 100), publicacoes: [], publico: {}, totalSeguidores: 1234 } });
  for (const k of Object.keys(textos.ESTILOS)) { const t = textos.post(m, k); assert.match(t, /• 7 mil impressões/); assert.match(t, /1\.234 seguidores/); assert.doesNotMatch(t, /undefined|NaN|alcançadas/); }
  assert.equal(textos.post(metricas.calcular({}), 'direto'), '');
});

test('todo número do catálogo tem explicação', () => {
  assert.deepEqual(Object.keys(metricas.CATALOGO).filter((k) => !metricas.EXPLICA[k]), []);
});

test('o relatório tem as abas e protege o texto', async () => {
  const e = { ...serie(40, (i) => i), publicacoes: [post(3, 50, 4)], publico: { empresa: [{ nome: 'Silva & Filhos <Ltda>', valor: 2 }, { nome: 'X', valor: 0, menosDeUm: true }] }, totalSeguidores: 10 };
  const m = metricas.calcular({ estatisticas: e }), abas = excel.abas(m);
  assert.deepEqual(abas.map((a) => a.nome), ['Resumo', 'Por mês', 'Por dia', 'Posts', 'Público']);
  assert.deepEqual(abas[4].linhas.slice(1), [['Quem segue você', 'Empresa', 'Silva & Filhos <Ltda>', 2], ['Quem segue você', 'Empresa', 'X', 'menos de 1']]);
  const blob = excel.gerar(m), texto = await blob.text();
  assert.match(texto, /Silva &amp; Filhos &lt;Ltda&gt;/); assert.equal(new DataView(await blob.arrayBuffer()).getUint32(0, true), 0x04034b50);
  /* O próprio leitor do site abre o arquivo gerado e reconhece os dias. */
  const { estatisticas } = await leitor.lerArquivo(new File([blob], 'r.xlsx')); assert.equal(estatisticas.diario.length, 40);
});
