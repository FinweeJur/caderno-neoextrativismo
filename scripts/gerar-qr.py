"""Gera o QR code que aponta para os slides, usado no rodapé dos PDFs.

Uso: python scripts/gerar-qr.py
Saída: assets/img/qr-slides.png
"""
from pathlib import Path

import qrcode

RAIZ = Path(__file__).resolve().parents[1]
SITE = "https://fronteirasneoextrativismo.pages.dev"
DESTINO = RAIZ / "assets" / "img" / "qr-slides.png"


def main() -> None:
    qr = qrcode.QRCode(box_size=6, border=2)
    qr.add_data(SITE)
    qr.make(fit=True)
    imagem = qr.make_image(fill_color="#1a1208", back_color="#f5e6d0")
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    imagem.save(str(DESTINO))
    print(f"{DESTINO} ({DESTINO.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
