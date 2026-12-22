// 21/12/2026 noite (Diego): "o Por que mexeu deveria falar mais coisas no dia"; e, depois da 1ª versão: "quem lê não pode achar
// que é um robô" e "algumas vezes o texto ficou enorme". A regra que montava "chegou a subir X% às Yh, devolveu parte..." saiu:
// virava o mesmo molde o dia inteiro. Agora há dois caminhos, nesta ordem:
//   publicada(): a frase curta que a rotina escreve em cada momento do dia (hoje.json, campo frases). O app só mostra, e só
//   enquanto ela combina com a taxa.
//   reserva(): sem frase publicada, uma frase escrita à mão para a situação do dia, sem número, hora nem motivo. Só troca quando
//   a situação muda de verdade, e dias seguidos usam frases diferentes.
// Motivo nunca é deduzido: só sai de texto publicado. Não prevê preço. Não lê a tela, para o teste rodar sem navegador.
(function (raiz) {
  'use strict';
  var LADO = 0.30, FORTE = 0.70, MAX = 70; // LADO e FORTE são as faixas do $pot; MAX letras = 2 linhas no iPhone SE
  function limpar(s) { return String(s || '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim(); }
  function frase(s) { s = limpar(s); if (!s) return ''; s = s.charAt(0).toUpperCase() + s.slice(1); return /[.!?]$/.test(s) ? s : s + '.'; }
  function primeira(s) { var m = /^(.*?[.!?])\s+(?=[A-ZÀ-Ý0-9])/.exec(limpar(s)); return frase(m ? m[1] : s); }
  function emTexto(t) { return t.publicadoEm || t.criadoEm || t.em || null; }

  // A = alta, B = baixa. Em cada situação, a posição na lista muda com o dia; na mesma posição as construções são diferentes.
  var BANCO = {
    abreA: ['O dólar acordou mais caro.', 'Começo de dia em alta.', 'A abertura veio pressionada.', 'Já abriu acima do último fechamento.', 'Largada em alta por aqui.'],
    abreB: ['O dólar acordou mais barato.', 'Começo de dia com alívio no dólar.', 'A abertura veio em queda.', 'Já abriu abaixo do último fechamento.', 'O real largou na frente.'],
    abreP: ['Abertura sem novidade no preço.', 'O dólar começou o dia onde parou.', 'Largada morna no câmbio.', 'Nada de susto na abertura.', 'Começo de dia quieto.'],
    firmeA: ['Dia de dólar mais caro, sem alívio até agora.', 'Quem precisa comprar dólar está pagando mais.', 'O dólar tomou fôlego e não largou.', 'Hoje o dólar está do lado forte.', 'O real está do lado fraco hoje.'],
    firmeB: ['Dia mais leve para quem tem conta em dólar.', 'O real está levando a melhor.', 'Queda firme, sem reação até agora.', 'Quem recebe em dólar está sentindo.', 'O dólar perdeu terreno e ficou por lá.'],
    perdeA: ['A alta já foi maior.', 'Parte da subida ficou pelo caminho.', 'Continua mais caro, com menos força.', 'Subiu bem, depois deu uma respirada.', 'Ainda em alta, só que com menos gás.'],
    perdeB: ['A queda já foi maior.', 'Parte do alívio ficou pelo caminho.', 'Continua mais barato, mas reagiu um pouco.', 'Caiu bem, depois recuperou um pedaço.', 'Ainda em baixa, só que com menos gás.'],
    devolveuA: ['Subiu mais cedo e devolveu quase tudo.', 'A alta não se sustentou.', 'Voltou para perto do último fechamento.', 'Tentou subir e não foi longe.', 'A alta perdeu o fôlego.'],
    devolveuB: ['Caiu mais cedo e recuperou quase tudo.', 'A queda não se sustentou.', 'Está de volta ao zero a zero.', 'Tentou cair e não foi longe.', 'O alívio durou pouco.'],
    puxouA: ['Depois de um começo parado, veio a alta.', 'Saiu do lugar e foi para cima.', 'A calmaria deu lugar a uma alta.', 'Demorou, mas o dólar subiu.', 'O dia ganhou movimento, com alta.'],
    puxouB: ['Depois de um começo parado, veio a queda.', 'Saiu do lugar e foi para baixo.', 'A calmaria deu lugar a uma queda.', 'Demorou, mas o dólar cedeu.', 'O dia ganhou movimento, com queda.'],
    voltaA: ['Tomou fôlego de novo.', 'A trégua durou pouco.', 'Voltou a subir depois de uma pausa.', 'Retomou a alta.', 'Mais uma puxada para cima.'],
    voltaB: ['Perdeu força de novo.', 'A reação durou pouco.', 'Voltou a cair depois de uma pausa.', 'Retomou a queda.', 'Mais um passo para baixo.'],
    vaivem: ['O dólar ainda não escolheu um lado.', 'Dia de vaivém no câmbio.', 'Muito movimento para pouco resultado.', 'Ora sobe, ora desce.', 'Sobe um pouco, desce um pouco, e segue assim.'],
    forteA: ['Agora a alta é das fortes.', 'O dólar está bem mais caro.', 'Ficou pesado para quem compra.', 'Subida forte neste momento.', 'O real perdeu bastante terreno.'],
    forteB: ['Agora a queda é das fortes.', 'O dólar está bem mais barato.', 'Ficou bom para quem compra.', 'Queda forte neste momento.', 'O real ganhou bastante terreno.'],
    parado: ['Vai e volta, sem sair muito do lugar.', 'Pregão morno até agora.', 'O mercado está sem pressa hoje.', 'Pouca coisa mudou no preço.', 'Dia sem grande movimento.'],
    fimForteA: ['Foi um dia pesado para quem compra dólar.', 'O dólar fechou bem mais caro.', 'Subiu com força hoje.', 'Quem recebe em dólar terminou o dia melhor.', 'O real sentiu bastante desta vez.'],
    fimForteB: ['Foi um dia de alívio para quem compra dólar.', 'O dólar fechou bem mais barato.', 'Caiu com força hoje.', 'Quem paga em dólar terminou o dia melhor.', 'O real ganhou o dia com folga.'],
    fimA: ['O dólar terminou o dia mais caro.', 'Hoje deu alta.', 'Fim de pregão em alta.', 'O real perdeu um pouco de terreno.', 'Subiu, sem exagero.'],
    fimB: ['O dólar terminou o dia mais barato.', 'Hoje deu queda.', 'Fim de pregão em queda.', 'O real ganhou um pouco de terreno.', 'Caiu, sem exagero.'],
    fimDevA: ['No fim, sobrou pouco da alta.', 'O sobe e desce acabou quase no zero a zero.', 'Teve alta no meio do pregão, mas ela se desfez.', 'A subida ficou pelo caminho.', 'Chegou a subir, só que não segurou.'],
    fimDevB: ['No fim, sobrou pouco da queda.', 'O sobe e desce acabou quase no zero a zero.', 'Teve queda no meio do pregão, mas ela se desfez.', 'O alívio ficou pelo caminho.', 'Chegou a cair, só que não segurou.'],
    fimP: ['Dia parado do começo ao fim.', 'Fechou quase onde estava.', 'Pregão sem emoção.', 'Pouco movimento no dólar hoje.', 'O câmbio quase não saiu do lugar.']
  };
  // a situação numa hora x (em %), com o maior e o menor do dia até ali
  function lerSituacao(x, U, D) {
    if (Math.abs(x) >= LADO) { var a = x > 0, e = a ? U : D, volta = e - Math.abs(x); return (volta <= Math.max(0.25, e * 0.35) ? 'firme' : 'perde') + (a ? 'A' : 'B'); }
    if (U < LADO && D < LADO) return 'parado';
    if (x >= 0.15 && U >= D) return 'perdeA'; if (x <= -0.15 && D > U) return 'perdeB';
    return U >= D ? 'devolveuA' : 'devolveuB';
  }
  // de onde o dia vem importa: "não largou" só vale se nunca largou, e "voltou a subir" só depois de uma pausa. O dia anda para a
  // frente (abertura, firme, perdeu, devolveu, voltou, vaivém), então a frase não fica indo e vindo
  function seguinte(c, s, x) {
    var l = c.slice(-1), k = /[AB]$/.test(c) ? c.slice(0, -1) : c, n = /[AB]$/.test(s) ? s.slice(0, -1) : s, L = s.slice(-1);
    if (k === 'vaivem' || k === 'forte') return Math.abs(x) >= FORTE ? 'forte' + (x > 0 ? 'A' : 'B') : k === 'forte' && Math.abs(x) >= 0.5 && (x > 0) === (l === 'A') ? c : 'vaivem';
    if (k === 'abre' || c === 'abreP') return s;
    if (k === 'parado') return n === 'parado' || n === 'devolveu' ? c : 'puxou' + L;
    if (n !== 'parado' && L !== l) return 'vaivem';
    if (k === 'firme' || k === 'puxou') return n === 'firme' || n === 'parado' ? c : s;
    if (k === 'perde' || k === 'devolveu') return n === 'firme' ? 'volta' + l : k === 'devolveu' || n === 'parado' ? c : s;
    return n === 'firme' ? c : 'vaivem'; // volta
  }
  // o que não pode ficar na tela nem um minuto: a frase dizendo o contrário da taxa
  function desmente(s, x) {
    if (s === 'abreP') return Math.abs(x) >= LADO; if (s === 'vaivem') return Math.abs(x) >= FORTE;
    if (/^(parado|devolveu)/.test(s)) return Math.abs(x) >= 0.45;
    var y = /A$/.test(s) ? x : -x; return y < (/^forte/.test(s) ? 0.5 : /^abre/.test(s) ? 0.05 : 0.1);
  }
  function fim(x, U, D) {
    var a = Math.abs(x), l = x > 0 ? 'A' : 'B';
    if (a > FORTE) return 'fimForte' + l; if (a >= LADO) return 'fim' + l;
    return U < LADO && D < LADO ? 'fimP' : U >= D ? 'fimDevA' : 'fimDevB';
  }
  // repassa o dia do começo, de meia em meia hora: quem abre às 15h vê a mesma frase de quem ficou com o app aberto
  // o = { pontos: [{ em, valor }], valor, base, variacao, dia: 'AAAA-MM-DD', fechou }
  function situacoes(o) {
    var v = o.variacao, base = o.base, ps = (o.pontos || []).filter(function (p) { return p && p.valor > 1; });
    if (v == null || isNaN(v) || !base || ps.length < 2) return [];
    // mesma base do % da tela; se as contas não batem, melhor calar do que contradizer o número
    if (o.valor && Math.abs((o.valor / base - 1) * 100 - v) > 0.1) return [];
    var pc = function (p) { return (p.valor / base - 1) * 100; }, t0 = new Date(ps[0].em).getTime(), ab = pc(ps[0]), U = 0, D = 0, marca = 2, quer = null;
    var out = [ab >= 0.15 ? 'abreA' : ab <= -0.15 ? 'abreB' : 'abreP'], atual = function () { return out[out.length - 1]; }, troca = function (s) { if (s !== atual()) out.push(s); quer = null; };
    ps.forEach(function (p) {
      var x = pc(p), m = (new Date(p.em).getTime() - t0) / 60000; U = Math.max(U, x); D = Math.max(D, -x);
      var s = seguinte(atual(), lerSituacao(x, U, D), x);
      if (desmente(atual(), x)) return troca(s);
      if (m < marca * 30) return; while (m >= marca * 30) marca++;
      // troca só se a situação nova aparece em duas meias horas seguidas; a frase da abertura vale por 1 hora
      if (s === atual()) quer = null; else if (quer === s || /^abre/.test(atual())) troca(s); else quer = s;
    });
    if (o.fechou) out.push(fim(v, U, D)); else if (desmente(atual(), v)) troca(seguinte(atual(), lerSituacao(v, U, D), v));
    return out;
  }
  function reserva(o) {
    var s = situacoes(o); if (!s.length) return null;
    var ult = s[s.length - 1], vezes = s.filter(function (x) { return x === ult; }).length - 1, n = Math.round(Date.parse(o.dia + 'T12:00:00Z') / 864e5);
    return BANCO[ult][(n + vezes * 2) % 5];
  }

  // a frase da rotina: a mais nova do dia, curta, com até 4 horas (a do fechamento vale até o dia virar), e só enquanto o dólar
  // não andou mais de 0,30% desde que ela saiu
  function publicada(o) {
    var l = (o.frases || []).filter(function (f) { return f && f.texto && f.em && new Date(f.em) <= o.agora; }).sort(function (a, b) { return new Date(a.em) - new Date(b.em); }), f = l.pop(); if (!f) return null;
    var tx = frase(f.texto), depois = f.fechamento === true; if (tx.length > MAX) return null;
    var diz = /d[óo]lar[^,;.]*\bmais (caro|barato)/i.exec(tx), v = o.variacao || 0;
    if (!o.antes && diz && (diz[1].toLowerCase() === 'caro' ? v <= -0.05 : v >= 0.05)) return null;
    if (depois) return o.fechou ? tx : null;
    if (o.agora - new Date(f.em) > 4 * 3600000) return null;
    if (o.antes) return tx;
    var de = o.valorEm && o.valorEm(f.em); return de && o.valor && Math.abs(o.valor / de - 1) * 100 <= LADO ? tx : null;
  }
  // o "Em uma frase" do Fechamento, quando é curto
  function fechamento(o) {
    var t = (o.textos || []).filter(function (x) { return x.tipo === 'fechamento'; }).pop(), m = t && /em uma frase\s*:\s*[*_]*\s*([^\n]+)/i.exec(t.texto || ''); if (!m) return null;
    var tx = frase(m[1]), diz = /fech\w+[^.;]*\b(alta|queda|baixa)\b/i.exec(tx); if (tx.length > MAX) return null;
    return diz && Math.abs(o.variacao || 0) > 0.05 && (diz[1].toLowerCase() === 'alta') !== (o.variacao > 0) ? null : tx;
  }
  // um motivo só, do último "Por que o dólar...": pula o que diz que não há motivo; o resto do texto está nos Stories
  function motivo(ms) {
    var vazio = /n[ãa]o explica|sem (fato|not[íi]cia)|movimento [ée] local/i, m = (ms || []).filter(function (x) { return !vazio.test(x.txt.split(';')[0]); })[0];
    return m ? { rot: m.rot, txt: frase(m.txt.split(';')[0]) } : null;
  }
  // sem "Por que", a Leitura do último dado, se é curta e saiu há menos de 2 horas
  function leitura(o) {
    var t = (o.textos || []).filter(function (x) { return x.tipo === 'dado'; }).sort(function (a, b) { return new Date(emTexto(a)) - new Date(emTexto(b)); }).pop();
    var m = t && o.agora - new Date(emTexto(t)) < 2 * 3600000 && /^\s*[*_]*leitura\s*:?[*_]*\s*:?\s*(.+)$/im.exec(t.texto || ''), tx = m ? primeira(m[1]) : '';
    if (!tx || tx.length > 95) return null;
    return { rot: limpar(t.titulo).replace(/^resultado\s*[·:-]\s*/i, '').replace(/\s*[·-]\s*resultado.*$/i, '').replace(/\s*-\s*\d{2}\/\d{2}.*$/, '').trim(), txt: tx };
  }
  raiz.SpotFraseDia = { publicada: publicada, reserva: reserva, situacoes: situacoes, fechamento: fechamento, motivo: motivo, leitura: leitura, BANCO: BANCO, MAX: MAX };
})(typeof window !== 'undefined' ? window : globalThis);
