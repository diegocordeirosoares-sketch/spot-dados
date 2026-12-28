// 26/12/2026: o Plano mostra as decisões de juros até a data da pessoa. As datas dele têm de ser as do calendário que o robô
// mantém (ferramentas/juros-calendario.json). Se o robô trouxer um ano novo, este teste avisa que falta atualizar a tela.
import fs from 'fs';
const cal = JSON.parse(fs.readFileSync(new URL('./juros-calendario.json', import.meta.url))), js = fs.readFileSync(new URL('../app-previa/lib/agora-nova.js', import.meta.url), 'utf8');
let falhas = 0;
for (const [nome, chave] of [['FED', 'fomc'], ['COPOM', 'copom'], ['BCE', 'bce']]) {
  const m = new RegExp(nome + '=\\[([^\\]]*)\\]').exec(js), tela = m ? m[1].replace(/'/g, '').split(',') : [], certo = cal[chave].filter(d => d >= '2027-01-01'), igual = JSON.stringify(tela) === JSON.stringify(certo);
  console.log((igual ? 'ok    ' : 'FALHA ') + nome + ': ' + (igual ? certo.length + ' datas iguais ao calendário' : 'tela ' + tela + ' | calendário ' + certo)); if (!igual) falhas++;
}
process.exit(falhas ? 1 : 0);
