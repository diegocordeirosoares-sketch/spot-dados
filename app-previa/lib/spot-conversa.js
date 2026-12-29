// Conversa do $pot na aba Agora (proposta de 06/12/2026, pedido do Diego).
// No lugar da linha de news, o $pot vai falando enquanto o leitor fica na tela: como está o dia,
// o que isso faz com o lado dele, o último dado, o próximo e o que pode acontecer, e um convite
// para planejar (vencimentos, conta, alerta, leitura do Diego). Quando sai fato novo, ele
// interrompe, avisa e só volta a conversar depois que o leitor viu.
// Nada é inventado: toda fala sai do hoje.json, da agenda, do diego.json e do que o leitor
// guardou no aparelho (lado, vencimentos, alertas). Não há IA gerando texto.
(function (raiz) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hr(F, iso) { return F.hora(iso).replace(/h00$/, 'h'); }
  function frases(t) {
    // "EUA fecharam 6 mil vagas, ...; dólar virou para leve queda" vira duas frases curtas
    return String(t || '').replace(/\s*;\s*/g, '. ').replace(/\.?\s*$/, '.').replace(/\. ([a-zà-ú])/g, function (m, l) { return '. ' + l.toUpperCase(); });
  }

  // Cenário de cada tipo de dado: o que acontece se vier acima ou abaixo do esperado.
  // dir = para onde o dólar tende a ir se vier "acima". A rotina pode trocar por evento (campo cenarios).
  var CENARIO = {
    payroll: { acima: 'Se o emprego vier acima do esperado', abaixo: 'Se vier abaixo', dir: 1 },
    inflacao: { acima: 'Se a inflação vier acima do esperado', abaixo: 'Se vier abaixo', dir: 1 },
    'dados-eua': { acima: 'Se o dado vier forte', abaixo: 'Se vier fraco', dir: 1 },
    fed: { acima: 'Se o Fed indicar juro alto por mais tempo', abaixo: 'Se indicar cortes', dir: 1 },
    copom: { acima: 'Se a Selic vier mais alta que o esperado', abaixo: 'Se vier mais baixa', dir: -1 },
    'dado-br': { acima: 'Se o dado vier forte', abaixo: 'Se vier fraco', dir: -1 }
  };
  function efeito(dir, lado) {
    // 12/12 (revisão): quem paga e recebe ouve os dois efeitos
    if (lado === 'ambos') return dir > 0 ? 'eu tendo a subir: o que você paga pode ficar mais caro em reais e o que você recebe pode valer mais' : 'eu posso ceder: o que você paga pode aliviar e o que você recebe pode valer menos em reais';
    if (dir > 0) return lado === 'paga' ? 'eu tendo a subir e a sua conta em reais pode ficar mais cara'
      : lado === 'recebe' ? 'eu tendo a subir e o que você recebe pode valer mais em reais' : 'eu tendo a subir';
    return lado === 'paga' ? 'eu posso ceder e a sua conta pode aliviar'
      : lado === 'recebe' ? 'eu posso ceder e o que você recebe pode valer menos em reais' : 'eu posso ceder';
  }
  var NOME_LADO = { paga: 'de fornecedor', familia: 'da família', investe: 'do investimento', empresa: 'da empresa', mudanca: 'da mudança', estudo: 'do intercâmbio', imovel: 'do imóvel', viagem: 'da viagem' };

  // quanto o dólar andou desde o fato (pela linha do dia): "Desde as 10h30 eu caí 0,14%, de R$ 5,689 para R$ 5,681."
  function andou(f, c) {
    var m = c.movimento && c.movimento(f); if (!m) return '';
    var F = c.F, pc = (m.para / m.de - 1) * 100;
    if (Math.abs(pc) < 0.05) return '';
    return ' Desde as ' + hr(F, f.em) + ' eu ' + (pc > 0 ? 'subi ' : 'caí ') + F.pct(Math.abs(pc)) + ', de R$ ' + F.num(m.de, 3) + ' para R$ ' + F.num(m.para, 3) + '.';
  }
  // 08/12 (Diego): além de ontem, quanto a conta mudou desde o dia em que foi anotada
  function desdeAnotou(p, cot, F, c) {
    if (!p || !p.cotAnotada || !p.em || !cot) return '';
    var d = F.dataISO(new Date(p.em).toISOString()), hoje = F.dataISO(new Date().toISOString()); if (d === hoje) return '';
    var df = c && c.difDe ? c.difDe(p, cot, p.cotAnotada) : { v: p.valor * (cot - p.cotAnotada), txt: 'R$ ' + F.num(Math.abs(p.valor * (cot - p.cotAnotada)), 0) + (cot > p.cotAnotada ? ' a mais' : ' a menos'), cls: cot > p.cotAnotada ? 'up' : 'dn' };
    if (Math.abs(df.v) < 1) return ' Desde ' + d.slice(8, 10) + '/' + d.slice(5, 7) + ', quando você anotou, quase nada mudou.';
    return ' Desde ' + d.slice(8, 10) + '/' + d.slice(5, 7) + ', quando você anotou, são <span class="' + df.cls + '">' + df.txt + '</span>.';
  }
  // Monta a conversa do momento. ctx vem pronto do painel (ver painel.js, ctxConversa).
  function roteiro(c) {
    var F = c.F, out = [], p = c.perfil, lado = p ? p.lado : null;
    var dia = c.momento; // 'aberto', 'antes', 'depois', 'fimdesemana', 'feriado'
    var v = c.variacao, cot = c.cotacao;
    var R = c.ref || { nome: 'ontem', sobre: 'sobre ontem', perto: 'perto de ontem', que: 'que ontem' };
    var quandoRef = R.nome === 'ontem' ? 'Ontem' : (R.nome === 'sábado' || R.nome === 'domingo' ? 'No ' : 'Na ') + R.nome;
    var movi = function (x) { return x >= 0.05 ? 'subindo <b>' + F.pct(x) + '</b>' : x <= -0.05 ? 'caindo <b>' + F.pct(-x) + '</b>' : 'de lado, ' + R.perto; };

    // 1. como está o dia
    if (dia === 'aberto' && v != null) out.push({ id: 'abre', rot: 'agora', html: 'Hoje estou ' + movi(v) + (Math.abs(v) >= 0.05 ? ' ' + R.sobre + '.' : '.') });
    else if (dia === 'antes') {
      // 07/12: antes das 9h vale o fechamento da última sessão (não a cotação de agora); na segunda, ela foi na sexta
      var fech = c.ontem || cot;
      out.push({ id: 'abre', rot: 'antes da abertura', html: 'O mercado abre às 9h. ' + (fech ? quandoRef + ' eu fechei em <b>R$ ' + F.num(fech, Math.abs(fech * 1000 - Math.round(fech * 1000)) < 1e-6 ? 3 : 4) + '</b>.' : '') });
    }
    else if (dia === 'depois' || dia === 'fimdesemana') {
      var quando = dia === 'fimdesemana' ? 'Mercado fechado no fim de semana. Na ' + c.diaEdicao + ' eu fechei' : 'O mercado já fechou. Hoje eu terminei';
      out.push({ id: 'abre', rot: 'fechamento', html: quando + (cot ? ' em <b>R$ ' + F.num(cot, 4) + '</b>' + (v != null && Math.abs(v) > 0.0049 ? ', ' + (v > 0 ? 'alta' : 'queda') + ' de ' + F.pct(Math.abs(v)) : '') : '') + '.' });
      if (c.resumo) out.push({ id: 'resumo', rot: 'como foi', html: esc(c.resumo) });
      // 15/12 (Diego): ao pedir o resumo do último pregão, os fatos do dia passam um a um, em ordem, e acendem no gráfico
      if (c.rever) (c.fatos || []).forEach(function (f) { out.push({ id: 'rev:' + f.id, rot: 'às ' + hr(F, f.em), html: nomeEFrase(f) }); });
    }
    else if (dia === 'feriado') out.push({ id: 'abre', rot: 'feriado', html: 'Feriado, mercado fechado por aqui. Eu também descanso.' });

    // 2. o lado do leitor, em reais
    if (p && p.valor && cot && lado !== 'acompanha') {
      // 12/12 (Diego): o valor combinado pode estar em dólar ou em reais; a conta mostra a outra moeda
      var ct = c.contaDe(p, cot, lado), dfo = c.ontem ? c.difDe(p, cot, c.ontem) : null;
      var nl = p.rotulo != null ? p.rotulo : p.objetivo === 'paga' && p.quem === 'pessoa' ? '' : NOME_LADO[p.objetivo] || ''; // 18/12: pessoa não paga "fornecedor" // 12/12: conta de Meu dólar não leva o nome do perfil
      out.push({ id: 'lado', rot: 'seu lado', html: 'Seus <b>' + esc(c.valorTxt(p)) + '</b> ' + nl + (nl ? ' ' : '') + ct.verbo + (dia === 'aberto' || dia === 'depois' ? ' hoje' : ', pela última cotação,') + ' <b>' + ct.txt + '</b>' +
        (dfo && Math.abs(dfo.v) >= 1 ? ', <span class="' + dfo.cls + '">' + dfo.txt + '</span> ' + (dia === 'aberto' || dia === 'depois' ? R.que + '.' : 'que no dia anterior.') : '.') + desdeAnotou(p, cot, F, c) });
    } else if (!p) out.push({ id: 'lado', rot: 'seu lado', html: 'Me conta o seu lado no dólar e eu passo a falar do seu bolso, em reais.', acao: { t: 'Escolher meu lado', ir: 'lado' } });

    // 2b. o aviso de taxa do cliente: quanto falta
    var alv = c.alertas && c.alertas[0];
    if (alv && cot) { var fx = (alv.valor / cot - 1) * 100;
      out.push({ id: 'alvo:' + alv.valor, rot: 'seu aviso', html: 'Seu aviso está em <b>R$ ' + F.num(alv.valor, 3) + '</b>. Para chegar lá eu preciso ' + (fx > 0 ? 'subir' : 'cair') + ' <b>' + F.pct(Math.abs(fx)) + '</b> de onde estou agora.', acao: { t: 'Ver no gráfico', ir: 'grafico:' } }); }

    // 3. o último dado e o que o mercado fez
    var ult = c.fatos.filter(function (f) { return f.frase; }).slice(-1)[0];
    if (ult && !c.rever && (dia === 'aberto' || dia === 'depois')) out.push({ id: 'ult:' + ult.id, rot: 'último dado', html: (repeteNome(ult.titulo, ult.frase) ? 'O último dado saiu às ' + hr(F, ult.em) + '. ' : 'O último dado foi <b>' + esc(ult.titulo) + '</b>, às ' + hr(F, ult.em) + '. ') + esc(frases(ult.frase)) + andou(ult, c), acao: { t: 'Ver no gráfico', ir: 'grafico:' + ult.id } });

    // 4. o que estou esperando
    var pend = c.aguardando;
    if (pend && dia === 'aberto') out.push({ id: 'pend:' + pend.id, rot: 'esperando', html: 'Ainda espero o resultado de <b>' + esc(pend.nome) + '</b>, que era às ' + hr(F, pend.em) + '. Assim que sair, eu te conto.' });
    var px = c.proximo;
    if (px) {
      var falta = px.hoje && px.min != null ? (px.min < 60 ? ', daqui a ' + px.min + ' min' : ', daqui a ' + Math.floor(px.min / 60) + 'h' + (px.min % 60 ? String(px.min % 60).padStart(2, '0') : '')) : '';
      var abre = dia === 'aberto' && !pend ? 'Nenhum dado novo agora. ' : '';
      out.push({ id: 'prox:' + px.id, rot: 'próximo dado', html: abre + (px.hoje ? 'O próximo é <b>' + esc(px.nome) + '</b>, às ' + hr(F, px.em) + falta + '.' : 'O próximo dado forte é <b>' + esc(px.nome) + '</b>, ' + esc(px.dia) + ', às ' + hr(F, px.em) + '.') + (px.hoje ? ' Quando sair, eu te aviso aqui.' : '') });
      var cen = px.cenarios || CENARIO[px.tipo];
      if (cen) {
        var txt = cen.texto ? esc(cen.texto) : cen.acima + ', ' + efeito(cen.dir, c.ambos ? 'ambos' : lado === 'recebe' ? 'recebe' : lado && lado !== 'acompanha' ? 'paga' : null) + '. ' + cen.abaixo + ', tende a ser o contrário.';
        out.push({ id: 'cen:' + px.id, rot: 'se vier assim', html: txt, acao: { t: 'Ver a agenda', ir: 'vem' } });
      }
    } else if (dia === 'aberto') out.push({ id: 'prox:nada', rot: 'agenda', html: 'Hoje não tem mais dado na agenda. Se sair notícia que mexa comigo, eu te aviso aqui.' });

    // 5. convites para planejar (no máximo dois, pelo lado do leitor e pelo que ele ainda não usou)
    var conv = [];
    if (c.vencimento) conv.push({ id: 'conv:venc', rot: 'para planejar', html: (c.vencimento.viagem ? 'Sua viagem com <b>' : 'Sua conta de <b>') + esc(c.valorTxt(c.vencimento)) + '</b> ' + esc(c.vencimento.quando) + '. Hoje ' + (c.vencimento.viagem ? 'esse valor ' : 'ela ') + c.contaDe(c.vencimento, cot).verbo1 + ' <b>' + c.contaDe(c.vencimento, cot).txt + '</b>.', acao: { t: 'Meus vencimentos', ir: 'vencs' } });
    else if (p && /^(paga|recebe|familia|empresa|investe)$/.test(p.objetivo || p.lado)) conv.push({ id: 'conv:venc', rot: 'para planejar', html: 'Tem data marcada para ' + (lado === 'recebe' ? 'receber' : 'pagar') + '? Anote o vencimento e eu acompanho quanto ele vale até lá.', acao: { t: 'Anotar vencimento', ir: 'anotar' } });
    if (p && /^(viagem|estudo|mudanca)$/.test(p.objetivo)) conv.push({ id: 'conv:conta', rot: 'para planejar', html: 'Quer ver quanto ' + (p.objetivo === 'viagem' ? 'a sua viagem' : p.objetivo === 'estudo' ? 'o intercâmbio' : 'a mudança') + ' custa hoje em reais? Eu faço a conta.', acao: { t: 'Fazer a conta', ir: 'calc' } });
    if (!c.temAlerta && cot) {
      var alvo = lado === 'recebe' ? Math.ceil(cot * 1.01 * 20) / 20 : Math.floor(cot * 0.99 * 20) / 20;
      conv.push({ id: 'conv:alerta', rot: 'para planejar', html: 'Quer que eu te avise se eu ' + (lado === 'recebe' ? 'passar de' : 'cair abaixo de') + ' <b>R$ ' + F.num(alvo, 2) + '</b>?', acao: { t: 'Criar alerta', ir: 'alerta' } });
    }
    if (!c.fezTour) conv.unshift({ id: 'conv:tour', rot: 'primeira vez?', html: 'Quer que eu te mostre o app? Leva meio minuto.', acao: { t: 'Fazer o tour', ir: 'tour' } });
    if (c.leitura) conv.unshift({ id: 'conv:leitura', rot: 'do Diego', html: 'O Diego deixou a leitura do dia, com o que ele vai acompanhar.', acao: { t: 'Ler a leitura', ir: 'leitura' } });
    out = out.concat(conv.filter(function (x) { return !c.jaDisse[x.id]; }).slice(0, 2));

    // 6. fecho: o $pot fica quieto até ter novidade
    // 11/12 (Diego): o fecho olha o próximo dia útil (sexta e véspera de feriado não dizem "amanhã")
    var pu = c.proxUtil || { amanha: true, nome: 'segunda' }, Nome = pu.nome.charAt(0).toUpperCase() + pu.nome.slice(1);
    var fecho = dia === 'aberto' ? 'Quando sair, eu te aviso aqui.'
      : dia === 'fimdesemana' ? 'Fim de semana, mercado fechado. ' + Nome + ' cedo tem página nova.'
      : dia === 'feriado' ? 'Feriado, mercado fechado. ' + Nome + ' cedo tem página nova.'
      : dia === 'antes' && c.noticiasHoje ? 'As notícias de hoje já saíram. Estão em Notícias, é só tocar para ver. Quando o mercado abrir, às 9h, eu volto a falar.'
      : dia === 'antes' && c.depoisDas6 ? 'A página de hoje sai daqui a pouco. Quando o mercado abrir, às 9h, eu volto a falar.'
      : dia === 'antes' ? 'Às 6h tem a página do dia. Quando o mercado abrir, eu volto a falar.'
      : pu.amanha ? 'Amanhã cedo tem página nova. Até lá.'
      : pu.feriado && !pu.fds ? 'Amanhã é feriado e eu descanso. ' + Nome + ' cedo tem página nova.'
      : pu.feriado ? 'Por hoje é isso, e vem aí um fim de semana prolongado. ' + Nome + ' cedo tem página nova.'
      : 'Por hoje é isso. ' + Nome + ' cedo tem página nova. Bom fim de semana.';
    // 14/12 (Diego, print das 8h41): com as notícias do dia já publicadas, a fala não manda esperar as 6h; convida para a Mesa
    // 21/12 (Diego): "por enquanto" não diz nada; o rótulo diz em que pé o dia está
    var rotFim = dia === 'aberto' ? 'sem dado novo' : dia === 'fimdesemana' || dia === 'feriado' ? 'mercado fechado' : dia === 'antes' ? (c.noticiasHoje ? 'notícias do dia' : 'antes das 9h') : 'dia encerrado';
    out.push({ id: 'fim', rot: rotFim, html: fecho, fim: true, acao: dia === 'antes' && c.noticiasHoje ? { t: 'Ver em Notícias', ir: 'mesa' } : undefined });
    return out;
  }

  // 22/12 (print do Diego das 15h25): "EUA: confiança do consumidor. Confiança do consumidor nos EUA caiu para 92,2 pontos" dizia o
  // nome duas vezes. Se a primeira frase já traz todas as palavras do nome, o nome sai; se falta alguma, ele fica
  function repeteNome(titulo, frase) {
    var limpa = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    var pri = ' ' + limpa(String(frase || '').split(/[.!?;…](?:\s|$)/)[0]) + ' ', ps = limpa(titulo).split(' ').filter(function (p) { return p && !/^(a|o|e|as|os|de|da|do|das|dos|em|no|na|nos|nas|ao|para|por|com|um|uma)$/.test(p); });
    return ps.length > 0 && ps.every(function (p) { return pri.indexOf(' ' + p + ' ') >= 0; });
  }
  function nomeEFrase(f) { return f.frase && repeteNome(f.titulo, f.frase) ? esc(frases(f.frase)) : '<b>' + esc(f.titulo) + '</b>' + (f.frase ? '. ' + esc(frases(f.frase)) : '.'); }

  // Interrupção: fato novo que chegou com o leitor no app (ou desde a última visita)
  function falaNova(f, c) {
    if (f.diego) return { id: 'novo:' + f.id, rot: 'saiu agora', novo: true, html: 'O Diego acabou de escrever: <b>' + esc(f.titulo) + '</b>.', acao: { t: 'Ler o texto', ir: 'mexeu' } };
    return { id: 'novo:' + f.id + (f.frase ? ':com-frase' : ''), rot: c.foraDoApp ? 'enquanto você estava fora' : 'saiu agora', novo: true,
      html: (f.frase && repeteNome(f.titulo, f.frase) ? nomeEFrase(f) : (c.foraDoApp ? 'Saiu ' : 'Saiu agora ') + '<b>' + esc(f.titulo) + '</b>' + (f.frase ? '. ' + esc(frases(f.frase)) : ', às ' + hr(c.F, f.em) + '.')) + andou(f, c),
      acao: { t: 'Ver no gráfico', ir: 'grafico:' + f.id } };
  }
  function faltaAlvo(c) {
    var a = c.alvo && c.alvo(); if (!a) return '';
    var fx = (a.valor / a.agora - 1) * 100;
    return ' Com isso, para chegar ao seu aviso de <b>R$ ' + c.F.num(a.valor, 3) + '</b>, agora eu preciso ' + (fx > 0 ? 'subir ' : 'cair ') + '<b>' + c.F.pct(Math.abs(fx)) + '</b>.';
  }

  // Controlador: guarda o que já foi dito, mostra uma fala por vez e para quando o leitor sai da aba
  function criar(op) {
    var trocas = {}, fila = [], ditas = [], timer = null, el = null, pausado = false, esperandoVer = null, vistoT = null;
    var hoje = op.hoje(), guard = lerDisse();
    function lerDisse() { try { var g = JSON.parse(localStorage.getItem('spot-conversa')); return g && g.dia === hoje ? g : { dia: hoje, disse: {}, fatos: null }; } catch (e) { return { dia: hoje, disse: {}, fatos: null }; } }
    function gravar() { try { localStorage.setItem('spot-conversa', JSON.stringify(guard)); } catch (e) {} }
    function tempoDe(f) { var n = f.html.replace(/<[^>]+>/g, '').split(/\s+/).length; return Math.min(16000, Math.max(6500, 2500 + n * 420)); } // 06/12 (Diego): mais tempo para ler
    // 22/12: "R$" e o número ficam na mesma linha (a mesma regra de semQuebra em painel.js)
    function semQuebra(h) { return String(h).replace(/(<[^>]*>)|((?:US|R)\$ [\d.,]*\d)/g, function (m, tag, v) { return tag || '<span class="nq">' + v + '</span>'; }); }
    function html() {
      if (!ditas.length) return '<div class="cv-linha cv-pensa"><span class="cv-rot"><i></i>$pot</span><span class="cv-pontos"><b></b><b></b><b></b></span></div>';
      var a = ditas[ditas.length - 1], b = ditas[ditas.length - 2];
      return (b ? '<p class="cv-ant">' + b.html + '</p>' : '') +
        '<div class="cv-linha' + (a.novo ? ' cv-novo' : '') + '"><span class="cv-rot"><i></i>' + esc(a.rot) + '</span><p class="cv-txt">' + semQuebra(a.html) +
        (a.acao ? ' <button type="button" class="cv-acao" data-cv-ir="' + esc(a.acao.ir) + '">' + esc(a.acao.t) + '</button>' : '') + '</p></div>';
    }
    // 07/12 (Diego): fala nunca sai cortada. Se não cabe na caixa, some a frase anterior; se ainda não cabe,
    // a fala é dividida em duas (por frases) e a segunda parte vem logo em seguida.
    function cabe() { return el.scrollHeight <= el.clientHeight + 1; }
    function ajustar() {
      if (!ditas.length || cabe()) return;
      var ant = el.querySelector('.cv-ant'); if (ant) ant.remove();
      if (cabe()) return;
      var a = ditas[ditas.length - 1], partes = a.html.replace(/\.\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ<])/g, '.\u0001').split('\u0001');
      if (partes.length < 2) { el.classList.add('cv-menor'); return; }
      var txt = el.querySelector('.cv-txt'), n = partes.length - 1;
      for (; n >= 1; n--) { txt.innerHTML = semQuebra(partes.slice(0, n).join(' ')); if (cabe()) break; }
      if (n < 1) n = 1;
      var resto = { id: a.id + ':cont', rot: a.rot, html: partes.slice(n).join(' '), acao: a.acao, novo: false, fim: a.fim };
      a.html = partes.slice(0, n).join(' '); a.acao = null;
      if (a.fim) a.fim = false;
      fila.unshift(resto);
      el.innerHTML = html().replace(/<p class="cv-ant">[\s\S]*?<\/p>/, '');
      if (!cabe()) el.classList.add('cv-menor'); // 16/12: uma frase só ainda maior que a caixa vai em letra menor
    }
    function pintar(anima) {
      if (!el) return;
      el.classList.remove('cv-menor');
      el.classList.toggle('cv-info', ditas.length > 0); // 11/12 (Diego): enquanto informa, a fala fica em alto relevo
      el.innerHTML = html();
      ajustar();
      if (anima) { el.classList.remove('cv-chega'); void el.offsetWidth; el.classList.add('cv-chega'); }
    }
    function proxima() {
      clearTimeout(timer); timer = null;
      if (pausado || esperandoVer || !fila.length) return;
      var f = fila.shift();
      // já dito hoje: convite não repete no dia; o resto só volta depois de 2 horas
      var quando = guard.disse[f.id];
      if (quando && !f.fim && f.id !== 'abre' && (f.id.indexOf('conv:') === 0 || Date.now() - quando < 2 * 3600000)) return proxima();
      // reticências do $pot antes de falar
      if (el) { el.classList.remove('cv-info'); el.innerHTML = (ditas.length ? '<p class="cv-ant">' + ditas[ditas.length - 1].html + '</p>' : '') + '<div class="cv-linha cv-pensa"><span class="cv-rot"><i></i>$pot</span><span class="cv-pontos"><b></b><b></b><b></b></span></div>'; }
      timer = setTimeout(function () {
        if (trocas[f.id]) { f = trocas[f.id]; delete trocas[f.id]; }
        ditas.push(f); if (!f.fim) { guard.disse[f.id] = Date.now(); gravar(); }
        pintar(true); if (op.aoFalar) op.aoFalar(f);
        if (f.novo) { esperandoVer = f; observarVisto(); return; }
        if (!f.fim) timer = setTimeout(proxima, tempoDe(f));
      }, ditas.length ? 900 : 500);
    }
    // a fala de fato novo fica parada até o leitor ver: 4 s na tela, com a aba Agora aberta, ou um toque
    function observarVisto() {
      clearTimeout(vistoT);
      vistoT = setTimeout(function () {
        if (!esperandoVer) return;
        if (pausado || !el || !visivel()) return observarVisto();
        vistoFato();
      }, 4000);
    }
    function visivel() { var r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 90 && document.visibilityState !== 'hidden'; }
    function vistoFato() {
      if (!esperandoVer) return;
      var ultimoNovo = esperandoVer; esperandoVer = null;
      // depois do fato, refaz a conversa: o próximo dado e os cenários mudaram
      var resto = fila.filter(function (f) { return /:cont$/.test(f.id); }); // segunda parte do fato, se ele foi dividido
      fila = op.roteiro(guard.disse).filter(function (f) { return f.id !== 'abre' && f.id !== 'resumo' && f.id.indexOf('ult:') !== 0; });
      fila.unshift({ id: 'volta', rot: 'voltando', html: 'Pronto, anotei no gráfico. Voltando ao que eu estava te contando.', fim: false });
      // 06/12 (Diego): o quanto falta para o aviso vira uma fala própria, para caber inteira
      var fa = faltaAlvo({ F: op.F, alvo: op.alvo });
      if (fa) fila.unshift({ id: 'alvo-pos:' + ultimoNovo.id, rot: 'seu aviso', html: fa.trim(), acao: { t: 'Ver no gráfico', ir: 'grafico:' } });
      fila = resto.concat(fila);
      timer = setTimeout(proxima, resto.length ? 300 : 2600);
    }
    function idsFatos(fs) { return fs.map(function (f) { return f.id; }); }
    // vale contar: dado da agenda com resultado, notícia forte da linha do tempo ou texto do Diego
    function conta(f) { return f.frase || !f.agenda; }
    return {
      montar: function (alvo) { el = alvo; pintar(false); if (!timer && !esperandoVer && fila.length && !pausado) proxima(); },
      comecar: function (fatos) {
        fila = op.roteiro(guard.disse);
        // fatos que saíram desde a última visita de hoje: o $pot conta primeiro
        var novos = guard.fatos ? fatos.filter(function (f) { return (guard.fatos.indexOf(f.id) < 0 || (f.frase && (guard.semFrase || []).indexOf(f.id) >= 0)) && conta(f); }) : [];
        guard.fatos = idsFatos(fatos); guard.semFrase = fatos.filter(function (f) { return !f.frase; }).map(function (f) { return f.id; }); gravar();
        if (novos.length) { var n = falaNova(novos[novos.length - 1], { F: op.F, movimento: op.movimento, alvo: op.alvo, foraDoApp: true }); n.novo = false; fila.splice(1, 0, n); }
        proxima();
      },
      // chamado a cada atualização dos dados: se apareceu fato novo, interrompe
      checar: function (fatos) {
        var conhecidos = guard.fatos || [], novos = fatos.filter(function (f) { return conhecidos.indexOf(f.id) < 0 && conta(f); });
        // fato que já existia mas ganhou resultado agora também conta
        fatos.forEach(function (f) { if (f.frase && guard.semFrase && guard.semFrase.indexOf(f.id) >= 0 && novos.indexOf(f) < 0) novos.push(f); });
        guard.fatos = idsFatos(fatos); guard.semFrase = fatos.filter(function (f) { return !f.frase; }).map(function (f) { return f.id; }); gravar();
        if (!novos.length) return false;
        clearTimeout(timer); timer = null; fila = [];
        var f = falaNova(novos[novos.length - 1], { F: op.F, movimento: op.movimento, alvo: op.alvo });
        fila.push(f); proxima();
        return novos[novos.length - 1];
      },
      // o leitor tocou num ponto do gráfico: o $pot fala daquele ponto e depois segue
      // 09/12 (Diego): passando o dedo (ou tocando) num ponto do gráfico, a notícia aparece na hora no texto de cima
      agora: function (f, rot) {
        if (!f) return;
        clearTimeout(timer); timer = null; var c = fila.filter(function (x) { return /^ponto:/.test(x.id); }); fila = fila.filter(function (x) { return c.indexOf(x) < 0; });
        var fala = { id: 'ponto:' + f.id + ':' + Date.now(), rot: rot || 'às ' + hr(op.F, f.em), html: nomeEFrase(f) };
        if (ditas.length && /^ponto:/.test(ditas[ditas.length - 1].id)) ditas[ditas.length - 1] = fala; else ditas.push(fala);
        pintar(false); if (!pausado && !esperandoVer) timer = setTimeout(proxima, tempoDe(fala) + 4000);
      },
      sobre: function (f) {
        if (!f) return;
        clearTimeout(timer); timer = null;
        fila.unshift({ id: 'ponto:' + f.id + ':' + Date.now(), rot: 'às ' + hr(op.F, f.em), html: nomeEFrase(f) });
        proxima();
      },
      visto: vistoFato,
      terminou: function () { return !fila.length && !timer && !esperandoVer; },
      dica: function (f) { if (fila.length || timer || esperandoVer) return; fila.push(f); proxima(); },
      pausar: function (sim) { pausado = sim; if (sim) { clearTimeout(timer); timer = null; } else if (esperandoVer) observarVisto(); else if (!timer) proxima(); },
      historico: function () { return ditas.slice(); },
      // 09/12: a pessoa mudou o valor; a fala que já está na tela passa a usar o valor novo
      trocar: function (f) { if (!f) return; trocas[f.id] = f; var mudou = false; ditas.forEach(function (d, i) { if (d.id === f.id) { ditas[i] = f; mudou = true; } }); fila.forEach(function (d, i) { if (d.id === f.id) fila[i] = f; }); fila = fila.filter(function (d) { return d.id !== f.id + ':cont'; }); if (mudou) pintar(false); }
    };
  }
  raiz.SpotConversa = { roteiro: roteiro, criar: criar, repeteNome: repeteNome, CENARIO: CENARIO };
})(typeof window !== 'undefined' ? window : globalThis);
