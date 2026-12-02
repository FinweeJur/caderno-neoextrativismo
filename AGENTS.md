# AGENTS.md — caderno de leitura do neoextrativismo

Regras específicas desta apresentação. As globais valem igualmente.

## Conteúdo

- **O texto é a fonte, não rascunho.** Os trechos vêm de
  `dados/caderno.txt`. Nada é resumido nem reescrito; a revisão corrige
  ortografia, concordância e pontuação, sem trocar conceitos nem vocabulário.
  A **edição de aula** deixa parágrafos de fora, listados em
  `scripts/cortes.mjs`; o gerador e a conferência pulam essa lista. Devolver
  um parágrafo é apagar a linha correspondente. Alterou o `.txt`? Rode a
  conferência.
- **De um a cinco trechos por tela**, sempre cortando entre parágrafos. O
  número depende da altura dos cartões: parágrafos curtos rendem cinco na
  mesma tela; longos, um ou dois.
- **Chamadas de citação saem do corpo.** “(Svampa, 2019, p. 34)” e “(p. 30)”
  não poluem o trecho: a página vai para o rodapé da tela, ao lado do nome da
  autora. Parênteses que não são citação, como “(2003-2010)”, ficam.
- **Conceitos em negrito.** Cada expressão da lista `CONCEITOS`, no gerador,
  aparece em negrito uma vez por cartão, na primeira ocorrência. Expressões
  longas (“endurecimento da criminalização”) têm prioridade sobre palavras
  soltas. Só a apresentação muda; o texto é idêntico.
- **Passagens repetidas:** o arquivo original tem três pares duplicados
  (ex.: “(p. 30)” e “(Svampa, 2019, p. 30)”). Aparecem uma vez só; o número
  aparece na ficha técnica e é recalculado pelo gerador.
- **Fotos são ilustrativas** e nunca documentam automaticamente o caso citado.
  Toda foto leva autor, licença e link (`dados/fotos.json`). Nada de foto
  sem crédito visível.
- **A legenda diz o que é:** tipo de empreendimento ou produção + lugar, como
  “Mina de ferro · Brumadinho, MG” ou “Monocultura de eucalipto · Aracruz, ES”.
  Só o nome da cidade não basta.
- **O crédito da foto fica no alto:** logo abaixo da barra, alinhado à direita
  da coluna de texto. O rodapé guarda só a fonte (`Svampa (2019)`) e a página.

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
- Telas: capa → biografia → prancha de abertura → sumário → quatro partes
  → perguntas → referência → créditos com a lista de fotos.
- Cada foto de fundo aparece **uma vez só** no caderno: o gerador registra as
  chaves usadas e para com erro se uma imagem fosse repetir. As listas de
  `SECOES` têm exatamente o número de telas de cada parte.
