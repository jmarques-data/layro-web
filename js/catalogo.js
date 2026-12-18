/* Catalogo: busca por texto + filtro por categoria. Sem JS, todos os produtos aparecem. */
(function () {
  'use strict';
  var lista = document.getElementById('lista-produtos');
  if (!lista) return;

  var cartoes = Array.prototype.slice.call(lista.querySelectorAll('[data-produto]'));
  var campo = document.getElementById('busca');
  var botoes = Array.prototype.slice.call(document.querySelectorAll('[data-filtro-cat]'));
  var contador = document.getElementById('contador');
  var vazio = document.getElementById('sem-resultado');
  var limpar = document.getElementById('limpar-filtros');
  var categoria = 'todas';

  function norm(t) {
    return String(t || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function aplicar() {
    var termos = norm(campo.value).split(/\s+/).filter(Boolean);
    var visiveis = 0;
    cartoes.forEach(function (c) {
      var okCat = categoria === 'todas' || c.getAttribute('data-cat') === categoria;
      var texto = c.getAttribute('data-busca');
      var okBusca = termos.every(function (t) {
        return texto.indexOf(t) !== -1;
      });
      var mostrar = okCat && okBusca;
      c.hidden = !mostrar;
      if (mostrar) visiveis++;
    });
    contador.textContent = visiveis === 1 ? '1 produto encontrado' : visiveis + ' produtos encontrados';
    vazio.hidden = visiveis !== 0;
    limpar.hidden = !(termos.length || categoria !== 'todas');
    try {
      var q = new URLSearchParams();
      if (campo.value.trim()) q.set('q', campo.value.trim());
      if (categoria !== 'todas') q.set('cat', categoria);
      var s = q.toString();
      history.replaceState(null, '', window.location.pathname + (s ? '?' + s : ''));
    } catch (e) {
      /* ignora */
    }
  }

  function escolher(cat) {
    categoria = cat;
    botoes.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filtro-cat') === cat ? 'true' : 'false');
    });
    aplicar();
  }

  botoes.forEach(function (b) {
    b.addEventListener('click', function () {
      escolher(b.getAttribute('data-filtro-cat'));
    });
  });
  campo.addEventListener('input', aplicar);
  document.getElementById('form-busca').addEventListener('submit', function (e) {
    e.preventDefault();
  });
  limpar.addEventListener('click', function () {
    campo.value = '';
    escolher('todas');
    campo.focus();
  });

  try {
    var qs = new URLSearchParams(window.location.search);
    if (qs.get('q')) campo.value = qs.get('q');
    var cat = qs.get('cat');
    if (cat && botoes.some(function (b) { return b.getAttribute('data-filtro-cat') === cat; })) categoria = cat;
  } catch (e) {
    /* ignora */
  }
  escolher(categoria);
})();
