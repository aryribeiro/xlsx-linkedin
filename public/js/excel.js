/* Gera o relatório em .xlsx: um pacote zip sem compressão com as abas montadas aqui mesmo. */
(function (raiz) {
  'use strict';
  const P = raiz.Planilha = raiz.Planilha || {};
  const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PAC = 'http://schemas.openxmlformats.org/package/2006';
  const ESTILO = { texto: 0, titulo: 1, data: 2, inteiro: 3, decimal: 4 };

  const TABELA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
  function crc(b) { let c = ~0; for (const x of b) c = TABELA[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; }

  function zip(arquivos) {
    const cod = new TextEncoder(), locais = [], centro = []; let pos = 0;
    const cabeca = (tam, assinatura, campos) => { const v = new DataView(new ArrayBuffer(tam)); v.setUint32(0, assinatura, true); for (const [onde, valor, bytes] of campos) v[bytes === 4 ? 'setUint32' : 'setUint16'](onde, valor, true); return new Uint8Array(v.buffer); };
    for (const [nome, texto] of Object.entries(arquivos)) {
      const n = cod.encode(nome), d = cod.encode(texto), soma = crc(d);
      /* 0x0021 = 01/01/1980, a menor data que o formato aceita. */
      locais.push(cabeca(30, 0x04034b50, [[4, 20], [12, 0x21], [14, soma, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length]]), n, d);
      centro.push(cabeca(46, 0x02014b50, [[4, 20], [6, 20], [14, 0x21], [16, soma, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length], [42, pos, 4]]), n);
      pos += 30 + n.length + d.length;
    }
    const tam = centro.reduce((a, b) => a + b.length, 0), total = Object.keys(arquivos).length;
    return new Blob([...locais, ...centro, cabeca(22, 0x06054b50, [[8, total], [10, total], [12, tam, 4], [16, pos, 4]])], { type: TIPO });
  }

  /* Tira caracteres de controle, que o XML não aceita, e protege os especiais. */
  const limpo = (s) => [...String(s)].filter((c) => c.codePointAt(0) > 31 || c === '\n').join('').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const letra = (i) => (i > 25 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  const serial = (d) => Math.round((d - Date.UTC(1899, 11, 30)) / 864e5);

  function celula(v, ref, titulo) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return `<c r="${ref}" s="${ESTILO.data}"><v>${serial(v)}</v></c>`;
    if (typeof v === 'number') return Number.isFinite(v) ? `<c r="${ref}" s="${Number.isInteger(v) ? ESTILO.inteiro : ESTILO.decimal}"><v>${v}</v></c>` : '';
    return `<c r="${ref}" s="${titulo ? ESTILO.titulo : ESTILO.texto}" t="inlineStr"><is><t xml:space="preserve">${limpo(v)}</t></is></c>`;
  }
  function folha({ larguras, linhas }) {
    const corpo = linhas.map((l, y) => `<row r="${y + 1}">${l.map((v, x) => celula(v, letra(x) + (y + 1), y === 0)).join('')}</row>`).join('');
    return `${CAB}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join('')}</cols><sheetData>${corpo}</sheetData></worksheet>`;
  }

  const ESTILOS = `${CAB}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF15273A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" xfId="0"/><xf numFmtId="164" applyNumberFormat="1" xfId="0"/><xf numFmtId="3" applyNumberFormat="1" xfId="0"/><xf numFmtId="4" applyNumberFormat="1" xfId="0"/></cellXfs></styleSheet>`;

  function pacote(abas) {
    const ids = abas.map((_, i) => i + 1), arquivos = {
      '[Content_Types].xml': `${CAB}<Types xmlns="${PAC}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TIPO}.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ids.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
      '_rels/.rels': `${CAB}<Relationships xmlns="${PAC}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `${CAB}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${abas.map((a, i) => `<sheet name="${limpo(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `${CAB}<Relationships xmlns="${PAC}/relationships">${ids.map((i) => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${ids.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': ESTILOS
    };
    abas.forEach((a, i) => { arquivos[`xl/worksheets/sheet${i + 1}.xml`] = folha(a); });
    return zip(arquivos);
  }

  const GRUPOS = { senioridade: 'Nível', cargo: 'Cargo', setor: 'Setor', cidade: 'Cidade', tamanho: 'Tamanho da empresa', empresa: 'Empresa' };
  const arredonda = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);

  function abas(m) {
    const { CATALOGO, EXPLICA } = P.metricas, s = m.series;
    const lista = [{ nome: 'Resumo', larguras: [38, 16, 70], linhas: [['Métrica', 'Valor', 'Como é calculada'], ...Object.keys(CATALOGO).filter((k) => m.numeros[k] != null).map((k) => [CATALOGO[k][0], arredonda(m.numeros[k]), EXPLICA[k]])] }];
    if (s.impressoesMes) {
      const novos = new Map((s.seguidoresMes || []).map((x) => [x.nome, x.valor]));
      lista.push({ nome: 'Por mês', larguras: [12, 14, 26, 18], linhas: [['Mês', 'Impressões', 'Taxa de engajamento (%)', 'Novos seguidores'], ...s.impressoesMes.map((x, i) => [x.nome, x.valor, arredonda(s.taxaMes[i].valor), novos.get(x.nome)])] });
    }
    if (s.diario) lista.push({ nome: 'Por dia', larguras: [14, 14, 14, 18], linhas: [['Data', 'Impressões', 'Engajamentos', 'Média de 7 dias'], ...s.diario.map((x) => [x.data, x.impressoes, x.engajamentos, arredonda(x.media)])] });
    const posts = P.analises.ranking(m.publicacoes, 'impressoes', 50);
    if (posts.length) lista.push({ nome: 'Posts', larguras: [80, 14, 14, 14, 26], linhas: [['Endereço', 'Data', 'Engajamentos', 'Impressões', 'Taxa de engajamento (%)'], ...posts.map((x) => [x.endereco, x.data, x.engajamentos, x.impressoes, arredonda(x.taxa)])] });
    const publico = [['Quem vê seus posts', m.publicos.ve], ['Quem segue você', m.publicos.segue]].flatMap(([de, p]) => Object.entries(GRUPOS).flatMap(([k, nome]) => (p[k] || []).map((x) => [de, nome, x.nome, x.menosDeUm ? 'menos de 1' : x.valor])));
    if (publico.length) lista.push({ nome: 'Público', larguras: [22, 22, 44, 18], linhas: [['Público', 'Grupo', 'Quem', '% do público'], ...publico] });
    return lista;
  }

  P.excel = { gerar: (m) => pacote(abas(m)), abas };
})(typeof globalThis !== 'undefined' ? globalThis : this);
