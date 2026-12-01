"""Gera os dois documentos de uma página (professor e alunos) em PDF.

Uso: python scripts/gerar-pdf.py
Saída: docs/roteiro-de-aula-professor.pdf e docs/resumo-de-aula-alunos.pdf

Por que um gerador próprio: nenhum conversor estava instalado na máquina. O
texto precisa caber exatamente em uma página A4 para ser impresso dos dois
lados da folha — então controlamos corpo, entrelinha e margem até caber.
"""
import re
from pathlib import Path

from fpdf import FPDF

RAIZ = Path(__file__).resolve().parents[1]
FONTE_DIR = Path(r"C:\Windows\Fonts")
MARGEM = 11                      # mm
LARGURA_USAVEL = 210 - 2 * MARGEM   # 188 mm
ALTURA_USAVEL = 297 - 2 * MARGEM    # 275 mm

ARQUIVOS = [
    ("docs/roteiro-de-aula-professor.md", "docs/roteiro-de-aula-professor.pdf"),
    ("docs/resumo-de-aula-alunos.md", "docs/resumo-de-aula-alunos.pdf"),
]


class Doc(FPDF):
    def __init__(self, corpo, entrel, titulo_cor):
        super().__init__(format="A4", unit="mm")
        self.set_auto_page_break(False)
        self.set_margins(MARGEM, MARGEM, MARGEM)
        self.add_page()
        for estilo, arquivo in [("", "DejaVuSans.ttf"), ("B", "DejaVuSans-Bold.ttf"),
                                ("I", "DejaVuSans-Oblique.ttf"),
                                ("BI", "DejaVuSans-BoldOblique.ttf")]:
            self.add_font("DJV", estilo, str(FONTE_DIR / arquivo))
        self.corpo, self.entrel, self.titulo_cor = corpo, entrel, titulo_cor

    def titulo(self, texto, tamanho=None, antes=2.5, depois=1.4, cor=None):
        """Título de seção."""
        self.ln(antes)
        r, g, b = cor if cor else self.titulo_cor
        self.set_text_color(r, g, b)
        self.set_font("DJV", "B", tamanho or (self.corpo + 1.5))
        self.multi_cell(LARGURA_USAVEL, self.entrel * 0.95, texto, new_x="LMARGIN", new_y="NEXT")
        self.set_text_color(20, 20, 20)
        self.ln(depois)

    def p(self, texto, indent=0.0, antes=0.0, depois=1.0, bullet=False):
        if antes:
            self.ln(antes)
        if bullet:
            texto = "•  " + texto
            indent = 3.2
        self.set_x(MARGEM + indent)
        self.set_font("DJV", "", self.corpo)
        largura = LARGURA_USAVEL - indent
        self.multi_cell(largura, self.entrel, texto, markdown=True, new_x="LMARGIN", new_y="NEXT")
        if depois:
            self.ln(depois)

    def regra(self):
        self.ln(1.0)
        y = self.get_y()
        self.set_draw_color(210, 200, 188)
        self.line(MARGEM, y, MARGEM + LARGURA_USAVEL, y)
        self.ln(1.8)


def renderiza(doc, linhas):
    for linha in linhas:
        l = linha.rstrip()
        if not l.strip():
            doc.ln(0.6)
            continue
        if l.startswith("# "):
            doc.titulo(l[2:], tamanho=doc.corpo + 5.5, antes=0, depois=1.0, cor=(122, 28, 14))
        elif l.startswith("## "):
            doc.titulo(l[3:])
        elif l.startswith("---"):
            doc.regra()
        elif re.match(r"^[-*]\s+", l):
            doc.p(re.sub(r"^[-*]\s+", "", l), bullet=True, depois=0.6)
        else:
            t = l
            doc.p(t)


for origem_rel, destino_rel in ARQUIVOS:
    linhas = (RAIZ / origem_rel).read_text(encoding="utf-8").splitlines()
    escolhida = None
    for corpo, entrel in [(9.0, 4.3), (8.5, 4.05), (8.0, 3.85), (7.5, 3.65)]:
        doc = Doc(corpo, entrel, (122, 28, 14))
        renderiza(doc, linhas)
        usada = doc.get_y() - MARGEM
        if usada <= ALTURA_USAVEL - 2:
            escolhida = (corpo, entrel, usada)
            break
    if escolhida is None:
        raise SystemExit(f"{origem_rel}: não coube nem no menor corpo (última medida: {usada:.1f} mm).")
    corpo, entrel, usada = escolhida
    (RAIZ / destino_rel).parent.mkdir(parents=True, exist_ok=True)
    doc.output(str(RAIZ / destino_rel))
    print(f"{destino_rel}: corpo {corpo} pt, entrelinha {entrel} mm → {usada:.1f} mm de {ALTURA_USAVEL}")


