/* ═══════════════════════════════════════════════════════════════════════════
   CADERNO NEOEXTRATIVISMO — navegação

   Uma tela por vez, no endereço `#12`. Setas, teclado, toque e os botões
   laterais fazem o mesmo caminho. A foto de fundo é montada aqui, e só a tela
   aberta e as vizinhas baixam imagem — são 16 fotos de 1700 px.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var telas = Array.prototype.slice.call(document.querySelectorAll('.tela'));
  var total = telas.length;
  var atual = 0;
  var contador = document.getElementById('contador');
  var barra = document.getElementById('barra-progresso');
  var seletor = document.getElementById('tema');
  var setaEsq = document.getElementById('seta-esquerda');
  var setaDir = document.getElementById('seta-direita');
  var navEsq = document.getElementById('nav-anterior');
  var navDir = document.getElementById('nav-proxima');
  var caixaRolagem = document.getElementById('rolagem');
  var reiniciaTimer = null;

  var cache = {};

  function fotoDaTela(i) {
    var tela = telas[i];
    return tela ? tela.getAttribute('data-foto') : null;
  }

  function pintaFundo(i) {
    var tela = telas[i];
    if (!tela) return;
    var chave = tela.getAttribute('data-foto');
    if (chave && !tela.style.getPropertyValue('--fundo')) {
      /* O caminho é resolvido a partir do documento: dentro da folha de
         estilo, `url()` relativo apontaria para assets/css/. */
      var endereco = new URL('assets/fotos/' + chave + '.jpg', document.baseURI).href;
      tela.style.setProperty('--fundo', 'url("' + endereco + '")');
    }
    [i - 1, i + 1].forEach(function (j) {
      var vizinha = fotoDaTela(j);
      if (vizinha && !cache[vizinha]) {
        cache[vizinha] = new Image();
        cache[vizinha].src = 'assets/fotos/' + vizinha + '.jpg';
      }
    });
  }

  function avaliaRolagem() {
    if (!caixaRolagem) return;
    var tela = telas[atual];
    var sobra = tela.scrollHeight - tela.clientHeight;
    caixaRolagem.classList.toggle('mostra', sobra > 8);
  }

  function mostra(i, semEndereco) {
    if (i < 0 || i >= total) return;

    telas[atual].setAttribute('data-ativa', 'false');
    telas[atual].setAttribute('aria-hidden', 'true');
    telas[atual].setAttribute('inert', '');

    atual = i;
    var tela = telas[atual];
    tela.setAttribute('data-ativa', 'true');
    tela.removeAttribute('aria-hidden');
    tela.removeAttribute('inert');
    tela.scrollTop = 0;

    pintaFundo(atual);
    avaliaRolagem();

    if (contador) contador.textContent = (atual + 1) + ' / ' + total;
    if (barra) barra.style.width = ((atual + 1) / total * 100) + '%';
    if (setaEsq) setaEsq.disabled = atual === 0;
    if (setaDir) setaDir.disabled = atual === total - 1;
    if (navEsq) navEsq.disabled = atual === 0;
    if (navDir) navDir.disabled = atual === total - 1;

    if (reiniciaTimer) reiniciaTimer();

    if (!semEndereco) {
      history.replaceState(null, '', '#' + (atual + 1));
    }
  }

  function proxima() { mostra(atual + 1); }
  function anterior() { mostra(atual - 1); }

  if (setaEsq) setaEsq.addEventListener('click', anterior);
  if (setaDir) setaDir.addEventListener('click', proxima);
  if (navEsq) navEsq.addEventListener('click', anterior);
  if (navDir) navDir.addEventListener('click', proxima);

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var alvo = e.target;
    if (alvo && /^(INPUT|SELECT|TEXTAREA)$/.test(alvo.tagName)) return;

    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); proxima(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); anterior(); }
    else if (e.key === 'Home') { e.preventDefault(); mostra(0); }
    else if (e.key === 'End') { e.preventDefault(); mostra(total - 1); }
    else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      var indice = document.getElementById('tela-sumario');
      if (indice) mostra(telas.indexOf(indice));
    }
  });

  /* Toque: um deslize horizontal muda de tela. O `touch-action: pan-y` na
     tela deixa a rolagem vertical com o navegador e entrega o gesto
     horizontal para aqui; sem isso o toque virava rolagem e não avançava. */
  var x0 = null, y0 = null;
  function zeraToque() { x0 = null; y0 = null; }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { zeraToque(); return; }
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - x0;
    var dy = t.clientY - y0;
    zeraToque();
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) proxima(); else anterior();
    }
  }, { passive: true });
  document.addEventListener('touchcancel', zeraToque, { passive: true });

  /* Rolagem interna da tela, quando o texto não cabe. */
  var rolarCima = document.getElementById('rolar-cima');
  var rolarBaixo = document.getElementById('rolar-baixo');
  if (rolarCima && rolarBaixo) {
    rolarCima.addEventListener('click', function () {
      telas[atual].scrollBy({ top: -telas[atual].clientHeight * 0.75, behavior: 'smooth' });
    });
    rolarBaixo.addEventListener('click', function () {
      telas[atual].scrollBy({ top: telas[atual].clientHeight * 0.75, behavior: 'smooth' });
    });
  }
  window.addEventListener('resize', avaliaRolagem);

  /* ── Avanço automático ─────────────────────────────────────────────────
     Cada tela tem dois minutos. O botão na barra mostra a contagem e serve
     de pausa: um clique para, outro retoma. Ao trocar de tela, o relógio
     volta a 2:00; na última, para em 0:00. Com a aba escondida ele não
     corre, para não pular telas enquanto o projetor está em outra janela. */
  var botaoTempo = document.getElementById('cronometro');
  var SEGUNDOS = 120;
  var restante = SEGUNDOS;
  var rodando = true;
  var oculto = false;
  var relogio = null;

  function pintaTempo() {
    if (!botaoTempo) return;
    var m = Math.floor(restante / 60);
    var s = restante % 60;
    botaoTempo.textContent = (rodando ? '' : '▶ ') + m + ':' + (s < 10 ? '0' : '') + s;
    botaoTempo.setAttribute('data-pausado', rodando ? 'false' : 'true');
    botaoTempo.setAttribute('aria-label', rodando ? 'Pausar o avanço automático' : 'Retomar o avanço automático');
  }

  reiniciaTimer = function () {
    restante = SEGUNDOS;
    pintaTempo();
  };

  if (botaoTempo) {
    botaoTempo.addEventListener('click', function () {
      rodando = !rodando;
      pintaTempo();
    });
  }

  document.addEventListener('visibilitychange', function () {
    oculto = document.visibilityState !== 'visible';
  });

  relogio = setInterval(function () {
    if (!rodando || oculto) return;
    restante--;
    if (restante <= 0) {
      restante = 0;
      pintaTempo();
      if (atual < total - 1) { proxima(); return; }
      rodando = false;
      return;
    }
    pintaTempo();
  }, 1000);

  /* ── Tema ───────────────────────────────────────────────────────────── */
  var NOMES = ['light', 'dark', 'high-contrast', 'pequi', 'cerrado', 'mata-atlantica', 'caatinga', 'pantanal'];
  var PADRAO = 'cerrado';

  function aplicaTema(nome) {
    if (NOMES.indexOf(nome) === -1) nome = PADRAO;
    document.documentElement.setAttribute('data-theme', nome);
    if (seletor) seletor.value = nome;
    try { localStorage.setItem('neoextrativismo-tema', nome); } catch (err) { /* modo privado */ }
  }

  if (seletor) {
    seletor.addEventListener('change', function () { aplicaTema(seletor.value); });
  }
  try {
    aplicaTema(localStorage.getItem('neoextrativismo-tema') || PADRAO);
  } catch (err) {
    aplicaTema(PADRAO);
  }

  /* ── Endereço ───────────────────────────────────────────────────────── */
  var inicial = parseInt((location.hash || '').replace('#', ''), 10);
  mostra(isNaN(inicial) ? 0 : Math.min(Math.max(inicial - 1, 0), total - 1), true);
  history.replaceState(null, '', '#' + (atual + 1));

  window.addEventListener('hashchange', function () {
    var n = parseInt((location.hash || '').replace('#', ''), 10);
    if (!isNaN(n) && n >= 1 && n <= total) mostra(n - 1, true);
  });

  /* Links do sumário usam #12: o hashchange cuida da troca. */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var n = parseInt(a.getAttribute('href').slice(1), 10);
      if (!isNaN(n) && n >= 1 && n <= total) {
        setTimeout(function () { mostra(n - 1, true); }, 0);
      }
    });
  });
})();
