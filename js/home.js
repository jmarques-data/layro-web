/*
 * Home: (1) botao "Imprimir de novo" do hero; (2) figura do processo que avanca conforme as
 * etapas entram na tela; (3) configurador do chaveiro. Sem JS: hero e processo ficam no
 * estado final e o configurador nao aparece (CSS).
 */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var movimento = raiz.classList.contains('rv');

  // ---- 1. Hero: repetir a impressao (so quando ha movimento) ----
  var botao = document.querySelector('[data-repetir]');
  var hero = document.querySelector('.hero-3d');
  if (botao && hero && movimento) {
    botao.hidden = false;
    botao.addEventListener('click', function () {
      hero.classList.remove('imprimindo');
      void hero.getBoundingClientRect(); // reinicia as animacoes CSS
      hero.classList.add('imprimindo');
    });
  }

  // ---- 2. Processo: etapa ativa conforme a rolagem ----
  var figura = document.querySelector('[data-processo]');
  var etapas = Array.prototype.slice.call(document.querySelectorAll('[data-etapa-gatilho]'));
  var rotulo = document.querySelector('[data-processo-rotulo]');
  var NOMES = { 1: 'Etapa 1 de 4 · Arquivo', 2: 'Etapa 2 de 4 · Fatiamento', 3: 'Etapa 3 de 4 · Impressão', 4: 'Etapa 4 de 4 · Acabamento' };
  if (figura && etapas.length && movimento) {
    var ativar = function (n) {
      figura.setAttribute('data-etapa', n);
      if (rotulo) rotulo.textContent = NOMES[n];
      etapas.forEach(function (li) {
        li.classList.toggle('ativa', li.getAttribute('data-etapa-gatilho') === String(n));
      });
    };
    ativar(1);
    var io = new IntersectionObserver(
      function (itens) {
        itens.forEach(function (it) {
          if (it.isIntersecting) ativar(it.target.getAttribute('data-etapa-gatilho'));
        });
      },
      // no celular a figura fica presa no topo: a faixa de leitura fica abaixo dela
      { rootMargin: window.matchMedia('(min-width: 62em)').matches ? '-45% 0px -45% 0px' : '-64% 0px -20% 0px' }
    );
    etapas.forEach(function (li) {
      io.observe(li);
    });
  }

  // ---- 3. Configurador do chaveiro ----
  var painel = document.querySelector('[data-config]');
  var chav = document.querySelector('[data-chav]');
  if (painel && chav) {
    var campoTexto = painel.querySelector('[data-config-texto]');
    var largura = painel.querySelector('[data-config-largura]');
    var saida = painel.querySelector('[data-config-saida]');
    var textos = Array.prototype.slice.call(chav.querySelectorAll('text'));

    var pintar = function (grupo) {
      var marcado = painel.querySelector('input[name="cor-' + grupo + '"]:checked');
      if (!marcado) return;
      chav.querySelectorAll('[data-cor="' + grupo + '"]').forEach(function (el) {
        el.setAttribute('fill', marcado.getAttribute('data-cor'));
      });
      chav.querySelectorAll('[data-cor-lado="' + grupo + '"]').forEach(function (el) {
        el.setAttribute('fill', marcado.getAttribute('data-lado'));
      });
    };
    var escrever = function () {
      var t = (campoTexto.value || '').replace(/\s+/g, ' ').trim() || 'Seu nome';
      textos.forEach(function (el) {
        el.textContent = t;
        // nomes longos: comprime para caber na placa
        if (t.length > 7) {
          el.setAttribute('textLength', '236');
          el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        } else {
          el.removeAttribute('textLength');
          el.removeAttribute('lengthAdjust');
        }
      });
    };
    var medir = function () {
      var mm = Number(largura.value) || 60;
      var s = (mm / 80).toFixed(3);
      chav.style.setProperty('--escala', s); // CSSOM: permitido pela CSP (nao e atributo style)
      saida.textContent = mm + ' mm';
    };

    var botaoWa = painel.querySelector('[data-config-wa]');
    var montarWa = function () {
      if (!botaoWa) return;
      var cor = function (g) {
        var m = painel.querySelector('input[name="cor-' + g + '"]:checked');
        return m ? m.parentNode.querySelector('.amostra-nome').textContent : '';
      };
      var t = (campoTexto.value || '').replace(/\s+/g, ' ').trim() || 'Seu nome';
      var msg = 'Olá, Layro! Quero um chaveiro: texto "' + t + '", base ' + cor('base').toLowerCase() +
        ', texto ' + cor('texto').toLowerCase() + ', ' + (Number(largura.value) || 60) + ' mm de largura.';
      botaoWa.setAttribute('href', botaoWa.getAttribute('href').split('?')[0] + '?text=' + encodeURIComponent(msg));
    };
    painel.addEventListener('change', function (e) {
      montarWa();
      if (e.target.name === 'cor-base') pintar('base');
      if (e.target.name === 'cor-texto') pintar('texto');
    });
    campoTexto.addEventListener('input', function () { escrever(); montarWa(); });
    largura.addEventListener('input', function () { medir(); montarWa(); });
    pintar('base');
    pintar('texto');
    escrever();
    medir();
    montarWa();
  }
})();
