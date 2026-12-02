/* ═══════════════════════════════════════════════════════════════════════════
   CORTES DA EDIÇÃO DE AULA

   O arquivo da turma (`dados/caderno.txt`) continua íntegro. Esta lista diz
   quais parágrafos ficam de fora do deck — decisão editorial do dono, para a
   aula caber em menos telas. O gerador pula estes parágrafos e a conferência
   de texto também, para que os dois continuem medindo a mesma coisa.

   A identificação é pelo começo do parágrafo, já com espaços normalizados.
   Para devolver um parágrafo ao deck, basta apagar a linha correspondente.
   ═══════════════════════════════════════════════════════════════════════════ */

export const CORTES = [
  /* Tela 12 — só anunciavam os capítulos 2 a 5, que o caderno não traz. */
  'O Cáp. 2 trata sobre conflitos socioambientais',
  'Já o Cap. 3 fala de complexidades',
  'Por sua vez, o cáp. adentra na nova fase',
  'Por fim, o Cáp. 5 aborda do contexto geopolítico',
  /* Telas de um cartão só, com ideia repetida em outra tela. */
  'Henri Lefebvre diz sobre dialética do capital',
  '4º lugar - O Neoextrativismo nos dá uma janela',
  'Trata das diferentes escalas e histórico do neoextrativismo',
  '32% dos investimentos planejados na IIRSA'
];

export const cortado = texto =>
  CORTES.some(c => texto.replace(/\s+/g, ' ').trim().startsWith(c));
