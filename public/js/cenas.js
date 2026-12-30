/* Fundos em movimento. Toda cena recebe t de 0 a 1 e termina igual ao começo, para o GIF repetir sem salto. */
(function (raiz) {
  'use strict';
  const P = raiz.Planilha = raiz.Planilha || {};
  const TAU = Math.PI * 2, { sin, cos, exp, abs, min, max } = Math;
  const suave = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
  const volta = (x) => ((x % 1) + 1) % 1;

  /* ---------- cor: tudo sai de uma cor só ---------- */
  const PALETAS = { 'Azul aço': '#2f7fd6', Âmbar: '#f2a33a', Grafite: '#8a97a6', 'Verde militar': '#6b8e3d', Petróleo: '#12908e', Cobre: '#c46a35', Vermelho: '#d8322f' };
  function tons(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), a = max(r, g, b), z = min(r, g, b), d = a - z, l = (a + z) / 2;
    const s = d ? d / (1 - abs(2 * l - 1)) : 0, h = !d ? 0 : a === r ? 60 * (((g - b) / d + 6) % 6) : a === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    const tom = (luz, sat = s) => { const c = (1 - abs(2 * luz - 1)) * sat, x = c * (1 - abs(h / 60 % 2 - 1)), m = luz - c / 2; return [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][h / 60 | 0].map((v) => Math.round((v + m) * 255)); };
    const css = (v) => '#' + v.map((x) => x.toString(16).padStart(2, '0')).join('');
    const base = tom(min(.6, max(.42, l))), tela = [6, 10, 16].map((v, i) => Math.round(v * .7 + tom(.03)[i] * .5));
    const pontos = [[0, tela], [.22, tom(.13)], [.48, tom(.33)], [.7, base], [.87, tom(.8)], [1, tom(.96)]], rampa = new Uint8Array(768);
    for (let i = 0; i < 256; i++) {
      const v = i / 255, k = pontos.findIndex((q) => q[0] >= v), [p1, c1] = pontos[max(1, k)], [p0, c0] = pontos[max(1, k) - 1], f = (v - p0) / (p1 - p0);
      for (let c = 0; c < 3; c++) rampa[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * f;
    }
    /* Texto branco no selo só quando o contraste passa de 3:1. */
    const [lr, lg, lb] = base.map((v) => (v / 255 <= .03928 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4)), brancoServe = 1.05 / (.2126 * lr + .7152 * lg + .0722 * lb + .05) >= 3;
    return { rampa, tela: css(tela), escuro: css(tom(.16)), medio: css(tom(.33)), base: css(base), claro: css(tom(.8)), luz: css(tom(.96)), sobreBase: brancoServe ? '#ffffff' : '#071019' };
  }

  /* Degradê metálico que desliza; o padrão se repete, então t=0 e t=1 são iguais. */
  function metal(c, x0, y0, x1, y1, t, cores) {
    const dx = x1 - x0, dy = y1 - y0, g = c.createLinearGradient(x0 - dx * (1 - t), y0 - dy * (1 - t), x1 + dx * t, y1 + dy * t);
    for (let r = 0; r < 2; r++) cores.forEach((cor, i) => g.addColorStop((r + i / (cores.length - 1)) / 2, cor));
    return g;
  }

  /* ---------- luz líquida: cada cena diz o brilho (0 a 1) de um ponto; x vai de 0 a 1 e y de 0 a 1,25 ---------- */
  const faixa = (fase, nitidez) => (.5 + .5 * sin(fase)) ** nitidez;
  const CAMPOS = {
    /* Fibra de carbono: trama de fios que se cruzam, com um brilho passando. */
    fibra(x, y, T) {
      const n = 34, u = Math.floor(x * n), w = Math.floor(y * n), deitado = ((u + w) & 3) < 2, fio = sin(Math.PI * volta((deitado ? y : x) * n));
      return .05 + .16 * fio * (deitado ? 1 : .6) + (.5 + .5 * sin(TAU * (x * .8 + y * .6) - T)) ** 7 * fio * (deitado ? .62 : .34);
    },
    metal(x, y, T) {
      let a = x * 2.1, b = y * 2.1;
      for (let i = 1; i < 4; i++) { const n = a + .62 / i * sin(i * 1.7 * b + T + i * 1.3); b += .62 / i * cos(i * 1.5 * a - T + i); a = n; }
      return faixa(TAU * (a * .95 + b * .8) + T, 3.6) * (.72 + .28 * sin(a * 3 - b * 2 + T));
    },
    relevo(x, y, T) {
      const a = sin(TAU * (x * .9 + .1 * sin(T)) + T) + cos(TAU * (y * .85 - x * .3) - T) + .7 * sin(TAU * (x * .6 + y * 1.1) + T + 1.5), f = volta(a * 2.6), d = min(f, 1 - f);
      return exp(-d * d * 95) * (.6 + .4 * sin(a * 2 + T)) * .95 + .1 * (.5 + .5 * sin(a * 2));
    }
  };

  const telas = new Map();
  function campo(c, L, A, t, cor, f) {
    const l = 270, a = Math.round(l * A / L), chave = l + 'x' + a;
    if (!telas.has(chave)) { const e = document.createElement('canvas'); e.width = l; e.height = a; telas.set(chave, e.getContext('2d')); }
    const lc = telas.get(chave), img = lc.createImageData(l, a), d = img.data, T = t * TAU, r = cor.rampa;
    for (let y = 0, i = 0; y < a; y++) for (let x = 0; x < l; x++, i += 4) {
      const k = (min(1, max(0, f(x / l, y / l, T))) * 255 | 0) * 3; d[i] = r[k]; d[i + 1] = r[k + 1]; d[i + 2] = r[k + 2]; d[i + 3] = 255;
    }
    lc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(lc.canvas, 0, 0, L, A);
  }

  /* ---------- cenas desenhadas; foco é o centro do retrato ---------- */
  const sorteio = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  function planilha(c, L, A, t, cor) {
    const l = 135, a = 54, acaso = sorteio(11);
    for (let y = 0; y < A; y += a) for (let x = 0; x < L; x += l) {
      const fase = acaso(), forca = acaso(), brilho = max(0, sin(TAU * (t + fase))) ** 5;
      if (forca > .45) { c.globalAlpha = brilho * forca * .8; c.fillStyle = forca > .9 ? cor.base : cor.medio; c.fillRect(x, y, l, a); }
    }
    c.globalAlpha = .75; c.strokeStyle = cor.escuro; c.lineWidth = 2; c.beginPath();
    for (let x = l; x < L; x += l) { c.moveTo(x, 0); c.lineTo(x, A); }
    for (let y = a; y < A; y += a) { c.moveTo(0, y); c.lineTo(L, y); }
    c.stroke(); c.globalAlpha = 1;
  }
  function radar(c, L, A, t, cor, { x, y }) {
    const r = 760, acaso = sorteio(5), giro = c.createConicGradient(t * TAU, x, y);
    giro.addColorStop(0, cor.base + '00'); giro.addColorStop(.72, cor.base + '00'); giro.addColorStop(1, cor.base + 'b0');
    c.fillStyle = giro; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = cor.medio; c.lineWidth = 2;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.arc(x, y, 130 + i * 105, 0, TAU); c.stroke(); }
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    for (let i = 0; i < 16; i++) {
      const q = acaso(), d = 250 + acaso() * 380, idade = volta(t - q);
      c.globalAlpha = (1 - idade) ** 2; c.fillStyle = cor.claro; c.beginPath(); c.arc(x + cos(q * TAU) * d, y + sin(q * TAU) * d, 5 + 6 * (1 - idade), 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  function circuito(c, L, A, t, cor) {
    const acaso = sorteio(23); c.lineJoin = 'round'; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = 24 + i * A / 26, desvio = (acaso() > .5 ? 1 : -1) * (40 + acaso() * 90), x1 = L * (.1 + acaso() * .3), x2 = L * (.55 + acaso() * .3), rapido = acaso(), fase = acaso();
      const caminho = () => { c.beginPath(); c.moveTo(-20, y); c.lineTo(x1, y); c.lineTo(x1 + abs(desvio), y + desvio); c.lineTo(x2, y + desvio); c.lineTo(x2 + 40, y + desvio + 40); c.lineTo(L + 20, y + desvio + 40); };
      c.setLineDash([]); c.strokeStyle = cor.escuro; c.lineWidth = 4; caminho(); c.stroke();
      if (rapido < .35) continue;
      const passo = 1500; c.setLineDash([110, passo - 110]); c.lineDashOffset = -(t + fase) * passo; c.strokeStyle = rapido > .8 ? cor.claro : cor.base; c.lineWidth = 5; caminho(); c.stroke();
    }
    c.setLineDash([]);
  }
  function turbina(c, L, A, t, cor, { x, y }) {
    const pas = 18, passo = TAU / pas;
    c.save(); c.translate(x, y); c.rotate(t * passo * 2);
    for (let i = 0; i < pas; i++) {
      c.save(); c.rotate(i * passo); const g = c.createLinearGradient(0, -40, 0, 150); g.addColorStop(0, cor.base); g.addColorStop(.35, cor.medio); g.addColorStop(1, cor.tela);
      c.fillStyle = g; c.beginPath(); c.moveTo(150, -14); c.quadraticCurveTo(430, -60, 820, 70); c.lineTo(790, 210); c.quadraticCurveTo(420, 60, 150, 32); c.closePath(); c.fill();
      c.strokeStyle = cor.tela; c.lineWidth = 5; c.stroke(); c.restore();
    }
    c.restore();
  }
  const FAISCAS = (() => { const n = sorteio(7); return Array.from({ length: 110 }, () => ({ q: n() * TAU, v: 1 + (n() * 2 | 0), f: n(), w: .6 + n() * 1.6 })); })();
  function velocidade(c, L, A, t, cor, { x: cx, y: cy }) {
    c.lineCap = 'round';
    for (const p of FAISCAS) {
      const k = volta(p.f + t * p.v), r0 = 130 + 900 * k * k, r1 = 130 + 900 * min(1, k + .09) ** 2, x = cos(p.q), y = sin(p.q);
      c.globalAlpha = suave(k / .15) * (1 - suave((k - .75) / .25)) * .95; c.lineWidth = p.w * (1.5 + 5 * k); c.strokeStyle = p.w > 1.5 ? cor.luz : p.w > 1 ? cor.claro : cor.base;
      c.beginPath(); c.moveTo(cx + x * r0, cy + y * r0); c.lineTo(cx + x * r1, cy + y * r1); c.stroke();
    }
    c.globalAlpha = 1;
  }

  const doCampo = (nome) => (c, L, A, t, cor) => campo(c, L, A, t, cor, CAMPOS[nome]);
  P.cenas = {
    LISTA: {
      planilha: ['Planilha', planilha], radar: ['Radar', radar], circuito: ['Circuito', circuito], turbina: ['Turbina', turbina], fibra: ['Fibra de carbono', doCampo('fibra')],
      metal: ['Metal líquido', doCampo('metal')], relevo: ['Mapa de relevo', doCampo('relevo')], velocidade: ['Velocidade', velocidade], limpo: ['Sem desenho', () => {}]
    },
    PALETAS, tons, metal, suave, volta, TAU
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
