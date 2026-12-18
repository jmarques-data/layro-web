/**
 * Validacao e montagem de mensagem do formulario de orcamento.
 * Funciona no navegador (window.Validacao) e no Node (require), para ser testada no build.
 * Nao envia nada: so valida e monta texto/JSON.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Validacao = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TIPOS = {
    catalogo: 'Produto do catálogo',
    personalizado: 'Peça personalizada',
    empresa: 'Brindes ou pedido para empresa',
    outro: 'Outro / ainda não sei',
  };
  var PRAZOS = {
    sem_pressa: 'Sem pressa',
    '2_semanas': 'Em até 2 semanas',
    urgente: 'Urgente (vamos combinar)',
  };
  var LIMITES = { nome: 80, descricao: 1000, cidade: 60, email: 120, quantidade: 10000 };

  function limpar(txt) {
    return String(txt == null ? '' : txt)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function digitos(txt) {
    return String(txt == null ? '' : txt).replace(/\D+/g, '');
  }

  /** Telefone brasileiro: 10 ou 11 digitos (DDD + numero), com ou sem 55. */
  function telefoneValido(txt) {
    var d = digitos(txt);
    if (d.length === 12 || d.length === 13) {
      if (d.slice(0, 2) !== '55') return false;
      d = d.slice(2);
    }
    if (d.length !== 10 && d.length !== 11) return false;
    var ddd = parseInt(d.slice(0, 2), 10);
    if (ddd < 11 || ddd > 99) return false;
    if (d.length === 11 && d.charAt(2) !== '9') return false; // celular
    if (/^(\d)\1+$/.test(d)) return false; // 11111111111
    return true;
  }

  function emailValido(txt) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(txt)) && String(txt).length <= LIMITES.email;
  }

  /**
   * @param {object} dados campos do formulario (strings)
   * @returns {{ok:boolean, erros:Object<string,string>, limpos:object}}
   */
  function validarOrcamento(dados) {
    dados = dados || {};
    var erros = {};
    var v = {
      nome: limpar(dados.nome),
      whatsapp: limpar(dados.whatsapp),
      email: limpar(dados.email),
      cidade: limpar(dados.cidade),
      tipo: limpar(dados.tipo),
      produto: limpar(dados.produto),
      quantidade: limpar(dados.quantidade),
      prazo: limpar(dados.prazo),
      descricao: limpar(dados.descricao),
      aceite: dados.aceite === true || dados.aceite === 'on' || dados.aceite === 'true',
    };

    if (v.nome.length < 2) erros.nome = 'Informe seu nome (mínimo 2 letras).';
    else if (v.nome.length > LIMITES.nome) erros.nome = 'Nome muito longo (máximo ' + LIMITES.nome + ' caracteres).';

    if (!v.whatsapp) erros.whatsapp = 'Informe seu WhatsApp com DDD.';
    else if (!telefoneValido(v.whatsapp)) erros.whatsapp = 'WhatsApp inválido. Use DDD + número, ex.: (11) 91234-5678.';

    if (v.email && !emailValido(v.email)) erros.email = 'E-mail inválido. Confira o formato (nome@dominio.com).';

    if (v.cidade.length > LIMITES.cidade) erros.cidade = 'Cidade muito longa.';

    if (!TIPOS[v.tipo]) erros.tipo = 'Escolha o tipo de pedido.';
    if (v.tipo === 'catalogo' && !v.produto) erros.produto = 'Escolha o produto do catálogo.';

    var q = Number(v.quantidade);
    if (!v.quantidade) erros.quantidade = 'Informe a quantidade.';
    else if (!/^\d+$/.test(v.quantidade) || q < 1) erros.quantidade = 'Use um número inteiro maior que zero.';
    else if (q > LIMITES.quantidade) erros.quantidade = 'Para quantidades acima de ' + LIMITES.quantidade + ', fale com a gente pelo WhatsApp.';

    if (v.prazo && !PRAZOS[v.prazo]) erros.prazo = 'Prazo inválido.';

    if (v.descricao.length < 10) erros.descricao = 'Conte um pouco mais (mínimo 10 caracteres): medidas, cores, uso, texto a gravar.';
    else if (v.descricao.length > LIMITES.descricao) erros.descricao = 'Texto muito longo (máximo ' + LIMITES.descricao + ' caracteres).';

    if (!v.aceite) erros.aceite = 'Para continuar, confirme que está ciente da política de privacidade.';

    return { ok: Object.keys(erros).length === 0, erros: erros, limpos: v };
  }

  /** Mensagem de texto para o WhatsApp (formatacao *negrito* do proprio WhatsApp). */
  function montarMensagem(v, nomeEmpresa, rotuloProduto) {
    var linhas = [];
    linhas.push('Olá, ' + nomeEmpresa + '! Gostaria de pedir um orçamento.');
    linhas.push('');
    linhas.push('*Nome:* ' + v.nome);
    linhas.push('*WhatsApp:* ' + v.whatsapp);
    if (v.email) linhas.push('*E-mail:* ' + v.email);
    if (v.cidade) linhas.push('*Cidade:* ' + v.cidade);
    linhas.push('*Tipo de pedido:* ' + TIPOS[v.tipo]);
    if (v.produto) linhas.push('*Produto:* ' + (rotuloProduto || v.produto));
    linhas.push('*Quantidade:* ' + v.quantidade);
    if (v.prazo) linhas.push('*Prazo:* ' + PRAZOS[v.prazo]);
    linhas.push('*Detalhes:* ' + v.descricao);
    linhas.push('');
    linhas.push('(Mensagem montada pelo formulário do site.)');
    return linhas.join('\n');
  }

  /** Link wa.me. numero: so digitos com DDI. */
  function montarLinkWhatsApp(numero, mensagem) {
    return 'https://wa.me/' + digitos(numero) + '?text=' + encodeURIComponent(mensagem);
  }

  /** Numero da empresa utilizavel? (rejeita o numero provisorio, que tem letras) */
  function numeroEmpresaConfigurado(numero) {
    return /^\d{12,13}$/.test(String(numero || ''));
  }

  /** Objeto do arquivo JSON baixado. Mesmo formato usado por pedidos.js (futuro). */
  function montarJson(v, meta) {
    meta = meta || {};
    return {
      tipo: 'orcamento',
      versao: 1,
      geradoEm: meta.geradoEm || new Date().toISOString(),
      empresa: meta.empresa || '',
      origem: 'formulario-do-site',
      cliente: { nome: v.nome, whatsapp: v.whatsapp, email: v.email || null, cidade: v.cidade || null },
      pedido: {
        tipo: v.tipo,
        tipoRotulo: TIPOS[v.tipo],
        produtoSku: v.produto || null,
        produtoNome: meta.produtoNome || null,
        quantidade: Number(v.quantidade),
        prazo: v.prazo || null,
        detalhes: v.descricao,
      },
      consentimento: { politicaPrivacidade: true, aceitoEm: meta.geradoEm || new Date().toISOString() },
    };
  }

  return {
    TIPOS: TIPOS,
    PRAZOS: PRAZOS,
    LIMITES: LIMITES,
    limpar: limpar,
    digitos: digitos,
    telefoneValido: telefoneValido,
    emailValido: emailValido,
    validarOrcamento: validarOrcamento,
    montarMensagem: montarMensagem,
    montarLinkWhatsApp: montarLinkWhatsApp,
    numeroEmpresaConfigurado: numeroEmpresaConfigurado,
    montarJson: montarJson,
  };
});
