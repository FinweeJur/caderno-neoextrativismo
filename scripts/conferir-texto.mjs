/* ═══════════════════════════════════════════════════════════════════════════
   CONFERÊNCIA DO TEXTO — o caderno está inteiro no deck?

   Lê o .txt original e o index.html gerado. Confere, linha por linha, se o
   texto aparece inteiro no HTML, comparando só letras e números (ignora a
   pontuação, as etiquetas que o deck insere e a diferença de fim de frase).
   Os parágrafos que a edição de aula deixa de fora (`scripts/cortes.mjs`)
   saem dos dois lados antes da comparação.

   A conferência é por linha, e não por parágrafo, de propósito: o gerador
   junta linhas em um parágrafo só, e assim cada linha continua contígua no
   HTML. Também é uma leitura independente do gerador. As chamadas de citação
   — “(Svampa, 2019, p. 34)”, “(p. 30)” — saem dos dois lados antes da
   comparação, porque o deck as leva para o rodapé da tela.

   Uso: node scripts/conferir-texto.mjs
   ═══════════════════════════════════════════════════════════════════════════ */
import fs from 'node:fs';
import path from 'node:path';
import { cortado } from './cortes.mjs';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const txt = fs.readFileSync(path.join(RAIZ, 'dados', 'caderno.txt'), 'utf8');
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');

const limpo = html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ');

const soLetras = s => s.toLowerCase().normalize('NFC').replace(/[^a-z0-9à-ÿ]/g, '');

/* O deck retira do corpo as chamadas de citação e leva a página para o
   rodapé da tela. A conferência faz a mesma retirada no texto original, para
   comparar o que resta: as palavras do caderno. Ficam os parênteses que não
   são citação, como “(2003-2010)”. */
const ehChamada = dentro => {
  const d = dentro.trim();
  const ano = /\b(?:19|20)\d{2}[a-z]?\b/i.test(d);
  if (/^(?:p|pg)\.?\s*\d+(?:\s*[-–]\s*\d+)?$/i.test(d)) return true;
  if (!ano) return false;
  if (/apud|\bin\b/i.test(d)) return true;
  if (/,/.test(d)) return true;
  return /^(?:19|20)\d{2}[a-z]?$/.test(d);
};
const semChamadas = s => s.replace(/\s*\(([^()]*)\)/g, (todo, dentro) => ehChamada(dentro) ? '' : todo);

const deck = soLetras(limpo);

const linhas = txt
  .split(/\r?\n\s*\r?\n/)
  .filter(p => !cortado(p))
  .join('\n')
  .split(/\r?\n/)
  .map(l => l.trim())
  .filter(Boolean);

/* O bloco de referência é ficha bibliográfica, não trecho de tela; a
   referência aparece na tela 2 e a citação no corpo do texto. */
const ehFicha = l =>
  /^Fichamento “/i.test(l) ||
  /^Referência:/i.test(l) ||
  /^SVAMPA, Maristella\./i.test(l) ||
  /^Citação no texto:/i.test(l) ||
  /^Ou, se inserida no texto/i.test(l) ||
  /^\(SVAMPA, 2019\)$/i.test(l) ||
  /^Svampa \(2019\)$/i.test(l);

/* Os títulos de parte são reescritos como título de tela (“Capítulo 1 -
   Extrativismo e Neoextrativismo” vira “Extrativismo e neoextrativismo”).
   A conferência cobre o corpo, que é o que não pode mudar. */
const ehTituloDeParte = l =>
  /^Apresentação\s+\(/i.test(l) ||
  /^Introdução\s+Maristella/i.test(l) ||
  /^Capítulo\s+\d+\s*[-–]/i.test(l);

const inicio = l => soLetras(l).slice(0, 110);

let conferidas = 0;
let repetidas = 0;
const faltando = [];
let anterior = '';

for (const linha of linhas) {
  if (ehFicha(linha) || ehTituloDeParte(linha)) continue;
  /* O arquivo repete passagens em duas linhas seguidas; a segunda é
     suprimida pelo gerador e por esta conferência, com a mesma regra. */
  if (linha.length > 120 && inicio(linha) === inicio(anterior)) {
    repetidas++;
    continue;
  }
  anterior = linha;
  conferidas++;
  const alvo = semChamadas(linha);
  if (!deck.includes(soLetras(alvo))) faltando.push(linha);
}

console.log('linhas conferidas:', conferidas, '| repetidas do original:', repetidas);
console.log('ausentes ou cortadas no deck:', faltando.length);
faltando.slice(0, 6).forEach(l => console.log('  FALTA:', l.slice(0, 100)));
process.exitCode = faltando.length ? 1 : 0;
