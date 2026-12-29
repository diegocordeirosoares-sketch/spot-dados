/* As tarefas da checklist do Plano (29/12, Diego): tocar no objeto abre o que ele pede de verdade, e só depois ele vai para a caixa.
 * Cada tarefa tem campos [chave, nome, tipo, exemplo], marcas [chave, texto], opções e arquivo. v = o que o objeto diz antes de tocar.
 * Tudo fica só no aparelho: o que se escreve em spot-viagem e os arquivos no banco local do aparelho. Nada vai para o servidor. */
(function (raiz) {
  'use strict';
  var QUEM = [['nome', 'Nome completo', 'txt', 'Como está na conta'], ['banco', 'Banco', 'txt', 'Nome do banco'], ['conta', 'Conta ou IBAN', 'conta', 'Número da conta'], ['swift', 'SWIFT ou ABA', 'swift', '8 ou 11 letras']];
  function quem(p) { return { v: 'Preencher', p: p, c: QUEM, copia: 1 }; }
  function papeis(l, p) { return { v: 'Separar', p: p || 'Marque o que já está separado.', l: l, a: 1 }; }
  function guarda(p) { return { v: 'Guardar', p: p, a: 2 }; }
  function sair(l) { return { v: 'Conferir', p: 'Marque o que já está na mala de mão.', l: l }; }
  var PASS = { v: 'Conferir', p: 'Veja a validade na página da foto.', c: [['val', 'Válido até', 'data']], o: ['O destino pede visto?', ['Não pede', 'Já tenho', 'Vou tirar'], 'Vou tirar'], passaporte: 1 };
  var CONTAL = { v: 'Preencher', p: 'Os dados da conta que vai receber.', c: [['banco', 'Banco ou corretora', 'txt', 'Nome'], ['conta', 'Conta ou IBAN', 'conta', 'Número da conta'], ['swift', 'SWIFT ou ABA', 'swift', '8 ou 11 letras']], copia: 1 };
  var CUSTO = { v: 'Comparar', p: 'Peça o total em reais, com a taxa e o IOF.', custo: ['Opção 1', 'Opção 2', 'Opção 3'], a: 1, rot: 'Anexar uma proposta' };
  var LEVA = { v: 'Dividir', p: 'Divida entre as formas de levar.', divide: ['Espécie', 'Cartão pré-pago', 'Conta global', 'Crédito'] };
  var CHEGOU = { v: 'Conferir', chegou: 1, a: 1 };
  function dia(p, extra) { return Object.assign({ v: 'Confirmar', p: p, c: [['dia', 'Dia confirmado', 'data']], dia: 1 }, extra); }
  var EMB = [['pas', 'Passaporte'], ['emb', 'Cartão de embarque'], ['car', 'Cartões e dinheiro em espécie']];
  var T = {
    pagaPessoa: { dados: quem('Peça a quem vai receber.'), custo: CUSTO, compr: guarda('Guarde aqui o comprovante do envio.') },
    familia: { dados: quem('Peça a quem vai receber.'), custo: CUSTO, docs: papeis([['id', 'Documento de identidade'], ['end', 'Comprovante de endereço'], ['ori', 'Origem do dinheiro']]), compr: guarda('Guarde aqui e mande para a família.') },
    recebePessoa: { data: dia('Confirme com quem vai mandar.'), dados: quem('É o que você passa para quem vai mandar.'), mt103: guarda('Peça o SWIFT MT103 a quem mandou.'), compr: guarda('Guarde para a declaração do Imposto de Renda.'), chegou: CHEGOU },
    viagem: { passaporte: PASS, quanto: LEVA, iof: Object.assign({}, CUSTO, { custo: ['Espécie', 'Cartão pré-pago', 'Conta global'] }), carregar: { v: 'Conferir', p: 'Faça antes de sair do Brasil.', l: [['val', 'Pus no cartão a parte que faltava'], ['tes', 'Fiz uma compra de teste']] },
      banco: { v: 'Preencher', p: 'O telefone fica à mão se precisar bloquear.', c: [['tel', 'Telefone para bloquear o cartão', 'tel', 'Está no verso do cartão']], l: [['avi', 'Avisei que vou viajar'], ['lim', 'Conferi o limite no exterior']] }, embarque: sair(EMB), especie: { v: 'Anotar', p: 'Para transporte e primeiros gastos.', c: [['usd', 'Quanto vai em espécie', 'usd', '0']], especie: 1 } },
    investe: { plano: { v: 'Conferir', p: 'O perfil vence e a corretora pede de novo.', l: [['per', 'Meu perfil está atualizado na corretora'], ['obj', 'O investimento combina com o meu perfil']] }, conta: CONTAL, custo: CUSTO, compr: guarda('Guarde para a declaração do Imposto de Renda.') },
    empresa: { natureza: { v: 'Definir', p: 'O tipo muda os documentos e o imposto.', o: ['Esta remessa é de', ['Capital', 'Lucro', 'Empréstimo']], l: [['val', 'O contador conferiu o tipo e o valor']] }, docs: papeis([['con', 'Contrato social atualizado'], ['soc', 'Documentos dos sócios'], ['fora', 'Registro da empresa lá fora']]), swift: Object.assign(quem('A conta da empresa lá fora.'), { c: [['nome', 'Nome da empresa', 'txt', 'Como está na conta']].concat(QUEM.slice(1)) }), horario: dia('Confirme o dia e o horário do envio.', { c: [['dia', 'Dia confirmado', 'data'], ['hora', 'Horário', 'hora']] }), compr: guarda('Guarde o contrato e o comprovante.') },
    paga: { invoice: { v: 'Conferir', confere: 1, l: [['nom', 'O nome do fornecedor está certo']], a: 1 }, docs: papeis([['inv', 'Invoice'], ['emb', 'Conhecimento de embarque'], ['di', 'DI ou DUIMP']]), swift: Object.assign(quem('Estão na invoice. Confirme com o fornecedor.'), { c: [['nome', 'Fornecedor', 'txt', 'Como está na conta']].concat(QUEM.slice(1)) }), horario: dia('Confirme o dia e o horário.', { c: [['dia', 'Dia confirmado', 'data'], ['hora', 'Horário', 'hora']] }), mt103: guarda('Guarde o contrato e o SWIFT MT103.') },
    recebe: { data: dia('Confirme com o cliente.'), programou: dia('Confirme com o cliente.', { l: [['pro', 'O cliente já programou o pagamento']] }), docs: papeis([['fat', 'Fatura'], ['emb', 'Conhecimento de embarque'], ['due', 'DU-E']]), mt103: guarda('Peça o SWIFT MT103 ao cliente.'), chegou: CHEGOU },
    mudanca: { passaporte: PASS, etapas: { v: 'Escolher', p: 'Dividir em etapas espalha o preço que você paga.', vezes: 1 }, conta: CONTAL, saida: { v: 'Conferir', p: 'Vale para quem deixa de morar no Brasil.', o: ['Preciso declarar a saída?', ['Preciso', 'Não preciso', 'Vou ver'], 'Vou ver'], l: [['con', 'Confirmei com o contador ou no site da Receita']] }, docs: papeis([['id', 'Documento de identidade'], ['ori', 'Origem do dinheiro'], ['cta', 'Dados da conta de destino']]), embarque: sair(EMB) },
    estudo: { passaporte: PASS, parcelas: { v: 'Preencher', p: 'A próxima conta do curso ou da moradia.', c: [['val', 'Valor da parcela', 'usd', '0'], ['dia', 'Vence em', 'data']], l: [['tod', 'Tenho as datas de todas as parcelas']], a: 1, rot: 'Anexar o boleto' }, formas: LEVA, escola: Object.assign(quem('Estão na carta de aceite ou no boleto da escola.'), { c: [['nome', 'Escola', 'txt', 'Como está na conta']].concat(QUEM.slice(1)) }), banco: null, embarque: sair(EMB.concat([['ace', 'Carta de aceite da escola']])), pagar: guarda('Guarde aqui o comprovante da parcela.') },
    imovel: { contrato: { v: 'Conferir', confere: 1, l: [['par', 'Conferi as parcelas e as datas']], a: 1 }, origem: guarda('Extrato, declaração ou venda de um bem.'), dados: quem('Quem recebe pode ser o vendedor ou o cartório.'), horario: dia('Confirme o dia e o horário.', { c: [['dia', 'Dia confirmado', 'data'], ['hora', 'Horário', 'hora']] }), compr: guarda('Guarde para a declaração do Imposto de Renda.') },
    imovelVenda: { contrato: { v: 'Conferir', confere: 1, l: [['nom', 'O meu nome e a minha conta estão certos']], a: 1 }, imposto: { v: 'Conferir', p: 'O imposto pode ser lá fora e aqui.', l: [['con', 'Conversei com o meu contador'], ['val', 'Sei quanto e quando pagar']] }, docs: papeis([['con', 'Contrato de venda'], ['esc', 'Escritura do imóvel']]), mt103: guarda('Peça o SWIFT MT103 a quem pagou.'), chegou: CHEGOU }
  };
  T.estudo.banco = T.viagem.banco;

  function iban(t) { var s = t.slice(4) + t.slice(0, 4), r = 0, i, c; for (i = 0; i < s.length; i++) { c = parseInt(s[i], 36); r = (c > 9 ? r * 100 + c : r * 10 + c) % 97; } return r === 1; }
  function aba(t) { for (var i = 0, s = 0; i < 9; i++) s += +t[i] * [3, 7, 1][i % 3]; return s % 10 === 0; }
  // devolve o que está errado no que a pessoa escreveu; vazio quando está certo ou ainda em branco
  function erro(tipo, v) {
    var t = String(v || '').replace(/[\s.-]/g, '').toUpperCase(); if (!t) return '';
    if (tipo === 'swift') return /^\d+$/.test(t) ? (t.length !== 9 ? 'O ABA tem 9 números. Aqui tem ' + t.length + '.' : aba(t) ? '' : 'Este ABA não confere. Veja se trocou algum número.') : /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(t) ? '' : t.length === 8 || t.length === 11 ? 'Este SWIFT não confere. Ele começa com 6 letras.' : 'O SWIFT tem 8 ou 11 letras e números. Aqui tem ' + t.length + '.';
    if (tipo === 'conta' && /^[A-Z]{2}\d{2}[A-Z0-9]{8,}$/.test(t)) return t.length < 15 || t.length > 34 || !iban(t) ? 'Este IBAN não confere. Veja se trocou algum número.' : '';
    return '';
  }
  // o que ainda falta: lista de nomes, vazia quando a tarefa está feita
  function falta(s, d) {
    d = d || {}; var f = [];
    (s.c || []).forEach(function (c) { if (!d[c[0]] || erro(c[2], d[c[0]])) f.push(c[1]); });
    if (s.confere) { if (!d.vv) f.push('conferir o valor'); if (!d.vd) f.push('conferir a data'); }
    if (s.o && (!d.op || d.op === s.o[2])) f.push(s.o[0].replace('?', '')); (s.l || []).forEach(function (x) { if (!d[x[0]]) f.push(x[1]); }); if (s.a === 2 && !d.an) f.push('o arquivo'); return f;
  }
  // compara os totais em reais: quem sai mais barato e por quanto
  function compara(l) { var q = l.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return a.v - b.v; }); return q.length < 2 ? null : { melhor: q[0], dif: q[q.length - 1].v - q[0].v }; }

  // arquivos guardados no próprio aparelho
  var B = null;
  function banco() { return B || (B = new Promise(function (ok, no) { var r = raiz.indexedDB.open('spot-anexos', 1); r.onupgradeneeded = function () { r.result.createObjectStore('a'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { B = null; no(r.error); }; })); }
  function usa(modo, f) { return banco().then(function (b) { return new Promise(function (ok, no) { var t = b.transaction('a', modo), q = f(t.objectStore('a')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { no(t.error); }; }); }); }
  var ANEXOS = { le: function (k) { return usa('readonly', function (s) { return s.get(k); }).then(function (x) { return x || []; }); }, poe: function (k, l) { return usa('readwrite', function (s) { return l.length ? s.put(l, k) : s.delete(k); }); }, limpa: function () { return usa('readwrite', function (s) { return s.clear(); }); } };
  raiz.SpotTarefas = { tipos: T, falta: falta, erro: erro, compara: compara, anexos: ANEXOS };
})(typeof window !== 'undefined' ? window : globalThis);
