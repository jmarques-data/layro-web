/*
 * Comportamento comum (carregado no <head>, sem defer):
 * - marca a pagina como "com JS" (.js) e, se houver IntersectionObserver e o visitante
 *   NAO pedir movimento reduzido, liga o modo de revelacao (.rv). Sem .rv nada fica oculto;
 * - menu do celular: aria-expanded, Esc, foco preso no painel, resto da pagina inerte;
 * - cabecalho ganha sombra ao rolar;
 * - elementos .revela/.anima ganham .visto ao entrar na tela.
 */
(function () {
  'use strict';
  var raiz = document.documentElement;
  raiz.classList.add('js');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var movimento = !(mq && mq.matches) && 'IntersectionObserver' in window;
  if (movimento) raiz.classList.add('rv');


  // Abertura: o simbolo se desenha e a cortina sobe (uma vez por visita, so com movimento).
  var vistoIntro = false;
  try { vistoIntro = sessionStorage.getItem('intro-vista') === '1'; } catch (e) {}
  if (movimento && !vistoIntro) raiz.classList.add('com-intro');
  function abertura() {
    if (!raiz.classList.contains('com-intro')) return;
    try { sessionStorage.setItem('intro-vista', '1'); } catch (e) {}
    var nome = (document.body.getAttribute('data-nome') || '').replace(/[<>&"]/g, '');
    var ns = 'http://www.w3.org/2000/svg';
    var cap = document.createElement('div');
    cap.className = 'intro-logo';
    cap.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    var cam = document.createElementNS(ns, 'path');
    cam.setAttribute('d', 'M20 86 H80 A12 12 0 0 0 80 62 H20 A12 12 0 0 1 20 38 H80 A12 12 0 0 0 80 14 H40');
    cam.setAttribute('class', 'il-traco');
    var pt = document.createElementNS(ns, 'circle');
    pt.setAttribute('cx', '40'); pt.setAttribute('cy', '14'); pt.setAttribute('r', '8');
    pt.setAttribute('class', 'il-ponto');
    svg.appendChild(cam); svg.appendChild(pt);
    var txt = document.createElement('span');
    txt.className = 'il-nome';
    txt.textContent = nome;
    cap.appendChild(svg); cap.appendChild(txt);
    document.body.appendChild(cap);
    function fim() { if (cap.parentNode) cap.parentNode.removeChild(cap); raiz.classList.remove('com-intro', 'intro-saindo'); }
    cap.addEventListener('click', fim);
    void cap.offsetWidth;
    requestAnimationFrame(function () { cap.classList.add('intro-ativa'); });
    setTimeout(function () { raiz.classList.add('intro-saindo'); }, 1650);
    setTimeout(fim, 2400);
  }

  // Revelacao automatica: titulos, textos e itens de grade entram em cascata ao rolar.
  function marcarRevela() {
    todos('main .secao .container > *:not(.revela), main .secao ol > li, main .secao ul:not(.menu) > li').forEach(function (el, i, lista) {
      if (el.closest('.revela') && !el.classList.contains('revela')) return;
      el.classList.add('revela');
      var irmaos = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.transitionDelay = Math.min(irmaos, 6) * 0.08 + 's';
    });
  }

  function todos(sel, base) {
    return Array.prototype.slice.call((base || document).querySelectorAll(sel));
  }

  function mostrarTudo() {
    todos('.revela, .anima').forEach(function (el) {
      el.classList.add('visto');
    });
  }

  function revelar() {
    var alvos = todos('.revela, .anima');
    if (!movimento) return mostrarTudo();
    try {
      var io = new IntersectionObserver(
        function (itens) {
          itens.forEach(function (it) {
            if (it.isIntersecting) {
              it.target.classList.add('visto');
              io.unobserve(it.target);
            }
          });
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
      );
      alvos.forEach(function (el) {
        io.observe(el);
      });
      // Rolagem rapida (ou salto por ancora) pula elementos: revela tudo que ja passou da tela.
      var pendente = false;
      window.addEventListener('scroll', function () {
        if (pendente) return;
        pendente = true;
        requestAnimationFrame(function () {
          pendente = false;
          todos('.revela:not(.visto), .anima:not(.visto)').forEach(function (el) {
            if (el.getBoundingClientRect().top < window.innerHeight * 0.9) el.classList.add('visto');
          });
        });
      }, { passive: true });
    } catch (e) {
      raiz.classList.remove('rv');
      mostrarTudo();
    }
    // Impressao e mudanca de preferencia: nunca deixar conteudo escondido.
    window.addEventListener('beforeprint', mostrarTudo);
    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function (e) {
        if (e.matches) {
          raiz.classList.remove('rv');
          mostrarTudo();
        }
      });
    }
  }

  function topo() {
    var cab = document.querySelector('[data-topo]');
    if (!cab) return;
    var pendente = false;
    function medir() {
      pendente = false;
      cab.classList.toggle('rolou', window.scrollY > 8);
    }
    window.addEventListener(
      'scroll',
      function () {
        if (!pendente) {
          pendente = true;
          window.requestAnimationFrame(medir);
        }
      },
      { passive: true }
    );
    medir();
  }

  function menu() {
    var botao = document.getElementById('menu-botao');
    var painel = document.getElementById('menu-principal');
    if (!botao || !painel) return;
    var rotulo = botao.querySelector('.sr-only');
    var fora = todos('main, footer, .wa-flutuante, .pular-conteudo');
    var desktop = window.matchMedia('(min-width: 62em)');

    function aberto() {
      return botao.getAttribute('aria-expanded') === 'true';
    }
    function focaveis() {
      return [botao].concat(todos('a[href], button:not([disabled])', painel));
    }
    function definir(abrir, devolverFoco) {
      botao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      painel.classList.toggle('aberto', abrir);
      raiz.classList.toggle('menu-aberto', abrir);
      if (rotulo) rotulo.textContent = abrir ? 'Fechar menu' : 'Abrir menu';
      fora.forEach(function (el) {
        if (abrir) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
      });
      if (abrir) {
        var primeiro = painel.querySelector('a[href]');
        if (primeiro) primeiro.focus();
      } else if (devolverFoco) {
        botao.focus();
      }
    }

    botao.addEventListener('click', function () {
      definir(!aberto(), true);
    });
    document.addEventListener('keydown', function (e) {
      if (!aberto() || desktop.matches) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        definir(false, true);
        return;
      }
      if (e.key !== 'Tab') return;
      var lista = focaveis();
      var i = lista.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        lista[lista.length - 1].focus();
      } else if (!e.shiftKey && (i === lista.length - 1 || i === -1)) {
        e.preventDefault();
        lista[0].focus();
      }
    });
    painel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) definir(false, false);
    });
    var trocar = function (e) {
      if (e.matches && aberto()) definir(false, false);
    };
    if (desktop.addEventListener) desktop.addEventListener('change', trocar);
  }

  document.addEventListener('DOMContentLoaded', function () {
    menu();
    topo();
    abertura();
    marcarRevela();
    revelar();
  });
})();
