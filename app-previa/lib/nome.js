// Nome de pessoa ou apelido (21/12, pedido do Diego): só letras, sem símbolo, sem número e sem palavrão, sem barrar nome de
// verdade que parece estranho. Usado no convite (ao digitar e ao abrir o link) e no Perfil do app de teste.
// app-previa/lib/nome.js é cópia igual; ferramentas/teste-convite.js confere.
// O palavrão é comparado com a PALAVRA INTEIRA, nunca com um pedaço: Cunha, Puti, Picanço e Phuc passam.
(function (raiz) {
  'use strict';
  var RECADO = 'Use o seu nome ou apelido, só com letras.';
  var lista = function (t) { var o = {}; t.split(/\s+/).forEach(function (w) { if (w) o[w] = 1; }); return o; };
  // nunca passam, sozinhas ou junto de outro nome
  var NAO = lista('cu cus cuzao cuzoes cuzinho cuzuda cusao buceta bucetas bucetinha bucetuda boceta bocetas puta putas puto putos putinha putinho putona putao putaria puteiro ' +
    'caralho caralhos karalho caraio porra merda merdas merdinha bosta bostas foda fodas fodase foder fodeu fodido fodida fuder fudeu fudido fudida ' +
    'piroca pirocas pirocudo pirocuda xoxota xereca bucetao punheta punheteiro siririca boquete boqueteira tesao tesudo tesuda bundao bunduda penis vagina ' +
    'viado viadinho veado boiola baitola bicha bichona sapatao traveco arrombado arrombada desgracado desgracada otario otaria babaca idiota imbecil retardado retardada ' +
    'escroto escrota canalha vagabundo vagabunda prostituta cadela cagao cagada cagar estuprador estupro pedofilo porno pornografia sexo transar ladrao golpista ' +
    'fdp pqp vsf vtnc vtmnc tnc tmnc pnc krl crl ' +
    'fuck fucker fucking motherfucker shit bitch asshole cunt whore slut nigger nigga faggot pussy mierda pendejo pendeja cabron joder culo maricon');
  // também são nome ou sobrenome em algum lugar: só não passam quando são o nome inteiro (Ana Pica passa)
  var SOZINHAS = lista('pica corno corna cacete piranha vadia burro burra bunda anus besta chupa lixo xota safado safada trouxa cretino cretina rapariga cachorra porras');
  // nomes reais que só ficam iguais a um palavrão quando perdem o acento
  var REAIS = lista('porrás cù cư cừ cử cữ cự fück');
  function semAcento(t) { return t.normalize('NFD').replace(/\p{M}/gu, ''); }
  function junto(w) { return w.replace(/(.)\1+/gu, '$1'); }
  var JUNTAS = {}; Object.keys(NAO).forEach(function (w) { JUNTAS[junto(w)] = 1; });
  function feia(w) {
    if (NAO[w]) return true;
    // letra esticada: "puuuta", "caralhooo" (três ou mais iguais) e vogal dobrada em palavra de 4 letras ou mais: "putaa"
    if (/(.)\1\1/u.test(w) && JUNTAS[junto(w)]) return true;
    var v = w.replace(/([aeiou])\1+/g, '$1'); return v !== w && v.length >= 4 && !!NAO[v];
  }
  function palavrao(n) {
    var ps = n.toLowerCase().split(/[ '-]+/).filter(Boolean), sem = ps.map(function (p) { return REAIS[p] ? '' : semAcento(p); });
    if (sem.some(feia)) return true;
    var tudo = sem.join(''); if (SOZINHAS[tudo]) return true;
    // letras ou pedaços separados: "p u t a", "bu ceta", "c-u"
    if (sem.length > 1 && (tudo.length >= 4 || sem.every(function (p) { return p.length === 1; })) && feia(tudo)) return true;
    var sol = '', achou = false; sem.concat('').forEach(function (p) { if (p.length === 1) { sol += p; return; } if (sol.length >= 3 && feia(sol)) achou = true; sol = ''; });
    return achou;
  }
  // devolve { nome, motivo }: motivo '' (serve), 'vazio' ou 'nao' (tem símbolo, número ou palavrão)
  function ver(t, max) {
    var n = String(t == null ? '' : t).slice(0, 200); try { n = n.normalize('NFKC'); } catch (e) {}
    n = n.replace(/[’‘´`ʼ]/g, "'").replace(/[‐‑]/g, '-').replace(/\s+/g, ' ').trim();
    if (!n) return { nome: '', motivo: 'vazio' };
    // letras de qualquer alfabeto; apóstrofo e hífen só entre letras (D'Ávila, Ana-Clara); no máximo dois acentos soltos por letra
    var ok = /^\p{L}\p{M}{0,2}(?:['-]?\p{L}\p{M}{0,2}| \p{L}\p{M}{0,2})*$/u.test(n);
    // alfabetos misturados na mesma palavra: letra russa ou grega disfarçada de latina
    if (ok) ok = !n.split(/[ '-]/).some(function (p) { return /\p{Script=Latin}/u.test(p) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(p); });
    if (!ok || palavrao(n)) return { nome: '', motivo: 'nao' };
    if (max) n = Array.from(n).slice(0, max).join('').replace(/[' -]+$/, '');
    return palavrao(n) ? { nome: '', motivo: 'nao' } : { nome: n, motivo: '' };
  }
  raiz.SpotNome = { ver: ver, RECADO: RECADO };
})(typeof window !== 'undefined' ? window : globalThis);
