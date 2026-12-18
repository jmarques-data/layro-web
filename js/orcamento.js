/* Formulario de orcamento: valida no navegador e monta WhatsApp / JSON. Nao envia nada para servidor. */
(function () {
  'use strict';
  var form = document.getElementById('form-orcamento');
  if (!form || !window.Validacao) return;

  var V = window.Validacao;
  var numeroEmpresa = document.body.getAttribute('data-wa') || '';
  var nomeEmpresa = document.body.getAttribute('data-nome') || '';
  var status = document.getElementById('orc-status');
  var CAMPOS = ['nome', 'whatsapp', 'email', 'cidade', 'tipo', 'produto', 'quantidade', 'prazo', 'descricao', 'aceite'];

  function el(nome) {
    return form.elements[nome];
  }

  function ler() {
    var d = {};
    CAMPOS.forEach(function (c) {
      var campo = el(c);
      if (!campo) return;
      d[c] = campo.type === 'checkbox' ? campo.checked : campo.value;
    });
    return d;
  }

  function mostrarErro(nome, msg) {
    var campo = el(nome);
    var caixa = document.getElementById('erro-' + nome);
    if (!campo || !caixa) return;
    if (msg) {
      caixa.textContent = msg;
      caixa.hidden = false;
      campo.setAttribute('aria-invalid', 'true');
    } else {
      caixa.textContent = '';
      caixa.hidden = true;
      campo.removeAttribute('aria-invalid');
    }
  }

  function aplicar(resultado, apenas) {
    CAMPOS.forEach(function (c) {
      if (apenas && apenas !== c) return;
      mostrarErro(c, resultado.erros[c] || '');
    });
  }

  function avisar(msg, tipo) {
    status.textContent = msg;
    status.className = 'orc-status ' + (tipo || '');
    status.hidden = !msg;
    form.setAttribute('data-estado', tipo || '');
  }

  // Estado de carregamento: o botao clicado mostra "Preparando" e o form fica aria-busy.
  // A acao em si (abrir o WhatsApp / baixar) roda na hora, dentro do clique, para o
  // navegador nao bloquear a nova aba; o carregamento so cobre a confirmacao visual.
  var ocupado = false;
  function carregar(botao, sim) {
    ocupado = sim;
    form.setAttribute('aria-busy', sim ? 'true' : 'false');
    if (!botao) return;
    botao.classList.toggle('carregando', sim);
    botao.disabled = sim;
  }
  function concluir(botao, msg) {
    carregar(botao, true);
    avisar('Preparando…', 'carregando');
    setTimeout(function () {
      carregar(botao, false);
      avisar(msg, 'ok');
    }, 450);
  }

  // Produto so e obrigatorio quando o tipo e "catalogo"
  function atualizarProduto() {
    var bloco = document.getElementById('bloco-produto');
    var catalogo = el('tipo').value === 'catalogo';
    el('produto').required = catalogo;
    bloco.classList.toggle('opcional', !catalogo);
  }

  function rotuloProduto(sku) {
    var opt = el('produto').querySelector('option[value="' + sku + '"]');
    return opt ? opt.textContent.trim() : '';
  }

  // Pre-selecao via ?produto=SKU
  try {
    var qs = new URLSearchParams(window.location.search);
    var sku = qs.get('produto');
    if (sku && el('produto').querySelector('option[value="' + sku + '"]')) {
      el('produto').value = sku;
      el('tipo').value = 'catalogo';
    }
    var tipo = qs.get('tipo');
    if (tipo && V.TIPOS[tipo]) el('tipo').value = tipo;
  } catch (e) {
    /* navegador antigo: ignora */
  }
  atualizarProduto();
  el('tipo').addEventListener('change', atualizarProduto);

  // Validacao ao sair do campo (depois que o usuario ja mexeu nele)
  CAMPOS.forEach(function (c) {
    var campo = el(c);
    if (!campo) return;
    campo.addEventListener('blur', function () {
      aplicar(V.validarOrcamento(ler()), c);
    });
    campo.addEventListener('input', function () {
      if (campo.getAttribute('aria-invalid') === 'true') aplicar(V.validarOrcamento(ler()), c);
    });
  });

  function baixarJson(obj) {
    var texto = JSON.stringify(obj, null, 2);
    var blob = new Blob([texto], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    var p = function (n) {
      return String(n).padStart(2, '0');
    };
    a.href = url;
    a.download = 'orcamento-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (ocupado) return;
    var botao = ev.submitter || null;
    var acao = (ev.submitter && ev.submitter.getAttribute('data-acao')) || 'whatsapp';
    var r = V.validarOrcamento(ler());
    aplicar(r);
    if (!r.ok) {
      var primeiro = CAMPOS.filter(function (c) {
        return r.erros[c];
      })[0];
      avisar('Revise os campos marcados (' + Object.keys(r.erros).length + ').', 'erro');
      if (primeiro && el(primeiro)) el(primeiro).focus();
      return;
    }

    var nomeProduto = r.limpos.produto ? rotuloProduto(r.limpos.produto) : '';

    if (acao === 'json') {
      baixarJson(V.montarJson(r.limpos, { empresa: nomeEmpresa, produtoNome: nomeProduto }));
      concluir(botao, 'Arquivo baixado. Ele fica só no seu computador: envie-o pelo WhatsApp ou e-mail quando quiser.');
      return;
    }

    if (!V.numeroEmpresaConfigurado(numeroEmpresa)) {
      avisar('O WhatsApp da empresa ainda não foi configurado neste site. Use "Baixar JSON" por enquanto.', 'erro');
      return;
    }
    var link = V.montarLinkWhatsApp(numeroEmpresa, V.montarMensagem(r.limpos, nomeEmpresa, nomeProduto));
    var janela = window.open(link, '_blank', 'noopener');
    if (!janela) window.location.href = link;
    concluir(botao, 'Abrimos o WhatsApp com a mensagem pronta. Revise e toque em enviar.');
  });

  form.addEventListener('reset', function () {
    setTimeout(function () {
      aplicar({ erros: {} });
      avisar('');
      atualizarProduto();
    }, 0);
  });
})();
