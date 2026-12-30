/* Liga a tela às contas. Os dados vivem só nas variáveis desta página. */
(function () {
  'use strict';
  const { leitor, metricas, analises, textos, excel, cartao, cenas, gif, graficos } = Planilha;
  const $ = (id) => document.getElementById(id), { html } = graficos, { CATALOGO, EXPLICA, decimal, inteiro, curto, dataCurta } = metricas;
  const FUNIL = [['candidaturas', 'Candidaturas'], ['respostas', 'Respostas'], ['entrevistas', 'Entrevistas'], ['propostas', 'Propostas'], ['visitas', 'Visitas ao perfil'], ['buscas', 'Aparições em buscas']];
  const MODELOS = [['ano', 'Meu ano'], ['emprego', 'Quero emprego'], ['graficos', 'Gráficos']];
  const FICHAS = ['impressoes', 'alcance', 'engajamentos', 'taxaEngajamento', 'totalSeguidores', 'novosSeguidores', 'conversao', 'embalo', 'melhorDia', 'melhorMes', 'diaForte', 'melhorPublicacao', 'decisores', 'rh', 'candidaturas', 'empresasDiferentes', 'taxaResposta', 'taxaEntrevista', 'propostas', 'visitas', 'buscas', 'vagasSalvas', 'conexoes', 'convitesEnviados'];

  const exemplo = metricas.exemplo();
  let dados = exemplo, ehExemplo = true, m, foto = null, modelo = 'ano', formato = 'post', fraseEscrita = false, pedido = null, cor;
  let janela = 90, estilo = 'direto', quem = 've', celula = 'impressoes';
  const escolhas = { ano: null, emprego: null };
  let doGif = {}, graficosEscolhidos = ['semanas', 'dias'];

  /* Grupo de botões em que um fica marcado. */
  function grupo(id, opcoes, atual, aoTrocar) {
    const marcar = (k) => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.chave === String(k)); };
    $(id).replaceChildren(...opcoes.map(([k, nome]) => { const b = html('button', nome); b.type = 'button'; b.dataset.chave = k; b.onclick = () => { marcar(k); aoTrocar(k); }; return b; }));
    marcar(atual); return marcar;
  }

  const comGraficos = () => modelo === 'graficos' && !cartao.FORMATOS[formato].parado;
  const fraseDe = () => (modelo === 'emprego' ? 'Em busca de oportunidades' : 'Meu ' + m.ano);
  function blocos() {
    const tipo = modelo === 'emprego' ? 'emprego' : 'ano', lista = escolhas[tipo] ||= metricas.escolher(tipo, m.numeros).map((chave) => ({ chave }));
    while (lista.length < 4) lista.push({ chave: 'nenhum' });
    return lista;
  }
  function mostrar(b) {
    if (b.chave === 'nenhum') return { valor: '', rotulo: '' };
    if (b.chave === 'proprio') return { valor: (b.valor || '').trim(), rotulo: (b.rotulo || '').trim() };
    const [rotulo, formatar] = CATALOGO[b.chave]; return { valor: formatar(m.numeros[b.chave]), rotulo };
  }
  const estado = () => ({
    cor, foto, modelo, formato, cena: $('cena').value, nome: $('nome').value.trim(), chip: $('frase').value.trim(), exemplo: ehExemplo,
    periodo: m.periodoTexto, blocos: blocos().map(mostrar), graficos: graficosEscolhidos.filter((k) => doGif[k]).map((k) => doGif[k])
  });

  /* ---------- prévia ---------- */
  const tela = $('previa'), contexto = tela.getContext('2d'), semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  let visivel = true, atual, ultimo = 0;
  new IntersectionObserver(([x]) => { visivel = x.isIntersecting; }).observe(tela);
  function animar(agora) {
    requestAnimationFrame(animar);
    if (!atual || !visivel || pedido || agora - ultimo < 40) return;
    ultimo = agora;
    cartao.pintar(contexto, semMovimento.matches ? .7 : agora / (cartao.QUADROS * cartao.ATRASO * 10) % 1, atual);
  }
  function mudouCartao() {
    if (pedido) { pedido.abort(new DOMException('cancelado', 'AbortError')); pedido = null; botaoLivre(); }
    $('aviso-gif').textContent = '';
    if (!fraseEscrita) $('frase').value = fraseDe();
    atual = estado();
  }
  function arrumarTela() {
    const F = cartao.FORMATOS[formato], semRetrato = !!F.parado || comGraficos();
    if (tela.width !== F.L || tela.height !== F.A) { tela.width = F.L; tela.height = F.A; }
    $('moldura').dataset.formato = formato; $('placa').hidden = $('linha-foto').hidden = semRetrato;
    $('baixar-gif').hidden = $('caixa-leve').hidden = !!F.parado;
    $('baixar-png').textContent = F.parado ? 'Baixar capa do perfil' : 'Baixar imagem parada'; $('baixar-png').className = F.parado ? 'principal' : 'botao';
    $('numeros-titulo').textContent = comGraficos() ? 'Gráficos do cartão' : 'Números do cartão';
    montarNumeros(); mudouCartao();
  }

  function escolhaDeGrafico(i) {
    const r = html('label', i ? 'Gráfico de baixo' : 'Gráfico de cima'), s = html('select');
    for (const [k, g] of Object.entries(doGif)) s.add(new Option(g.titulo, k));
    s.add(new Option('Nenhum', '')); s.value = doGif[graficosEscolhidos[i]] ? graficosEscolhidos[i] : '';
    s.onchange = () => { graficosEscolhidos[i] = s.value; mudouCartao(); }; r.append(s); return r;
  }
  function escolhaDeNumero(b, i) {
    const r = html('label', 'Número ' + (i + 1)), s = html('select');
    for (const [k, [nome]] of Object.entries(CATALOGO)) if (m.numeros[k] != null) s.add(new Option(nome, k));
    s.add(new Option('Escrever o meu', 'proprio')); s.add(new Option('Nenhum', 'nenhum')); s.value = b.chave;
    s.onchange = () => { b.chave = s.value; montarNumeros(); mudouCartao(); }; r.append(s);
    if (b.chave !== 'proprio') return [r];
    const campo = (chave, nome, max) => { const l = html('label', nome), e = html('input'); e.value = b[chave] || ''; e.maxLength = max; e.oninput = () => { b[chave] = e.value; mudouCartao(); }; l.append(e); return l; };
    return [r, campo('valor', 'Valor', 10), campo('rotulo', 'O que ele é', 26)];
  }
  function montarNumeros() {
    $('numeros').replaceChildren(...(comGraficos() ? [0, 1].map(escolhaDeGrafico) : blocos().flatMap(escolhaDeNumero)));
  }

  /* ---------- planilha de números ---------- */
  const estreita = matchMedia('(max-width: 600px)');
  function valorExato(k) {
    const v = m.numeros[k]; if (typeof v !== 'number') return CATALOGO[k][1](v);
    const dia = k === 'melhorDia' ? ', em ' + dataCurta(m.numeros.dataMelhorDia) : '';
    return (/%$/.test(CATALOGO[k][1](v)) ? decimal(v, 2) + '%' : decimal(v, 2)) + dia;
  }
  function selecionar(chave, onde) {
    celula = chave;
    for (const f of $('fichas').children) {
      if (f.dataset.chave) f.setAttribute('aria-pressed', f.dataset.chave === chave);
      else f.classList.toggle('ativa', f.dataset.eixo === onde[0] || f.dataset.eixo === onde.slice(1));
    }
    $('celula-nome').textContent = onde; $('celula-texto').textContent = `${CATALOGO[chave][0]}: ${valorExato(chave)}. ${EXPLICA[chave]}`;
  }
  function montarFolha() {
    const chaves = FICHAS.filter((k) => m.numeros[k] != null), colunas = estreita.matches ? 2 : 4, itens = [], cabeca = (t) => { const c = html('span', t, 'cabeca'); c.setAttribute('aria-hidden', 'true'); if (t) c.dataset.eixo = t; return c; };
    $('fichas').style.gridTemplateColumns = `${estreita.matches ? 28 : 44}px repeat(${colunas}, minmax(0, 1fr))`;
    itens.push(cabeca('')); for (let i = 0; i < colunas; i++) itens.push(cabeca('ABCD'[i]));
    const onde = (i) => 'ABCD'[i % colunas] + (Math.floor(i / colunas) + 1);
    chaves.forEach((k, i) => {
      if (i % colunas === 0) itens.push(cabeca(String(i / colunas + 1)));
      const f = html('button', null, 'ficha'); f.type = 'button'; f.dataset.chave = k; f.append(html('b', CATALOGO[k][1](m.numeros[k])), html('span', CATALOGO[k][0]));
      f.onclick = () => selecionar(k, onde(i)); itens.push(f);
    });
    $('fichas').replaceChildren(...itens);
    if (!chaves.length) { $('celula-nome').textContent = ''; $('celula-texto').textContent = 'Escolha a planilha para ver seus números.'; return; }
    const i = Math.max(0, chaves.indexOf(celula)); selecionar(chaves[i], onde(i));
  }
  estreita.onchange = montarFolha;

  /* ---------- comparação, meta e posts ---------- */
  function linhaDeTabela(celulas, tipo = 'td') { const l = html('tr'); l.append(...celulas.map((c) => { const e = html(tipo); e.append(c); return e; })); return l; }
  function montarComparacao() {
    const r = analises.comparar(m, janela);
    if (!r) { $('comparacao').replaceChildren(html('p', `Para comparar, o arquivo precisa ter pelo menos ${janela * 2} dias. Tente um período menor ou exporte 365 dias.`, 'fraco')); return; }
    const faixa = ([a, b]) => `${dataCurta(a).slice(0, 5)} a ${dataCurta(b).slice(0, 5)}`, t = html('table'), corpo = html('tbody'), topo = html('thead');
    topo.append(linhaDeTabela(['', faixa(r.antes), faixa(r.agora), 'Mudança'], 'th'));
    corpo.append(...r.linhas.map((l) => {
      const f = l.chave === 'taxa' ? (v) => decimal(v, 2) + '%' : inteiro, v = l.variacao, s = html('span', v == null ? 'sem base' : (v > 0 ? '+' : v < 0 ? '−' : '') + decimal(Math.abs(v), 0) + '%', v > 0 ? 'sobe' : v < 0 ? 'desce' : '');
      return linhaDeTabela([l.nome, f(l.antes), f(l.agora), s]);
    }));
    t.append(topo, corpo); $('comparacao').replaceChildren(t);
  }
  /* A meta usa sempre o arquivo inteiro: o total de seguidores é o do último dia. */
  function montarMeta() {
    const e = dados.estatisticas, r = analises.meta({ seguidores: e?.seguidores, total: e?.totalSeguidores }, Math.floor(+$('alvo').value));
    $('meta-texto').textContent = {
      'sem-dados': () => 'Escolha a planilha de estatísticas para calcular a meta.',
      'sem-alvo': () => 'Digite quantos seguidores você quer ter.',
      atingida: () => `Você já passou dessa meta: tem ${inteiro(e.totalSeguidores)} seguidores.`,
      parado: () => `Faltam ${inteiro(r.faltam)}, mas não entraram seguidores nos últimos 90 dias. Sem ritmo não dá para prever.`,
      longe: () => `Faltam ${inteiro(r.faltam)}. No ritmo atual, levaria mais de 10 anos.`,
      prevista: () => `Faltam ${inteiro(r.faltam)}. Entrando ${decimal(r.porDia)} por dia, como nos últimos ${r.base} dias, você chega lá por volta de ${dataCurta(r.data)}. A conta não desconta quem deixa de seguir.`
    }[r.situacao]();
  }
  function sugerirAlvo() {
    const total = dados.estatisticas?.totalSeguidores; if (!total) return;
    const passo = 10 ** Math.max(1, Math.floor(Math.log10(total))) / 2; $('alvo').value = (Math.floor(total / passo) + 1) * passo;
  }
  /* O endereço do post traz o começo do texto; é o que há para reconhecê-lo. Nas hashtags, o LinkedIn grava "ção" como "aexaeto". */
  function nomeDoPost(x) {
    const trecho = /\/posts\/[^_/]+_(.+?)-(?:share|activity|ugcPost)-\d/i.exec(x.endereco); let nome = '';
    try { nome = trecho ? decodeURIComponent(trecho[1]).replace(/aexaeto/g, 'ção').replace(/-/g, ' ') : ''; } catch { nome = ''; }
    return nome ? nome[0].toUpperCase() + nome.slice(1) : 'Post de ' + dataCurta(x.data);
  }
  function montarPosts() {
    const lista = analises.ranking(m.publicacoes, $('ordem').value); $('posts-bloco').hidden = !m.publicacoes.length;
    const topo = html('thead'), corpo = html('tbody'), numero = (v) => (v == null ? 'não consta' : inteiro(v));
    topo.append(linhaDeTabela(['Post', 'Data', 'Impressões', 'Engajamentos', 'Taxa'], 'th'));
    corpo.append(...lista.map((x) => {
      let nome = nomeDoPost(x);
      if (x.endereco) { const a = html('a', nome); a.href = x.endereco; a.target = '_blank'; a.rel = 'noopener noreferrer'; nome = a; }
      return linhaDeTabela([nome, dataCurta(x.data), numero(x.impressoes), numero(x.engajamentos), x.taxa == null ? 'não consta' : decimal(x.taxa, 2) + '%']);
    }));
    $('posts').replaceChildren(topo, corpo);
  }

  /* ---------- textos ---------- */
  const contar = () => { const n = [...$('texto-post').value].length; $('contagem').textContent = `${inteiro(n)} de 3.000 caracteres`; };
  function montarTextos() {
    const t = textos.post(m, estilo); $('texto-bloco').hidden = !t; $('texto-post').value = t; contar();
    $('resumo-bloco').hidden = !m.resumo; $('resumo').textContent = m.resumo;
  }
  async function copiar(botao, texto, alvo) {
    const antes = botao.dataset.nome ||= botao.textContent;
    try { await navigator.clipboard.writeText(texto); botao.textContent = 'Copiado'; } catch { alvo.select ? alvo.select() : getSelection().selectAllChildren(alvo); botao.textContent = 'Selecionado, use Ctrl+C'; }
    setTimeout(() => { botao.textContent = antes; }, 2500);
  }

  /* ---------- painel ---------- */
  function montarEmpresas() {
    const empresas = ehExemplo ? [] : m.publico.empresa || [], q = encodeURIComponent; $('empresas-bloco').hidden = !empresas.length;
    $('empresas').replaceChildren(...empresas.map((e) => {
      const li = html('li'), links = html('span');
      for (const [texto, url] of [['Vagas', 'https://www.linkedin.com/jobs/search/?keywords=' + q(e.nome)], ['Recrutadores', 'https://www.linkedin.com/search/results/people/?keywords=' + q('recrutador ' + e.nome)]]) {
        const a = html('a', texto); Object.assign(a, { href: url, target: '_blank', rel: 'noopener noreferrer' }); a.setAttribute('aria-label', `${texto} de ${e.nome}`); links.append(a);
      }
      li.append(html('span', e.nome), links); return li;
    }));
  }
  /* Com um público só no arquivo, não há o que alternar. */
  function montarPublico() {
    const tem = (p) => Object.keys(p).length > 0; marcarPublico(m.publicoDe);
    $('publico-bloco').hidden = !tem(m.publico); $('publicos').hidden = !(tem(m.publicos.ve) && tem(m.publicos.segue));
    $('empresas-titulo').textContent = 'Empresas de quem ' + (m.publicoDe === 've' ? 'vê' : 'segue') + ' você';
  }
  function montarPainel() {
    $('selo').textContent = ehExemplo ? 'Exemplo com números inventados' : m.periodoTexto;
    montarFolha(); montarComparacao(); montarMeta(); montarPosts(); graficos.desenhar($('graficos'), $('graficos-publico'), m); montarPublico();
    $('dicas').replaceChildren(...m.dicas.map((d) => { const x = html('div'); x.append(html('h3', d.titulo), html('p', d.texto)); return x; }));
    montarEmpresas(); montarTextos();
  }
  function recalcular() {
    m = metricas.calcular(dados, $('periodo').value || 'tudo', quem);
    doGif = metricas.graficosDoCartao(m);
    for (const lista of Object.values(escolhas)) lista?.forEach((b) => { if (CATALOGO[b.chave] && m.numeros[b.chave] == null) b.chave = 'nenhum'; });
    montarPainel(); arrumarTela();
  }
  function novosDados() {
    const p = $('periodo'), anos = dados.estatisticas ? metricas.anos(dados.estatisticas) : [];
    p.replaceChildren(new Option('Tudo o que está no arquivo', 'tudo'), ...anos.map((a) => new Option('Só ' + a, a)));
    escolhas.ano = escolhas.emprego = null; graficosEscolhidos = ['semanas', 'dias']; sugerirAlvo(); recalcular();
  }

  /* ---------- entrada ---------- */
  const sairDoExemplo = () => { if (ehExemplo && $('nome').value === exemplo.estatisticas.nome) $('nome').value = ''; ehExemplo = false; };
  function juntar(base, r) {
    if (r.estatisticas) { base.estatisticas = r.estatisticas; if (r.estatisticas.nome) $('nome').value = r.estatisticas.nome; }
    if (r.conta) Object.assign(base.conta, r.conta);
  }
  async function receber(arquivos) {
    if (!arquivos.length) return;
    $('aviso').textContent = 'Lendo…';
    const lidos = [], erros = [];
    for (const a of arquivos) {
      try { lidos.push(await leitor.lerArquivo(a)); } catch (e) { erros.push(e instanceof leitor.ErroDeLeitura ? e.message : 'Não consegui abrir ' + a.name + '. Baixe o arquivo de novo e tente outra vez.'); }
    }
    if (lidos.length) {
      const base = ehExemplo ? { conta: {}, funil: lerFunil() } : { ...dados, conta: { ...dados.conta } };
      sairDoExemplo(); for (const r of lidos) juntar(base, r);
      dados = base; novosDados();
    }
    $('aviso').textContent = [...erros, lidos.length ? 'Pronto, seus números já estão no cartão.' : ''].filter(Boolean).join(' ');
  }
  function lerFunil() {
    const f = {};
    for (const [k] of FUNIL) { const v = $('f-' + k).value; if (v !== '' && +v >= 0) f[k] = Math.floor(+v); }
    return f;
  }
  $('funil').append(...FUNIL.map(([k, nome]) => {
    const l = html('label', nome), i = html('input'); Object.assign(i, { type: 'number', min: 0, max: 9999999, id: 'f-' + k, inputMode: 'numeric' }); l.append(i);
    i.onchange = () => {
      if (ehExemplo) dados = { conta: {} };
      sairDoExemplo(); dados = { ...dados, funil: lerFunil() }; escolhas.emprego = null; modelo = 'emprego'; marcarModelo(modelo); recalcular();
    };
    return l;
  }));
  $('arquivo').onchange = (e) => { receber([...e.target.files]); e.target.value = ''; };
  for (const ev of ['dragover', 'drop']) addEventListener(ev, (e) => e.preventDefault());
  $('solte').ondragover = () => $('solte').classList.add('sobre');
  $('solte').ondragleave = () => $('solte').classList.remove('sobre');
  $('solte').ondrop = (e) => { $('solte').classList.remove('sobre'); receber([...e.dataTransfer.files]); };

  /* ---------- controles ---------- */
  grupo('formatos', Object.entries(cartao.FORMATOS).map(([k, f]) => [k, f.nome]), formato, (k) => { formato = k; arrumarTela(); });
  const marcarModelo = grupo('modelos', MODELOS, modelo, (k) => { modelo = k; arrumarTela(); });
  grupo('janelas', [[30, '30 dias'], [90, '90 dias'], [180, '180 dias']], janela, (k) => { janela = k; montarComparacao(); });
  const marcarPublico = grupo('publicos', [['ve', 'Quem vê seus posts'], ['segue', 'Quem segue você']], quem, (k) => { quem = k; recalcular(); });
  grupo('estilos', Object.entries(textos.ESTILOS), estilo, (k) => { estilo = k; montarTextos(); });
  for (const [k, [nome]] of Object.entries(cenas.LISTA)) $('cena').add(new Option(nome, k));
  function trocarCor(hex, livre) {
    cor = cenas.tons(hex);
    for (const b of $('cores').querySelectorAll('button')) b.setAttribute('aria-pressed', !livre && b.dataset.cor === hex);
    $('cor-livre').parentElement.classList.toggle('marcada', !!livre);
    if (m) mudouCartao();
  }
  $('cores').prepend(...Object.entries(cenas.PALETAS).map(([nome, hex]) => {
    const b = html('button'); b.type = 'button'; b.dataset.cor = hex; b.title = nome; b.setAttribute('aria-label', nome); b.style.background = hex; b.onclick = () => trocarCor(hex); return b;
  }));
  $('cor-livre').oninput = () => trocarCor($('cor-livre').value, true);
  trocarCor(Object.values(cenas.PALETAS)[0]);
  $('cena').onchange = $('nome').oninput = mudouCartao;
  $('frase').oninput = () => { fraseEscrita = $('frase').value !== ''; mudouCartao(); };
  $('periodo').onchange = recalcular; $('ordem').onchange = montarPosts; $('alvo').oninput = montarMeta; $('texto-post').oninput = contar;
  $('copiar').onclick = () => copiar($('copiar'), m.resumo, $('resumo'));
  $('copiar-post').onclick = () => copiar($('copiar-post'), $('texto-post').value, $('texto-post'));

  async function trocarFoto(arquivo) {
    try { foto = arquivo ? await createImageBitmap(arquivo) : null; } catch { $('aviso-gif').textContent = 'Não consegui abrir essa foto. Tente uma em JPG ou PNG.'; return; }
    $('placa').classList.toggle('com-foto', !!foto); $('tirar-foto').hidden = !foto;
    $('placa-texto').textContent = foto ? 'Trocar' : 'Pôr foto'; $('foto-texto').textContent = foto ? 'Trocar foto' : 'Colocar minha foto';
    mudouCartao();
  }
  $('foto').onchange = (e) => { if (e.target.files[0]) trocarFoto(e.target.files[0]); e.target.value = ''; };
  $('tirar-foto').onclick = () => trocarFoto(null);
  $('moldura').ondrop = (e) => { if (e.dataTransfer.files[0]) trocarFoto(e.dataTransfer.files[0]); };

  /* ---------- downloads ---------- */
  function salvar(blob, nome) {
    const a = html('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const nomeDoCartao = (ext) => `xlsx-linkedin-${formato}-${m.ano}.${ext}`;
  function botaoLivre() { $('baixar-gif').disabled = false; $('baixar-gif').textContent = 'Baixar GIF'; $('andamento').hidden = true; }
  $('baixar-gif').onclick = async () => {
    const meu = pedido = new AbortController(), k = $('leve').checked ? 2 / 3 : 1, congelado = estado(), F = cartao.FORMATOS[formato];
    $('baixar-gif').disabled = true; $('baixar-gif').textContent = 'Criando o GIF…'; $('andamento').hidden = false; $('andamento').value = 0; $('aviso-gif').textContent = '';
    try {
      const blob = await gif.gerar({ largura: Math.round(F.L * k), altura: Math.round(F.A * k), quadros: cartao.QUADROS, atraso: cartao.ATRASO, sinal: meu.signal, desenhar: (c, t) => cartao.pintar(c, t, congelado), aviso: (v) => { $('andamento').value = v; } });
      salvar(blob, nomeDoCartao('gif')); $('aviso-gif').textContent = `GIF pronto, com ${decimal(blob.size / 1e6)} MB.`;
    } catch (e) { if (e.name !== 'AbortError') $('aviso-gif').textContent = 'O GIF não terminou neste aparelho. Marque "GIF mais leve" e tente de novo.'; }
    if (pedido === meu) { pedido = null; botaoLivre(); }
  };
  $('baixar-png').onclick = () => {
    const c = document.createElement('canvas'), F = cartao.FORMATOS[formato]; c.width = F.L; c.height = F.A; cartao.pintar(c.getContext('2d'), .7, estado());
    c.toBlob((b) => salvar(b, nomeDoCartao('png')), 'image/png');
  };
  $('baixar-excel').onclick = () => salvar(excel.gerar(m), `relatorio-linkedin-${ehExemplo ? 'exemplo' : m.ano}.xlsx`);

  /* ---------- início ---------- */
  (async () => {
    await Promise.all(['400 20px Barlow', '500 20px Barlow', '600 20px Barlow', '700 20px Barlow', '700 20px "Barlow Condensed"'].map((f) => document.fonts.load(f).catch(() => {})));
    $('nome').value = exemplo.estatisticas.nome; novosDados(); requestAnimationFrame(animar);
  })();
})();
