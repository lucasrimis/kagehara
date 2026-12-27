// Naturezas do Kagehara: cada uma vence a próxima da roda e perde para a anterior.
export const NATUREZAS = {
  fogo: { nome: 'Fogo', kanji: '炎', cor: '#e8641e', vence: 'vento', porque: 'O fogo consome o vento.' },
  vento: { nome: 'Vento', kanji: '風', cor: '#1fa877', vence: 'pedra', porque: 'O vento desgasta a pedra.' },
  pedra: { nome: 'Pedra', kanji: '岩', cor: '#8a6a45', vence: 'raio', porque: 'A pedra aterra o raio.' },
  raio: { nome: 'Raio', kanji: '雷', cor: '#c99313', vence: 'mare', porque: 'O raio atravessa a maré.' },
  mare: { nome: 'Maré', kanji: '潮', cor: '#2a7fb8', vence: 'fogo', porque: 'A maré apaga o fogo.' },
};
/** Natureza de cada poder. Armas ninja levam a natureza de quem as lança. */
export const ELEMENTO = { brasa: 'fogo', fogo: 'fogo', semente: 'fogo', tufao: 'vento', espiral: 'vento', garcas: 'vento', garca: 'vento', raio: 'raio', muralha: 'pedra', lua: 'mare', repulsao: 'mare' };
export const perdePara = n => Object.keys(NATUREZAS).find(k => NATUREZAS[k].vence === n);
/** Força de um golpe da natureza a contra alguém da natureza d. */
export const fator = (a, d) => !NATUREZAS[a] || !NATUREZAS[d] ? 1 : NATUREZAS[a].vence === d ? 1.4 : NATUREZAS[d].vence === a ? .7 : 1;
export const DOMINIO = 1.25, DESCONTO = .75; // poder da própria natureza: mais forte e mais barato
const CHAVE = 'kagehara-natureza';
export const guardada = () => { try { const n = localStorage.getItem(CHAVE); return NATUREZAS[n] ? n : 'fogo'; } catch { return 'fogo'; } };
export const guardar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem armazenamento */ } };
