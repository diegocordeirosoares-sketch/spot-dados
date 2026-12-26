// Apple Watch (25/12): confere no código o que o simulador não acusa. As contas têm teste próprio (ios/TesteRelogio, relogio.yml).
import fs from 'fs';
const L = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const yml = L('ios/project.yml'), telas = L('ios/Relogio/Telas.swift'), wf = L('.github/workflows/ios.yml'), assina = L('ferramentas/assinar_ios.py');
const alvo = (n) => { const i = yml.indexOf('\n  ' + n + ':'); return yml.slice(i, yml.indexOf('\n  Spot', i + 5) > 0 ? yml.indexOf('\n  Spot', i + 5) : yml.indexOf('\nschemes:')); };
ok(/- target: SpotRelogio\n\s+embed: true/.test(alvo('Spot')), 'o relógio vai dentro do app do iPhone');
ok(/- target: SpotRelogioWidget\n\s+embed: true/.test(alvo('SpotRelogio')), 'o mostrador vai dentro do app do relógio');
for (const [n, id] of [['SpotRelogio', 'br.com.mesadecambio.spot.watchkitapp'], ['SpotRelogioWidget', 'br.com.mesadecambio.spot.watchkitapp.widget']]) {
  const a = alvo(n);
  ok(a.includes('PRODUCT_BUNDLE_IDENTIFIER: ' + id + '\n') && assina.includes("'" + id + "'"), n + ': o mesmo nome no projeto e na assinatura');
  ok(a.includes('TARGETED_DEVICE_FAMILY: "4"') && a.includes('$(MARKETING_VERSION)') && a.includes('$(CURRENT_PROJECT_VERSION)'), n + ': família do relógio e a versão do iPhone');
  for (const f of ['Regular', 'Medium', 'SemiBold']) ok(a.includes('SpotManrope-' + f + '.ttf') && fs.existsSync(new URL('../ios/Relogio/Fontes/SpotManrope-' + f + '.ttf', import.meta.url)), n + ': letra ' + f);
}
ok(/SPOT_PERFIL_RELOGIO=/.test(wf) && /O app saiu sem o relógio"; exit 1/.test(wf), 'o envio assina o relógio e para se ele faltar');
// Diego 25/12: "o spot deve aparecer pequeno em outras telas para o usuário lembrar de onde vem aquele app"
const moldura = telas.slice(telas.indexOf('struct Moldura<'), telas.indexOf('struct TelaDolar'));
ok(/SpotPequeno\(/.test(moldura), 'o $pot está no alto de toda tela');
for (const t of ['TelaDolar', 'TelaValor', 'TelaMotivo', 'TelaMesa']) { const i = telas.indexOf('struct ' + t + ':'), c = telas.slice(i, telas.indexOf('\n}\n', i)); ok(/Moldura\(titulo:/.test(c) || /SpotPequeno\(/.test(c), t + ': tem o $pot'); }
ok(/SpotPequeno\(/.test(L('ios/Relogio/AvisoDePreco.swift')), 'o aviso de preço tem o $pot');
// Diego 26/12: "não entendi o mascote aparecer duas vezes e a taxa que já aparece em cima aparecer no rodapé também"
const mostr = L('ios/RelogioWidget/RelogioWidget.swift'), avisoM = mostr.slice(mostr.indexOf('struct VistaAvisoMarcado'), mostr.indexOf('struct DolarNoMostrador'));
ok((mostr.match(/: Widget \{/g) || []).length === 2 && !/dia/.test(avisoM), 'mostrador: só a peça do dólar traz a taxa; a do aviso não repete');
const grande = L('ios/Relogio/Ensaio.swift').split('k == "grande"')[1].split('} else {')[0];
ok(/MostradorRetangular/.test(grande) && !/MostradorDolar|SpotPequeno/.test(grande), 'mostrador com a peça grande: um $pot e uma taxa só');
const cat = 'spot-preco';
ok([L('worker/src/index.js'), L('ios/Relogio/RelogioApp.swift'), L('ios/Spot/LigacaoRelogio.swift')].every((x) => x.includes(cat)), 'servidor, iPhone e relógio usam a mesma categoria do aviso');
ok([L('ios/Relogio/RelogioApp.swift'), L('ios/Spot/SpotApp.swift'), L('ios/Spot/LigacaoRelogio.swift')].every((x) => x.includes('"spot-mesa"')), 'o botão "Falar com a Mesa" é o mesmo no iPhone e no relógio');
const textos = ['ios/Relogio/Telas.swift', 'ios/Relogio/AvisoDePreco.swift', 'ios/RelogioWidget/RelogioWidget.swift', 'ios/RelogioComum/PecasRelogio.swift', 'ios/RelogioComum/DadosRelogio.swift', 'ios/Spot/LigacaoRelogio.swift'].map(L).join('\n').match(/"[^"\n]*"/g).join('\n');
ok(!/fech(e|ar) o câmbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d|tarifa|AwesomeAPI|US\$|análise/i.test(textos), 'tom: sem "feche o câmbio", produto, prazo, tarifa, fonte ou US$');
ok(/#if DEBUG[\s\S]*#endif\s*$/.test(L('ios/Relogio/Ensaio.swift')), 'o dia de exemplo não entra na versão da loja');
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
