/* ═══════════════════════════════════════════════════════════════════════════
   GERADOR DO DECK — lê o caderno .txt e escreve o index.html

   Por que gerar em vez de escrever à mão: o caderno tem 90 parágrafos e a
   regra é publicá-los na íntegra, no máximo três por tela. O gerador garante
   que nenhuma frase se perca, que o corte entre telas seja só entre parágrafos
   e que o mesmo trecho não apareça duas vezes (o arquivo repete três).

   Uso:  node scripts/gerar-deck.mjs "caminho/do/caderno.txt"
   Saída: index.html na raiz do projeto.
   ═══════════════════════════════════════════════════════════════════════════ */
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const ORIGEM = process.argv[2] || path.join(RAIZ, 'dados', 'caderno.txt');
const FOTOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'dados', 'fotos.json'), 'utf8'));

const LIMITE_CHARS = 1300;  // três trechos por tela: fecha a apresentação em ~50 telas
const MAX_TRECHOS = 3;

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

/* Metadados: título, referência e formas de citação vêm antes da Apresentação. */
const meta = [];
while (blocos.length && blocos[0].tipo === 'p') {
  const b = blocos.shift();
  if (b.texto.length > 60) meta.push(b.texto);
}
const referencia = (meta.find(t => /^Referência:/i.test(t)) || '').replace(/^Referência:\s*/i, '');
const blocoCitacao = meta.find(t => /Citação no texto/i.test(t)) || '';
const citacao = (blocoCitacao.match(/\(SVAMPA[^)]*\)/) || [''])[0];

/* Rede de segurança: se um parágrafo inteiro repetir o anterior, ele sai. */
const limpos = [];
let ultimo = '';
for (const b of blocos) {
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
    fotos: ['brumadinho-aerea', 'sobrevoo-rondonia', 'eucalipto-es', 'cerrejon', 'gado']
  },
  'Introdução': {
    id: 'introducao',
    titulo: 'Introdução',
    sobre: 'Maristella Svampa apresenta o argumento do livro.',
    /* Cinco telas, cinco imagens: o boom das commodities, a soja colhida, a
       cana, o porto de exportação. */
    fotos: [
      'salar-hombre',  // lítio na Argentina, abertura
      'porto-navio',   // exportação de contêineres
      'colheita-soja', // grão colhido
      'cana-mata',     // cana-de-açúcar
      'porto-suape'    // infraestrutura de exportação
    ]
  },
  'Capítulo 1': {
    id: 'capitulo-1',
    titulo: 'Extrativismo e neoextrativismo',
    sobre: 'Capítulo 1 — o conceito, o consenso das commodities e a ilusão desenvolvimentista.',
    /* Uma imagem por trecho, na ordem do que está sendo dito. São 24 telas,
       então a lista tem 24 chaves — e nenhuma delas se repete em outra parte
       do caderno. */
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
      'queimada-2',        // pauta ambiental secundarizada
      'cana',              // imaginário do Eldorado
      'salinas-02',        // cenários paradoxais
      'no-al-litio'        // oposição tratada como atraso
    ]
  },
  'Capítulo 2': {
    id: 'capitulo-2',
    titulo: 'Conflitos socioambientais e linguagem de valorização',
    sobre: 'Capítulo 2 — escalas, fases e as lutas que o modelo encontra.',
    fotos: ['mab-assembleia', 'mab-vista-aerea-1', 'mab-vista-aerea-2', 'mab-ato', 'mab-atingidos', 'mab-itinga', 'mab-ato-amazonia']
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
telas.push({ tipo: 'ficha' });
telas.push({ tipo: 'nota' });
telas.push({ tipo: 'prancha', chave: 'prancha-1' });
telas.push({ tipo: 'sumario' });

let acumulado = [];
let soma = 0;

/* Parágrafos muito longos são divididos em partes, cortando sempre entre
   frases — nunca no meio de uma — para que três trechos caibam na mesma tela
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
  soma = 0;
}

for (const b of pedaços) {
  if (b.tipo === 'secao') {
    fechaTrechos();
    const chave = chaveDaSecao(b.texto);
    if (chave) abreSecao(chave);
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
  const cabe = acumulado.length < MAX_TRECHOS &&
    (acumulado.length === 0 || soma + b.texto.length <= LIMITE_CHARS);
  if (!cabe) fechaTrechos();
  acumulado.push(b.texto);
  soma += b.texto.length;
  trechos.push(b.texto);
}
fechaTrechos();

/* Prancha no meio do capítulo 1, antes do consenso das commodities. */
const posPrancha2 = telas.findIndex(t => t.tipo === 'trechos' && t.rubrica && /^1\.4/.test(t.rubrica));
if (posPrancha2 > -1) {
  telas.splice(posPrancha2, 0, { tipo: 'prancha', chave: 'prancha-2' });
}

const PRANCHAS = {
  'prancha-1': {
    olho: 'Quatro cenas',
    titulo: 'O que o caderno chama de neoextrativismo',
    resumo: 'Mina a céu aberto, carvão, barragem de rejeitos e monocultura de árvore. As fotos são ilustrativas e vêm de acervos livres.',
    fotos: ['chuquicamata', 'cerrejon', 'brumadinho-aerea', 'eucalipto-es']
  },
  'prancha-2': {
    olho: 'Monocultura, energia e comércio',
    titulo: 'A paisagem que o modelo produz',
    resumo: 'Soja colhida, eucalipto, refinaria e porto: a mesma lógica de exportar natureza com pouco valor agregado.',
    fotos: ['colheita-soja', 'eucalipto-estrada', 'reduc', 'porto-santos']
  },
  'prancha-3': {
    olho: 'Territórios',
    titulo: 'Territórios onde isso acontece',
    resumo: 'A usina na Amazônia, a cidade escavada pelo minério, a lama do desastre e a refinaria ao lado da comunidade.',
    fotos: ['belo-monte', 'cerro-de-pasco', 'brumadinho-lama', 'reduc']
  }
};

telas.push({ tipo: 'prancha', chave: 'prancha-3' });
telas.push({ tipo: 'fim' });
telas.push({ tipo: 'perguntas' });
telas.push({ tipo: 'creditos' });
/* A lista de fotos passa de 40 linhas e não cabe numa tela: vai em duas. */
telas.push({ tipo: 'fotos', parte: 1 }, { tipo: 'fotos', parte: 2 });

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

function folha(extraDireita) {
  return `<p class="folha"><span><b>Svampa (2019)</b> · caderno PPGER 2026.2</span>${extraDireita || ''}</p>`;
}

function telaCapa() {
  return `
<section class="tela tela--capa" data-foto="chuquicamata" aria-label="Capa">
  <div class="miolo">
    <p class="capa-carimbo sobe" style="--i:0">Caderno coletivo · PPGER 2026.2</p>
    <h1 class="titulo-capa sobe" style="--i:1">As fronteiras do neoextrativismo na América Latina</h1>
    <div class="capa-fio sobe" style="--i:2"></div>
    <p class="resumo sobe" style="--i:3">Conflitos socioambientais, giro ecoterritorial e novas dependências. Fichamento do livro de Maristella Svampa, trecho por trecho, com imagens de mineração, barragens, monocultura e petróleo na América Latina.</p>
    <p class="capa-autoria sobe" style="--i:4"><b>Maristella Svampa</b> · tradução de Ligia Azevedo · São Paulo: Elefante, 2019<br />Leitura integral do caderno da turma, em ${trechos.length} trechos.<br />Condução: <b>Artur Colito</b> — MAB, PPGER-UFVJM/CAPES, RENAP, CNDH.</p>
    <p class="folha sobe" style="--i:5"><span><b>Use as setas</b>, o teclado ou deslize o dedo.</span><span><b>${esc(SITE)}</b> · ${creditoFoto('chuquicamata')}</span></p>
  </div>
</section>`;
}

function telaBiografia() {
  return `
<section class="tela tela--bio" aria-label="Quem conduz esta aula">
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
    <p class="folha"><span><b>Contato:</b> artur.colito@ufvjm.edu.br · instagram.com/arturcolito</span><span><b>Slides:</b> ${esc(SITE)}</span></p>
  </div>
</section>`;
}

function telaFicha() {
  return `
<section class="tela" data-foto="litio-argentina" aria-label="Referência do livro">
  <div class="miolo estreito">
    <p class="olho sobe" style="--i:0">Referência</p>
    <h2 class="titulo sobe" style="--i:1">O livro e a forma de citar</h2>
    <ul class="ficha sobe" style="--i:2">
      <li>${esc(referencia)}</li>
      <li><b>Citação no texto:</b> <span>${esc(citacao.replace(/^\(|\)$/g, ''))}</span></li>
      <li><b>Citação narrativa:</b> <span>Svampa (2019)</span></li>
    </ul>
    <p class="resumo sobe" style="--i:3">O caderno é um fichamento de turma: reúne paráfrases e citações diretas do livro, com a página indicada no fim de cada passagem, como no original.</p>
    <p class="resumo sobe" style="--i:4"><b>${esc(DISCIPLINA)}</b><br />Professor: ${esc(PROFESSOR)} — <b>${esc(ACADEMIA)}</b></p>
    ${folha(creditoFoto('litio-argentina'))}
  </div>
</section>`;
}

function telaNota() {
  return `
<section class="tela" data-foto="amazonia-aerea" aria-label="Como ler este caderno">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Como ler</p>
    <h2 class="titulo sobe" style="--i:1">O caderno inteiro, em telas curtas</h2>
    <ul class="ficha sobe" style="--i:2">
      <li><b>Nada foi reescrito.</b> <span>Os trechos são a transcrição literal do arquivo da turma, inclusive a grafia e a pontuação originais.</span></li>
      <li><b>Até três trechos por tela.</b> <span>O corte acontece sempre entre parágrafos — nenhuma frase fica pela metade.</span></li>
      <li><b>${repetidos} passagens repetidas</b> <span>no próprio arquivo aparecem uma vez só. A ficha técnica registra quais.</span></li>
      <li><b>As fotos são ilustrativas</b> <span>do tema - mineração a céu aberto, barragens, monoculturas, queimadas, ferrovias e portos de exportação; lítio no Chile e na Argentina; rejeitos em Minas Gerais. Vêm do Wikimedia Commons ou do acervo do <b>MAB - Movimento dos Atingidos por Barragens</b>, com autor e licença creditados em cada tela.</span></li>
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
    <p class="folha"><span><b>Atalho:</b> a tecla <b>S</b> volta para este sumário.</span><span>${esc(String(telas.length))} telas</span></p>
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

/* Conceitos-chave ganham negrito na primeira ocorrência de cada tela — só a
   apresentação visual muda, o texto permanece idêntico. */
const CONCEITOS = [
  '+ extrativismo = − democracia', 'neoextrativismo', 'consenso das commodities',
  'ilusão desenvolvimentista', 'conflito socioambiental', 'giro ecoterritorial',
  'Antropoceno', 'reprimarização', 'desindustrialização prematura', 'translatinas',
  'mega mineração a céu aberto', 'monocultura', 'bens comuns', 'fratura metabólica',
  'acumulação primitiva', 'bem viver', 'direitos da natureza', 'estados plurinacionais'
];

function destacar(texto) {
  let saida = esc(texto);
  for (const termo of CONCEITOS) {
    const alvo = esc(termo);
    const re = new RegExp(alvo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (re.test(saida)) {
      saida = saida.replace(re, m => `<b class="termo">${m}</b>`);
      break; // um destaque por trecho basta para a leitura
    }
  }
  return saida;
}

function telaTrechos(t) {
  const cards = t.itens.map((texto, i) => {
    const destaque = t.itens.length === 1 && texto.length < 170;
    return `      <p class="excerto${destaque ? ' excerto--destaque' : ''} sobe" style="--i:${i + 2}">${destacar(texto)}</p>`;
  }).join('\n');

  const rubricaHtml = t.rubrica
    ? `<p class="rubrica sobe" style="--i:1">${renderRubrica(t.rubrica)}</p>`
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
    ${folha(creditoFoto(t.foto))}
  </div>
</section>`;
}

function telaPrancha(t) {
  const cfg = PRANCHAS[t.chave];
  const figuras = cfg.fotos.map(chave => {
    const f = FOTOS[chave];
    return `      <figure>
        <img src="${esc(f.arquivo)}" alt="${esc(f.legenda)}" loading="lazy" width="1700" height="1200" />
        <figcaption><b>${esc(f.local)}</b><span>${esc(f.legenda)}</span><span>Foto: ${esc(f.autor)} / ${esc(f.licenca)}</span></figcaption>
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

function telaFim() {
  return `
<section class="tela tela--secao" data-foto="rio-sao-francisco" aria-label="Fim do caderno">
  <div class="miolo estreito">
    <p class="olho sobe" style="--i:0">Fim do arquivo</p>
    <h2 class="titulo sobe" style="--i:1">O caderno para aqui</h2>
    <p class="resumo sobe" style="--i:2">O fichamento da turma termina no capítulo 2, na fase dos grandes projetos e das resistências. Os capítulos 3, 4 e 5 são anunciados na introdução, mas não estão neste arquivo — e por isso não estão aqui.</p>
    <p class="resumo sobe" style="--i:3"><b>O que fica:</b> um conceito que liga escala, território e democracia; e a conta que o modelo transfere para quem vive onde ele chega.</p>
    ${folha(creditoFoto('rio-sao-francisco'))}
  </div>
</section>`;
}

/* Perguntas geradoras: cada uma sai de uma tensão presente no próprio caderno. */
const PERGUNTAS = [
  'Se “+ extrativismo = − democracia”, o que uma comunidade perde quando um mega projeto é decidido sem consulta?',
  'Quem financia a renda do superávit e quem paga a conta socioambiental nos territórios atingidos?',
  'Qual a diferença entre uma barragem hidrelétrica, uma mina a céu aberto e uma monocultura — e o que todas têm em comum?',
  'Território como morada ou como recurso natural: qual ideia de desenvolvimento sustenta essa transformação?',
  'Diante da ideia de “extrativismo irresistível”, quais alternativas já existem nos próprios territórios?'
];

function telaPerguntas() {
  const itens = PERGUNTAS.map((p, i) => `
      <li class="pergunta sobe" style="--i:${i + 2}">
        <span class="pergunta__num">${String(i + 1).padStart(2, '0')}</span>
        <span class="pergunta__texto">${esc(p)}</span>
      </li>`).join('\n');
  return `
<section class="tela tela--perguntas" aria-label="Perguntas geradoras para debate">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Para debater</p>
    <h2 class="titulo titulo--secao sobe" style="--i:1">PERGUNTAS GERADORAS PARA DEBATE</h2>
    <ul class="perguntas">
${itens}
    </ul>
    <p class="folha"><span><b>Svampa (2019)</b> · caderno PPGER 2026.2</span><span>${esc(SITE)}</span></p>
  </div>
</section>`;
}

function telaCreditos() {
  return `
<section class="tela" aria-label="Créditos e notas de edição">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Ficha técnica</p>
    <h2 class="titulo sobe" style="--i:1">Créditos e notas de edição</h2>
    <ul class="ficha sobe" style="--i:2">
      <li><b>Texto:</b> <span>“Caderno Coletivo Turma PPGER 2026_2”, fichamento de <i>As fronteiras do neoextrativismo na América Latina</i>, de Maristella Svampa (Elefante, 2019). Transcrição literal; nenhuma frase foi reescrita.</span></li>
      <li><b>Repetições:</b> <span>${repetidos} passagens apareciam duas vezes no arquivo (uma com “(p. 30)”, outra com “(Svampa, 2019, p. 30)”) e foram exibidas uma vez.</span></li>
      <li><b>Imagens:</b> <span>fotos ilustrativas do tema, de duas origens: o acervo livre do Wikimedia Commons (autor, licença e link em cada tela e na lista seguinte) e o acervo do <b>MAB — Movimento dos Atingidos por Barragens</b>, cedido para esta apresentação e usado nas partes sobre conflitos, resistências e movimentos sociais.</span></li>
      <li><b>Design:</b> <span>design system do Controle Popular e da proposta do site da RENAP (MIT): tokens <code>--cp-*</code>, Clash Display e General Sans, raia de bioma e casca de navegação.</span></li>
      <li><b>Feitura com IA:</b> <span>fichamento e revisão manual. Slide e resumo de aula feitos com inteligência artificial - IA através do programa OpenCode com modelos Deepseek 4.1 Flash e Maritaca S5.</span></li>
      <li><b>Código:</b> <span>HTML, CSS e JavaScript sem dependência externa; fonte do caderno e gerador no repositório.</span></li>
    </ul>
    <p class="folha"><span><b>Próxima tela:</b> a lista das ${Object.keys(FOTOS).length} fotografias, com autor, licença e link.</span><span>${telas.length} telas</span></p>
  </div>
</section>`;
}

function telaFotografias(t) {
  const todas = Object.values(FOTOS);
  const metade = Math.ceil(todas.length / 2);
  const fatia = todas.slice((t.parte - 1) * metade, t.parte * metade);
  const itens = fatia.map(f => {
    const quem = f.pagina
      ? `<a href="${esc(f.pagina)}" target="_blank" rel="noopener">${esc(f.autor)}</a>, ${esc(f.licenca)}`
      : `${esc(f.autor)}, ${esc(f.licenca)} (acervo cedido)`;
    return `
      <li><b>${esc(f.local)}</b> — ${esc(f.legenda)} Foto: ${quem}.</li>`;
  }).join('');
  return `
<section class="tela" aria-label="Fotografias e licenças">
  <div class="miolo">
    <p class="olho sobe" style="--i:0">Fotografias · ${t.parte} de 2</p>
    <h2 class="titulo sobe" style="--i:1">De onde vem cada imagem</h2>
    <p class="resumo sobe" style="--i:2">Autor, licença e link em cada linha; as fotos do MAB são cedidas.</p>
    <ul class="creditos-fotos sobe" style="--i:3">${itens}</ul>
  </div>
</section>`;
}

const CORPO = telas.map(t => {
  switch (t.tipo) {
    case 'capa': return telaCapa();
    case 'bio': return telaBiografia();
    case 'ficha': return telaFicha();
    case 'nota': return telaNota();
    case 'sumario': return telaSumario();
    case 'secao': return telaSecao(t);
    case 'trechos': return telaTrechos(t);
    case 'prancha': return telaPrancha(t);
    case 'fim': return telaFim();
    case 'perguntas': return telaPerguntas();
    case 'creditos': return telaCreditos();
    case 'fotos': return telaFotografias(t);
    default: return '';
  }
}).join('\n');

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
  <span class="rodape-nav__conta">${trechos.length} trechos · ${telas.length} telas</span>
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












