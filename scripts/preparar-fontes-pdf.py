"""Gera as fontes em TTF com subconjunto (só os caracteres usados).

Por que: o PDF precisa de arquivos TTF — o fpdf2 não lê woff2 e o navegador
também aceita TTF sem problema. Reduzir o conjunto de glifos mantém a
qualidade do design system (Clash Display + General Sans) num arquivo pequeno.

Uso:  python scripts/preparar-fontes-pdf.py
Saída: fontes/*.ttf  (substitui os woff2 no CSS usado pelos PDFs)
"""
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options

RAIZ = Path(__file__).resolve().parents[1]
FON = RAIZ / "fontes"

# Nome de origem -> nome final (o mesmo par Clash/General usado no deck)
MAPA = [
    ("clash-display-400.woff2", "ClashDisplay-Regular.ttf"),
    ("clash-display-500.woff2", "ClashDisplay-Medium.ttf"),
    ("clash-display-600.woff2", "ClashDisplay-Semibold.ttf"),
    ("clash-display-700.woff2", "ClashDisplay-Bold.ttf"),
    ("general-sans-400.woff2", "GeneralSans-Regular.ttf"),
    ("general-sans-500.woff2", "GeneralSans-Medium.ttf"),
    ("general-sans-600.woff2", "GeneralSans-Semibold.ttf"),
    ("general-sans-700.woff2", "GeneralSans-Bold.ttf"),
]


def texto_para_subconjunto() -> str:
    """Todos os caracteres que aparecem nos documentos e nas legendas."""
    textos = []
    for rel in ["docs/roteiro-de-aula-professor.md", "docs/resumo-de-aula-alunos.md"]:
        textos.append((RAIZ / rel).read_text(encoding="utf-8"))
    base = "".join(textos)
    # sempre inclui o alfabeto e os algarismos: algum glifo pode ser pedido
    # depois (por exemplo ao renderizar uma palavra nova no PDF)
    return (base + "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
            + "—–…“”‘’•·→←áàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇñÑ¿?!")


def gera(ttf_origem: Path, destino: Path, texto: str) -> None:
    fonte = TTFont(str(ttf_origem))
    op = Options()
    # Ponto importante: manter kerning e métricas para o PDF não perder espaçamento.
    op.keep_kerning = True
    s = Subsetter(options=op)
    s.populate(text=texto)
    s.subset(fonte)
    destino.parent.mkdir(parents=True, exist_ok=True)
    fonte.flavor = None
    fonte.save(str(destino))


texto = texto_para_subconjunto()
for orig, dest in MAPA:
    src = FON / orig
    if not src.exists():
        print("FALTA:", orig)
        continue
    ttf = TTFont(str(src))
    ttf.flavor = None  # desencapsula woff2 em memória
    tmp = FON / ("_tmp_" + dest)
    ttf.save(str(tmp))
    gera(tmp, FON / dest, texto)
    tmp.unlink(missing_ok=True)
    kb = round((FON / dest).stat().st_size / 1024)
    print(f"{dest}: {kb} KB")
