/* Pinta o cartão inteiro em um instante t do laço. A prévia, a imagem e o GIF usam esta mesma função. */
(function (raiz) {
  'use strict';
  const P = raiz.Planilha = raiz.Planilha || {};
  const { metal, suave, volta, TAU } = P.cenas;
  const QUADROS = 36, ATRASO = 8, M = 80;
  const TEXTO = 'Barlow,"Segoe UI",Roboto,Arial,sans-serif', TITULO = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
  const BRANCO = '#ffffff', CINZA = '#c3ced9', ENDERECO = 'xlsx-linkedin.vercel.app';

  /* retrato: centro e meia largura; celulas: área da grade de números; some: onde o desenho dá lugar ao fundo liso. */
  const FORMATOS = {
    post: { nome: 'Post em pé', L: 1080, A: 1350, foco: { x: 540, y: 262, r: 176 }, some: [360, 640], celulas: { x: M, y: 716, l: 920, a: 452, colunas: 2 } },
    quadrado: { nome: 'Quadrado', L: 1080, A: 1080, foco: { x: 214, y: 214, r: 134 }, some: [260, 440], celulas: { x: M, y: 430, l: 920, a: 480, colunas: 2 } },
    capa: { nome: 'Capa do perfil', L: 1584, A: 396, foco: { x: 1250, y: 198, r: 0 }, parado: true, celulas: { x: 470, y: 128, l: 1060, a: 168, colunas: 4 } }
  };

  const letra = (c, peso, tam, familia = TEXTO) => { c.font = `${peso} ${tam}px ${familia}`; };
  function caber(c, texto, peso, tam, largura, familia) {
    letra(c, peso, tam, familia);
    while (c.measureText(texto).width > largura && tam > 16) letra(c, peso, tam -= 2, familia);
    return tam;
  }
  function reduzir(c, texto, largura) {
    if (c.measureText(texto).width <= largura) return texto;
    while (texto && c.measureText(texto + '…').width > largura) texto = texto.slice(0, -1);
    return texto.trimEnd() + '…';
  }
  function escrever(c, texto, x, y, cor, alinha = 'left') { c.textAlign = alinha; c.fillStyle = cor; c.fillText(texto, x, y); }

  /* Placa de cantos cortados. A página recorta o botão da foto com a mesma forma. */
  function placa(c, x, y, r) {
    const k = r * .44; c.beginPath();
    for (const [a, b] of [[-r + k, -r], [r - k, -r], [r, -r + k], [r, r - k], [r - k, r], [-r + k, r], [-r, r - k], [-r, -r + k]]) c.lineTo(x + a, y + b);
    c.closePath();
  }
  function retrato(c, e, t, { x, y, r }) {
    const cor = e.cor;
    c.fillStyle = cor.tela; placa(c, x, y, r + 22); c.fill();
    c.fillStyle = metal(c, x - r, y - r, x + r, y + r, t, [cor.medio, cor.base, cor.claro, cor.base, cor.medio]); placa(c, x, y, r + 9); c.fill();
    c.save(); placa(c, x, y, r); c.clip(); c.fillStyle = cor.escuro; c.fillRect(x - r, y - r, r * 2, r * 2);
    if (e.foto) { const lado = Math.min(e.foto.width, e.foto.height); c.drawImage(e.foto, (e.foto.width - lado) / 2, (e.foto.height - lado) * .35, lado, lado, x - r, y - r, r * 2, r * 2); } else {
      const p = e.nome.split(/\s+/).filter(Boolean), iniciais = ((p[0] || '')[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '');
      letra(c, 700, r, TITULO); escrever(c, iniciais.toUpperCase(), x, y + r * .35, cor.claro, 'center');
    }
    c.restore();
  }
  /* A etiqueta fica colada na linha de base y; devolve a largura. */
  function etiqueta(c, texto, x, y, cor, alinha, tam = 34) {
    caber(c, texto, 600, tam, 640); const l = c.measureText(texto).width + 40, e = alinha === 'center' ? x - l / 2 : alinha === 'right' ? x - l : x;
    c.fillStyle = cor.base; c.fillRect(e, y - tam - 6, l, tam + 24); escrever(c, texto, e + 20, y, cor.sobreBase);
    return l;
  }
  const nomeOu = (e) => e.nome || 'Meu ano no LinkedIn';

  /* Números em uma grade de planilha; a célula selecionada anda de um número para o outro. */
  function celulas(c, e, t, { x, y, l, a, colunas }) {
    const cheios = e.blocos.filter((b) => b.valor); if (!cheios.length) return;
    const nc = Math.min(colunas, cheios.length), nl = Math.ceil(cheios.length / nc), ac = a / nl, cor = e.cor, baixo = ac < 200;
    const caixa = (i) => { const naLinha = Math.min(nc, cheios.length - nc * Math.floor(i / nc)), lc = l / naLinha; return [x + lc * (i % nc), y + ac * Math.floor(i / nc), lc]; };
    c.fillStyle = cor.tela + 'e6'; c.fillRect(x, y, l, a);
    cheios.forEach((b, i) => {
      const [cx, cy, lc] = caixa(i); c.strokeStyle = cor.medio; c.lineWidth = 2; c.strokeRect(cx, cy, lc, ac);
      const tam = caber(c, b.valor, 700, Math.min(baixo ? 92 : 150, ac * .62), lc - 56, TITULO), meio = cy + ac * (baixo ? .55 : .58);
      escrever(c, b.valor, cx + 28, meio, BRANCO); caber(c, b.rotulo, 500, baixo ? 27 : 34, lc - 56); escrever(c, b.rotulo, cx + 28, meio + Math.max(tam * .3, baixo ? 38 : 50), CINZA);
    });
    const vez = Math.floor(volta(t) * cheios.length + 1e-9) % cheios.length, [sx, sy, sl] = caixa(vez), alca = baixo ? 14 : 20;
    c.strokeStyle = cor.base; c.lineWidth = baixo ? 6 : 8; c.strokeRect(sx, sy, sl, ac);
    c.fillStyle = cor.tela; c.fillRect(sx + sl - alca / 2 - 4, sy + ac - alca / 2 - 4, alca + 8, alca + 8); c.fillStyle = cor.base; c.fillRect(sx + sl - alca / 2, sy + ac - alca / 2, alca, alca);
  }
  function rodape(c, e, F, y) {
    letra(c, 500, 28); escrever(c, e.exemplo ? 'números de exemplo' : e.periodo, M, y, CINZA);
    letra(c, 600, 28); escrever(c, ENDERECO, F.L - M, y, e.cor.claro, 'right');
  }

  const NUMEROS = {
    post(c, e, t, F) {
      retrato(c, e, t, F.foco); caber(c, nomeOu(e), 700, 104, 920, TITULO); escrever(c, nomeOu(e), F.L / 2, 580, BRANCO, 'center');
      if (e.chip) etiqueta(c, e.chip, F.L / 2, 650, e.cor, 'center');
      celulas(c, e, t, F.celulas); rodape(c, e, F, 1262);
    },
    quadrado(c, e, t, F) {
      retrato(c, e, t, F.foco); caber(c, nomeOu(e), 700, 92, 590, TITULO); escrever(c, nomeOu(e), 400, 222, BRANCO);
      if (e.chip) etiqueta(c, e.chip, 400, 298, e.cor, 'left');
      celulas(c, e, t, F.celulas); rodape(c, e, F, 996);
    },
    /* O canto esquerdo de baixo fica livre: é onde o LinkedIn põe a foto do perfil. */
    capa(c, e, t, F) {
      const { x, l } = F.celulas;
      caber(c, nomeOu(e), 700, 64, 620, TITULO); escrever(c, nomeOu(e), x, 88, BRANCO);
      if (e.chip) etiqueta(c, e.chip, x + l, 82, e.cor, 'right', 28);
      celulas(c, e, .01, F.celulas); letra(c, 500, 24); escrever(c, e.exemplo ? 'números de exemplo' : e.periodo, x, 346, CINZA); letra(c, 600, 24); escrever(c, ENDERECO, x + l, 346, e.cor.claro, 'right');
    }
  };

  /* Cada gráfico ocupa 290 px a partir de y, se desenha e fica parado para leitura. */
  const TIPOS = {
    linha(c, y, { dados, formato }, t, entra, cor) {
      const l = 1080 - M * 2, base = y + 290, h = 215, valores = dados.map((d) => d.valor), teto = Math.max(...valores, 1), p = entra(.02, .42), pico = valores.indexOf(teto);
      const pt = (i) => [M + l * i / Math.max(1, valores.length - 1), base - h * Math.max(0, valores[i]) / teto];
      c.save(); c.beginPath(); c.rect(0, 0, M + l * p + (p > .99 ? 20 : 0), 1350); c.clip(); c.beginPath(); valores.forEach((_, i) => c.lineTo(...pt(i)));
      c.strokeStyle = cor.base; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); c.restore();
      if (pico < 0 || pico / Math.max(1, valores.length - 1) > p || !p) return;
      const [px, py] = pt(pico), fim = px > 540;
      c.fillStyle = BRANCO; c.fillRect(px - 9, py - 9, 18, 18); letra(c, 700, 44, TITULO); escrever(c, formato(teto), px + (fim ? -24 : 24), py + 13, BRANCO, fim ? 'right' : 'left');
    },
    colunas(c, y, { dados, formato }, t, entra, cor) {
      const teto = Math.max(...dados.map((v) => v.valor), 1e-9), forte = dados.reduce((a, v) => (v.valor > a.valor ? v : a)), passo = (1080 - M * 2) / dados.length, larg = Math.min(92, passo * .68);
      dados.forEach((v, i) => {
        const p = entra(.12 + i * .025, .42 + i * .025), x = M + passo * (i + .5), h = 180 * Math.max(0, v.valor) / teto * p, f = v === forte;
        c.fillStyle = f ? cor.base : cor.medio; c.fillRect(x - larg / 2, y + 245 - h, larg, h);
        letra(c, f ? 700 : 400, 26); escrever(c, v.nome.slice(0, 3), x, y + 286, f ? BRANCO : CINZA, 'center');
        if (f) { c.globalAlpha = p; letra(c, 700, 36, TITULO); escrever(c, formato(v.valor), Math.min(1080 - M - 50, Math.max(M + 50, x)), y + 233 - h, BRANCO, 'center'); c.globalAlpha = 1; }
      });
    },
    deitadas(c, y, { dados, formato }, t, entra, cor) {
      const lista = dados.slice(0, 4), teto = Math.max(...lista.map((v) => v.valor), 1e-9), l = 1080 - M * 2;
      lista.forEach((v, i) => {
        const yy = y + 58 + i * 64; letra(c, 400, 29); escrever(c, reduzir(c, v.nome, l - 150), M, yy, CINZA); letra(c, 700, 29); escrever(c, formato(v.valor), 1080 - M, yy, BRANCO, 'right');
        c.fillStyle = cor.escuro; c.fillRect(M, yy + 13, l, 8); c.fillStyle = cor.base; c.fillRect(M, yy + 13, l * v.valor / teto * entra(.1 + i * .05, .42 + i * .05), 8);
      });
    }
  };
  function graficos(c, e, t, F) {
    const some = 1 - suave((t - .94) / .06), entra = (de, ate) => suave((t - de) / (ate - de)) * some, alto = F.A > 1200;
    letra(c, 700, 80, TITULO); caber(c, nomeOu(e), 700, alto ? 96 : 76, 920, TITULO); escrever(c, nomeOu(e), M, alto ? 170 : 128, BRANCO);
    if (e.chip) etiqueta(c, e.chip, M, alto ? 244 : 196, e.cor, 'left', alto ? 34 : 30);
    const [topo, passo] = alto ? [400, 410] : [290, 346], um = alto ? 580 : 440;
    e.graficos.forEach((g, i) => {
      const y = e.graficos.length === 1 ? um : topo + i * passo;
      letra(c, 600, 34); escrever(c, g.titulo, M, y, BRANCO); TIPOS[g.forma](c, y, g, t, entra, e.cor);
    });
    rodape(c, e, F, alto ? 1262 : 1030);
  }

  function pintar(c, t, e) {
    const F = FORMATOS[e.formato], { L, A } = F, cor = e.cor;
    t = volta(t);
    c.save(); c.setTransform(c.canvas.width / L, 0, 0, c.canvas.height / A, 0, 0); c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    c.fillStyle = cor.tela; c.fillRect(0, 0, L, A);
    c.save(); P.cenas.LISTA[e.cena][1](c, L, A, t, cor, F.foco); c.restore();
    const comGraficos = e.modelo === 'graficos' && !F.parado;
    if (F.parado) { const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, cor.tela + '33'); g.addColorStop(.3, cor.tela + 'cc'); g.addColorStop(1, cor.tela + '99'); c.fillStyle = g; c.fillRect(0, 0, L, A); } else {
      /* Com gráficos o texto começa no alto, então o desenho some mais cedo. */
      const [de, ate] = comGraficos ? [0, 340] : F.some, g = c.createLinearGradient(0, de, 0, ate);
      g.addColorStop(0, cor.tela + (comGraficos ? '66' : '00')); g.addColorStop(1, cor.tela); c.fillStyle = g; c.fillRect(0, de, L, A - de);
    }
    if (comGraficos) graficos(c, e, t, F); else NUMEROS[e.formato](c, e, t, F);
    c.restore();
  }

  P.cartao = { pintar, FORMATOS, QUADROS, ATRASO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
