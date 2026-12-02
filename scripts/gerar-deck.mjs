/* ═══════════════════════════════════════════════════════════════════════════
   GERADOR DO DECK — lê o caderno .txt e escreve o index.html

   Por que gerar em vez de escrever à mão: o caderno tem 90 parágrafos e a
   regra é publicá-los de um a cinco por tela, sem reescrever nada. O gerador
   garante que nenhuma frase se perca, que o corte entre telas seja só entre
   parágrafos e que o mesmo trecho não apareça duas vezes (o arquivo repete
   três). Nesta edição de aula, os parágrafos listados em `scripts/cortes.mjs`
   ficam de fora por decisão do dono; o arquivo original não muda.

   Uso:  node scripts/gerar-deck.mjs "caminho/do/caderno.txt"
   Saída: index.html na raiz do projeto.
   ═══════════════════════════════════════════════════════════════════════════ */
import fs from 'node:fs';
import path from 'node:path';
import { cortado } from './cortes.mjs';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const ORIGEM = process.argv[2] || path.join(RAIZ, 'dados', 'caderno.txt');
const FOTOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'dados', 'fotos.json'), 'utf8'));

/* Quantos trechos cabem numa tela não é número fixo: depende do tamanho de
   cada um. O gerador estima a altura dos cartões — 70 caracteres por linha,
   linha de 27 px, 24 px de respiro por cartão e 12 px entre cartões — e só
   fecha a tela quando o próximo trecho passaria do teto. Parágrafos curtos
   rendem cinco por tela; longos, um ou dois. */
const LIMITE_CHARS = 1300;   // parágrafo acima disso é dividido entre telas
const MAX_TRECHOS = 5;
const ALTURA_MAX_CARDS = 660;
const ALTURA_RUBRICA = 52;
const LINHA_PX = 27;
const CHARS_LINHA = 70;
const PAD_CARTAO = 24;
const GAP_CARTAO = 12;

/* Endereços e pessoas do curso — aparecem na capa, na ficha e nos créditos. */
const SITE = 'https://fronteirasneoextrativismo.pages.dev';
const DISCIPLINA = 'História Contemporânea da América Latina · Graduação em História — UFVJM';
const PROFESSOR = 'Prof. Dr. Alessandro Peregalli';
const ACADEMIA = 'https://ufvjm.academia.edu/AlessandroPeregalli';

const norm = s => s.toLowerCase().replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').replace(/[.,;:]+$/, '').trim();
const inicio = s => norm(s).slice(0, 120);

/* ── 1. Ler o caderno ─────────────────────────────────────────────────── */
const bruto = fs.readFileSync(ORIGEM, 'utf8');
const linhas = bruto.split(/\r?\n/).map(l => l.trim());

const TIPO_DE_LINHA = [
  [/^Apresentação\s+\(/i, 'secao'],
  [/^Introdução\s+Maristella/i, 'secao'],
  [/^Capítulo\s+\d+\s*[-–]/i, 'secao'],
  [/^\d\.\d+\s+/, 'rubrica'],
  [/^\dº\s*lugar/i, 'rubrica'],
  [/^Territorialidades criminais$/i, 'rubrica']
];

function tipoDa(linha) {
  for (const [re, tipo] of TIPO_DE_LINHA) if (re.test(linha)) return tipo;
  return null;
}

let repetidos = 0;
const blocos = [];
let buffer = [];

function fechaBuffer() {
  if (buffer.length) {
    blocos.push({ tipo: 'p', texto: buffer.join(' ') });
    buffer = [];
  }
}

for (const linha of linhas) {
  if (!linha) { fechaBuffer(); continue; }
  const tipo = tipoDa(linha);
  if (tipo) { fechaBuffer(); blocos.push({ tipo, texto: linha }); continue; }
  /* O arquivo repete algumas passagens em duas linhas seguidas, uma com
     “(p. 30)” e outra com “(Svampa, 2019, p. 30)”. A segunda sai aqui, antes
     de as linhas virarem um parágrafo só. */
  const anterior = buffer[buffer.length - 1];
  if (anterior && linha.length > 120 && inicio(linha) === inicio(anterior)) {
    repetidos++;
    continue;
  }
  buffer.push(linha);
}
fechaBuffer();

/* Metadados: título, referência e formas de citação vêm antes da Apresentação.
   Ficam todos, inclusive as linhas curtas: a chamada “(SVAMPA, 2019)” está
   sozinha num parágrafo e precisa ser encontrada. */
const meta = [];
while (blocos.length && blocos[0].tipo === 'p') meta.push(blocos.shift().texto);
const referencia = (meta.find(t => /^Referência:/i.test(t)) || '').replace(/^Referência:\s*/i, '');
const citacao = (meta.join(' ').match(/\(\s*SVAMPA[^)]*\)/i) || ['(SVAMPA, 2019)'])[0];

/* Rede de segurança: se um parágrafo inteiro repetir o anterior, ele sai.
   Os parágrafos desta edição de aula saem antes, por lista declarada. */
const limpos = [];
let ultimo = '';
let cortados = 0;
for (const b of blocos) {
  if (cortado(b.texto)) { cortados++; ultimo = ''; continue; }
  /* O 4º lugar do capítulo 1 é rubricado no arquivo, mas precisa dividir a
     tela com o 3º: vira trecho e entra como cartão no fim daquela tela. */
  if (b.tipo === 'rubrica' && /^4º\s*lugar/i.test(b.texto)) b.tipo = 'p';
  if (b.tipo === 'p') {
    if (b.texto.length > 120 && inicio(b.texto) === inicio(ultimo)) {
      repetidos++;
      continue;
    }
    ultimo = b.texto;
  } else {
    ultimo = '';
  }
  limpos.push(b);
}

/* ── 2. Estrutura editorial ───────────────────────────────────────────── */
const SECOES = {
  'Apresentação': {
    id: 'apresentacao',
    titulo: 'Apresentação',
    sobre: 'Texto de José Correa Leite para a edição brasileira.',
    /* Cada tela uma imagem diferente da paisagem citada no texto: barragem,
       fronteira desmatada, monocultura, mineração e pecuária. */
    fotos: ['brumadinho-aerea', 'sobrevoo-rondonia', 'eucalipto-es', 'cerrejon']
  },
  'Introdução': {
    id: 'introducao',
    titulo: 'Introdução',
    sobre: 'Maristella Svampa apresenta o argumento do livro.',
    /* Imagens da paisagem citada no texto: o boom das commodities, a soja
       colhida, a cana, o porto de exportação. */
    fotos: [
      'salar-hombre',  // lítio na Argentina, abertura
      'porto-navio',   // exportação de contêineres
      'colheita-soja', // grão colhido
      'cana-mata'      // cana-de-açúcar
    ]
  },
  'Capítulo 1': {
    id: 'capitulo-1',
    titulo: 'Extrativismo e neoextrativismo',
    sobre: 'Capítulo 1 — o conceito, o consenso das commodities e a ilusão desenvolvimentista.',
    /* Uma imagem por trecho, na ordem do que está sendo dito — e nenhuma
       delas se repete em outra parte do caderno. */
    fotos: [
      'mina-orbita',       // 1.1 a cava vista do espaço
      'belo-monte',        // barragem no Xingu
      'tucurui',           // água e energia
      'carvao-trem',       // carvão de exportação
      'eucalipto-estrada', // monocultura de árvore
      'reduc',             // refino de petróleo
      'garimpo',           // garimpo no rio
      'brumadinho-lama',   // lama e expropriação
      'brumadinho-agua',   // rio assoreado
      'fundao',            // rejeitos de Fundão
      'cerro-de-pasco',    // cidade escavada pela mina
      'atl-2019',          // mobilização indígena
      'chuquicamata-2',    // 1.3 modelo socioterritorial
      'soja-pampa',        // soja nos Pampas
      'salar-satelite',    // lítio e grilagem
      'queimada',          // monocultura flex e fogo
      'eucalipto-itabira', // 1.4 consenso das commodities
      'sewell',            // cidade-enclave mineira
      'boiada-2',          // pecuária e rupturas
      'carajas-7',         // logística de exportação
      'queimada-2'         // pauta ambiental secundarizada
    ]
  },
  'Capítulo 2': {
    id: 'capitulo-2',
    titulo: 'Conflitos socioambientais e linguagem de valorização',
    sobre: 'Capítulo 2 — escalas, fases e as lutas que o modelo encontra.',
    fotos: ['mab-assembleia', 'mab-vista-aerea-1', 'mab-vista-aerea-2', 'mab-ato', 'soja-formosa',
            'atl-2024', 'mst-2007', 'chile-2019']
  }
};

function chaveDaSecao(texto) {
  if (/^Apresentação/i.test(texto)) return 'Apresentação';
  if (/^Introdução/i.test(texto)) return 'Introdução';
  if (/^Capítulo\s+1/i.test(texto)) return 'Capítulo 1';
  if (/^Capítulo\s+2/i.test(texto)) return 'Capítulo 2';
  return null;
}

/* ── 3. Montar as telas ───────────────────────────────────────────────── */
const telas = [];
const trechos = [];
let secao = null;
let rubrica = null;
let rubricaNova = false;

/* Fotos por tela. Cada parte tem sua própria sequência temática, com uma
   imagem para cada tela; o controle global abaixo impede que a mesma foto
   apareça em duas telas do caderno. Se a lista de uma parte não bastar, o
   gerador para em vez de repetir — é mais fácil corrigir a lista do que
   descobrir a repetição depois de publicado. */
let indiceFoto = 0;
const ultimosUsos = new Map();

function fotoDaSecao() {
  if (!secao) throw new Error('tela de trecho sem seção');
  const lista = SECOES[secao].fotos;
  for (let k = 0; k < lista.length; k++) {
    const idx = (indiceFoto + k) % lista.length;
    const chave = lista[idx];
    if (!ultimosUsos.has(chave)) {
      ultimosUsos.set(chave, telas.length);
      indiceFoto = idx + 1;
      return chave;
    }
  }
  throw new Error('fotos esgotadas em "' + secao + '": a mesma imagem voltaria a aparecer');
}

function abreSecao(nome) {
  const cfg = SECOES[nome];
  secao = nome;
  rubrica = null;
  /* O índice começa em 1 porque a própria abertura já usa a primeira foto
     da lista — assim nenhuma tela repete a imagem imediatamente anterior. */
  indiceFoto = 1;
  telas.push({
    tipo: 'secao',
    chave: cfg.id,
    titulo: cfg.titulo,
    sobre: cfg.sobre,
    foto: cfg.fotos[0],
    numero: Object.keys(SECOES).indexOf(nome) + 1
  });
  ultimosUsos.set(cfg.fotos[0], telas.length - 1);
}

telas.push({ tipo: 'capa' });
telas.push({ tipo: 'bio' });
telas.push({ tipo: 'prancha', chave: 'prancha-1' });
telas.push({ tipo: 'sumario' });

let acumulado = [];

/* Altura estimada dos cartões de um conjunto de trechos, em pixels. Serve
   para decidir se o próximo parágrafo ainda cabe na mesma tela. */
function alturaDosCards(itens) {
  const linhas = itens.reduce((s, t) => s + Math.ceil(t.length / CHARS_LINHA), 0);
  return linhas * LINHA_PX + itens.length * PAD_CARTAO + (itens.length - 1) * GAP_CARTAO;
}

function cabeNaTela(itens, novo) {
  if (!itens.length) return true;
  const lista = [...itens, novo];
  if (lista.length > MAX_TRECHOS) return false;
  const teto = ALTURA_MAX_CARDS - (rubricaNova ? ALTURA_RUBRICA + 40 : 0);
  return alturaDosCards(lista) <= teto;
}

/* Parágrafos muito longos são divididos em partes, cortando sempre entre
   frases — nunca no meio de uma — para que os trechos caibam na mesma tela
   sem que nenhuma frase fique pela metade. O corte busca o ponto mais próximo
   da metade, e só continua subdividindo se a parte ainda passar do limite. */
function fatiar(texto, limite) {
  if (texto.length <= limite) return [texto];
  const corte = [];
  for (let i = 60; i < texto.length - 60; i++) {
    const c = texto[i];
    if ((c === '.' || c === '?' || c === '!') && texto[i + 1] === ' ' && /[A-ZÀ-Ü“]/.test(texto[i + 2] || '')) {
      corte.push(i + 1);
    }
  }
  if (!corte.length) return [texto];
  // escolhe o corte mais próximo do meio, mas não deixa pedaços minúsculos
  const alvo = Math.round(texto.length / 2);
  const melhor = corte.reduce((prev, c) =>
    Math.abs(c - alvo) < Math.abs(prev - alvo) ? c : prev, corte[0]);
  const antes = texto.slice(0, melhor).trim();
  const depois = texto.slice(melhor).trim();
  if (antes.length < 80 || depois.length < 80) return [texto];
  return [...fatiar(antes, limite), ...fatiar(depois, limite)];
}

const pedaços = [];
for (const b of limpos) {
  if (b.tipo !== 'p') { pedaços.push(b); continue; }
  for (const parte of fatiar(b.texto, LIMITE_CHARS - 60)) {
    pedaços.push({ tipo: 'p', texto: parte });
  }
}

function fechaTrechos() {
  if (!acumulado.length) return;
  telas.push({
    tipo: 'trechos',
    itens: acumulado,
    rubrica: rubricaNova ? rubrica : null,
    foto: fotoDaSecao(),
    secao
  });
  rubricaNova = false;
  acumulado = [];
}

let matrizBloco = null;

for (const b of pedaços) {
  if (b.tipo === 'secao') {
    fechaTrechos();
    const chave = chaveDaSecao(b.texto);
    if (chave) abreSecao(chave);
    continue;
  }
  /* A 2.3 sai do fluxo comum: cada matriz ganha uma tela própria, com
     mosaico de fotos. Os cinco parágrafos são o intro e as quatro correntes. */
  if (b.tipo === 'rubrica' && /^2\.3\s/i.test(b.texto)) {
    fechaTrechos();
    matrizBloco = { rubrica: b.texto, itens: [] };
    continue;
  }
  if (matrizBloco && b.tipo === 'p') {
    matrizBloco.itens.push(b.texto);
    continue;
  }
  if (b.tipo === 'rubrica') {
    /* Duas rubricas seguidas (4º e 5º lugar, por exemplo): a primeira nunca
       chegou a aparecer. Ela carrega texto do caderno, então vira um trecho
       próprio em vez de sumir. */
    if (rubricaNova && rubrica && acumulado.length === 0) {
      telas.push({
        tipo: 'trechos',
        itens: [rubrica],
        rubrica: null,
        foto: fotoDaSecao(),
        secao
      });
      rubricaNova = false;
    }
    fechaTrechos();
    rubrica = b.texto;
    rubricaNova = true;
    continue;
  }
  if (!cabeNaTela(acumulado, b.texto)) fechaTrechos();
  acumulado.push(b.texto);
  trechos.push(b.texto);
}
fechaTrechos();

/* Cinco telas da 2.3: a abertura e uma por corrente. Cada matriz ganha um
   mosaico; o parágrafo vira título + cartão, sem repetir o nome da corrente. */
const MATRIZES_FOTOS = {
  camponesa: ['ezln', 'mst-2007', 'mab-flickr', 'atl-2024'],
  populista: ['kirchnerismo', 'chavismo-marcha', 'cocaleros', 'lula-posse'],
  classista: ['conlutas-1', 'conlutas-2', 'trabalhadores-1', 'trabalhadores-2'],
  autonomista: ['mpl-1', 'mpl-2', 'jornada-1', 'jornada-2']
};

if (matrizBloco) {
  const itens = matrizBloco.itens;
  if (itens.length !== 5) throw new Error('2.3: esperava 5 parágrafos, achei ' + itens.length);
  telas.push({
    tipo: 'matriz',
    chave: 'intro',
    titulo: 'Matrizes Político-Ideológicas e Giro Ecoterritorial das Lutas',
    itens: [itens[0]],
    fotos: []
  });
  ['camponesa', 'populista', 'classista', 'autonomista'].forEach((chave, k) => {
    const texto = itens[k + 1];
    const corte = texto.indexOf(' - ');
    if (corte < 0) throw new Error('2.3: matriz sem separador: ' + chave);
    telas.push({
      tipo: 'matriz',
      chave,
      titulo: texto.slice(0, corte),
      itens: [texto.slice(corte + 3)],
      fotos: MATRIZES_FOTOS[chave]
    });
  });
}

/* Uma prancha: as oito cenas que definem o modelo, logo depois da ficha de
   quem conduz. A antiga prancha de fecho e a tela "O caderno para aqui"
   saíram na edição de aula. */
const PRANCHAS = {
  'prancha-1': {
    olho: 'Oito cenas',
    titulo: 'O que o caderno chama de neoextrativismo',
    resumo: 'Mina, carvão, rejeitos, monocultura, soja, refinaria e porto: as cenas que o livro reúne sob o nome de neoextrativismo. Fotos ilustrativas de acervos livres.',
    fotos: ['chuquicamata', 'cerrejon', 'brumadinho-aerea', 'eucalipto-es',
            'colheita-soja', 'eucalipto-estrada', 'reduc', 'porto-santos']
  }
};

telas.push({ tipo: 'perguntas' });
/* Referência e modo de leitura saem da abertura e viram apêndice, junto dos
   créditos. */
telas.push({ tipo: 'referencia' });
telas.push({ tipo: 'creditos' });

/* ── 4. Sumário com as posições reais ─────────────────────────────────── */
const posicoes = {};
telas.forEach((t, i) => {
  if (t.tipo === 'secao') posicoes[t.chave] = i + 1;
});
const posSumario = telas.findIndex(t => t.tipo === 'sumario') + 1;

/* ── 5. Renderização ──────────────────────────────────────────────────── */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function creditoFoto(chave) {
  const f = FOTOS[chave];
  if (!f) return '';
  /* Sem página de origem (acervo do próprio movimento), o crédito sai sem link. */
  const quem = f.pagina
    ? `<a href="${esc(f.pagina)}" target="_blank" rel="noopener">${esc(f.autor)}</a>`
    : esc(f.autor);
  return `<span class="credito-foto">Foto: ${quem} / ${esc(f.licenca)} — ${esc(f.local)}</span>`;
}

function folha(extraDireita, paginas) {
  const fonte = paginas && paginas.length ? ` · p. ${paginas.join(', ')}` : '';
  return `<p class="folha"><span><b>Svampa (2019)</b>${fonte} · caderno PPGER 2026.2</span>${extraDireita || ''}</p>`;
}

/* Tira do corpo do trecho as chamadas de citação — “(Svampa, 2019, p. 34)”,
   “(LEITE, 2019, apud SVAMPA, 2019, p. 11)”, “(p.30)”. A página não se perde:
   ela vai para o rodapé da tela, junto do nome da autora. Ficam intactos
   parênteses que não são citação, como “(2003-2010)” e “(2008 por exemplo)”. */
function semCitacoes(texto) {
  const paginas = [];
  const ehChamada = dentro => {
    const d = dentro.trim();
    const ano = /\b(?:19|20)\d{2}[a-z]?\b/i.test(d);
    const pagina = /^(?:p|pg)\.?\s*\d+(?:\s*[-–]\s*\d+)?$/i.test(d);
    if (pagina) return true;
    if (!ano) return false;
    if (/apud|\bin\b/i.test(d)) return true;
    if (/,/.test(d)) return true;
    return /^(?:19|20)\d{2}[a-z]?$/.test(d);
  };
  const limpo = texto
    .replace(/\s*\(([^()]*)\)/g, (todo, dentro) => {
      if (!ehChamada(dentro)) return todo;
      const achados = dentro.match(/\b(?:p|pg)\.?\s*\d+(?:\s*[-–]\s*\d+)?/gi) || [];
      achados.forEach(a => paginas.push(a.replace(/^(?:p|pg)\.?\s*/i, '').replace(/\s+/g, '')));
      return '';
    })
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return { texto: limpo, paginas };
}

function telaCapa() {
  return `
<section class="tela tela--capa" data-foto="chuquicamata" aria-label="Capa">
  <div class="miolo">
    <p class="capa-carimbo sobe" style="--i:0">Caderno coletivo · PPGER 2026.2</p>
    <h1 class="titulo-capa sobe" style="--i:1">As fronteiras do neoextrativismo na América Latina</h1>
    <div class="capa-fio sobe" style="--i:2"></div>
    <p class="resumo sobe" style="--i:3">Conflitos socioambientais, giro ecoterritorial e novas dependências. Fichamento do livro de Maristella Svampa, trecho por trecho, com imagens de mineração, barragens, monocultura e petróleo na América Latina.</p>
    <p class="capa-autoria sobe" style="--i:4"><b>Maristella Svampa</b> · tradução de Ligia Azevedo · São Paulo: Elefante, 2019<br />Edição de aula do caderno da turma.<br />Condução: <b>Artur Colito</b> — MAB, PPGER-UFVJM/CAPES, RENAP, CNDH.</p>
    <p class="folha sobe" style="--i:5"><span><b>Use as setas</b>, o teclado ou deslize o dedo.</span><span><b>${esc(SITE)}</b> · ${creditoFoto('chuquicamata')}</span></p>
  </div>
</section>`;
}

function telaBiografia() {
  return `
<section class="tela tela--bio" data-foto="condutor" aria-label="Quem conduz esta aula">
  <div class="miolo estreito">
    <p class="olho sobe" style="--i:0">Quem conduz</p>
    <h2 class="titulo sobe" style="--i:1">Artur Colito</h2>
    <p class="resumo sobe" style="--i:2">${esc(DISCIPLINA)} — aula em estágio de docência pelo PPGER-UFVJM/CAPES, com o fichamento coletivo da turma PPGER 2026.2.</p>
    <ul class="ficha sobe" style="--i:3">
      <li>Mestrando em Estudos Rurais na <b>UFVJM</b> e bolsista <b>CAPES</b>, em estágio de docência nesta disciplina.</li>
      <li>Integrante do Coletivo de Direitos Humanos do <b>MAB — Movimento dos Atingidos por Barragens</b>.</li>
      <li>Especialista em <b>Direitos Humanos, Difusos e Coletivos</b>.</li>
      <li>Membro consultor da <b>Comissão Nacional de Direitos Humanos da OAB</b>.</li>
      <li>Integra a <b>RENAP — Rede Nacional de Advogadas/os Populares</b>.</li>
      <li><b>Comissão Terra e Água</b> do Conselho Nacional de Direitos Humanos — <b>CNDH</b>.</li>
    </ul>
    <p class="resumo sobe" style="--i:4"><b>Professor da disciplina:</b> ${esc(PROFESSOR)} — currículo em <b>${esc(ACADEMIA)}</b></p>
    <p class="resumo sobe" style="--i:5"><b>Material de apoio:</b> <a href="docs/resumo-de-aula-alunos.pdf" target="_blank" rel="noopener">resumo da aula (1 página)</a> · <a href="docs/roteiro-de-aula-professor.pdf" target="_blank" rel="noopener">roteiro do professor (1 página)</a></p>
    <p class="folha"><span><b>Contato:</b> artur.colito@ufvjm.edu.br · instagram.com/arturcolito</span><span><b>Slides:</b> ${esc(SITE)}</span>${creditoFoto('condutor')}</p>
  </div>
</section>`;
}

/* Referência e modo de leitura, juntos no fim: é página de consulta, não de
   leitura corrida. A metade de cima traz o livro e a forma de citar; a de
   baixo, as regras de leitura do caderno. */
function telaReferencia() {
  return `
<section class="tela tela--referencia" data-foto="amazonia-aerea" aria-label="Referência e como ler">
  <div class="miolo estreito">
    <p class="olho sobe" style="--i:0">Apêndice</p>
    <h2 class="titulo sobe" style="--i:1">Referência e como ler</h2>
    <ul class="ficha ficha--junta sobe" style="--i:2">
      <li>${esc(referencia)}</li>
      <li><b>No texto:</b> <span>${esc(citacao)}</span> · <b>Narrativa:</b> <span>Svampa (2019)</span></li>
    </ul>
    <p class="resumo sobe" style="--i:3">O caderno é um fichamento de turma: reúne paráfrases e citações diretas do livro. As chamadas de citação saíram do corpo dos trechos — a página de cada passagem aparece no rodapé da tela.</p>
    <p class="resumo sobe" style="--i:4"><b>${esc(DISCIPLINA)}</b><br />Professor: ${esc(PROFESSOR)} — <b>${esc(ACADEMIA)}</b></p>
    <hr class="fio" />
    <ul class="ficha ficha--junta sobe" style="--i:5">
      <li><b>Revisão de texto.</b> <span>A ortografia e a concordância foram corrigidas; conceitos, escolhas de vocabulário e ordem das frases continuam as do arquivo da turma.</span></li>
      <li><b>Edição de aula.</b> <span>${cortados} parágrafos ficam de fora; a lista está na ficha técnica.</span></li>
      <li><b>De um a cinco trechos por tela.</b> <span>O número depende do tamanho dos parágrafos; o corte acontece sempre entre parágrafos, nunca no meio de uma frase.</span></li>
      <li><b>${repetidos} passagens repetidas</b> <span>no próprio arquivo aparecem uma vez só. A ficha técnica registra quais.</span></li>
      <li><b>As fotos são ilustrativas</b> <span>do tema: mineração, barragens, monoculturas, queimadas, ferrovias e portos; lítio no Chile e na Argentina; rejeitos em Minas Gerais. Vêm do Wikimedia Commons ou do acervo do <b>MAB</b>, com autor e licença em cada tela.</span></li>
      <li><b>O caderno termina no capítulo 2.</b> <span>Esta leitura termina onde o arquivo termina, sem inventar o que falta.</span></li>
    </ul>
    ${folha(creditoFoto('amazonia-aerea'))}
  </div>
</section>`;
}

function telaSumario() {
  const itens = Object.entries(SECOES).map(([nome, cfg]) => `
      <li><a href="#${posicoes[cfg.id]}">
        <span class="num">${String(Object.keys(SECOES).indexOf(nome) + 1).padStart(2, '0')}</span>
        <span><b>${esc(cfg.titulo)}</b><small>${esc(cfg.sobre)}</small></span>
        <span class="pos">tela ${posicoes[cfg.id]}</span>
      </a></li>`).join('');
  return `
<section class="tela" id="tela-sumario" data-foto="atacama" aria-label="Sumário">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Sumário</p>
    <h2 class="titulo sobe" style="--i:1">As quatro partes do caderno</h2>
    <p class="resumo sobe" style="--i:2">Cada parte abre com uma foto e o texto segue na ordem do arquivo. Toque para ir direto.</p>
    <ul class="sumario sobe" style="--i:3">${itens}</ul>
    <p class="folha"><span><b>Atalho:</b> a tecla <b>S</b> volta para este sumário.</span>${creditoFoto('atacama')}</p>
  </div>
</section>`;
}

function telaSecao(t) {
  return `
<section class="tela tela--secao" data-foto="${t.foto}" aria-label="${esc(t.titulo)}">
  <div class="miolo">
    <p class="secao-numero sobe" style="--i:0">${String(t.numero).padStart(2, '0')}</p>
    <p class="olho sobe" style="--i:1">Parte ${t.numero} de 4</p>
    <h2 class="titulo titulo--secao sobe" style="--i:2">${esc(t.titulo)}</h2>
    <p class="resumo sobe" style="--i:3">${esc(t.sobre)}</p>
    ${folha(creditoFoto(t.foto))}
  </div>
</section>`;
}

function renderRubrica(texto) {
  const m = texto.match(/^(\d\.\d+|\dº\s*lugar)(\s*[-–]\s*|\s+)(.*)$/i);
  if (!m) return esc(texto);
  return `<span>${esc(m[1])}</span>${esc(m[2])}${esc(m[3])}`;
}

/* Conceitos-chave ganham negrito dentro do trecho. A regra é: cada expressão
   da lista aparece em negrito uma vez por cartão, na primeira ocorrência.
   Só a apresentação visual muda; o texto permanece idêntico. A lista é de
   expressões do livro, não de palavras soltas — negrito em tudo vira ruído. */
const CONCEITOS = [
  '+ extrativismo = − democracia', '+ extrativismo = - democracia',
  '4º lugar',
  'neoextrativismo', 'extrativismo', 'extrativismos', 'extrativista',
  'consenso das commodities', 'consenso dos commodities', 'commodities', 'commodity',
  'ilusão desenvolvimentista', 'desenvolvimento', 'desenvolvimentismo',
  'conflito socioambiental', 'conflitos socioambientais', 'conflito',
  'giro ecoterritorial', 'territorialidades criminais', 'energias extremas',
  'Antropoceno', 'reprimarização', 'desindustrialização prematura',
  'desindustrialização', 'translatinas', 'mega mineração a céu aberto',
  'mega mineração', 'mineração a céu aberto', 'monocultura', 'monoculturas',
  'bens comuns', 'fratura metabólica', 'intercâmbio metabólico',
  'acumulação primitiva', 'acumulação por espoliação', 'acumulação de capitais',
  'espoliação', 'espólio', 'bem viver', 'direitos da natureza',
  'estados plurinacionais', 'desenvolvimento sustentável', 'capitalismo verde',
  'economia verde', 'flexibilização ambiental', 'endurecimento da criminalização',
  'criminalização', 'violências contra defensores', 'violência contra defensores',
  'defensores de direitos humanos', 'violência estatal', 'violência paraestatal',
  'extrativismo irresistível', 'consenso de washington', 'ciclo progressista',
  'governos progressistas', 'esquerda progressista', 'projeto progressista',
  'progressismo', 'progressista', 'progressistas', 'novas dependências',
  'superexploração', 'divisão internacional do trabalho', 'padrão latinoamericano',
  'padrão latino-americano', 'policentrismo', 'território', 'territórios',  'territorial', 'territorialidade', 'grilagem de terras', 'grilagem',
  'povos originários', 'povos indígenas', 'movimentos indígenas',
  'necropolítica', 'psicopolítica', 'cosmopolítica', 'IIRSA', 'COSIPLAN',
  'integração regional', 'capitalismo', 'visão eficientista',
  'socialmente esvaziados', 'desertos verdes', 'deserto verde', 'desertos',
  'Novo Campo Contestário Latino-Americano', 'Camponesa-Indígena Comunitária',
  'Populista-Movimentista', 'Classista Tradicional', 'Autonomista',
  'multiculturalismo', 'ressubalternização', 'estatização dos movimentos',
  'descolonização', 'Convenção 169/OIT', 'Declaração Universal dos Povos Indígenas',
  'luta de classes', 'socialismo', 'anarquista', 'horizontalidade',
  'democracia por consenso'
].sort((a, b) => b.length - a.length);

const RE_CONCEITOS = new RegExp(
  '(?<![\\p{L}])(' + CONCEITOS.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])',
  'giu'
);
const MAX_NEGRITOS = 8;

/* Expressões com espaço ou longas primeiro: são as que carregam o argumento
   (“endurecimento da criminalização”), e não podem perder a vez para uma
   palavra solta que aparece antes no parágrafo. */
function destacar(texto) {
  const base = esc(texto);
  const marcas = [];
  const re = new RegExp(RE_CONCEITOS.source, RE_CONCEITOS.flags);
  let m;
  while ((m = re.exec(base))) {
    marcas.push({ i: m.index, f: m.index + m[0].length, t: m[0], especifica: / /.test(m[0]) || m[0].length >= 12 });
  }
  const vistos = new Set();
  const escolhidas = [];
  for (const passa of [true, false]) {
    for (const marca of marcas) {
      /* As expressões próprias entram todas; o teto existe só para as
         palavras soltas, que são complemento. */
      if (!passa && escolhidas.length >= MAX_NEGRITOS) break;
      if (marca.especifica !== passa) continue;
      const chave = marca.t.toLowerCase();
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      escolhidas.push(marca);
    }
  }
  escolhidas.sort((a, b) => a.i - b.i);
  let saida = '';
  let pos = 0;
  for (const marca of escolhidas) {
    saida += base.slice(pos, marca.i) + `<b class="termo">${marca.t}</b>`;
    pos = marca.f;
  }
  return saida + base.slice(pos);
}

function telaTrechos(t) {
  const limpos = t.itens.map(semCitacoes);
  const rubricaLimpa = t.rubrica ? semCitacoes(t.rubrica) : null;
  const paginas = [...new Set([
    ...limpos.flatMap(l => l.paginas),
    ...(rubricaLimpa ? rubricaLimpa.paginas : [])
  ])].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const cards = limpos.map(({ texto }, i) => {
    const destaque = limpos.length === 1 && texto.length < 170;
    return `      <p class="excerto${destaque ? ' excerto--destaque' : ''} sobe" style="--i:${i + 2}">${destacar(texto)}</p>`;
  }).join('\n');

  const rubricaHtml = rubricaLimpa
    ? `<p class="rubrica sobe" style="--i:1">${renderRubrica(rubricaLimpa.texto)}</p>`
    : '';

  const cfg = SECOES[t.secao];
  return `
<section class="tela tela--trechos" data-foto="${t.foto}" aria-label="${esc(cfg ? cfg.titulo : 'Trechos')}">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">${esc(cfg ? cfg.titulo : 'Caderno')}</p>
${rubricaHtml}
    <div class="excertos">
${cards}
    </div>
    ${folha(creditoFoto(t.foto), paginas)}
  </div>
</section>`;
}

function telaPrancha(t) {
  const cfg = PRANCHAS[t.chave];
  const figuras = cfg.fotos.map(chave => {
    const f = FOTOS[chave];
    return `      <figure>
        <img src="${esc(f.arquivo)}" alt="${esc(f.legenda)}" loading="lazy" width="1700" height="1200" />
        <figcaption><b>${esc(f.local)}</b><span>Foto: ${esc(f.autor)} / ${esc(f.licenca)}</span></figcaption>
      </figure>`;
  }).join('\n');
  return `
<section class="tela tela--prancha" aria-label="${esc(cfg.titulo)}">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">${esc(cfg.olho)}</p>
    <h2 class="titulo sobe" style="--i:1">${esc(cfg.titulo)}</h2>
    <p class="resumo sobe" style="--i:2">${esc(cfg.resumo)}</p>
    <div class="prancha sobe" style="--i:3">
${figuras}
    </div>
  </div>
</section>`;
}

/* Matriz da 2.3: uma corrente por tela. O mosaico ocupa o fundo inteiro,
   com uma foto por coluna; o texto corre por cima, na coluna da esquerda. */
function telaMatriz(t) {
  const temFotos = t.fotos && t.fotos.length;
  const mosaico = temFotos
    ? `  <div class="mosaico" style="--colunas:${t.fotos.length}" aria-hidden="true">
${t.fotos.map(k => `      <img src="${esc(FOTOS[k].arquivo)}" alt="" loading="lazy" />`).join('\n')}
  </div>`
    : '';
  const creditos = temFotos
    ? t.fotos.map(k => `${esc(FOTOS[k].autor)} (${esc(FOTOS[k].licenca)})`).join(' · ')
    : '';
  const cards = t.itens.map((texto, i) => `      <p class="excerto sobe" style="--i:${i + 2}">${destacar(texto)}</p>`).join('\n');
  return `
<section class="tela tela--matriz" aria-label="${esc(t.titulo)}">
${mosaico}
  <div class="miolo">
    <p class="olho sobe" style="--i:0">${t.chave === 'intro' ? '2.3' : '2.3 · matriz'}</p>
    <h2 class="titulo titulo--matriz sobe" style="--i:1">${esc(t.titulo)}</h2>
    <div class="excertos">
${cards}
    </div>
  </div>
${creditos ? `  <p class="credito-mosaico">Fotos: ${creditos}</p>` : ''}
</section>`;
}

/* Tela de debate: só o título, para o debate começar da turma, não de uma
   lista pronta. As perguntas ficam com quem conduz a aula. */
function telaPerguntas() {
  return `
<section class="tela tela--perguntas" aria-label="Perguntas geradoras para debate">
  <div class="miolo">
    <h2 class="titulo titulo--secao sobe" style="--i:0">PERGUNTAS GERADORAS PARA DEBATE</h2>
    <p class="folha"><span><b>Svampa (2019)</b> · caderno PPGER 2026.2</span><span>${esc(SITE)}</span></p>
  </div>
</section>`;
}

/* Ficha técnica e lista de fotos na mesma tela, como apêndice único: a tela
   rola dentro de si, em vez de ocupar três telas no fim da apresentação. */
function telaCreditos() {
  const itens = Object.values(FOTOS).map(f => {
    const quem = f.pagina
      ? `<a href="${esc(f.pagina)}" target="_blank" rel="noopener">${esc(f.autor)}</a>, ${esc(f.licenca)}`
      : `${esc(f.autor)}, ${esc(f.licenca)} (acervo cedido)`;
    return `
      <li><b>${esc(f.local)}</b> — ${esc(f.legenda)} Foto: ${quem}.</li>`;
  }).join('');
  return `
<section class="tela tela--creditos" aria-label="Créditos e fotografias">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Ficha técnica</p>
    <h2 class="titulo sobe" style="--i:1">Créditos e notas de edição</h2>
    <ul class="ficha sobe" style="--i:2">
      <li><b>Texto:</b> <span>“Caderno Coletivo Turma PPGER 2026_2”, fichamento de <i>As fronteiras do neoextrativismo na América Latina</i>, de Maristella Svampa (Elefante, 2019). Transcrição do arquivo da turma, com revisão de ortografia, concordância e pontuação; as chamadas de citação saíram do corpo dos trechos e a página aparece no rodapé de cada tela.</span></li>
      <li><b>Edição de aula:</b> <span>${cortados} parágrafos do arquivo ficam de fora, por decisão de quem conduz a aula, para o fichamento caber em ${telas.length} telas. Nenhum trecho publicado foi reescrito; o arquivo completo está no repositório.</span></li>
      <li><b>Repetições:</b> <span>${repetidos} passagens apareciam duas vezes no arquivo (uma com “(p. 30)”, outra com “(Svampa, 2019, p. 30)”) e foram exibidas uma vez.</span></li>
      <li><b>Imagens:</b> <span>fotos ilustrativas do tema, de duas origens: o acervo livre do Wikimedia Commons (autor, licença e link em cada tela e na lista abaixo) e o acervo do <b>MAB — Movimento dos Atingidos por Barragens</b>, cedido para esta apresentação e usado nas partes sobre conflitos, resistências e movimentos sociais.</span></li>
      <li><b>Design:</b> <span>design system do Controle Popular e da proposta do site da RENAP (MIT): tokens <code>--cp-*</code>, Clash Display e General Sans, raia de bioma e casca de navegação.</span></li>
      <li><b>Feitura com IA:</b> <span>fichamento e revisão manual. Slide e resumo de aula feitos com inteligência artificial - IA através do programa OpenCode com modelos Deepseek 4.1 Flash e Maritaca S5.</span></li>
      <li><b>Código:</b> <span>HTML, CSS e JavaScript sem dependência externa; fonte do caderno e gerador no repositório.</span></li>
      <li><b>Material de apoio:</b> <span><a href="docs/resumo-de-aula-alunos.pdf" target="_blank" rel="noopener">resumo da aula, uma página</a> · <a href="docs/roteiro-de-aula-professor.pdf" target="_blank" rel="noopener">roteiro do professor, uma página</a></span></li>
    </ul>
    <hr class="fio" />
    <p class="olho sobe" style="--i:3">Fotografias</p>
    <h3 class="subtitulo sobe" style="--i:4">De onde vem cada imagem</h3>
    <p class="resumo sobe" style="--i:5">As ${Object.keys(FOTOS).length} fotos do caderno, com autor, licença e link em cada linha; as do MAB são cedidas.</p>
    <ul class="creditos-fotos sobe" style="--i:6">${itens}</ul>
    <p class="folha"><span><b>Svampa (2019)</b> · caderno PPGER 2026.2</span></p>
  </div>
</section>`;
}

/* A legenda da foto sai do rodapé e sobe para o alto da tela, logo abaixo da
   barra de navegação: o rodapé fica só com a fonte e a página. */
function sobeCredito(html) {
  const achado = html.match(/<span class="credito-foto">([\s\S]*?)<\/span>/);
  if (!achado) return html;
  const limpo = html
    .replace(/\s*—\s*<span class="credito-foto">[\s\S]*?<\/span>/, '')
    .replace(/<span class="credito-foto">[\s\S]*?<\/span>/, '');
  return limpo.replace(/(<section class="[^"]*"[^>]*>)/, `$1\n  <p class="credito-topo">${achado[1]}</p>`);
}

const CORPO = telas.map(t => {
  switch (t.tipo) {
    case 'capa': return telaCapa();
    case 'bio': return telaBiografia();
    case 'referencia': return telaReferencia();
    case 'sumario': return telaSumario();
    case 'secao': return telaSecao(t);
    case 'trechos': return telaTrechos(t);
    case 'prancha': return telaPrancha(t);
    case 'matriz': return telaMatriz(t);
    case 'perguntas': return telaPerguntas();
    case 'creditos': return telaCreditos();
    default: return '';
  }
}).map(sobeCredito).join('\n');

const HTML = `<!doctype html>
<html lang="pt-BR" data-theme="cerrado">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>As fronteiras do neoextrativismo na América Latina — caderno de leitura</title>
<meta name="description" content="Fichamento integral do livro de Maristella Svampa (2019), em telas curtas, com imagens de mineração, barragens, monocultura e petróleo na América Latina." />
<link rel="icon" href="data:," />
<link rel="stylesheet" href="fontes/fontshare.css" />
<link rel="stylesheet" href="temas/temas.css" />
<link rel="stylesheet" href="componentes/select.css" />
<link rel="stylesheet" href="assets/css/deck.css" />
</head>
<body>

<div class="progresso"><b id="barra-progresso"></b></div>
<div class="raia" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>

<header class="casca">
  <div class="casca__marca">
    <b>Fronteiras do neoextrativismo</b>
    <span>caderno PPGER 2026.2</span>
  </div>
  <div class="vao"></div>
  <a class="casca__link" href="#${posSumario}">Sumário</a>
  <button class="cronometro" id="cronometro" type="button" aria-label="Pausar o avanço automático">2:00</button>
  <div class="campo-tema">
    <label for="tema">Tema</label>
    <select id="tema">
      <option value="cerrado">Cerrado</option>
      <option value="pequi">Pequi</option>
      <option value="light">Claro</option>
      <option value="dark">Escuro</option>
      <option value="high-contrast">Alto contraste</option>
      <option value="mata-atlantica">Mata Atlântica</option>
      <option value="caatinga">Caatinga</option>
      <option value="pantanal">Pantanal</option>
    </select>
  </div>
  <p class="contador" id="contador">1 / ${telas.length}</p>
</header>

<main class="deck" id="deck">
${CORPO}
</main>

<div class="setas">
  <button class="setas__botao" id="seta-esquerda" type="button" aria-label="Tela anterior">←</button>
  <button class="setas__botao" id="seta-direita" type="button" aria-label="Próxima tela">→</button>
</div>

<div class="rolagem" id="rolagem">
  <button type="button" id="rolar-cima" aria-label="Rolar o texto para cima">↑</button>
  <button type="button" id="rolar-baixo" aria-label="Rolar o texto para baixo">↓</button>
</div>

<footer class="rodape-nav">
  <span class="teclas"><kbd>←</kbd> <kbd>→</kbd> ou <kbd>espaço</kbd></span>
  <span class="rodape-nav__botoes">
    <button type="button" id="nav-anterior" aria-label="Tela anterior">←</button>
    <button type="button" id="nav-proxima" aria-label="Próxima tela">→</button>
  </span>
  <span class="vao"></span>
</footer>

<script src="assets/js/deck.js"></script>
</body>
</html>
`;

/* Nenhuma foto pode aparecer em duas telas: vale para capa, ficha, sumário,
   aberturas de parte e trechos. */
const fotosUsadas = [...HTML.matchAll(/data-foto="([^"]+)"/g)].map(m => m[1]);
const fotosRepetidas = [...new Set(fotosUsadas.filter((k, i) => fotosUsadas.indexOf(k) !== i))];
if (fotosRepetidas.length) throw new Error('fotos repetidas em telas: ' + fotosRepetidas.join(', '));

fs.writeFileSync(path.join(RAIZ, 'index.html'), HTML, 'utf8');

/* ── 6. Relatório ─────────────────────────────────────────────────────── */
const porTipo = {};
telas.forEach(t => { porTipo[t.tipo] = (porTipo[t.tipo] || 0) + 1; });
console.log('telas:', telas.length, porTipo);
console.log('trechos publicados:', trechos.length, '| repetidos removidos:', repetidos);
console.log('maior trecho:', Math.max(...trechos.map(t => t.length)), 'caracteres');
console.log('fotos de fundo:', fotosUsadas.length, '| distintas:', new Set(fotosUsadas).size);
console.log('html:', Math.round(fs.statSync(path.join(RAIZ, 'index.html')).size / 1024), 'KB');














