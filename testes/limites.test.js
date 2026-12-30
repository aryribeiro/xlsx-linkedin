'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { deflateRawSync } = require('node:zlib');
require('../public/js/leitor.js');
const { leitor } = Planilha;

/* Zip comprimido que declara o tamanho que quiser, como faria um arquivo adulterado. */
function zipMentiroso(arquivos, declarado) {
  const locais = [], centro = []; let pos = 0;
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = Buffer.from(nome), d = deflateRawSync(texto), l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(declarado, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    locais.push(l, n, d); centro.push(c, n); pos += 30 + n.length + d.length;
  }
  const c = Buffer.concat(centro), f = Buffer.alloc(22);
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(Object.keys(arquivos).length, 10); f.writeUInt32LE(c.length, 12); f.writeUInt32LE(pos, 16);
  return new File([Buffer.concat([...locais, c, f])], 'x.xlsx');
}
const folha = (celulas) => `<worksheet><sheetData><row r="1">${celulas}</row></sheetData></worksheet>`;
const texto = (ref, v) => `<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`;

test('para de abrir quando o conteúdo real passa do limite, mesmo que o arquivo declare pouco', async () => {
  await assert.rejects(leitor.lerArquivo(zipMentiroso({ 'xl/worksheets/sheet1.xml': Buffer.alloc(81e6, 32) }, 10)), /grande demais/);
});

test('o limite vale para a soma das partes', async () => {
  const parte = Buffer.alloc(41e6, 32);
  await assert.rejects(leitor.lerArquivo(zipMentiroso({ 'xl/worksheets/sheet1.xml': parte, 'xl/worksheets/sheet2.xml': parte }, 10)), /grande demais/);
});

test('ignora coluna absurda e lê o resto da linha', async () => {
  const { estatisticas: e } = await leitor.lerArquivo(zipMentiroso({ 'xl/worksheets/sheet1.xml': folha(texto('A1', '12/01/2026') + texto('B1', '100') + texto('C1', '3') + texto('ZZZZZZ1', '9')) }, 10));
  assert.equal(e.diario.length, 1); assert.equal(e.diario[0].impressoes, 100);
});
