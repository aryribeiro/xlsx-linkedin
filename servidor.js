/* Servidor local com os mesmos cabeçalhos da Vercel: node servidor.js [porta] */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const raiz = path.join(__dirname, 'public'), porta = +process.argv[2] || 8137;
const cabecalhos = Object.fromEntries(require('./vercel.json').headers[0].headers.map((h) => [h.key, h.value]));
http.createServer((req, res) => {
  const nome = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), arquivo = path.join(raiz, nome.endsWith(path.sep) ? nome + 'index.html' : nome);
  if (!arquivo.startsWith(raiz + path.sep) || !TIPOS[path.extname(arquivo)]) return res.writeHead(404).end();
  fs.readFile(arquivo, (erro, b) => (erro ? res.writeHead(404).end() : res.writeHead(200, { ...cabecalhos, 'Content-Type': TIPOS[path.extname(arquivo)], 'Cache-Control': 'no-store' }).end(b)));
}).listen(porta, '127.0.0.1', () => console.log('http://localhost:' + porta));
