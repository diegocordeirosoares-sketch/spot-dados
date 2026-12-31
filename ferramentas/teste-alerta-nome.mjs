// 31/12/2026 (Diego): o alerta de preço chama a pessoa pelo primeiro nome, mas o servidor nunca sabe o nome: manda a frase sem nome e
// o molde com {nome}, e o celular escreve. Os avisos que vão para todos não levam molde. Rodar: node ferramentas/teste-alerta-nome.mjs
import { tratar, enviar, textoAlerta } from '../worker/src/index.js'; import fs from 'node:fs';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const T = (v, d) => { const t = textoAlerta({ v, d }); return [t.corpo, t.corpoNome.replace('{nome}', 'Diego')]; }, igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': ' + a.join(' | '));
igual(T(5.6, 'acima'), ['Chegou aos R$ 5,60 que você marcou. Toque para ver o que mexeu no dia.', 'Diego, o dólar chegou aos R$ 5,60 que você marcou. Toque para ver o que mexeu no dia.'], 'subiu até o preço');
igual(T(5.4, 'abaixo'), ['Desceu aos R$ 5,40 do seu alerta. Toque para ver como está o dia.', 'Desceu aos R$ 5,40 do seu alerta, Diego. Toque para ver como está o dia.'], 'caiu até o preço');
ok(/R\$ 5,605 /.test(textoAlerta({ v: 5.605, d: 'acima' }).corpo) && /R\$ 6,00 /.test(textoAlerta({ v: 6, d: 'acima' }).corpo), 'três casas só quando a pessoa marcou três');
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const p8 = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
const guardado = [], KV = { get: async () => null, put: async (k, v, o) => { guardado.push(JSON.stringify([k, v, o])); }, delete: async () => {}, getWithMetadata: async () => ({ value: null, metadata: null }) };
const env = { INSCRICOES: KV, APNS_KEY_P8: p8, APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APP_URL: 'https://app.mesadecambio.com.br/app/' }, sub = { apns: 'c3'.repeat(32), amb: 's' };
let q; const fake = async (u, o) => { q = JSON.parse(o.body); return new Response('', { status: 200 }); };
await enviar(env, sub, { titulo: 'Dólar a R$ 5,604', ...textoAlerta({ v: 5.6, d: 'acima' }), tag: 'alerta' }, fake);
ok(q.aps['mutable-content'] === 1 && q.corpoNome.includes('{nome}') && !/\{nome\}/.test(q.aps.alert.body), 'o iPhone pode escrever o nome, e o texto de reserva não mostra o molde');
await enviar(env, sub, { titulo: 'Mesa de Câmbio • $pot avisa', corpo: 'Fechamento do câmbio' }, fake); ok(!('mutable-content' in q.aps) && !('corpoNome' in q), 'aviso para todos não leva molde de nome');
const r = await tratar(new Request('https://x/inscrever', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br' }, body: JSON.stringify({ sub, alertas: [{ valor: 5.6, dir: 'acima' }], nome: 'Diego' }) }), env);
ok(r.status === 200 && guardado.length && !guardado.join().includes('Diego'), 'mesmo que alguém mande um nome, o servidor não guarda');
// o iPhone: a extensão, o app e a assinatura usam o mesmo grupo e a mesma chave do aviso
const L = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), G = 'br.com.mesadecambio.spot.eu', sw = L('ios/SpotAviso/Servico.swift');
ok(['ios/SpotAviso/SpotAviso.entitlements', 'ios/Spot/Spot.entitlements', 'ios/Spot/Spot-Loja.entitlements'].every((f) => L(f).includes(G)) && L('ios/project.yml').split(G).length === 3, 'app e extensão no mesmo grupo');
ok(sw.includes('userInfo["corpoNome"]') && sw.includes('"{nome}"') && /spot\.aviso/.test(L('ferramentas/assinar_ios.py')) && L('.github/workflows/ios.yml').includes('SPOT_PERFIL_AVISO'), 'a extensão lê o molde e entra na assinatura');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
