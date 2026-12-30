"""Gera public/img/icone.svg e public/img/logo.svg (texto em curvas, sem depender da fonte). Uso: python arte/gerar-logo.py"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

PUBLICO = Path(__file__).resolve().parent.parent / 'public'
AMBAR, FUNDO, PAPEL = '#f2a33a', '#0e1b2a', '#eef3f7'

# X de XLSX dentro da célula selecionada, com a alça no canto. Na logo o X é uma rede de contatos; no favicon é liso, para ser lido em 16 px.
def simbolo(miolo):
    return (f'<rect x="5" y="5" width="50" height="50" fill="{FUNDO}" stroke="{AMBAR}" stroke-width="6"/>{miolo}'
            f'<rect x="46.5" y="46.5" width="16" height="16" fill="{AMBAR}" stroke="{FUNDO}" stroke-width="3"/>')


PONTOS = "".join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in [(18, 18, 4.5), (42, 18, 4.5), (18, 42, 4.5), (42, 42, 4.5), (30, 30, 6)])
REDE = simbolo(f'<path d="M18 18 42 42M42 18 18 42" stroke="{PAPEL}" stroke-width="3"/><g fill="{PAPEL}">{PONTOS}</g>')
LISO = simbolo(f'<path d="M15 14h9.500L30 23.500 35.500 14H45L35 30 45 46h-9.500L30 36.500 24.500 46H15l10-16z" fill="{PAPEL}"/>'.replace(".500", ".5"))


def texto(fonte, frase, x, base, corpo):
    glifos, mapa, escala = fonte.getGlyphSet(), fonte.getBestCmap(), corpo / fonte['head'].unitsPerEm
    caneta = SVGPathPen(glifos, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    for letra in frase:
        g = glifos[mapa[ord(letra)]]
        g.draw(TransformPen(caneta, (escala, 0, 0, -escala, x, base)))
        x += g.width * escala
    return caneta.getCommands(), x


fonte = TTFont(PUBLICO / 'fontes/barlow-condensed-latin-700-normal.woff2')
xlsx, x = texto(fonte, 'XLSX', 78, 49, 50)
nome, fim = texto(fonte, 'LinkedIn', x + 11, 49, 50)
svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {} 64">{}</svg>\n'
(PUBLICO / 'img/icone.svg').write_text(svg.format(64, LISO), encoding='utf-8', newline='\n')
(PUBLICO / 'img/logo.svg').write_text(svg.format(round(fim) + 2, f'{REDE}<path fill="{AMBAR}" d="{xlsx}"/><path fill="{PAPEL}" d="{nome}"/>'), encoding='utf-8', newline='\n')
print('largura da logo:', round(fim) + 2)
