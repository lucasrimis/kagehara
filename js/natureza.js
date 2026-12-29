// Naturezas do Kagehara: cada uma vence a próxima da roda e perde para a anterior.
export const NATUREZAS = {
  fogo: { nome: 'Fogo', kanji: '炎', cor: '#e8641e', vence: 'vento', porque: 'O fogo consome o vento.' },
  vento: { nome: 'Vento', kanji: '風', cor: '#1fa877', vence: 'raio', porque: 'O vento dispersa o raio.' },
  raio: { nome: 'Raio', kanji: '雷', cor: '#c99313', vence: 'pedra', porque: 'O raio racha a terra.' },
  pedra: { nome: 'Terra', kanji: '土', cor: '#8a6a45', vence: 'mare', porque: 'A terra absorve a água.' },
  mare: { nome: 'Água', kanji: '水', cor: '#2a7fb8', vence: 'fogo', porque: 'A água apaga o fogo.' },
};
/** Natureza de cada poder. Armas ninja levam a natureza de quem as lança. */
export const ELEMENTO = { brasa: 'fogo', fogo: 'fogo', semente: 'fogo', dragao: 'fogo', cinzas: 'fogo', brasas: 'fogo', tufao: 'vento', espiral: 'vento', garcas: 'vento', garca: 'vento', colosso: 'vento', raio: 'raio', punho: 'raio', trovao: 'raio', muralha: 'pedra', lama: 'pedra', rocha: 'pedra', granito: 'pedra', lua: 'mare', bolha: 'mare', veu: 'mare', repulsao: 'raio', mare: 'mare',
  vagalumes: 'fogo', vagalume: 'fogo', lava: 'fogo', manto: 'fogo', leque: 'vento', corte: 'vento', vendaval: 'vento', calmaria: 'vento', corrente: 'raio', rede: 'raio', lanca: 'raio', espinhos: 'pedra', pedras: 'pedra', armadura: 'pedra', seixo: 'pedra', cardume: 'mare', peixe: 'mare', gelo: 'mare', fonte: 'mare' };
/** Poder de cada combinação de sinais, na ordem de COMBOS (gestos.js). A mesma combinação muda de poder conforme a natureza. */
export const PODERES = {
  fogo: ['brasa', 'semente', 'dragao', 'cinzas', 'vagalumes', 'lava', 'manto'],
  vento: ['garcas', 'tufao', 'colosso', 'espiral', 'leque', 'vendaval', 'calmaria'],
  raio: ['repulsao', 'raio', 'trovao', 'punho', 'corrente', 'rede', 'lanca'],
  pedra: ['muralha', 'lama', 'rocha', 'granito', 'espinhos', 'pedras', 'armadura'],
  mare: ['veu', 'lua', 'mare', 'bolha', 'cardume', 'gelo', 'fonte'],
};
export const perdePara = n => Object.keys(NATUREZAS).find(k => NATUREZAS[k].vence === n);
/** Força de um golpe da natureza a contra alguém da natureza d. */
export const fator = (a, d) => !NATUREZAS[a] || !NATUREZAS[d] ? 1 : NATUREZAS[a].vence === d ? 1.4 : NATUREZAS[d].vence === a ? .7 : 1;
export const DOMINIO = 1.25, DESCONTO = .75; // poder da própria natureza: mais forte e mais barato
const CHAVE = 'kagehara-natureza';
export const guardada = () => { try { const n = localStorage.getItem(CHAVE); return NATUREZAS[n] ? n : 'fogo'; } catch { return 'fogo'; } };
export const guardar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem armazenamento */ } };
