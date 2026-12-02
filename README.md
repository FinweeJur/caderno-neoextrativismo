# As fronteiras do neoextrativismo na América Latina — caderno de leitura

Apresentação em telas do fichamento coletivo da turma **PPGER 2026.2** sobre o livro
de **Maristella Svampa** (Elefante, 2019), com fotos de exemplos de neoextrativismo
no Brasil e na América Latina como fundo.

## O que está aqui

| Item | Onde |
|---|---|
| Versão final, um arquivo só | `index.html` |
| Folha de estilo própria | `assets/css/deck.css` |
| Navegação (setas, teclado, toque, tema) | `assets/js/deck.js` |
| Fotos já otimizadas | `assets/fotos/*.jpg` |
| Metadados das fotos (autor, licença, link) | `dados/fotos.json` |
| Texto-fonte da turma | `dados/caderno.txt` |
| Gerador do HTML | `scripts/gerar-deck.mjs` |
| Conferência “o texto está inteiro?” | `scripts/conferir-texto.mjs` |
| Roteiro de aula do professor (1 página) | `docs/roteiro-de-aula-professor.md` e `.pdf` |
| Resumo de aula dos alunos (1 página) | `docs/resumo-de-aula-alunos.md` e `.pdf` |
| Gerador dos PDFs de uma página | `scripts/gerar-pdf.py` |

O HTML gerado é independente: qualquer navegador abre `index.html`.

## Como usar

Abra o arquivo no navegador (duplo clique). Navegue com as setas, com as teclas
`←`, `→`, `Home`, `End`, `PageUp`, `PageDown`, `espaço`, deslizando o dedo ou
pelos botões da barra inferior. A tecla `S` volta ao sumário; o endereço guarda
a tela (`#12`). No canto superior direito há oito temas de cor, incluindo alto
contraste — a escolha fica gravada no navegador. Ao lado do tema, o relógio
`2:00` conta o tempo da tela e avança sozinho; um clique pausa, outro retoma.

## Regras desta edição

- **O caderno aparece trecho por trecho.** Nada é resumido; a revisão
  corrigiu ortografia, concordância e pontuação, sem trocar conceitos nem
  escolhas de vocabulário. Esta edição de aula deixa sete
  parágrafos de fora, listados em `scripts/cortes.mjs`; o arquivo da turma
  segue completo em `dados/caderno.txt`. A conferência roda assim:
  `node scripts/conferir-texto.mjs`.
- **De um a cinco trechos por tela**, sempre com corte entre parágrafos. O
  gerador mede os cartões e só fecha a tela quando o próximo não cabe.
- **Chamadas de citação fora do corpo:** “(Svampa, 2019, p. 34)” e “(p. 30)”
  saem do trecho e a página vai para o rodapé da tela. Ficam os parênteses
  que não são citação, como “(2003-2010)”.
- **Conceitos em negrito:** o primeiro uso de cada expressão da lista do
  gerador ganha negrito dentro do cartão, inclusive dentro de citação.
- **Repetições:** três passagens aparecem duas vezes no arquivo original
  (uma terminando em “(p. 30)”, outra em “(Svampa, 2019, p. 30)”); ficam uma vez.
- **Imagens:** vêm do Wikimedia Commons e do acervo do MAB, são ilustrativas
  do tema e estão creditadas no alto de cada tela, logo abaixo da barra, e na
  última tela, que reúne ficha técnica e lista de fotos. A legenda diz o tipo
  de empreendimento ou produção e o lugar — por exemplo, “Mina de ferro ·
  Brumadinho, MG”.
- **Limite do arquivo:** o caderno da turma termina no capítulo 2. A apresentação
  termina ali também, sem completar o que não foi fichado.

## Reconstruir depois de mexer no texto

```bash
node scripts/gerar-deck.mjs "caminho/do/caderno.txt"
node scripts/conferir-texto.mjs
```

São necessários Node 18+ (só para gerar). O resultado pode ser servido como
arquivo estático, inclusive no GitHub Pages.
