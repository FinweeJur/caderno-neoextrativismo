"""Roteiro de aula — versão professor (uma página A4).

Identidade visual igual à do deck: mesmos tokens de cor e mesmas famílias
(Clash Display para títulos, General Sans para corpo), servidas dos TTF do
próprio repositório (`fontes/ClashDisplay-*.ttf`, `GeneralSans-*.ttf`).

Uso: python scripts/gerar-pdf.py
Saída: docs/roteiro-de-aula-professor.pdf e docs/resumo-de-aula-alunos.pdf
"""
from pathlib import Path

from fpdf import FPDF

RAIZ = Path(__file__).resolve().parents[1]
FONTE_DIR = RAIZ / "fontes"
MARGEM = 11                          # mm
LARGURA_USAVEL = 210 - 2 * MARGEM    # 188 mm
ALTURA_USAVEL = 297 - 2 * MARGEM     # 275 mm

# Paleta do design system (valores dos temas usados na web, ajustados ao papel)
TINTA = (22, 24, 31)                 # --cp-text do tema claro
SUAVE = (90, 100, 112)               # --cp-text-soft
TERROTA = (168, 83, 43)              # primária do tema Cerrado, escurecida
VERMELHO = (138, 32, 25)             # --cp-eixo-direitos do tema claro
LINHA = (226, 216, 204)              # --cp-border

ARQUIVOS = [
    ("docs/roteiro-de-aula-professor.md", "docs/roteiro-de-aula-professor.pdf", 9.3, 4.35),
    ("docs/resumo-de-aula-alunos.md", "docs/resumo-de-aula-alunos.pdf", 10.0, 4.60),
]


class Doc(FPDF):
    def __init__(self, corpo: float, entrel: float):
        super().__init__(format="A4", unit="mm")
        self.set_auto_page_break(False)
        self.set_margins(MARGEM, MARGEM, MARGEM)
        self.add_page()
        for estilo, arquivo in [("", "GeneralSans-Regular.ttf"),
                                ("B", "GeneralSans-Semibold.ttf"),
                                ("I", "GeneralSans-Medium.ttf"),
                                ("BI", "GeneralSans-Bold.ttf")]:
            self.add_font("GS", estilo, str(FONTE_DIR / arquivo))
        for estilo, arquivo in [("", "ClashDisplay-Regular.ttf"),
                                ("B", "ClashDisplay-Semibold.ttf"),
                                ("I", "ClashDisplay-Medium.ttf"),
                                ("BI", "ClashDisplay-Bold.ttf")]:
            self.add_font("CD", estilo, str(FONTE_DIR / arquivo))
        self.corpo, self.entrel = corpo, entrel

    # ── blocos ────────────────────────────────────────────────────────
    def capa_titulo(self, texto, sub=None):
        """Título principal do documento, em Clash Display, com o fio do deck."""
        self.set_font("CD", "B", self.corpo + 6)
        self.set_text_color(*TINTA)
        self.multi_cell(LARGURA_USAVEL, self.entrel * 0.92, texto, new_x="LMARGIN", new_y="NEXT")
        x = MARGEM
        y = self.get_y() + 1.4
        self.set_draw_color(*TERROTA)
        self.set_line_width(0.6)
        self.line(x, y, x + 34, y)
        self.set_line_width(0.2)
        self.ln(3.6)
        if sub:
            self.set_font("GS", "I", self.corpo - 0.6)
            self.set_text_color(*SUAVE)
            self.multi_cell(LARGURA_USAVEL, self.entrel, sub, new_x="LMARGIN", new_y="NEXT")
            self.set_text_color(*TINTA)
            self.ln(2.4)

    def secao(self, texto, tamanho=None):
        """Rubrica numerada, igual ao olho das telas (caixa alta, espaçada)."""
        self.ln(2.2)
        self.set_font("GS", "B", tamanho or (self.corpo - 0.4))
        self.set_text_color(*TERROTA)
        self.multi_cell(LARGURA_USAVEL, self.entrel * 0.95, texto.upper(), new_x="LMARGIN", new_y="NEXT")
        self.set_text_color(*TINTA)
        self.ln(1.0)

    def subtitulo(self, texto, tamanho=None):
        """Subtítulo de bloco: Clash Display médio."""
        self.ln(1.8)
        self.set_font("CD", "B", tamanho or (self.corpo + 0.8))
        self.set_text_color(*TINTA)
        self.multi_cell(LARGURA_USAVEL, self.entrel * 1.0, texto, new_x="LMARGIN", new_y="NEXT")
        self.ln(0.8)

    def paragrafo(self, texto, indent=0.0, antes=0.0, depois=1.1, bullet=False, italico=False):
        if antes:
            self.ln(antes)
        if bullet:
            texto = "•  " + texto
            indent = 3.2
        self.set_x(MARGEM + indent)
        self.set_font("GS", "I" if italico else "", self.corpo)
        self.set_text_color(*TINTA)
        self.multi_cell(LARGURA_USAVEL - indent, self.entrel, texto, markdown=True,
                        new_x="LMARGIN", new_y="NEXT")
        if depois:
            self.ln(depois)

    def regra(self):
        self.ln(1.0)
        y = self.get_y()
        self.set_draw_color(*LINHA)
        self.line(MARGEM, y, MARGEM + LARGURA_USAVEL, y)
        self.ln(1.6)

    def rodape(self, esquerdo, direito):
        y = min(self.get_y() + 3, MARGEM + ALTURA_USAVEL - 8)
        self.set_xy(MARGEM, y)
        self.set_draw_color(*LINHA)
        self.line(MARGEM, y, MARGEM + LARGURA_USAVEL, y)
        self.ln(1.4)
        self.set_font("GS", "", self.corpo - 1.6)
        self.set_text_color(*SUAVE)
        largura_direita = max(45, self.get_string_width(direito))
        self.cell(LARGURA_USAVEL - largura_direita, self.corpo * 0.5, esquerdo)
        self.cell(largura_direita, self.corpo * 0.5, direito, align="R")


def renderiza(doc, linhas, rodape_esq, rodape_dir):
    for linha in linhas:
        l = linha.rstrip()
        if not l.strip():
            doc.ln(0.5)
            continue
        if l.startswith("# "):
            doc.capa_titulo(l[2:].strip())
        elif l.startswith("## "):
            doc.secao(l[3:])
        elif l.startswith("### "):
            doc.subtitulo(l[4:])
        elif l.startswith("---"):
            doc.regra()
        elif l.startswith("> "):
            doc.paragrafo(l[2:], italico=True, indent=3.0, antes=0.6, depois=1.4)
        elif l[:2].strip().endswith(":") and l.strip().startswith(("Condução", "Disciplina", "Turma", "Texto-base")):
            doc.paragrafo(l.strip(), depois=0.8)
        elif l.startswith("| "):
            cols = [c.strip() for c in l.strip("| ").split("|")]
            doc.set_x(MARGEM)
            doc.set_font("GS", "", doc.corpo - 0.6)
            doc.set_text_color(*TINTA)
            col_w = LARGURA_USAVEL / max(1, len(cols))
            for c in cols:
                doc.cell(col_w, doc.entrel * 0.95, c[:60])
            doc.ln(doc.entrel * 0.95 + 0.6)
        elif l.startswith("- "):
            doc.paragrafo(l[2:], bullet=True, depois=0.5)
        else:
            doc.paragrafo(l)
    doc.rodape(rodape_esq, rodape_dir)


SITE = "https://fronteirasneoextrativismo.pages.dev"

for origem_rel, destino_rel, corpo, entrel in ARQUIVOS:
    linhas = (RAIZ / origem_rel).read_text(encoding="utf-8").splitlines()
    escolhida = None
    for tentativa_corpo, tentativa_entrel in [(corpo, entrel), (corpo - 0.4, entrel - 0.15),
                                              (corpo - 0.8, entrel - 0.25), (corpo - 1.2, entrel - 0.35)]:
        doc = Doc(tentativa_corpo, tentativa_entrel)
        renderiza(doc, linhas,
                  "História Contemporânea da América Latina · Graduação em História — UFVJM",
                  f"{tentativa_corpo:.1f} pt · página única")
        usada = doc.get_y() - MARGEM
        if usada <= ALTURA_USAVEL - 4:
            escolhida = (tentativa_corpo, tentativa_entrel, usada, doc)
            break
    if escolhida is None:
        raise SystemExit(f"{origem_rel}: não coube nem no menor corpo ({usada:.1f} mm).")
    cc, ee, usada, doc = escolhida
    destino = RAIZ / destino_rel
    destino.parent.mkdir(parents=True, exist_ok=True)
    doc.output(str(destino))
    print(f"{destino.name}: corpo {cc:.1f} pt / entrelinha {ee:.2f} mm -> {usada:.1f} mm de {ALTURA_USAVEL}")


