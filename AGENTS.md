# AGENTS.md — caderno de leitura do neoextrativismo

Regras específicas desta apresentação. As globais valem igualmente.

## Conteúdo

- **O texto é intocável.** Os trechos vêm de `dados/caderno.txt` e devem sair
  na íntegra: nenhuma frase reescrita, resumida ou corrigida. Alterou o
  `.txt`? Rode a conferência.
- **Máximo três trechos por tela**, sempre cortando entre parágrafos.
- **Passagens repetidas:** o arquivo original tem três pares duplicados
  (ex.: “(p. 30)” e “(Svampa, 2019, p. 30)”). Aparecem uma vez só; o número
  aparece na ficha técnica e é recalculado pelo gerador.
- **Fotos são ilustrativas** e nunca documentam automaticamente o caso citado.
  Toda foto leva autor, licença e link (`dados/fotos.json`). Nada de foto
  sem crédito visível.

## Verificação obrigatória antes de entregar

```bash
node scripts/gerar-deck.mjs        # reconstrói index.html
node scripts/conferir-texto.mjs    # garante o caderno inteiro, sai 0 faltando
node --check assets/js/deck.js     # sintaxe do JS
```

E no navegador, em 390 px e em 700×520:

- rolagem lateral zero (`document.documentElement.scrollWidth === clientWidth`);
- nenhum texto abaixo de 12 px;
- rodapé livre em todas as telas de trecho (a tecla `Home` ajuda a conferir).

## Estrutura

- `index.html` é **gerado** — não edite à mão, mexa no gerador.
- `assets/css/deck.css` usa os tokens `--cp-*` de `temas/temas.css`, iguais aos
  do portal Controle Popular e da proposta da RENAP.
- Telas: capa → biografia → referência → como ler → prancha → sumário →
  quatro partes → fim → perguntas → créditos → fotografias (duas telas).
- Cada foto de fundo aparece **uma vez só** no caderno: o gerador registra as
  chaves usadas e para com erro se uma imagem fosse repetir. As listas de
  `SECOES` têm exatamente o número de telas de cada parte.
