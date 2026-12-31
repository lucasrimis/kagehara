// Regras do combate e desenho da cena em primeira pessoa.
import * as A from './arte.js';
import { t } from './idioma.js';
import { ATAQUES, LONGE } from './duelo.js';
import { Efeitos, pintarCenario } from './efeitos.js';
import { NATUREZAS, ELEMENTO, fator, guardada, DOMINIO, DESCONTO } from './natureza.js';
import { NOVOS, COR_TIRO, iniciar, passo, emitir, pintar, protecao, ritmo, calmo, limpar, pedrasDe, lancarPedra, quebrar } from './poderes.js';
const R = Math.random, lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const ARMAS = [{ nome: 'Kunai', sinal: 'um' }, { nome: 'Shuriken', sinal: 'lamina' }, { nome: 'Papel bomba', sinal: 'tres' }];
export const TECNICAS = {
  brasa: { nome: 'Bola de Fogo', kanji: '炎', custo: 35, cor: '#e2583a', por: 'voz' },
  muralha: { nome: 'Muralha de Pedra', kanji: '岩', custo: 20, cor: '#7e8f91', por: 'selos' },
  raio: { nome: 'Raio Nascente', kanji: '雷', custo: 30, cor: '#e8b04a', por: 'selos' },
  semente: { nome: 'Semente Solar', kanji: '陽', custo: 35, cor: '#f08a2c', por: 'voz', carga: true },
  lua: { nome: 'Lua Cortante', kanji: '月', custo: 45, cor: '#2f8f83', por: 'voz', carga: true },
  garcas: { nome: 'Mil Garças', kanji: '鶴', custo: 40, cor: '#cbb88e', por: 'voz' },
  tufao: { nome: 'Tufão Esmeralda', kanji: '嵐', custo: 55, cor: '#24b47e', por: 'voz', carga: true },
  repulsao: { nome: 'Repulsão Celeste', kanji: '斥', custo: 40, cor: '#f2c14a', por: 'voz', mais: '+ 2 palmas', carga: true },
  espiral: { nome: 'Chakra Espiral', kanji: '渦', custo: 30, cor: '#3aaee8', por: 'voz', mais: 'de perto', carga: true },
  mare: { nome: 'Maré Alta', kanji: '潮', custo: 45, cor: '#2a7fb8', por: 'voz' },
  punho: { nome: 'Punho Relâmpago', kanji: '拳', custo: 35, cor: '#e0a21c', por: 'voz', mais: 'de perto', carga: true },
  colosso: { nome: 'Espiral Gigante', kanji: '旋', custo: 55, cor: '#5cc8ff', por: 'voz', carga: true },
  lama: { nome: 'Lama Movediça', kanji: '沼', custo: 30, cor: '#6b4a2e', por: 'voz' },
  rocha: { nome: 'Rocha Flutuante', kanji: '巌', custo: 35, cor: '#9a8468', por: 'voz', carga: true },
  dragao: { nome: 'Dragão de Fogo', kanji: '竜', custo: 50, cor: '#ff5a1e', por: 'voz' },
  trovao: { nome: 'Dragão do Trovão', kanji: '霆', custo: 50, cor: '#f2b632', por: 'voz' },
  bolha: { nome: 'Bolha Abissal', kanji: '泡', custo: 40, cor: '#2f9fd0', por: 'voz' },
  veu: { nome: 'Véu da Cascata', kanji: '滝', custo: 25, cor: '#6fc3e0', por: 'voz' },
  cinzas: { nome: 'Cinzas Vivas', kanji: '灰', custo: 40, cor: '#c2502a', por: 'voz' },
  granito: { nome: 'Punho de Granito', kanji: '剛', custo: 35, cor: '#8a7a68', por: 'voz', mais: 'de perto', carga: true },
  ...NOVOS,
};
/** Golpes corpo a corpo: só acertam quem está perto. */
export const DE_PERTO = ['espiral', 'punho', 'granito'];
const COR_CLA = { sapo: '#5f8a34', macaco: '#d94b33', cobra: '#6b4f8c', lesma: '#cdb8dc' };
/** Poder que os grandões e o Mestre usam, conforme a natureza deles. `marca` = segundos até cair onde você estava. */
const PODER_INIMIGO = {
  fogo: { nome: 'Bola de Fogo', tiro: 'fogo', vel: 9, dano: 16, mao: 'fogo', som: 'fogo', dica: 'Desvie!' },
  vento: { nome: 'Leque de Vento', tiro: 'corte', vel: 9, dano: 13, mao: 'tufao', som: 'lua', dica: 'Abaixe!' },
  pedra: { nome: 'Rocha Flutuante', tiro: 'rocha', vel: 8, dano: 17, mao: 'rocha', som: 'rocha', dica: 'Desvie!' },
  raio: { nome: 'Raio Nascente', marca: 1, dano: 15, mao: 'punho', som: 'alerta' },
  mare: { nome: 'Bolha Abissal', marca: 1.05, dano: 11, mao: 'bolha', som: 'mare' },
};
const TIPOS = {
  batedor: { vida: 2, vel: 6.2, alt: 1.85, dano: 10, pontos: 100 }, atirador: { vida: 2, vel: 5, alt: 1.85, dano: 9, pontos: 150 },
  bruto: { vida: 9, vel: 3.4, alt: 2.35, dano: 20, pontos: 300 }, mestre: { vida: 55, vel: 4.5, alt: 3, dano: 18, pontos: 2000 },
  rival: { vida: 100, vel: 0, alt: 1.85, dano: 0, pontos: 0 },
  boneco: { vida: 6, vel: 0, alt: 1.8, dano: 0, pontos: 0 },
};
/** Cada nível traz um clã, e cada clã luta do seu jeito (ver _jeito). */
export const CLAS = { sapo: ['Clã do Sapo', '蛙'], macaco: ['Clã do Macaco', '猿'], cobra: ['Clã da Cobra', '蛇'], lesma: ['Clã da Lesma', '蛞'], mariposa: ['Clã Mariposa', '蛾'] };
const NIVEIS = ['sapo', 'macaco', 'cobra', 'lesma', 'mariposa'];
/** Rounds de cada clã: b = batedor, a = atirador, G = grandão, M = Mestre. O maior fica para o último. */
const ROUNDS = {
  sapo: ['bbb', 'babb', 'bbabG'],
  macaco: ['bbab', 'babba', 'abbabG'],
  cobra: ['babba', 'abbabb', 'babGab'],
  lesma: ['abbab', 'babGba', 'aGbabGb'],
  mariposa: ['babbab', 'abGbabG', 'M'],
};
const LETRA = { b: 'batedor', a: 'atirador', G: 'bruto', M: 'mestre' };
export const POR_CLA = 3;
const ONDAS = NIVEIS.flatMap(c => ROUNDS[c].map(r => [...r].map(l => LETRA[l])));
export const nivelDe = onda => Math.ceil(onda / POR_CLA), roundDe = onda => (onda - 1) % POR_CLA + 1;
/** Quem precisa estar pintado em cada onda: o clã inteiro de uma vez, para não repintar entre os rounds. O Mestre chega só no fim. */
export const elenco = n => {
  const cla = NIVEIS[nivelDe(n) - 1], ini = (nivelDe(n) - 1) * POR_CLA, chefe = ONDAS[n - 1].includes('mestre');
  const quem = chefe ? ['mestre', 'batedor', 'atirador'] : ONDAS.slice(ini, ini + POR_CLA).flat().filter(q => q !== 'mestre');
  return [...new Set(quem)].map(q => [q, cla]);
};
export const TREINO = [
  ['mao', 'Levante uma mão', 'Mostre a palma para a câmera. A mira na tela segue a sua mão.', 'Mova o mouse.'],
  ['acerto', 'Feche a mão e abra rápido', 'Com uma mão só, mire em um boneco, feche a mão e abra para lançar.', 'Mire e clique para lançar.'],
  ['arma', 'Troque de arma', 'Com uma mão só, mostre 1 dedo (kunai), 2 (shuriken) ou 3 (papel bomba) por um instante.', 'Use as teclas Q, W e E.'],
  ['esquiva', 'Desvie com o corpo', 'Incline o tronco para um lado, até a cena acompanhar.', 'Segure A ou D.'],
  ['combo', 'Faça sinais com as duas mãos', 'As duas mãos com o mesmo sinal: Chifre (indicador e mínimo) e depois Pedra (punhos). Cada poder da sua natureza tem a própria combinação.', 'Aperte 2.'],
  ['chakra', 'Recarregue o Chakra', 'Junte as duas mãos na frente do peito, com os dois dedos para cima. Depois de 2 segundos a barra começa a encher: segure até completar.', 'Segure a barra de espaço até completar.'],
  ['brasa', 'Diga “bola de fogo”', 'Mire com a mão: a bola cresce, voa até o inimigo e explode.', 'Aperte 1.'],
  ['semente', 'Diga “semente solar”', 'A energia se junta na sua palma.', 'Aperte 4.'],
  ['soltar', 'Solte a técnica', 'Feche e abra a mão, ou empurre a palma para a câmera.', 'Clique para soltar.'],
  ['empurrou', 'Diga “repulsão celeste”', 'Depois mostre as duas palmas abertas para a câmera e empurre todos para longe.', 'Aperte 8 e clique.'],
  ['perfurou', 'Diga “chakra espiral”', 'É um golpe de perto: com o inimigo à sua frente, empurre a palma para a câmera, ou feche e abra a mão.', 'Aperte 9 e clique.'],
];

/** Distância para explosões: a profundidade pesa um pouco mais, para não atingir quem está bem à frente ou atrás. */
const CONCENTRA = 2, ENCHE = 25; // segundos na posição até o Chakra começar a encher, e quanto enche por segundo
const QUEDA = 1.1; // segundos até o Dragão do Trovão tocar o chão
const longe = (e, x, z) => Math.hypot(e.x - x, (e.z - z) * 1.25);

export class Jogo {
  constructor(tela, som, ui) {
    this.tela = tela; this.c = tela.getContext('2d'); this.som = som; this.ui = ui; this.novos = [];
    this.mostrarMaos = false; // tecla H alterna
    this.entrada = { maos: [], lado: 0, baixo: 0, camera: false };
    this.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.natureza = guardada();
    try { this.ef = new Efeitos(); } catch (e) { console.warn('Efeitos 3D indisponíveis:', e.message); this.ef = null; }
    this.ajustar(); addEventListener('resize', () => this.ajustar()); this.zerar();
  }
  ajustar() {
    const k = Math.min(1, (this.entrada.camera ? 1120 : 1600) / innerWidth) * [1, .8, .62][this.leve || 0]; this.W = this.tela.width = Math.max(320, Math.round(innerWidth * k)); this.H = this.tela.height = Math.max(240, Math.round(innerHeight * k));
    this.hor = this.H * .47; this.f = this.H * .92; const L = Math.ceil(this.W * 1.16); let real = null;
    if (this.ef) { this.ef.leve = this.leve || 0; try { real = pintarCenario(this.ef, this.W, this.H, this.hor, L); } catch (e) { console.warn(e); } this.ef.tamanho(this.W, this.H, [.75, .6, .45][this.leve || 0]); }
    this.fundo = A.criarFundo(this.W, this.H, this.hor, real);
  }
  /** Os poderes estão saindo em 3D? */
  get em3d() { return !!this.ef?.ok; }
  custo(id) { return Math.round(TECNICAS[id].custo * (ELEMENTO[id] === this.natureza ? DESCONTO : 1)); }
  /** Na luta e no duelo, só os poderes da natureza escolhida; no treino, todos. */
  temPoder(id) { return this.livre || ELEMENTO[id] === this.natureza; }
  zerar() {
    this.ef?.zerar(); this.dicaT = 0;
    Object.assign(this, { modo: 'menu', livre: false, t: 0, id: 1, vida: 100, ki: 60, pontos: 0, combo: 0, comboT: 0, maxCombo: 0, onda: 0, volta: null, concentra: null, treinouKi: false, semKi: 0, fila: [], proxSpawn: 0, espera: 0, inimigos: [], tiros: [], fx: [], textos: [], atrasos: [], cla: null, marca: null, veneno: 0, venenoT: 0, preparou: 0,
      novos: [], lentoT: 0, arma: 0, bombas: 3, bombaT: 0, recarga: 0, carga: null, sopro: null, muro: null, cortes: [], impacto: null, onda360: null, vaga: null, vagaRival: null, lama: null, lamaT: 0, giro: null, dragao: null, trovao: null, brota: null, bolha: null, veu: null, cinzas: null, presoT: 0, soltoT: 0, arcos: [], raios: null, faixa: null, tremor: 0, dor: 0, clarao: 0, congela: 0, cam: { x: 0, y: 1.55 }, passo: 0, trava: 0, feitos: new Set(), mira: { x: this.W / 2, y: this.H * .45, vel: 0 } });
  }
  /** volta: { onda, pontos } para recomeçar a luta no clã em que o jogador caiu. */
  comecar(modo, volta = null) {
    this.zerar(); this.modo = modo; this.som.tensao = 1; if (volta) { this.onda = volta.onda - 1; this.pontos = volta.pontos; }
    if (modo === 'treino') { this.livre = true; this.ki = 100; for (const [x, z] of [[-1.7, 9], [0, 12], [1.9, 8]]) this.criar('boneco', x, z); } else if (modo === 'combate') this.proximaOnda(); else if (modo === 'duelo') A.prepararCla([['rival']]);
  }
  proximaOnda() {
    this.onda++; const nivel = nivelDe(this.onda), round = roundDe(this.onda); this.cla = NIVEIS[nivel - 1]; if (round === 1) this.volta = { onda: this.onda, pontos: this.pontos }; this.preparar(this.onda); this.fila = [...ONDAS[this.onda - 1]]; this.proxSpawn = 1.8; this.espera = 0; this.som.tensao = nivel >= 3 || round === POR_CLA ? 2 : 1; this.som.tocar('onda');
    this.anunciar(this.onda === ONDAS.length ? 'Mestre Mariposa' : round === 1 ? CLAS[this.cla][0] : t('Round {0}', round), CLAS[this.cla][1], '#b23b2a');
  }
  preparar(n) { const quem = elenco(n), k = quem.join(); if (this.preparou === k) return; this.preparou = k; A.prepararCla(quem); }
  criar(tipo, x = (R() - .5) * 5, z = 36) {
    const T = TIPOS[tipo], e = { ...T, tipo, x, z, y: 0, max: T.vida, id: this.id++, fase: R() * 6, estado: tipo === 'boneco' ? 'parado' : 'correr', t: 0, flash: 0, nat: tipo === 'boneco' || tipo === 'rival' ? null : Object.keys(NATUREZAS)[Math.floor(R() * 5)], faixaX: (R() - .5) * 2.2, zig: R() * 6, alvoZ: tipo === 'atirador' ? 11 + R() * 5 : tipo === 'mestre' ? 13 : 2.7, golpes: 0 };
    if (this.cla && tipo !== 'boneco' && tipo !== 'rival') { e.cla = this.cla; if (e.cla === 'lesma') e.vida = e.max = Math.ceil(e.vida * 1.5); }
    this.inimigos.push(e); return e;
  }
  /* ----- projeção ----- */
  proj(x, y, z) { const e = this.f / Math.max(.08, z); return { x: this.W / 2 + (x - this.cam.x) * e, y: this.hor - (y - this.cam.y) * e, e }; }
  noMundo(sx, sy, z) { return { x: this.cam.x + (sx - this.W / 2) * z / this.f, y: this.cam.y - (sy - this.hor) * z / this.f, z }; }
  alvoEm(sx, sy) {
    let m = null, md = 1e9;
    for (const e of this.inimigos) { const p = this.proj(e.x, e.y + e.alt * .55, e.z), d = Math.hypot(p.x - sx, p.y - sy), r = Math.max(this.H * .17, p.e * e.alt * .6); if (d < r && d < md) { md = d; m = e; } }
    return m;
  }
  /** Inimigo mais perto da mira, com ajuda generosa para o jogo com câmera. */
  alvoPerto(q) {
    let m = null, md = this.H * .3;
    for (const e of this.inimigos) { const p = this.proj(e.x, e.y + e.alt * .55, e.z), d = Math.hypot(p.x - q.x, p.y - q.y); if (d < md) { md = d; m = e; } }
    return m;
  }
  /* ----- ações do jogador ----- */
  arremessar(q) {
    const alvo = this.alvoEm(q.x, q.y) || this.alvoPerto(q), x = lim(q.x, this.W * .12, this.W * .88), y = lim(q.y, this.H * .4, this.H * .82);
    if (this.carga?.id === 'repulsao') return; // essa só sai com as duas palmas
    if (this.carga) this.soltar(x, y, alvo); else this.lancar(x, y, alvo, q);
  }
  selecionarArma(i) { if (this.arma !== i) { this.arma = i; this.som.tocar('selo'); this.feitos.add('arma'); } }
  acionar(sx = this.mira.x, sy = this.mira.y) { if (this.carga?.id === 'repulsao') this.repelir(); else if (this.carga) this.soltar(sx, sy); else if (!lancarPedra(this, false)) this.lancar(sx, sy); }
  /** Fechar a mão: com pedras flutuando, lança a escolhida. */
  fechar() { return lancarPedra(this); }
  get pedras() { return this.novos.some(n => n.id === 'armadura' && !n.visto); }
  lancar(sx, sy, alvo = this.alvoEm(sx, sy), mira = { x: sx, y: sy }) {
    if (!this.pode() || this.recarga > 0) return;
    if (this.arma === 2 && this.bombas < 1) { this.som.tocar('negado'); return this.texto('Sem papel bomba', this.W / 2, this.H * .7, '#f6ead0'); }
    this.recarga = [.22, .38, .5][this.arma]; this.som.tocar('lancar'); if (this.arma === 2) this.bombas--; if (this.duelo) this.recarga = ATAQUES[this.arma].pausa;
    for (const d of this.arma === 1 ? [-1, 0, 1] : [0]) this.atirar({ tipo: this.arma, dano: [2, 1.2, 0][this.arma] }, sx, sy, alvo, d * 1.5, 21, mira);
  }
  atirar(o, sx, sy, alvo, desvio, vel, mira = { x: sx, y: sy }) {
    const de = this.noMundo(sx, sy, 1.15), z = alvo ? alvo.z : 22, para = alvo ? { x: alvo.x, y: alvo.y + alvo.alt * .6, z } : this.noMundo(mira.x, mira.y, z);
    if (!alvo) para.y = Math.max(.2, para.y);
    const dx = para.x + desvio * (alvo ? .7 : 1.6) - de.x, dy = para.y - de.y, dz = Math.max(.5, z - 1.15), n = Math.hypot(dx, dy, dz);
    if (this.duelo) { // sem perseguição: o rival pode desviar
      vel = ATAQUES[o.tipo].vel; const e = this.duelo.rival; if (!desvio && e) this.duelo.disparou(o.tipo, +(de.x + dx / dz * (e.z - 1.15) - e.x).toFixed(2)); alvo = null;
    }
    this.tiros.push({ ...de, vx: dx / n * vel, vy: dy / n * vel, vz: dz / n * vel, alvo: desvio ? null : alvo, rot: 0, vida: 2.2, atingidos: new Set(), vel, ...o });
  }
  tecnica(id) {
    const T = TECNICAS[id]; if (!this.pode() || !T) return false;
    if (!this.temPoder(id)) { this.som.tocar('negado'); this.texto(t('Só a natureza {0} usa esse poder', t(NATUREZAS[ELEMENTO[id]].nome)), this.W / 2, this.H * .7, '#f6ead0'); return false; }
    if (this.carga || this.sopro) return false;
    if (id === 'muralha') this.feitos.add('combo'); // no treino sem câmera, a tecla 2 vale pela combinação
    if (id === 'bolha' && (!this.alvoMirado() || this.alvoMirado().preso || this.bolha)) { this.som.tocar('negado'); this.texto('Ninguém para prender', this.W / 2, this.H * .7, '#f6ead0'); return false; }
    const custo = this.custo(id); if (this.ki < custo && this.modo !== 'treino') { this.semKi = 3; this.som.tocar('negado'); this.texto('Chakra insuficiente', this.W / 2, this.H * .7, '#f6ead0'); return false; }
    this.ki -= custo; if (this.modo === 'treino') this.ki = TREINO[this.passo]?.[0] === 'chakra' ? this.ki + custo : 100;
    this.anunciar(T.nome, T.kanji, T.cor); this.feitos.add(id);
    ({
      brasa: () => { this.sopro = { t: 0 }; this.som.tocar('fogo'); },
      muralha: () => { this.muro = { t: 7, vida: this.natureza === 'pedra' ? 6 : 4, sobe: 0 }; this.som.tocar('pedra'); this.tremor = .5; this.poeira(0, 2.2, 14); },
      raio: () => { // brota do chão, no pé de quem está na mira
        const e = this.alvoMirado(); this.brota = { e, x: e ? e.x : this.noMundo(this.mira.x, this.mira.y, 12).x, z: e ? e.z : 12, t: 0, bat: 0, ini: this.duelo ? .75 : .35 }; this.som.tocar('choque');
      },
      bolha: () => { const e = this.alvoMirado(); this.som.tocar('mare'); if (!this.duelo) this.prenderBolha(e); },
      veu: () => { this.veu = { t: this.duelo ? 3 : 4, sobe: 0 }; this.som.tocar('mare'); this.tremor = .3; },
      cinzas: () => { // cai um pouco à frente de quem vem correndo
        const e = this.alvoMirado(), z = e ? e.z - (e.estado === 'correr' ? e.vel * .7 : 0) : 11; this.som.tocar('vento');
        this.cinzas = { x: e ? e.x : this.noMundo(this.mira.x, this.mira.y, 11).x, z: this.duelo ? z : lim(z, 4.5, 22), t: 0, acende: .9, max: this.duelo ? 4.4 : 7.5, larg: this.duelo ? 1.3 : 2.7, bat: 0 };
      },
      garcas: () => { this.som.tocar('garcas'); for (let i = 0; i < 16; i++) this.depois(i * .07, () => { const e = this.inimigos.length ? this.inimigos[i % this.inimigos.length] : null; this.tiros.push({ tipo: 'garca', x: this.cam.x + (R() - .5) * 3.4, y: 1 + R() * 1.6, z: 1.2, vx: (R() - .5) * 9, vy: 2 + R() * 4, vz: 7, alvo: e, busca: true, vel: 17, vida: 3.5, rot: R() * 6, dano: 1.5, atingidos: new Set() }); }); },
      mare: () => { this.vaga = { x: this.cam.x, z: 1.8, t: 0, levados: new Map() }; this.som.tocar('mare'); this.tremor = .6; },
      lama: () => { this.lama = this.duelo ? { x: this.duelo.rival?.x || 0, z0: LONGE - 2, z1: LONGE + 2, larg: 2, t: 0, max: 5, dono: true } : { x: 0, z0: 5.5, z1: 17, larg: 4.2, t: 0, max: 11 }; this.som.tocar('lama'); this.tremor = .4; },
      dragao: () => { this.dragao = { bx: this.cam.x, x: this.cam.x + .9, y: .3, z: 1.4, t: 0, trilha: [[this.cam.x + .9, .3, 1.4]], feridos: new Set() }; this.som.tocar('dragao'); this.tremor = .7; this.clarao = Math.max(this.clarao, .2); },
      trovao: () => { // cai sobre quem está na mira; sem ninguém nela, no inimigo mais próximo
        const e = this.alvoMirado();
        this.faixa.baixa = true; this.trovao = { e, x: e ? e.x : this.noMundo(this.mira.x, this.mira.y, 12).x, z: e ? e.z : 12, t: 0 }; this.som.tocar('vento'); this.depois(.35, () => this.som.tocar('choque'));
      },
    })[id]?.();
    if (NOVOS[id]) iniciar(this, id);
    if (this.duelo && id !== 'repulsao') this.duelo.usou(id);
    if (T.carga) { this.carga = { id, t: 0 }; if (id === 'rocha') { this.tremor = .6; this.poeira(this.cam.x, 1.8, 10); } this.som.tocar(id === 'rocha' || id === 'granito' ? 'pedra' : id === 'tufao' || id === 'espiral' || id === 'colosso' ? 'vento' : id === 'punho' ? 'choque' : 'carga'); }
    if (DE_PERTO.includes(id) && this.modo === 'treino' && !this.aoAlcance()) this.criar('boneco', this.cam.x, 3.6).perto = true;
    return true;
  }
  soltar(sx = this.mira.x, sy = this.mira.y, escolhido = null) {
    if (!this.pode() || !this.carga || this.carga.t < .3 || this.carga.id === 'repulsao') return;
    if (DE_PERTO.includes(this.carga.id)) return this.perfurar();
    const { id } = this.carga; this.carga = null; this.recarga = .4; this.feitos.add('soltar'); this.tremor = .3; this.som.tocar(id === 'colosso' ? 'colosso' : id === 'rocha' ? 'lancar' : id === 'tufao' ? 'vento' : id === 'semente' ? 'fogo' : 'lua');
    const alvo = escolhido || this.alvoEm(sx, sy) || (id !== 'lua' ? [...this.inimigos].sort((a, b) => a.z - b.z)[0] : null);
    if (id === 'colosso' && !this.duelo) { const z = alvo ? Math.max(5, alvo.z) : 16, x = alvo ? alvo.x : this.noMundo(sx, sy, z).x; this.giro = { x: this.cam.x, y: 1.7, z: 1.6, vx: lim((x - this.cam.x) / (z - 1.6), -.3, .3), t: 0, bat: 0, levados: new Map(), feridos: new Set() }; return; }
    this.atirar({ tipo: id, dano: { lua: 8, semente: 12, tufao: 8, rocha: 13 }[id], vida: 2.6 }, sx, sy, alvo, 0, { lua: 20, semente: 24, tufao: 17, rocha: 18 }[id]);
  }
  /** Quem está perto o bastante para o golpe corpo a corpo. */
  aoAlcance() { if (this.duelo) return this.duelo.rival || null; return this.inimigos.filter(e => e.z < 6 && !e.preso && e.estado !== 'empurrado').sort((a, b) => a.z - b.z)[0] || null; }
  /** Chakra Espiral: agarra quem está perto, perfura girando e o arremessa contra os que vêm atrás. Punho Relâmpago: a descarga salta para os vizinhos. */
  perfurar() {
    if (this.duelo) return this.duelo.investir();
    const e = this.aoAlcance();
    if (!e) { if (this.recarga <= 0) { this.recarga = .7; this.som.tocar('negado'); this.texto('Longe demais!', this.W / 2, this.H * .62, '#f6ead0', .045); } return; }
    const { id } = this.carga; this.carga = null; this.recarga = .8; e.preso = true; e.casa ??= e.z; this.impacto = { id, e, t: 0, bat: 0, giro: this.t * 16 };
    this.som.tocar('lancar'); this.som.tocar('acerto'); this.congela = .07; this.tremor = Math.max(this.tremor, .6);
  }
  _impacto(dt) {
    const k = this.impacto; if (!k) return; const e = k.e; k.t += dt; k.giro += dt * 34;
    if (!this.inimigos.includes(e)) { this.impacto = null; return; }
    e.z += (2.3 - e.z) * Math.min(1, dt * 16); e.y += (.12 - e.y) * Math.min(1, dt * 16); e.x += (this.cam.x - e.x) * Math.min(1, dt * 12);
    if (k.id === 'granito') { if (k.t > .3) this._granito(e); return; }
    if (k.id === 'punho' && (k.bat -= dt) <= 0) { k.bat = .1; e.flash = .05; this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.pontos += 15; this.som.tocar('choque'); this.faiscas(e, R() < .5 ? '#ffd873' : '#fff6d0', 7); this.tremor = Math.max(this.tremor, .35); }
    else if (k.id !== 'punho' && (k.bat -= dt) <= 0) { k.bat = .09; e.flash = .04; this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.pontos += 15; this.som.ruido(2200, 700, .09, .24, 'bandpass', 2); for (let i = 0; i < 3; i++) { const g = R() * 6.28, v = 4 + R() * 4; this.fx.push({ tipo: i < 1 ? 'folha' : 'fumo', x: e.x + Math.cos(g) * .7, y: e.y + e.alt * .55 + Math.sin(g) * .6, z: e.z - .2, vx: -Math.sin(g) * v, vy: Math.cos(g) * v, vz: 1, t: 0, max: .3 + R() * .35, r: i < 1 ? .07 : .07 + R() * .08, cor: i < 1 ? '#d94b33' : i % 2 ? '#8fdcff' : '#e8f9ff' }); } this.tremor = Math.max(this.tremor, .3); }
    if (k.t < .62) return;
    if (k.id === 'punho') return this._descarga(e);
    this.impacto = null; e.preso = false; if (this.duelo) this.duelo.afasta = 1; e.flash = .1; this.feitos.add('perfurou'); this.som.tocar('explosao'); this.tremor = 1; this.congela = .08; this.clarao = Math.max(this.clarao, .3);
    this.fx.push({ tipo: 'anel', x: e.x, y: e.alt * .55, z: e.z, vx: 0, vy: 0, vz: 9, t: 0, max: .45, r: 2.2, cor: '#8fdcff' });
    if (this.em3d) for (let i = 0; i < 26; i++) { const a = R() * 6.28, v = 3 + R() * 6; this.ef.solta({ k: i % 3 ? 3 : 2, x: e.x + Math.cos(a) * .5, y: e.alt * .55 + Math.sin(a) * .5, z: e.z + .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 5, max: .3 + R() * .35, r: i % 3 ? .018 : .3, cresce: i % 3 ? 0 : 1, a: i % 3 ? .9 : .35, cor: i % 2 ? '#9fe0ff' : '#eefaff', arrasto: 2 }); }
    else for (let i = 0; i < 16; i++) { const a = R() * 6.28, v = 2 + R() * 5; this.fx.push({ tipo: 'bola', x: e.x, y: e.alt * .55, z: e.z + .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 5, t: 0, max: .25 + R() * .35, r: .06 + R() * .16, cor: ['#1f7fc4', '#5cc8ff', '#d6f5ff', '#3aaee8'][i % 4] }); }
    if (e.tipo === 'mestre') { this.ferir(e, 16, true, 'espiral'); if (!this.inimigos.includes(e)) return; } else if (e.tipo === 'rival') return; else e.fatal = new Set();
    Object.assign(e, { estado: 'empurrado', t: 0, vz: e.tipo === 'mestre' ? 12 : 30, vx: 0 });
  }
  /** Punho de Granito: uma pancada só. Joga longe quem apanhou e racha o chão em volta. */
  _granito(e) {
    this.impacto = null; e.preso = false; e.y = 0; e.flash = .12; this.feitos.add('perfurou'); this.som.tocar('acerto'); this.tremor = 1; this.congela = .1; this.rachar(e.x, Math.max(4, e.z));
    if (this.duelo) { this.duelo.afasta = 1; return; }
    for (const o of [...this.inimigos]) if (o !== e && !o.preso && longe(o, e.x, e.z) < 4.5) { this.ferir(o, 4, true, 'granito'); if (this.inimigos.includes(o) && o.tipo !== 'mestre') { o.casa ??= o.z; Object.assign(o, { estado: 'empurrado', t: 0, vz: 9, vx: 0 }); } }
    if (e.tipo === 'mestre') { this.ferir(e, 16, true, 'granito'); if (!this.inimigos.includes(e)) return; } else e.fatal = new Set();
    Object.assign(e, { estado: 'empurrado', t: 0, vz: e.tipo === 'mestre' ? 12 : 30, vx: 0 });
  }
  /** Lascas voando e uma rachadura que fica um instante no chão. */
  rachar(x, z) {
    this.som.tocar('rocha'); this.poeira(x, z, 10); this.fx.push({ tipo: 'racha', x, y: 0, z, vx: 0, vy: 0, vz: 0, t: 0, max: 1.6, r: 2.6, cor: '#2a211b', s: R() * 9 });
    for (let i = 0; i < 18; i++) { const a = R() * 6.28, v = 2 + R() * 5; this.fx.push({ tipo: 'lasca', x, y: .6 + R() * .8, z: z - .2, vx: Math.cos(a) * v, vy: 2 + R() * 5, vz: Math.sin(a) * 3, g: 12, t: 0, max: .5 + R() * .5, r: .03 + R() * .07, cor: i % 3 ? '#8d8070' : '#5d544a' }); }
  }
  /** Bolha Abissal: ergue o inimigo, aperta aos poucos e estoura no fim. */
  prenderBolha(e) { e.preso = true; e.casa ??= e.z; this.bolha = { e, x: e.x, y: e.alt * .55, z: e.z, alt: e.alt, t: 0, max: this.duelo ? 1.5 : e.tipo === 'mestre' ? 2 : 4, bat: .7 }; this._respingo(e.x, .3, e.z, 14); }
  _bolha(dt) {
    this.presoT = Math.max(0, this.presoT - dt); this.soltoT = Math.max(0, this.soltoT - dt);
    const b = this.bolha; if (!b) return; b.t += dt; const e = b.e, vivo = this.inimigos.includes(e);
    if (vivo) { b.x = e.x; b.y = e.y + e.alt * .55; if (!this.duelo) { e.y += (.45 + Math.sin(this.t * 2.6) * .1 - e.y) * Math.min(1, dt * 5); if ((b.bat -= dt) <= 0) { b.bat = .8; this.ferir(e, .7, true, 'bolha'); this._respingo(e.x, b.y, e.z, 3); } } }
    if (vivo && b.t < b.max) return;
    this.bolha = null; this.som.tocar('mare'); this._respingo(b.x, b.y, b.z, 26); this.fx.push({ tipo: 'anel', x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0, t: 0, max: .4, r: 2.4, cor: '#bfeaff' }); if (this.duelo) { e.preso = false; return; }
    this.tremor = Math.max(this.tremor, .4); for (const o of [...this.inimigos]) if (o !== e && !o.preso && longe(o, b.x, b.z) < 2.6) this.ferir(o, 3, true, 'bolha');
    if (!vivo) return; e.preso = false; e.y = 0; e.t = 0; this.ferir(e, e.tipo === 'mestre' ? 13 : 6, true, 'bolha'); if (!this.inimigos.includes(e) || e.tipo === 'boneco') return;
    if (e.tipo === 'mestre') { e.estado = 'mirar'; e.alvoZ = Math.max(11, Math.min(13, e.z)); } else e.estado = 'correr';
  }
  /** Véu da Cascata: engole um projétil e devolve um pouco de Chakra. */
  engolir(p, ki = 6) { this.ki = Math.min(100, this.ki + ki); this.som.tocar('esquiva'); this._respingo(p.x, p.y, 2.5, 8); this.texto(`+${ki} Chakra`, this.W / 2, this.H * .62, '#a9e4f7', .036); }
  /** Cinzas Vivas: a nuvem assenta, acende de uma vez e o chão segue queimando. */
  _cinzas(dt) {
    const c = this.cinzas; if (!c) return; const antes = c.t; c.t += dt; if (c.t > c.max) { this.cinzas = null; return; }
    if (c.t < c.acende) return; const dentro = e => e.tipo !== 'rival' && Math.abs(e.x - c.x) < c.larg && Math.abs(e.z - c.z) < 2.4;
    if (antes < c.acende) { this.som.tocar('fogo'); this.som.tocar('explosao'); this.tremor = Math.max(this.tremor, .6); this.clarao = Math.max(this.clarao, .15); if (this.em3d) this.ef.estouro(c.x, .5, c.z, c.larg * .75, 'fogo'); if (!c.rival) for (const e of [...this.inimigos]) if (dentro(e)) this.ferir(e, 5, true, 'cinzas'); c.bat = .6; return; }
    if ((c.bat -= dt) > 0 || c.t > c.max - .5) return; c.bat = .6;
    if (c.rival) { if (Math.abs(this.cam.x - c.x) < .85) this.duelo?.queimar(); } else for (const e of [...this.inimigos]) if (dentro(e)) this.ferir(e, 1, true, 'cinzas');
  }
  /** Fim do Punho Relâmpago: derruba quem foi agarrado e a eletricidade salta para até três vizinhos. */
  _descarga(e) {
    this.impacto = null; e.preso = false; e.flash = .12; this.feitos.add('perfurou'); this.som.tocar('punho'); this.tremor = 1; this.congela = .08; this.clarao = Math.max(this.clarao, .35);
    const de = [e.x, e.y + e.alt * .55, e.z - .2]; this.fx.push({ tipo: 'anel', x: de[0], y: de[1], z: de[2], vx: 0, vy: 0, vz: 0, t: 0, max: .35, r: 1.8, cor: '#ffd873' });
    if (this.duelo) { this.duelo.afasta = 1; return; }
    const perto = this.inimigos.filter(o => o !== e && !o.preso && Math.hypot(o.x - e.x, (o.z - e.z) * .6) < 7).sort((p, q) => Math.hypot(p.x - e.x, p.z - e.z) - Math.hypot(q.x - e.x, q.z - e.z)).slice(0, 3);
    let ant = de; for (const o of perto) { const a = [o.x, o.y + o.alt * .55, o.z - .2]; this.arcos.push({ a: ant, b: a, t: 0 }); ant = a; this.ferir(o, 5, true, 'punho'); }
    if (e.tipo !== 'mestre') return this.ferir(e, 999, true, 'punho');
    this.ferir(e, 16, true, 'punho'); if (this.inimigos.includes(e)) Object.assign(e, { estado: 'empurrado', t: 0, vz: 11, vx: 0 });
  }
  /** Maré Alta: o vagalhão avança pelo vale, varre os projéteis e carrega quem encontra. Os pesados resistem antes. */
  _vaga(dt) {
    this.arcos = this.arcos.filter(a => (a.t += dt) < .4);
    const r = this.vagaRival; if (r && (r.z -= r.vel * dt) < .5) this.vagaRival = null;
    const v = this.vaga; if (!v) return; v.t += dt; const z0 = v.z, fim = this.duelo ? 11.5 : 26; v.z += dt * (5 + Math.min(1, v.t / .5) * 10);
    for (const p of [...this.tiros]) if (p.inimigo && p.z < v.z + .6 && p.z > z0 - 1) { this.tiros.splice(this.tiros.indexOf(p), 1); this._respingo(p.x, p.y, p.z, 6); }
    for (const e of [...this.inimigos]) {
      if (e.tipo === 'rival' || e.preso) continue; let l = v.levados.get(e);
      if (!l) {
        if (e.z > v.z + .7 || e.z < z0 - 1) continue;
        l = { ate: e.z + ({ mestre: 4, bruto: 9 }[e.tipo] || 40) }; v.levados.set(e, l); e.casa ??= e.z; this._respingo(e.x, 1, e.z, 14); this.ferir(e, e.tipo === 'mestre' ? 4 : 2.5, true, 'mare'); if (!this.inimigos.includes(e)) continue;
        e.estado = 'levado'; e.t = 0;
      }
      if (e.estado !== 'levado') continue;
      e.z = Math.max(e.z, v.z + .6); e.y = .35 + Math.sin(this.t * 9 + e.id) * .15; if (e.z >= l.ate) this._largar(e);
    }
    if (v.z > fim) { for (const e of v.levados.keys()) if (e.estado === 'levado') this._largar(e); this.vaga = null; }
  }
  /** Espiral Gigante: a roda de vento avança, engole quem encontra e se desfaz lá no fundo, arremessando todos. */
  _giro(dt) {
    const g = this.giro; if (!g) return; g.t += dt; const z0 = g.z, v = 12 * dt; g.z += v; g.x += g.vx * v;
    for (const p of [...this.tiros]) if (p.inimigo && Math.abs(p.z - g.z) < 1.2 && Math.hypot(p.x - g.x, p.y - g.y) < 2.6) this.tiros.splice(this.tiros.indexOf(p), 1);
    for (const e of [...this.inimigos]) {
      if (e.preso || g.feridos.has(e) || e.z < z0 - 1.2 || e.z > g.z + .8 || Math.abs(e.x - g.x) > 2.9) continue;
      e.casa ??= e.z; g.feridos.add(e);
      if (e.tipo === 'mestre') { this.ferir(e, 18, true, 'colosso'); if (this.inimigos.includes(e)) Object.assign(e, { estado: 'empurrado', t: 0, vz: 10, vx: 0 }); continue; }
      this.ferir(e, 1.5, true, 'colosso'); if (this.inimigos.includes(e)) { e.preso = true; g.levados.set(e, R() * 6.28); }
    }
    for (const [e, f] of g.levados) if (this.inimigos.includes(e)) { const a = f + g.t * 8; e.x += (g.x + Math.cos(a) * 1.35 - e.x) * Math.min(1, dt * 12); e.y += (Math.max(.1, .9 + Math.sin(a) * .95) - e.y) * Math.min(1, dt * 12); e.z = g.z; }
    if ((g.bat -= dt) <= 0) { g.bat = .16; this.som.ruido(1500, 500, .15, .16, 'bandpass', 1.5); this.tremor = Math.max(this.tremor, .22); for (const e of g.levados.keys()) if (this.inimigos.includes(e)) { e.flash = .04; this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.pontos += 10; } }
    if (g.z < 21) return;
    this.giro = null; this.som.tocar('explosao'); this.tremor = .9; this.clarao = Math.max(this.clarao, .25); this.fx.push({ tipo: 'anel', x: g.x, y: g.y, z: g.z, vx: 0, vy: 0, vz: 0, t: 0, max: .6, r: 5, cor: '#c9f0ff' });
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, w = 4 + R() * 6; this.fx.push({ tipo: i % 2 ? 'folha' : 'fumo', x: g.x, y: g.y, z: g.z, vx: Math.cos(a) * w, vy: Math.sin(a) * w + 1, vz: 0, t: 0, max: .6 + R() * .6, r: i % 2 ? .1 : .4, cor: i % 2 ? '#d94b33' : '#cfeeff' }); }
    for (const e of g.levados.keys()) if (this.inimigos.includes(e)) { e.preso = false; this.ferir(e, 14, true, 'colosso'); if (this.inimigos.includes(e)) Object.assign(e, { estado: 'empurrado', t: 0, vz: 12, vx: (R() - .5) * 4 }); }
  }
  /** Dragão de Fogo: serpenteia pelo vale de um inimigo a outro, deixa todos em chamas e explode lá no fundo. */
  _dragao(dt) {
    const d = this.dragao; if (!d) return; d.t += dt; const z0 = d.z, rv = this.duelo?.rival; d.z += dt * (6 + Math.min(1, d.t / .6) * 6);
    const alvo = rv || this.inimigos.filter(e => !d.feridos.has(e) && e.z > d.z).sort((p, q) => p.z - q.z)[0], k = Math.min(1, d.t / .5);
    d.bx += lim((alvo ? alvo.x : 0) - d.bx, -7 * dt, 7 * dt); d.x = d.bx + Math.cos(d.t * 5.2) * 1.05; d.y = .3 + (1.35 + Math.sin(d.t * 4.1) * .55) * k;
    d.trilha.unshift([d.x, d.y, d.z]); if (d.trilha.length > 110) d.trilha.pop();
    for (const p of [...this.tiros]) if (p.inimigo && Math.abs(p.z - d.z) < 1.2 && Math.hypot(p.x - d.x, p.y - d.y) < 1.8) this.tiros.splice(this.tiros.indexOf(p), 1);
    for (const e of [...this.inimigos]) {
      if (e.tipo === 'rival' || d.feridos.has(e) || e.z < z0 - .9 || e.z > d.z + .8 || Math.abs(e.x - d.bx) > 2.3) continue;
      d.feridos.add(e); this.tremor = Math.max(this.tremor, .5); if (this.em3d) this.ef.estouro(e.x, 1, e.z + .3, 1.1, 'fogo'); this.ferir(e, e.tipo === 'mestre' ? 13 : 9, true, 'dragao');
      for (let i = 1; i <= 3; i++) this.depois(i * .45, () => { if (!this.inimigos.includes(e)) return; this.ferir(e, 1.5, true, 'dragao'); for (let n = 0; n < 5; n++) this.fx.push({ tipo: 'bola', x: e.x + (R() - .5) * .7, y: e.y + R() * e.alt, z: e.z - .2, vx: 0, vy: 1.4, vz: 0, t: 0, max: .4, r: .18, cor: n % 2 ? '#ff7a1c' : '#ffc247' }); });
    }
    if (rv ? d.z > rv.z - .6 : d.z > 21) { if (!rv) this.explodirFogo(d.x, 1, d.z); this.dragao = null; }
  }
  /** Quem está na mira; sem ninguém nela, o inimigo mais próximo. */
  alvoMirado() { return this.duelo ? this.duelo.rival || null : this.alvoEm(this.mira.x, this.mira.y) || this.alvoPerto(this.mira) || [...this.inimigos].sort((p, q) => p.z - q.z)[0] || null; }
  /** Raio Nascente: o chão se acende sob o alvo e três descargas sobem por ele. */
  _brota(dt) {
    const d = this.brota; if (!d) return; d.t += dt; const vivo = d.e && this.inimigos.includes(d.e);
    if (vivo && !d.rival) { d.x = d.e.x; d.z = d.e.z; }
    if (d.bat < 3 && d.t >= d.ini + d.bat * .2) {
      this.som.tocar(d.bat++ ? 'choque' : 'raio'); this.tremor = Math.max(this.tremor, .55); if (d.bat === 1) { this.clarao = Math.max(this.clarao, .3); this.poeira(d.x, d.z, 5); }
      if (vivo && !this.duelo) this.ferir(d.e, 4.5, true, 'raio');
    }
    if (d.t > d.ini + .75) this.brota = null;
  }
  /** Dragão do Trovão: o céu escurece, ele desce em espiral e se crava no alvo; quem está em volta leva menos. */
  _trovao(dt) {
    const d = this.trovao; if (!d) return; const antes = d.t; d.t += dt;
    if (!d.rival && d.t < .85 && d.e && this.inimigos.includes(d.e)) { d.x = d.e.x; d.z = d.e.z; }
    if (antes < QUEDA && d.t >= QUEDA) {
      this.som.tocar('raio'); this.som.tocar('explosao'); this.tremor = 1; this.congela = .06; this.clarao = Math.max(this.clarao, .45);
      this.raios = { t: .35, alvos: [{ x: d.x, z: d.z }], semente: R() * 1e4 }; this.poeira(d.x, d.z, 6);
      if (this.em3d) this.ef.estouro(d.x, .7, d.z - .2, 1.7, 'sol'); this.fx.push({ tipo: 'anel', x: d.x, y: .3, z: d.z, vx: 0, vy: 0, vz: 0, t: 0, max: .45, r: 3.6, cor: '#ffd873' });
      if (!this.duelo) for (const e of [...this.inimigos]) {
        const q = longe(e, d.x, d.z); if (e === d.e || q > 3.6) continue;
        this.arcos.push({ a: [d.x, .6, d.z - .2], b: [e.x, e.y + e.alt * .5, e.z - .2], t: 0 }); this.ferir(e, 5, true, 'trovao');
      }
      if (!this.duelo && d.e && this.inimigos.includes(d.e)) this.ferir(d.e, 16, true, 'trovao');
    }
    if (d.t > QUEDA + .6) this.trovao = null;
  }
  /** Corpo do Dragão do Trovão: cada nó repete o caminho da cabeça um pouco depois. O que já entrou no chão some. */
  _corpoTrovao(d) {
    const n = [20, 14, 10][this.leve || 0], alto = 4.2 + d.z * .62, nos = [];
    for (let i = 0; i < n; i++) { const s = d.t - i * .62 / n; if (s > QUEDA) continue; const w = (QUEDA - s) / .7, a = w * 6.5 + 1, l = 1.8 * Math.min(1, w * 1.7); nos.push([d.x + Math.sin(a) * l * Math.min(1, w * 3), .35 + (alto - .35) * w, d.z + Math.cos(a) * l * .5 * Math.min(1, w * 3)]); }
    return nos;
  }
  /** Pontos do corpo, da cabeça à cauda, com espaço igual entre eles. */
  _corpo(trilha) { const n = [20, 14, 10][this.leve || 0], nos = [trilha[0]]; for (const p of trilha) { const u = nos[nos.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1], p[2] - u[2]) >= .36 * 20 / n) { nos.push(p); if (nos.length >= n) break; } } return nos.filter(p => p[2] > .7); }
  /** O dragão do rival é um projétil: a cabeça vem reta, para dar para desviar, e o corpo ondula atrás. */
  _corpoTiro(p) { const v = Math.hypot(p.vx, p.vy, p.vz) || 1, n = [18, 13, 9][this.leve || 0]; return Array.from({ length: n }, (_, i) => { const q = i * .4 * 18 / n / v, k = Math.min(1, i / 4); return [p.x - p.vx * q + Math.sin(this.t * 7 - i * .6) * .75 * k, Math.max(.2, p.y - p.vy * q + Math.cos(this.t * 6 - i * .5) * .5 * k), p.z - p.vz * q]; }).filter(q => q[2] > .5); }
  _desDragao(nos) { for (let i = nos.length - 1; i >= 0; i--) { const s = this.proj(...nos[i]); A.bolaFogo(this.c, s.x, s.y, Math.min(this.H * .3, (i ? .48 * (1 - i / nos.length * .7) : .8) * s.e), this.t + i * .3); } }
  /** Lama Movediça: quem pisa afunda e quase para. */
  _lama(dt) {
    this.lamaT = Math.max(0, this.lamaT - dt); const l = this.lama; if (!l) return; if (l.dono && this.duelo?.rival) l.x += (this.duelo.rival.x - l.x) * Math.min(1, dt * 6);
    if ((l.t += dt) > l.max) { this.lama = null; return; }
    if (R() < dt * 9) { const z = l.z0 + R() * (l.z1 - l.z0); this.fx.push({ tipo: 'bola2', x: l.x + (R() - .5) * l.larg * 1.5, y: .05, z, vx: 0, vy: .25, vz: 0, t: 0, max: .5 + R() * .4, r: .08 + R() * .12, cor: '#7a5636' }); }
  }
  _atolado(e) { const l = this.lama; return l && !l.dono && l.t > .3 && l.t < l.max - .4 && e.z > l.z0 && e.z < l.z1 && Math.abs(e.x - l.x) < l.larg; }
  _largar(e) { Object.assign(e, { estado: 'empurrado', t: 0, vz: e.tipo === 'mestre' ? 3 : 8, vx: (R() - .5) * 2 }); }
  _respingo(x, y, z, n) {
    if (this.em3d) for (let i = 0; i < n; i++) this.ef.solta({ k: i % 3 ? 3 : 2, x: x + (R() - .5), y, z: z - .2, vx: (R() - .5) * 5, vy: 2 + R() * 4, vz: 2 + R() * 3, g: 11, max: .4 + R() * .5, r: i % 3 ? .02 + R() * .02 : .22, cresce: i % 3 ? 0 : .8, a: i % 3 ? .9 : .4, cor: i % 2 ? '#bfeaff' : '#f2fcff' });
    else for (let i = 0; i < n / 2; i++) this.fx.push({ tipo: 'bola', x: x + (R() - .5), y, z, vx: (R() - .5) * 5, vy: 2 + R() * 3, vz: 2, t: 0, max: .4 + R() * .3, r: .06 + R() * .1, cor: i % 2 ? '#7cc4e8' : '#eaf8ff' });
  }
  ativo() { return this.modo === 'combate' || this.modo === 'treino' || this.modo === 'duelo'; }
  /** Entre as rodadas do duelo ninguém ataca. */
  pode() { return this.ativo() && this.trava <= 0 && this.presoT <= 0; }
  depois(t, f) { this.atrasos.push({ t, f }); }
  anunciar(nome, kanji, cor) { this.faixa = { nome: t(nome), kanji, cor, t: 0 }; }
  texto(s, x, y, cor, tam = .035) { this.textos.push({ s: t(s), x, y, cor, t: 0, tam }); }
  /* ----- dano ----- */
  /** com: nome do poder, ou o número da arma, que leva a natureza do jogador. */
  ferir(e, d, tec = false, com = null) {
    if (!this.inimigos.includes(e)) return;
    if (e.tipo === 'rival') return this.faiscas(e, '#f6ead0', 3); // quem decide o dano é o aparelho do rival
    const p = this.proj(e.x, e.y + e.alt * .6, e.z);
    if (com !== null && d < 99) {
      const el = ELEMENTO[com] || this.natureza, f = fator(el, e.nat); d *= f * (ELEMENTO[com] === this.natureza ? DOMINIO : 1);
      if (f !== 1 && this.t > this.dicaT) { this.dicaT = this.t + .7; this.texto(f > 1 ? 'Vantagem!' : 'Resistiu', p.x, p.y - this.H * .06, f > 1 ? '#ffd35c' : '#c9d3da', .036); }
    }
    if (e.tipo === 'bruto' && !tec) { d *= .3; this.som.tocar('metal'); this.faiscas(e, '#fff0b8', 5); } else this.som.tocar('acerto');
    e.vida -= d; e.flash = .09; this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.feitos.add('acerto');
    this.pontos += Math.round(10 * d) * Math.min(5, 1 + Math.floor(this.combo / 5)); this.faiscas(e, tec ? '#ffc247' : '#f6ead0', 6);
    if (e.vida <= 0) {
      this.inimigos = this.inimigos.filter(x => x !== e); this.pontos += e.pontos; this.congela = .05; this.tremor = Math.max(this.tremor, .25);
      for (let i = 0; i < 22; i++) this.fx.push({ tipo: i < 9 ? 'fumo' : { macaco: 'folha', sapo: 'bola2', cobra: 'bola2', lesma: 'bola2' }[e.cla] || 'mariposa', x: e.x + (R() - .5), y: e.alt * R(), z: e.z + (R() - .5) * .4, vx: (R() - .5) * 4, vy: 1 + R() * 3, vz: (R() - .5) * 2, t: 0, max: .6 + R() * .9, r: i < 9 ? .25 + R() * .45 : .09 + R() * .07, cor: i < 9 ? A.NANQUIM : e.cla && COR_CLA[e.cla] || (i % 2 ? '#7a2016' : A.CARMIM) }); // desfaz-se em tinta
      if (e.pontos) this.texto(`+${e.pontos}`, p.x, p.y, '#ffc75c');
      if (e.tipo === 'boneco' && !e.perto) this.depois(1.6, () => this.modo === 'treino' && this.criar('boneco', lim(e.x, -2, 2), e.casa ?? e.z));
      if (e.tipo === 'mestre') { this.congela = .25; this.clarao = .6; for (const o of [...this.inimigos]) this.ferir(o, 99, true); }
    }
  }
  /** Repulsão Celeste: a frente da onda avança e arremessa para trás tudo o que alcança. */
  repelir() {
    if (!this.pode() || this.carga?.id !== 'repulsao' || this.carga.t < .2) return false;
    this.duelo?.usou('repulsao');
    this.carga = null; this.recarga = .5; this.onda360 = { t: 0, r: .8, x: this.cam.x, atingidos: new Set() };
    this.som.tocar('repulsao'); this.som.tocar('raio'); this.tremor = 1; this.clarao = Math.max(this.clarao, .3); return true;
  }
  _onda(dt) {
    const o = this.onda360; if (!o) return; o.t += dt; o.r += dt * 34;
    if (o.r < 24) for (let i = 0; i < 3; i++) { const a = .3 + R() * 2.5; this.fx.push({ tipo: 'fumo', x: o.x + Math.cos(a) * o.r, y: .1, z: Math.max(.8, Math.sin(a) * o.r), vx: Math.cos(a) * 6, vy: 1 + R() * 2, vz: Math.sin(a) * 6, t: 0, max: .4 + R() * .4, r: .2 + R() * .25, cor: '#6d6472' }); }
    if (this.duelo) for (const p of [...this.tiros]) if (p.inimigo && Math.hypot(p.x - o.x, p.z) < o.r) { this.tiros.splice(this.tiros.indexOf(p), 1); if (p.k === '0' || p.k === '1') this.duelo.devolver(p); else this.poeira(p.x, p.z, 3); }
    for (const p of this.tiros) if (p.inimigo && Math.hypot(p.x - o.x, p.z) < o.r) Object.assign(p, { inimigo: false, alvo: this.inimigos.includes(p.dono) ? p.dono : null, vel: 30, vx: 0, vy: 0, vz: 30, dano: 3, vida: 2 });
    for (const e of [...this.inimigos]) {
      if (o.atingidos.has(e) || e.preso || e.tipo === 'rival' || Math.hypot(e.x - o.x, e.z) > o.r) continue;
      o.atingidos.add(e); this.feitos.add('empurrou'); e.casa ??= e.z;
      this.ferir(e, e.tipo === 'mestre' ? 4 : 1.5, true, 'repulsao'); if (!this.inimigos.includes(e)) continue;
      Object.assign(e, { estado: 'empurrado', t: 0, vz: { mestre: 9, bruto: 22 }[e.tipo] || 32, vx: lim((e.x - o.x) * 1.4, -4, 4) });
    }
    if (o.t > 1.1) this.onda360 = null;
  }
  _empurrado(e, dt) {
    const T = .95, k = Math.min(1, e.t / T); e.z = Math.min(44, e.z + e.vz * dt); e.vz *= Math.exp(-1.7 * dt); e.x += e.vx * dt; e.y = Math.sin(k * Math.PI) * (e.tipo === 'mestre' ? .5 : 1.7);
    if (e.fatal) for (const o of [...this.inimigos]) if (o !== e && !o.preso && !e.fatal.has(o) && Math.abs(o.x - e.x) < 1.3 && Math.abs(o.z - e.z) < 1) { e.fatal.add(o); this.ferir(o, 5, true); } // derruba quem estava atrás
    if (k < 1) return; e.y = 0; e.t = 0; this.poeira(e.x, e.z, 3);
    if (e.fatal) return this.ferir(e, 999, true);
    if (e.tipo === 'boneco') return this.ferir(e, 99, true);
    e.estado = 'correr'; if (e.tipo === 'mestre') e.alvoZ = 13;
  }
  /** O Tufão acertou em cheio: prende o inimigo, corta girando, vira esfera e o faz sumir. */
  prender(e) {
    e.preso = true; e.y = 0; this.cortes.push({ e, x: e.x, y: e.alt * .55, z: e.z, t: 0, bat: 0, giro: 0, esfera: false });
    this.som.tocar('lua'); this.som.tocar('acerto'); this.congela = .07; this.tremor = Math.max(this.tremor, .5);
  }
  _cortes(dt) {
    for (const k of [...this.cortes]) {
      k.t += dt; k.giro += dt * 26; const vivo = this.inimigos.includes(k.e);
      if (k.t < 1.1) {
        if (vivo && (k.bat -= dt) <= 0) { k.bat = .12; k.e.flash = .05; this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.pontos += 15; this.som.ruido(3800, 1400, .09, .22, 'bandpass', 3); this.faiscas(k.e, R() < .5 ? '#ffd35c' : '#c9ffe2', 7); this.tremor = Math.max(this.tremor, .22); }
      } else {
        if (!k.esfera) { k.esfera = true; this.som.tocar('explosao'); this.tremor = .8; this.clarao = Math.max(this.clarao, .25); }
        if (vivo && k.e.tipo !== 'mestre' && k.e.tipo !== 'rival') k.e.some = Math.max(0, 1 - (k.t - 1.1) / .5);
        if (!k.fim && k.t > 1.7) {
          k.fim = true; if (vivo) { k.e.preso = false; k.e.t = 0; if (k.e.tipo === 'mestre') k.e.estado = 'mirar'; this.ferir(k.e, k.e.tipo === 'mestre' ? 22 : 999, true, 'tufao'); }
          for (const o of [...this.inimigos]) if (o !== k.e && !o.preso && longe(o, k.x, k.z) < 2.6) this.ferir(o, 6, true, 'tufao');
          this.fx.push({ tipo: 'anel', x: k.x, y: k.y, z: k.z, vx: 0, vy: 0, vz: 0, t: 0, max: .5, r: 3.4, cor: '#c9ffe2' });
        }
        if (k.t > 2.05) this.cortes.splice(this.cortes.indexOf(k), 1);
      }
    }
  }
  explodir(x, y, z, raio, dano, cor = ['#7a2418', '#e2583a', '#ffc247', '#fff3c4'], com = 2) {
    this.som.tocar(com === 2 ? 'bomba' : 'explosao'); this.tremor = Math.max(this.tremor, .6); this.clarao = Math.max(this.clarao, .22);
    if (this.em3d) this.ef.estouro(x, y, z, raio, com === 'semente' ? 'sol' : 'fogo');
    else for (let i = 0; i < 30; i++) { const a = R() * 6.28, q = R() * raio * .7; this.fx.push({ tipo: 'bola', x: x + Math.cos(a) * q * .5, y: Math.max(.1, y + (R() - .3) * q), z: z + (R() - .5) * .8, vx: Math.cos(a) * q * 2.2, vy: 1 + R() * 3, vz: 0, t: 0, max: .35 + R() * .45, r: raio * (.12 + R() * .2), cor: cor[i % 4] }); }
    if (!this.em3d) this.fx.push({ tipo: 'anel', x, y, z, vx: 0, vy: 0, vz: 0, t: 0, max: .4, r: raio, cor: cor[3] });
    for (const e of [...this.inimigos]) if (longe(e, x, z) < raio) this.ferir(e, dano, true, com);
  }
  /** A rocha se parte: lascas e pó atingem quem estiver em volta. */
  estilhacar(x, y, z, menos = null) {
    this.som.tocar('rocha'); this.tremor = 1; this.congela = .06; this.poeira(x, z, 12);
    for (let i = 0; i < 20; i++) { const a = R() * 6.28, v = 3 + R() * 6; this.fx.push({ tipo: 'lasca', x, y, z: z - .2, vx: Math.cos(a) * v, vy: 1 + R() * 5, vz: Math.sin(a) * 3, g: 12, t: 0, max: .6 + R() * .5, r: .06 + R() * .16, cor: i % 3 ? '#8d8070' : '#5d544a' }); }
    for (const e of [...this.inimigos]) if (e !== menos && e.tipo !== 'rival' && !e.preso && longe(e, x, z) < 2.8) this.ferir(e, 5, true, 'rocha');
  }
  explodirFogo(x, y, z) {
    this.explodir(x, y, z, 3.8, 6, ['#5e1a12', '#ee7424', '#ffb836', '#fff0b4'], 'fogo'); this.tremor = 1; this.congela = .06; this.som.tocar('fogo');
    if (!this.em3d) for (let i = 0; i < 16; i++) { const a = R() * 6.28, v = 3 + R() * 6; this.fx.push({ tipo: i % 2 ? 'fumo' : 'faisca', x, y: y + .3, z: z - .2, vx: Math.cos(a) * v, vy: 1 + R() * 5, vz: Math.sin(a) * 2, t: 0, max: .5 + R() * .7, r: i % 2 ? .35 + R() * .4 : .07, cor: i % 2 ? '#4a3430' : '#ffb836' }); }
  }
  faiscas(e, cor, n) { for (let i = 0; i < n; i++) this.fx.push({ tipo: 'faisca', x: e.x, y: e.y + e.alt * .6, z: e.z - .3, vx: (R() - .5) * 9, vy: (R() - .3) * 7, vz: -R() * 3, t: 0, max: .2 + R() * .2, r: .05, cor }); }
  poeira(x, z, n) { for (let i = 0; i < n; i++) this.fx.push({ tipo: 'fumo', x: x + (R() - .5) * 4, y: .1, z, vx: (R() - .5) * 3, vy: R() * 1.6, vz: 0, t: 0, max: .5 + R() * .5, r: .2 + R() * .2, cor: '#8a7a5e' }); }
  sofrer(d, nat = null) {
    if (this.modo !== 'combate') return; const f = fator(nat, this.natureza); d *= (f > 1 ? 1.25 : f < 1 ? .8 : 1) * protecao(this); this.vida = Math.max(0, this.vida - d); this.dor = 1; this.tremor = .8; this.combo = 0; this.som.tocar('dano');
    if (!this.vida) this.acabar(false);
  }
  acabar(venceu) { limpar(this); this.modo = 'fim'; this.som.tensao = 0; this.carga = this.sopro = null; this.ui.fim(venceu, this); }
  bloquear() { if (!this.muro) return false; this.muro.vida--; this.som.tocar('pedra'); this.poeira(this.cam.x, 2.1, 6); if (this.muro.vida <= 0) this.muro = null; return true; }
  esquivou() { this.som.tocar('esquiva'); this.texto('Esquiva!', this.W / 2, this.H * .62, '#8be0cf', .045); this.pontos += 50; }

  /* ----- atualização ----- */
  atualizar(real) {
    real = Math.min(real, .05); this.t += real;
    this._maos(real);
    if (this.presoT <= 0) this.cam.x += (lim(this.entrada.lado, -1, 1) * 1.45 - this.cam.x) * Math.min(1, real * (this.lamaT > 0 || this.lentoT > 0 ? 1.6 : 11));
    this.cam.y += (1.55 - lim(this.entrada.baixo, 0, 1) * .75 - this.cam.y) * Math.min(1, real * 11);
    for (const k of ['tremor', 'dor']) this[k] = Math.max(0, this[k] - real * 2.4); this.clarao = Math.max(0, this.clarao - real * 3);
    if (this.faixa && (this.faixa.t += real) > 1.5) this.faixa = null;
    this.textos = this.textos.filter(x => (x.t += real) < 1);
    if (this.congela > 0) { this.congela -= real; return; }
    const dt = real; this._fx(dt);
    if (!this.ativo()) return;
    this.recarga -= dt; this._concentrar(dt); if ((this.comboT -= dt) < 0) this.combo = 0;
    if (this.bombas < 3 && (this.bombaT += dt) > 5) { this.bombas++; this.bombaT = 0; }
    for (const a of [...this.atrasos]) if ((a.t -= dt) <= 0) { this.atrasos.splice(this.atrasos.indexOf(a), 1); a.f(); }
    if (this.carga && (this.carga.t += dt) > 12) { this.ki = Math.min(100, this.ki + this.custo(this.carga.id)); this.carga = null; } // não usou: devolve o Chakra
    if (this.muro) { this.muro.sobe = Math.min(1, this.muro.sobe + dt * 5); if ((this.muro.t -= dt) <= 0) this.muro = null; }
    if (this.veu) { this.veu.sobe = Math.min(1, this.veu.sobe + dt * 4); if ((this.veu.t -= dt) <= 0) this.veu = null; }
    if (this.raios && (this.raios.t -= dt) <= 0) this.raios = null;
    this._veneno(dt); this._marcaCai(dt); this._onda(dt); this._vaga(dt); this._giro(dt); this._dragao(dt); this._trovao(dt); this._brota(dt); this._bolha(dt); this._cinzas(dt); this._lama(dt); this._cortes(dt); this._impacto(dt); this._sopro(dt); this.lentoT = Math.max(0, this.lentoT - dt); passo(this, dt); for (const e of [...this.inimigos]) if (this.ativo()) this._inimigo(e, dt);
    this._tiros(dt); this.duelo?.atualizar(dt);
    if (this.modo === 'treino') {
      if (Math.abs(this.cam.x) > .6) this.feitos.add('esquiva');
      if (this.entrada.maos.length) this.feitos.add('mao');
      const p = TREINO[this.passo]; if (p && this.feitos.has(p[0])) { this.passo++; this.feitos.clear(); if (this.carga && TREINO[this.passo]?.[0] !== 'soltar') this.carga = null; this.som.tocar('selo'); }
    } else if (this.modo === 'combate') {
      if (this.fila.length && (this.proxSpawn -= dt) <= 0 && this.inimigos.length < 6) { this.criar(this.fila.shift()); this.proxSpawn = Math.max(1.1, 2.6 - nivelDe(this.onda) * .25 - roundDe(this.onda) * .1); }
      if (!this.fila.length && !this.inimigos.length && this.onda < ONDAS.length) this.preparar(this.onda + 1); // o próximo clã é pintado no intervalo
      if (!this.fila.length && !this.inimigos.length && (this.espera += dt) > 2) { if (this.onda >= ONDAS.length) this.acabar(true); else { this.vida = Math.min(100, this.vida + (roundDe(this.onda) === POR_CLA ? 40 : 15)); this.proximaOnda(); } }
    }
  }
  /** O Chakra só enche com as mãos juntas e dois dedos para cima (ou a tecla/botão, sem câmera): 2 s de concentração e depois enquanto segurar. */
  _concentrar(dt) {
    const E = this.entrada, quer = !!E.recarrega; this.semKi = Math.max(0, this.semKi - dt);
    if (this.modo === 'treino') { const passo = TREINO[this.passo]?.[0] === 'chakra'; if (passo && !this.treinouKi) { this.treinouKi = true; this.ki = 0; } else if (!passo && this.treinouKi) { this.treinouKi = false; this.ki = 100; } }
    let k = this.concentra; if (this.carga || this.sopro || this.trava > 0 || this.ki >= 100) { this.concentra = null; return; }
    if (!k) { if (quer) this.concentra = { t: 0, falta: 0 }; return; }
    k.falta = quer ? 0 : k.falta + dt; if (k.falta > (E.camera ? Math.max(.5, (E.intervalo || 0) * 3.5) : 0)) { this.concentra = null; return; } // a câmera pode perder uma mão por um instante
    const antes = k.t; if (!k.falta) k.t += dt; if (k.t < CONCENTRA) return;
    if (antes < CONCENTRA) this.som.tocar('carga'); if (!k.falta) this.ki = Math.min(100, this.ki + dt * ENCHE);
    if (this.ki >= 100) { this.concentra = null; this.feitos.add('chakra'); this.som.tocar('selo'); this.texto('Chakra completo!', this.W / 2, this.H * .62, '#8be0cf', .045); }
  }
  get enchendo() { return !!this.concentra && this.concentra.t >= CONCENTRA; }
  /** Círculo em volta da mira: primeiro a concentração, depois o quanto já encheu. */
  _desConcentra() {
    const k = this.concentra; if (!k || k.t < .6) return; const c = this.c, { x, y } = this.mira, r = this.H * .1, cheio = this.enchendo, f = cheio ? this.ki / 100 : k.t / CONCENTRA;
    c.save(); c.lineCap = 'round'; c.lineWidth = this.H * .02; c.strokeStyle = 'rgba(20,24,28,.6)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.lineWidth = this.H * .012; c.strokeStyle = cheio ? '#6fe6d2' : '#f6ead0'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); c.stroke(); c.restore();
  }
  /** Ponto que comanda a mira: a mão, ou o meio entre as duas. */
  _guia(ms, dt) {
    if (ms.length > 1) {
      if (!this._par && this._alvoMao) this._alvoMao.n = -1; // a segunda mão acabou de chegar: sem embalo
      this._par = { x: (ms[0].x + ms[1].x) / 2, y: (ms[0].y + ms[1].y) / 2, t: 0, dif: null }; return this._par;
    }
    const m = ms[0], p = this._par; if (!p) return m;
    // Uma das mãos sumiu: a mira não pula; por um instante ela só acompanha a que ficou e depois vai até ela.
    p.dif ||= { x: p.x - m.x, y: p.y - m.y }; p.t += dt; const f = lim(1 - (p.t - .4) / .3, 0, 1); if (!f) this._par = null;
    return { x: m.x + p.dif.x * f, y: m.y + p.dif.y * f };
  }
  _maos(dt) {
    const ms = this.entrada.maos; if (!ms.length) { this.mira.vel *= .8; this._par = null; return; }
    const m = this._guia(ms, dt);
    // Leituras espaçadas (aparelho lento): a mira continua o movimento da mão entre uma leitura e outra, em vez de parar e saltar.
    const T = this.entrada.camera ? this.entrada.intervalo || .06 : 0, q = this._alvoMao ||= { x: m.x, y: m.y, vx: 0, vy: 0, n: -1, idade: 0 };
    q.idade += dt;
    if (T && q.n !== this.entrada.leitura) {
      const d = Math.hypot(m.x - q.x, m.y - q.y), anda = q.n >= 0 && q.idade < .6 && d > this.H * .006 && d < this.H * .6, t = Math.max(q.idade, .02); // parada ou mão que reapareceu longe: sem embalo
      const embalo = (v, passo) => { const n = anda ? passo / t : 0; return !anda || n * v < 0 ? 0 : v + (n - v) * .7; };
      q.vx = embalo(q.vx, m.x - q.x); q.vy = embalo(q.vy, m.y - q.y); q.x = m.x; q.y = m.y; q.n = this.entrada.leitura; q.idade = 0;
    }
    const f = T > .05 ? Math.min(q.idade + Math.min(.09, T * .4), T * 1.3) * .8 : 0, k = T ? Math.min(1, dt * (T > .05 ? 12 : 16)) : 1, dx = (m.x + (f && q.vx * f) - this.mira.x) * k, dy = (m.y + (f && q.vy * f) - this.mira.y) * k;
    this.mira.x += dx; this.mira.y += dy; this.mira.vel = this.mira.vel * .6 + Math.hypot(dx, dy) / Math.max(dt, .001) / this.H * .4;
  }
  /** Bola de Fogo: cresce na mira por um instante e parte sozinha para o inimigo. */
  _sopro(dt) {
    const s = this.sopro; if (!s) return; s.t += dt; if (s.t < .6) return;
    this.sopro = null; this.recarga = .35; this.tremor = Math.max(this.tremor, .4); this.som.tocar('lancar');
    const m = this.mira, alvo = this.alvoEm(m.x, m.y) || this.alvoPerto(m) || [...this.inimigos].sort((x, y) => x.z - y.z)[0] || null;
    this.atirar({ tipo: 'fogo', dano: 8, vida: 2.4 }, lim(m.x, this.W * .12, this.W * .88), lim(m.y, this.H * .3, this.H * .7), alvo, 0, 15);
  }
  /** Como cada clã avança: o sapo salta, o macaco costura de lado, a cobra serpenteia e dá o bote, a lesma desliza devagar. */
  _jeito(e, dt) {
    if (e.cla === 'sapo') {
      if (e.lama) return { vel: 1, zig: 2, larg: 1.2 };
      const T = e.tipo === 'bruto' ? 1.1 : .85; e.salto = ((e.salto ?? e.zig) + dt / T) % 1; const k = e.salto / .62;
      if (k < 1) { e.y = Math.sin(k * Math.PI) * (e.tipo === 'bruto' ? .8 : 1.25); return { vel: 1.5, zig: 2, larg: 1.5 }; } e.y = 0; return { vel: .12, zig: 1, larg: 1.5 };
    }
    if (e.cla === 'macaco') return { vel: 1.16, zig: 3.6, larg: 2.6 };
    if (e.cla === 'cobra') return { vel: e.z < 7 && e.alvoZ < 4 ? 1.7 : .95, zig: 2.8, larg: 1.5 };
    if (e.cla === 'lesma') return { vel: .72, zig: 1, larg: .8 };
    return { vel: 1, zig: 2, larg: 1.8 };
  }
  /** Só os maiores usam poderes, um de cada vez. */
  _podeConjurar(e) { return (e.tipo === 'bruto' || e.tipo === 'mestre') && this.trava <= 0 && !this.marca && !this.brota && this.presoT <= 0 && !this.tiros.some(p => p.pod) && !this.inimigos.some(o => o.estado === 'conjurar'); }
  _conjurar(e) {
    const P = PODER_INIMIGO[e.nat ||= 'fogo'], p = this.proj(e.x, e.alt * 1.12, e.z); e.estado = 'conjurar'; e.t = 0; e.soltou = false; e.podT = 5;
    this.som.tocar('carga'); this.texto(P.nome, p.x, Math.max(this.H * .2, p.y), '#ffe2a0', .045);
  }
  _soltarPoder(e) {
    const P = PODER_INIMIGO[e.nat]; this.som.tocar(P.som); this.tremor = Math.max(this.tremor, .25);
    if (P.marca) { this.marca = { x: this.cam.x, t: 0, max: P.marca, larg: .75, nat: e.nat, dano: P.dano }; if (e.nat === 'raio') this.brota = { rival: true, e: null, x: this.cam.x, z: 2.8, t: 0, bat: 0, ini: P.marca }; return; }
    this.texto(P.dica, this.W / 2, this.H * .7, '#ffc247', .06); const z = e.z - .6, y = e.alt * .6, T = (z - .45) / P.vel;
    for (const d of P.tiro === 'corte' ? [-1.8, -.9, 0, .9, 1.8] : [0]) this.tiros.push({ tipo: P.tiro, pod: e.nat, inimigo: true, dono: e, x: e.x, y, z, vx: (this.cam.x + d - e.x) / T, vy: (1.45 - y) / T, vz: -P.vel, rot: 0, vida: 5, dano: P.dano, atingidos: new Set() });
  }
  /** Poder de inimigo chegando: véu e muralha seguram, mas os fortes os desfazem. Devolve true quando termina. */
  _chegaPoder(p) {
    const forte = p.tipo !== 'corte', dx = Math.abs(p.x - this.cam.x);
    if (this.veu && p.z < 2.7) { this.engolir(p); if (forte) this.veu = null; return true; }
    if (this.muro && p.z < 2.4) { if (forte) this.muro.vida = 1; this.bloquear(); return true; }
    if (p.z > .5) return false; if (!forte) { if (dx < .45) this.cam.y < 1.15 ? this.esquivou() : this.sofrer(p.dano, p.pod); return true; }
    if (dx >= .85) { this.esquivou(); return true; }
    if (p.tipo === 'fogo') this.ef?.estouro(this.cam.x, .7, 1.9, 1.5, 'fogo'); else this.estilhacar(this.cam.x, .9, 1.9);
    this.sofrer(p.dano, p.pod); return true;
  }
  _marcaCai(dt) {
    const m = this.marca; if (!m || (m.t += dt) < m.max) return; this.marca = null; const bolha = m.nat === 'mare'; if (bolha) { this._respingo(m.x, .3, 2.6, 18); this.som.tocar('mare'); }
    if (this.muro) { this.muro.vida = 1; this.bloquear(); return; }
    if (Math.abs(this.cam.x - m.x) >= m.larg) return this.esquivou();
    this.sofrer(m.dano, m.nat); if (bolha && this.modo === 'combate' && this.soltoT <= 0) { this.presoT = 1.2; this.soltoT = 5; this.carga = this.sopro = null; this.texto('Preso!', this.W / 2, this.H * .62, '#a9e4f7', .05); }
  }
  _veneno(dt) { if (this.veneno > 0) { this.veneno -= dt; if ((this.venenoT -= dt) <= 0) { this.venenoT = 1; this.vida = Math.max(1, this.vida - 2); this.dor = Math.max(this.dor, .3); } } }
  _inimigo(e, dt) {
    e.flash -= dt; e.t += dt; if (e.tipo === 'rival') return this.duelo?.mover(e, dt); if (e.estado === 'empurrado' && !e.preso) return this._empurrado(e, dt); if (e.tipo === 'boneco' || e.preso || e.estado === 'levado') return;
    const f0 = ritmo(this, e); if (f0 < 1) { e.t -= dt * (1 - f0); dt *= f0; } // gelo, rede ou calmaria
    if (this._atolado(e)) { // afunda até as canelas e tudo fica lento, até o ataque
      if (!e.lama) { e.lama = true; this.som.tocar('lama'); this.ferir(e, .5, true, 'lama'); for (let i = 0; i < 6; i++) this.fx.push({ tipo: 'bola2', x: e.x + (R() - .5), y: .1, z: e.z - .2, vx: (R() - .5) * 3, vy: 1.5 + R() * 2, vz: 0, t: 0, max: .45, r: .07 + R() * .06, cor: '#5a3d26' }); if (!this.inimigos.includes(e)) return; }
      e.y += (-.3 - e.y) * Math.min(1, dt * 5); const f = e.tipo === 'mestre' ? .55 : .22; e.t -= dt * (1 - f); dt *= f;
    } else if (e.lama) { e.lama = false; if (e.estado !== 'recuar') e.y = 0; }
    const golpear = () => {
      if (this.bloquear()) return; if (Math.abs(this.cam.x - e.golpeX) > .55) this.esquivou(); else { this.sofrer(e.dano, e.nat); if (e.cla === 'cobra') { this.veneno = 3; this.venenoT = 1; this.texto('Veneno!', this.W / 2, this.H * .42, '#b6e04a', .045); } }
    };
    e.podT = (e.podT ?? .3) - dt;
    if (e.estado === 'correr' && e.tipo === 'bruto' && e.podT <= 0 && e.z > 7 && e.z < 25 && e.y < .05 && this._podeConjurar(e)) this._conjurar(e);
    if (e.estado === 'correr') {
      const j = this._jeito(e, dt); e.fase += dt * (e.vel * 1.9); e.zig += dt * j.zig; const alvoX = (e.alvoZ < 4 ? this.cam.x + e.faixaX * .55 : e.faixaX * 1.9) + (e.z > 7 && (e.tipo === 'batedor' || e.cla === 'cobra') ? Math.sin(e.zig) * j.larg : 0);
      e.x += lim(alvoX - e.x, -3, 3) * dt * 1.8; e.z -= e.vel * j.vel * dt * (nivelDe(this.onda) > 3 ? 1.12 : 1);
      if (e.z <= e.alvoZ) { e.z = e.alvoZ; e.t = 0; if (e.cla === 'sapo' && !e.lama) e.y = 0; e.estado = e.alvoZ < 4 ? 'preparar' : 'mirar'; if (e.estado === 'preparar') { e.golpeX = this.cam.x; this.som.tocar('alerta'); } }
    } else if (e.estado === 'mirar') { // ataque à distância
      e.fase += dt * 2; const ritmo = e.tipo === 'mestre' ? 2.3 : 2.6;
      if (e.t > ritmo && e.tipo === 'mestre' && e.golpes % 3 === 1 && e.podT <= 0 && this._podeConjurar(e)) return this._conjurar(e);
      if (e.t > ritmo) {
        e.t = 0; e.golpes++; e.estado = 'atirou'; this.som.tocar('lancar');
        for (const d of e.tipo === 'mestre' ? [-1.5, 0, 1.5] : [0]) this._tiroInimigo(e, d);
        if (e.tipo === 'mestre') { if (e.golpes % 3 === 0) { e.estado = 'correr'; e.alvoZ = 3.6; } else if (e.golpes % 3 === 2 && this.inimigos.length < 4) { this.criar('batedor', -4, 20); this.criar(R() < .5 ? 'atirador' : 'batedor', 4, 22); } }
      }
    } else if (e.estado === 'atirou') { if (e.t > .3) { e.estado = 'mirar'; e.t = 0; if (e.tipo === 'atirador') e.faixaX = lim(e.faixaX + (R() - .5), -1.2, 1.2); } }
    else if (e.estado === 'conjurar') { e.fase += dt * 2; if (!e.soltou && e.t > 1.15) { e.soltou = true; this._soltarPoder(e); } if (e.t > 1.6 && this.inimigos.includes(e)) { e.estado = e.tipo === 'mestre' ? 'mirar' : 'correr'; e.t = 0; } }
    else if (e.estado === 'preparar') { if (e.t > (e.tipo === 'bruto' ? 1.05 : e.cla === 'cobra' ? .68 : .8)) { e.estado = 'golpe'; e.t = 0; golpear(); } }
    else if (e.estado === 'golpe') { if (e.t > .32) { e.estado = 'recuar'; e.t = 0; e.faixaX = (R() - .5) * 2.2; } }
    else if (e.estado === 'recuar') { const T = .75; e.z += dt * 10; e.y = Math.sin(Math.min(1, e.t / T) * Math.PI) * 1.5; if (e.t > T) { e.y = 0; e.estado = 'correr'; if (e.tipo === 'mestre') { e.alvoZ = Math.max(11, Math.min(13, e.z)); e.estado = 'mirar'; e.t = 0; } } }
  }
  _rastroLesma(e) {
    const c = this.c, a = this.proj(e.x - .45, 0, e.z), b = this.proj(e.x + .45, 0, e.z), z = e.z + 3.2, d = this.proj(e.x + .3, 0, z), f = this.proj(e.x - .3, 0, z), g = c.createLinearGradient(0, a.y, 0, d.y);
    g.addColorStop(0, 'rgba(226,214,244,.42)'); g.addColorStop(1, 'rgba(226,214,244,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(f.x, f.y); c.fill();
  }
  _tiroInimigo(e, d) { const y = e.alt * .7, T = e.z / 9.5; this.tiros.push({ tipo: 0, inimigo: true, dono: e, x: e.x, y, z: e.z - .4, vx: (this.cam.x + d - e.x) / T, vy: (1.4 - y) / T, vz: -9.5, rot: 0, vida: 4, dano: e.dano, atingidos: new Set() }); }
  _tiros(dt) {
    const cheio = dt, lento = calmo(this) && !this.duelo; for (const p of [...this.tiros]) {
      dt = lento && p.inimigo ? cheio * .4 : cheio;
      if (p.busca || p.alvo) {
        if (p.alvo && !this.inimigos.includes(p.alvo)) p.alvo = p.busca ? this.inimigos[Math.floor(R() * this.inimigos.length)] : null;
        if (p.alvo) { const e = p.alvo, dx = e.x - p.x, dy = e.y + e.alt * .6 - p.y, dz = e.z - p.z, n = Math.hypot(dx, dy, dz) || 1, k = p.busca ? Math.min(1, dt * 5) : 1; p.vx += (dx / n * p.vel - p.vx) * k; p.vy += (dy / n * p.vel - p.vy) * k; p.vz += (dz / n * p.vel - p.vz) * k; }
      }
      if (!this.em3d && p.tipo === 'fogo') for (let i = 0; i < 3; i++) this.fx.push({ tipo: 'bola', x: p.x + (R() - .5) * 1.1, y: p.y + (R() - .4) * 1.1, z: p.z - .3, vx: (R() - .5) * 1.5, vy: .6 + R() * 1.6, vz: 2, t: 0, max: .25 + R() * .4, r: .1 + R() * .2, cor: ['#5e1a12', '#c23a20', '#ee7424', '#ffb836'][Math.floor(R() * 4)] });
      if (!this.em3d && p.tipo === 'tufao') for (let i = 0; i < 3; i++) { const a = R() * 6.28, q = 1.1 + R() * .8; this.fx.push({ tipo: 'faisca', x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q * .3, z: p.z, vx: -Math.sin(a) * 6, vy: R() * 1.5, vz: 3, t: 0, max: .25 + R() * .3, r: .035, cor: R() < .3 ? '#ffd98a' : '#b8ffd9' }); }
      const z0 = p.z; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += dt * 16; p.vida -= dt; let fim = p.vida <= 0 || p.z > 60;
      if (p.duelo) { if (this.duelo?.chegada(p, dt) ?? true) fim = true; }
      else if (p.pod) { if (this._chegaPoder(p)) fim = true; }
      else if (p.inimigo) {
        const s = this.proj(p.x, p.y, p.z);
        if (p.z < 5 && p.z > .6 && this.mira.vel > 1.5 && Math.hypot(s.x - this.mira.x, s.y - this.mira.y) < this.H * .16) {
          this.som.tocar('metal'); this.texto('Rebatida!', s.x, s.y, '#ffc75c', .045); this.pontos += 80;
          Object.assign(p, { inimigo: false, alvo: this.inimigos.includes(p.dono) ? p.dono : null, vel: 30, vz: 30, vx: 0, vy: 0, dano: 3, vida: 2 }); continue;
        }
        if (this.veu && p.z < 2.7) { this.engolir(p); fim = true; }
        else if (this.muro && p.z < 2.4) { this.bloquear(); fim = true; }
        else if (p.z < .45) { if (Math.abs(p.x - this.cam.x) < .5 && Math.abs(p.y - this.cam.y) < .42) this.sofrer(p.dano, p.dono?.nat); else if (Math.abs(p.x - this.cam.x) < 1.4) this.esquivou(); fim = true; }
      } else {
        const larg = p.tipo === 'lua' ? 2.7 : p.tipo === 'corte' ? .85 : p.tipo === 'tufao' ? 1.9 : p.tipo === 'fogo' || p.tipo === 'rocha' ? 1.1 : p.tipo === 'semente' ? .9 : .5;
        for (const e of [...this.inimigos]) {
          if (p.atingidos.has(e) || e.z < z0 - .5 || e.z > p.z + .5 || Math.abs(e.x - p.x) > larg * (e.alt / 1.85) || (p.tipo !== 'lua' && p.tipo !== 'tufao' && (p.y < e.y - .2 || p.y > e.y + e.alt + .25))) continue;
          p.atingidos.add(e);
          if (p.tipo === 'lua' || p.tipo === 'corte') { this.ferir(e, p.dano, true, p.tipo); continue; }
          if (p.tipo === 'tufao') { // corta quem está no caminho; prende no alvo ou em quem pegar em cheio
            if (!e.preso && (p.alvo ? p.alvo === e : Math.abs(e.x - p.x) < .7)) { this.prender(e); fim = true; break; }
            this.ferir(e, p.dano, true, 'tufao'); continue;
          }
          fim = true;
          if (p.tipo === 2) { const q = e; this.depois(.4, () => this.explodir(q.x, 1, q.z, 3.1, 5)); this.som.tocar('acerto'); }
          else if (p.tipo === 'rocha') { this.ferir(e, p.dano, true, 'rocha'); this.estilhacar(e.x, e.alt * .5, e.z, e); if (this.inimigos.includes(e)) { e.casa ??= e.z; Object.assign(e, { estado: 'empurrado', t: 0, vz: e.tipo === 'mestre' ? 8 : 16, vx: 0 }); } }
          else if (p.tipo === 'seixo') quebrar(this, p, e);
          else if (p.tipo === 'fogo') { this.ferir(e, p.dano, true, 'fogo'); this.explodirFogo(e.x, e.alt * .5, e.z); }
          else if (p.tipo === 'semente') { this.ferir(e, p.dano, true, 'semente'); this.explodir(e.x, e.alt * .55, e.z, 2.6, 3, ['#a23c1c', '#f08a2c', '#ffc247', '#fff0b8'], 'semente'); }
          else this.ferir(e, p.dano, !!p.busca, p.tipo);
          break;
        }
        if (p.tipo === 'fogo' && !p.atingidos.size && (fim || p.y < .3)) { fim = true; this.explodirFogo(p.x, .6, p.z); }
        if (!fim && p.y < .05 && !p.busca && p.tipo !== 'corte' && p.tipo !== 'lua' && p.tipo !== 'tufao') { fim = true; if (p.tipo === 2) this.explodir(p.x, .5, p.z, 3.1, 5); else if (p.tipo === 'rocha') this.estilhacar(p.x, .5, p.z); else if (p.tipo === 'semente') this.explodir(p.x, .5, p.z, 2.6, 6, undefined, 'semente'); else this.poeira(p.x, p.z, 2); }
      }
      if (fim) { const i = this.tiros.indexOf(p); if (i >= 0) this.tiros.splice(i, 1); }
    }
  }
  _fx(dt) {
    if (this.em3d) this._emitir(dt);
    if (this.fx.length < 90 && R() < dt * 5) this.fx.push({ tipo: 'folha', x: this.cam.x + (R() - .5) * 14, y: 4 + R() * 2, z: 3 + R() * 12, vx: -.8 - R(), vy: -.7 - R() * .5, vz: 0, t: 0, max: 7, r: .06 + R() * .035, cai: true, cor: '#d94b33' });
    for (const p of this.fx) { p.t += dt; if (p.g) p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.cresce) p.r += p.cresce * dt * .3; if (p.cai && p.y < .04) { p.y = .04; p.vx = p.vy = 0; p.chao ??= p.t; } if (p.tipo === 'mariposa') p.vx += Math.sin(p.t * 9 + p.max * 9) * dt * 9; }
    this.fx = this.fx.filter(p => p.t < p.max && p.z > .4 && p.y > -.3); const max = [420, 170, 90][this.leve || 0]; if (this.fx.length > max) this.fx.splice(0, this.fx.length - max);
  }

  /* ----- poderes em 3D ----- */
  /** Ponto do mundo sob a mão, perto da câmera, e o tamanho r (em pixels) convertido para metros. */
  _naMao(x, y, r) { const z = 1.5, q = this.noMundo(x, y, z); return [q.x, q.y, z, r * z / this.f]; }
  _poseCarga() {
    const m = this.mira; if (this.carga?.id === 'rocha') { const k = 1 - Math.pow(1 - Math.min(1, this.carga.t / .7), 3), y = m.y - this.H * .04 + Math.sin(this.t * 2.4) * this.H * .012; return this._naMao(m.x, this.H * 1.15 + (y - this.H * 1.15) * k, this.H * .15); }
    if (this.sopro) { const k = Math.min(1, this.sopro.t / .6); return this._naMao(lim(m.x, this.W * .12, this.W * .88), lim(m.y, this.H * .3, this.H * .7), this.H * .2 * k * k + 3); }
    const k = Math.min(1, this.carga.t / .8); return this._naMao(m.x, m.y - this.H * .06, this.H * (this.carga.id === 'colosso' ? .24 : .13) * k * (1 + Math.sin(this.t * 14) * .03));
  }
  _emitir(dt) {
    const E = this.ef; E.leve = this.leve || 0; E.passo(dt); emitir(this, E, dt);
    for (const p of this.tiros) {
      if (p.tipo === 'fogo') E.rastroFogo(p, dt); else if (p.tipo === 'semente') E.rastroSol(p, dt); else if (p.tipo === 'lua') E.rastroLua(p, dt); else if (p.tipo === 'tufao') E.rastroVento(p.x, p.y, p.z, p.vz, 1.7, dt); else if (p.tipo === 'colosso') E.rastroVento(p.x, p.y, p.z, 0, 1.6, dt, '#8fdcff', '#f0fbff', 1); else if (p.tipo === 'rocha') { if (R() < dt * 40) E.solta({ k: 2, x: p.x + (R() - .5) * .6, y: p.y - .2, z: p.z - .3 * Math.sign(p.vz), vy: -.4, max: .5, r: .16, cresce: .5, cor: '#8a7358', a: .4 }); }
      else if (p.tipo === 'garca' && R() < dt * 14) E.solta({ k: 0, x: p.x, y: p.y, z: p.z, vy: -.3, max: .5, r: .05, cor: '#ffd98a' });
    }
    if (this.cinzas) E.cinzas(this.cinzas, dt);
    if (this.veu) for (let i = E._qtd(110, dt); i--;) { const g = R() < .7; E.solta({ k: g ? 3 : 2, x: (R() - .5) * 6, y: .1 + R() * .15, z: 2.4, vx: (R() - .5) * 1.5, vy: .8 + R() * 1.6, vz: (R() - .3) * 1.5, g: 6, max: .3 + R() * .4, r: g ? .008 + R() * .008 : .12, cresce: g ? 0 : .4, a: g ? .9 : .25, cor: '#dff5ff' }); }
    if (this.bolha) { const b = this.bolha; for (let i = E._qtd(22, dt); i--;) E.solta({ k: 0, x: b.x + (R() - .5) * b.alt * .6, y: b.y - b.alt * .35, z: b.z - .3, vy: .8 + R(), max: .5 + R() * .5, r: .03 + R() * .04, cor: '#c8f2ff', turb: 6 }); }
    for (const k of this.cortes) E.rastroVento(k.x, k.y, k.z - .3, -2, k.esfera ? 1.9 : 1.6, dt, '#7dffc0', '#ffe08a', .6);
    const dr = this.dragao ? this._corpo(this.dragao.trilha) : null, dv = this.tiros.find(p => p.tipo === 'dragao'), corpo = dr?.length ? dr : dv ? this._corpoTiro(dv) : null;
    if (corpo?.length) for (let i = E._qtd(90, dt); i--;) { const q = corpo[Math.floor(R() * corpo.length)]; E.solta({ k: 3, x: q[0] + (R() - .5) * .7, y: q[1] + R() * .5, z: q[2], vx: (R() - .5) * 2, vy: 1 + R() * 2.5, max: .4 + R() * .5, r: .014 + R() * .014, cor: '#ffa63a', turb: 14, arrasto: 1 }); }
    if (this.giro) { const g = this.giro; E.rastroVento(g.x, g.y, g.z, 2, 2.5, dt, '#8fdcff', '#f0fbff', 1); E.rastroVento(g.x, g.y, g.z - .4, 2, 1.7, dt, '#bfeaff', '#ffffff', 1); if (R() < dt * 26) { const a = R() * 6.28; this.fx.push({ tipo: 'folha', x: g.x + Math.cos(a) * 2.4, y: g.y + Math.sin(a) * 2, z: g.z, vx: -Math.sin(a) * 7, vy: Math.cos(a) * 7, vz: 9, t: 0, max: .7, r: .09, cor: '#d94b33' }); } }
    const im = this.impacto; if (im && im.id === 'espiral') E.rastroVento(im.e.x, im.e.y + im.e.alt * .55, im.e.z - .5, -2, .9, dt, '#8fdcff', '#f0fbff', 1);
    for (const v of [this.vaga, this.vagaRival]) if (v) { // espuma e gotas arrancadas da crista
      const [l, h] = this._medidaVaga(v), s = v === this.vaga ? 1 : -1;
      for (let i = E._qtd(170, dt); i--;) { const u = (R() - .5) * 2, g = R() < .7; E.solta({ k: g ? 3 : 2, x: v.x + u * l * .8, y: h * (.8 + R() * .25), z: Math.max(.6, v.z - .1), vx: (R() - .5) * 3, vy: 1 + R() * 3, vz: s * (2 + R() * 6), g: 9, max: .4 + R() * .45, r: g ? .018 + R() * .02 : .16 + R() * .15, cresce: g ? 0 : .7, a: g ? .9 : .35, cor: R() < .5 ? '#c9efff' : '#ffffff' }); }
    }
    if (this.enchendo && this.ativo()) for (const h of this.entrada.maos) { const q = this._naMao(h.x, h.y, this.H * .1); E.juntar(q[0], q[1], q[2], q[3], dt, '#4fd8c4', '#e6fffa'); }
    if ((this.carga || this.sopro) && this.ativo()) {
      const [x, y, z, r] = this._poseCarga(), id = this.sopro ? 'fogo' : this.carga.id;
      if (id === 'repulsao') { for (const h of this.entrada.maos) { const q = this._naMao(h.x, h.y, this.H * .1); E.juntar(q[0], q[1], q[2], q[3], dt * .6, '#ffc247', '#fff2c0'); } }
      else E.juntar(x, y, z, Math.max(r, .08), dt, ...{ fogo: ['#ff8a2c', '#ffd35c'], semente: ['#ffc247', '#fff0b8'], lua: ['#5ff0dc', '#e0fffa'], tufao: ['#7dffc0', '#ffe08a'], espiral: ['#8fdcff', '#f0fbff'], punho: ['#ffc23a', '#fff3c0'], colosso: ['#8fdcff', '#f0fbff'], rocha: ['#c9a877', '#e8d9b8'], granito: ['#a8947c', '#e0cfb4'] }[id]);
      if (id === 'fogo') for (let i = E._qtd(60, dt); i--;) E.solta({ k: 1, x: x + (R() - .5) * r, y: y + R() * r * .6, z, vx: (R() - .5) * .3, vy: .5 + R() * .7, max: .2 + R() * .25, r: r * (.3 + R() * .3), cor: '#ff7a1a' });
    }
  }
  /** Meia largura e altura do vagalhão: cresce ao sair e se desfaz no fim. */
  _medidaVaga(v) { const fim = v.vel ? 0 : this.duelo ? 11.5 : 26, some = v.vel ? 1 : lim((fim - v.z) / 4, 0, 1); return [5 + v.z * .8, (v.vel ? 2.3 : 2.5 * lim((v.z - .8) / 4.5, .2, 1)) * (.25 + .75 * some), some]; }
  /** Monta a lista do que existe em 3D neste quadro e devolve a imagem pronta (ou null). */
  _efeitos() {
    const E = this.ef, t = this.t, H = this.H, D = this.duelo, rv = D?.rival; E.inicio(this.leve); pintar(this, E, t);
    const plano = (p, arfa, rola) => { const { d, l } = this._base(p), Z = [d[0] * Math.cos(arfa), Math.sin(arfa), d[2] * Math.cos(arfa)], X = [l[0] * Math.cos(rola), Math.sin(rola), l[2] * Math.cos(rola)]; return { X, Z, Y: [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]] }; };
    for (const p of this.tiros) {
      if (p.z < .3) continue; const o = [p.x, p.y, p.z];
      if (p.tipo === 'fogo') { const v = Math.sign(p.vz) || 1; E.fogo(...o, .82, t, [0, 1.1, 2.6 * v]); }
      else if (p.tipo === 'semente') E.sol(...o, .5, t);
      else if (p.tipo === 'lua') { const b = plano(p, .4, Math.sin(p.rot * .25) * .12); for (let i = this.leve ? 0 : 2; i >= 0; i--) { const q = i * .03; E.lua([p.x - p.vx * q, p.y - p.vy * q, Math.max(.4, p.z - p.vz * q)], b.X, b.Y, b.Z, 1, i ? .3 / i : 1); } }
      else if (p.tipo === 'tufao') { const b = plano(p, .42, -.24); E.tufao(o, b.X, b.Z, b.Y, 1, p.rot * 1.2); }
      else if (p.tipo === 'colosso') E.gigante(...o, 1.15, t * 9); else if (p.tipo === 'rocha') E.rocha(...o, .62, p.rot * .3, .5); else if (p.tipo === 'dragao') E.dragao(this._corpoTiro(p), .62, t, [p.vx, p.vy, p.vz]);
      else if (p.tipo === 'garca') E.garca(o, p.vx, p.vz, .34, p.rot);
      else if (p.tipo === 1) { const b = plano(p, .6, -.4), g = p.rot * 1.3, c = Math.cos(g), s = Math.sin(g); E.arma(1, o, b.X.map((v, i) => v * c + b.Z[i] * s), b.Y, b.X.map((v, i) => -v * s + b.Z[i] * c), .8, t); }
      else if (typeof p.tipo === 'number') { const { d, l, u } = this._voo(p); E.arma(p.tipo, o, l, u, d, 1.15, t); }
      if (typeof p.tipo === 'number' && p.z > 1.6) { const n = this.natureza, cor = p.inimigo ? '#ff6a4a' : NATUREZAS[n].cor, k = .05; E.risco(o, [p.x - p.vx * k, p.y - p.vy * k, Math.max(.4, p.z - p.vz * k)], .05, cor, .55); }
    }
    for (const k of this.cortes) {
      if (k.t < 1.25) { const b = plano({ vx: 0, vy: 0, vz: 1 }, .42 + Math.sin(k.t * 9) * .07, .2); E.tufao([k.x, k.y, k.z - .55], b.X, b.Z, b.Y, .95, k.giro); }
      if (k.esfera) { const q = Math.min(1, (k.t - 1.1) / .5); E.casca(k.x, k.y, k.z - .1, .3 + 1.7 * (1 - Math.pow(1 - q, 3)), t * 5, lim((2.05 - k.t) / .3, 0, 1), '#1fc98c', '#ffe08a'); }
    }
    const im = this.impacto; if (im) { if (im.id === 'granito') E.granito(im.e.x, im.e.y + im.e.alt * .5, im.e.z - .9 + im.t * 1.6, .42, t); else if (im.id === 'punho') { E.punho(im.e.x, im.e.y + im.e.alt * .5, im.e.z - .5, .46 * (1 + im.t * .7), t); E.descarga(im.e.x, im.e.y, im.e.z - .25, im.e.alt, t); } else E.espiral(im.e.x, im.e.y + im.e.alt * .52, im.e.z - .55, .42 * (1 + im.t * 1.5), im.giro); }
    if (this.dragao) E.dragao(this._corpo(this.dragao.trilha), .62 * lim(this.dragao.t / .35, .3, 1), t);
    if (this.brota) { const d = this.brota; E.brota(d.x, d.z, d.t / d.ini, lim((d.ini + .75 - d.t) / .25, 0, 1), t); }
    if (this.trovao) E.trovao(this._corpoTrovao(this.trovao), .5 + this.trovao.z * .022, t, this.trovao.t < QUEDA);
    if (this.giro) { const g = this.giro, k = lim(g.t / .45, .25, 1); E.gigante(g.x, g.y, g.z, 2.5 * k, t * 9, lim((21.5 - g.z) / 2, 0, 1)); }
    for (const a of this.arcos) E.arco(a.a, a.b, .035, .5, t, 1 - a.t / .4);
    for (const v of [this.vaga, this.vagaRival]) if (v) { const [l, h, a] = this._medidaVaga(v); E.vaga(v.x, v.z, l, h, a, v === this.vaga ? 1 : -1); }
    const o = this.onda360; if (o) E.onda(o.x, o.r, lim(1.25 - o.t / .9, 0, 1));
    if (this.bolha) { const b = this.bolha, k = Math.min(1, b.t / .3); E.bolha(b.x, b.y, b.z - .1, b.alt * .74 * k * (1 + Math.sin(t * 5) * .025), t); }
    if (this.presoT > 0) E.bolha(this.cam.x, this.cam.y, 1.6, 1.25, t);
    if (this.veu) E.veu(0, 2.5, 3.6, 2.9 * this.veu.sobe, lim(this.veu.t / .5, 0, 1)); if (rv && D.remoto.w) E.veu(rv.x, rv.z - 1.1, 1.7, 2.5, 1);
    if (this.muro) E.muralha(0, 2.2, this.muro.sobe, this.muro.vida);
    if (rv && D.remoto.m > 0) E.muralha(rv.x, rv.z - 1, 1.25, D.remoto.m, true);
    if (this.raios) for (const a of this.raios.alvos.length ? this.raios.alvos : [{ x: 0, z: 12 }]) E.raio(a.x, a.z, this.raios.semente + Math.floor(t * 22) * 7 + a.x * 90 + 50, Math.min(1, this.raios.t * 3.5));
    const carga = (id, x, y, z, r) => {
      if (id === 'fogo') E.fogo(x, y, z, r, t); else if (id === 'semente') E.sol(x, y, z, r * .85, t); else if (id === 'espiral') E.espiral(x, y, z, r, t * 16); else if (id === 'punho') E.punho(x, y, z, r, t); else if (id === 'colosso') E.gigante(x, y, z, r, t * 9); else if (id === 'rocha') E.rocha(x, y, z, r, t * .5, 1); else if (id === 'granito') E.granito(x, y, z, r, t);
      else if (id === 'lua') { const g = Math.sin(t * 5) * .12, c = Math.cos(g), s = Math.sin(g); E.lua([x, y - r * .8, z], [c, s, 0], [0, -.4, .92], [-s * .92, c * .92, .4], r * .72); }
      else if (id === 'tufao') E.tufao([x, y, z], [1, -.16, 0], [-.12, .5, .86], [0, .86, -.5], r * .95, t * 11); else if (id === 'repulsao') E.palma(x, y, z, r * .8, t);
    };
    if (rv && (D.remoto.k || (D.ele && !D.ele.feito))) carga(D.ele && !D.ele.feito ? D.ele.k : D.remoto.k, rv.x - .62, 1.5 * (1 - .32 * (rv.baixo || 0)), rv.z - .4, .42);
    for (const e of this.inimigos) if (e.estado === 'conjurar' && !e.soltou) { const k = lim(e.t / .8, .15, 1), q = [e.x - e.alt * .32, e.y + e.alt * .62, e.z - .5], r = .5 * k, id = PODER_INIMIGO[e.nat].mao; id === 'bolha' ? E.bolha(...q, r, t) : carga(id, ...q, r); }
    if (this.ativo() || this.modo === 'pausa') {
      if (this.sopro) carga('fogo', ...this._poseCarga());
      if (this.carga?.id === 'repulsao') { const k = Math.min(1, this.carga.t / .8); for (const h of this.entrada.maos) carga('repulsao', ...this._naMao(h.x, h.y, H * .12 * k)); } else if (this.carga) carga(this.carga.id, ...this._poseCarga());
    }
    for (const p of this.fx) { // impactos do jogo viram partículas com volume
      const f = 1 - p.t / p.max, v = p.t / p.max, s = p.max * 7 % 1;
      if (p.tipo === 'racha') continue; if (p.tipo === 'fumo') E.brilho(2, p.x, p.y, p.z, p.r * 1.7, p.cor, .8, s, v); else if (p.tipo === 'lasca') E.rocha(p.x, p.y, p.z, p.r * Math.min(1, f * 3), p.t * 9 + p.max * 40, 0); else if (p.tipo === 'bola') E.brilho(0, p.x, p.y, p.z, p.r * 1.8 * f, p.cor, .9);
      else if (p.tipo === 'faisca') E.risco([p.x, p.y, p.z], [p.x - p.vx * .035, p.y - p.vy * .035, p.z], .022, p.cor, f); else if (p.tipo === 'anel') E.brilho(4, p.x, p.y, p.z, p.r * (1.2 - f), p.cor, f, s);
    }
    return E.pintar(this);
  }
  /** Cola os poderes na cena; antes, a luz deles ilumina o chão e quem está perto. */
  _colar(img) {
    const c = this.c; c.save(); c.globalCompositeOperation = 'lighter';
    for (const l of this.ef.luzes.slice(0, [8, 4, 2][this.leve || 0])) {
      const q = this.proj(l.x, 0, l.z), s = this.proj(l.x, l.y, l.z), r = Math.min(this.W * .7, l.raio * q.e), h = A.clarao(l.cor);
      c.globalAlpha = lim(.5 * l.f, 0, .8); c.drawImage(h, q.x - r, q.y - r * .2, r * 2, r * .4); c.globalAlpha = lim(.2 * l.f, 0, .4); c.drawImage(h, s.x - r * .8, s.y - r * .8, r * 1.6, r * 1.6);
    }
    c.restore(); c.drawImage(img, 0, 0, this.W, this.H);
  }

  /* ----- desenho ----- */
  desenhar() {
    const { c, W, H } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    const tr = this.calmo ? 0 : this.tremor * this.tremor * H * .02; c.translate((R() - .5) * tr, (R() - .5) * tr);
    if (!this.calmo) A.respirar(this.t);
    A.desenharFundo(c, this.fundo, W, H, this.hor, this.cam.x, (x, y, z) => this.proj(x, y, z), this.cam.y);
    if (this.trovao) this._desNuvens(this.trovao);
    const E = this.em3d ? this._efeitos() : null, plano2d = !this.em3d;
    const itens = [...(this.leve > 1 ? A.OBJETOS.filter(o => o.z < 24) : A.OBJETOS).map(o => ({ z: o.z, f: () => { const p = this.proj(o.x, 0, o.z); if (p.x > -W * .5 && p.x < W * 1.5) A.desenharObjeto(c, o, p); } })),
      ...this.inimigos.map(e => ({ z: e.z, f: () => this._desInimigo(e) })), ...(plano2d ? [] : E ? [{ z: Math.max(.3, this.ef.perto - .02), f: () => this._colar(E) }] : []), ...this.tiros.map(p => ({ z: p.z, f: () => this._desTiro(p) })), ...this.fx.map(p => p.tipo === 'racha' ? { z: 87, f: () => this._desRacha(p) } : { z: p.z, f: () => this._desFx(p) })];
    if (this.cinzas) itens.push({ z: 88, f: () => this._desCinzas(this.cinzas) });
    if (this.lama) itens.push({ z: 90, f: () => this._desLama(this.lama) }); if (this.lamaT > 0) itens.push({ z: 89, f: () => this._desLama({ x: this.cam.x, z0: 1.2, z1: 4.2, larg: 2.6, t: 5 - this.lamaT, max: 5 }) });
    if (this.dragao?.trilha.length && plano2d) itens.push({ z: this.dragao.z - 1, f: () => this._desDragao(this._corpo(this.dragao.trilha)) });
    if (this.brota && plano2d) itens.push({ z: this.brota.z - .1, f: () => { const d = this.brota; for (let i = 0; i < 5; i++) { const x = d.x + (i - 2) * .35, a = this.proj(x, 0, d.z), b = this.proj(x + (i - 2) * .3, d.t < d.ini ? .3 : 2.6 + R(), d.z); this._faisca(a.x, a.y, b.x, b.y, 1, 1.5); } } });
    if (this.trovao && plano2d) itens.push({ z: this.trovao.z - .1, f: () => { const ps = this._corpoTrovao(this.trovao).map(p => this.proj(...p)); for (let i = 1; i < ps.length; i++) this._faisca(ps[i - 1].x, ps[i - 1].y, ps[i].x, ps[i].y, 1, 2.4); } });
    if (plano2d && this.veu) itens.push({ z: 2.5, f: () => this._desVeu(0, 2.5, 3.6, lim(this.veu.t / .5, 0, 1)) });
    if (plano2d && this.bolha) itens.push({ z: this.bolha.z - .2, f: () => { const q = this.proj(this.bolha.x, this.bolha.y, this.bolha.z); this._desBolha(q.x, q.y, q.e * this.bolha.alt * .74); } });
    if (plano2d && this.presoT > 0) itens.push({ z: 1, f: () => this._desBolha(W / 2, H * .5, H * .62) });
    if (this.giro && plano2d) itens.push({ z: this.giro.z, f: () => { const g = this.giro, q = this.proj(g.x, g.y, g.z); A.concha(c, q.x, q.y, Math.min(H * .6, 2.3 * q.e), this.t * 12, 0, -.2); } });
    const o = this.onda360; if (o && plano2d) itens.push({ z: o.r * .75, f: () => A.ondaCeleste(c, (a, y, r) => { const q = this.proj(o.x + Math.cos(a) * r, y, Math.max(.45, Math.sin(a) * r)); return [q.x, q.y]; }, o.r, this.t, lim(1.25 - o.t / .9, 0, 1)) });
    if (plano2d) for (const k of this.cortes) itens.push({ z: k.z - .6, f: () => this._desCorte(k) });
    if (plano2d) for (const p of pedrasDe(this)) itens.push({ z: p.z, f: () => { const s = this.proj(p.x, p.y, p.z); if (p.sel) A.borrao(c, s.x, s.y, p.r * s.e * 1.7, '#ffb04a', 1); this._desRocha(s.x, s.y, p.r * s.e * (p.sel ? 1.18 : 1), p.g); } });
    if (plano2d) { for (const v of [this.vaga, this.vagaRival]) if (v) itens.push({ z: v.z, f: () => this._desVaga(v) }); for (const a of this.arcos) itens.push({ z: a.b[2] - .1, f: () => { const p = this.proj(...a.a), q = this.proj(...a.b); this._faisca(p.x, p.y, q.x, q.y, 1 - a.t / .4); } }); }
    const im = this.impacto; if (im && plano2d) itens.push({ z: im.e.z - .5, f: () => { const q = this.proj(im.e.x, im.e.y + im.e.alt * .55, im.e.z); if (im.id === 'punho') return this._desPunho(q.x, q.y, H * .16); if (im.id === 'granito') return this._desRocha(q.x, q.y, H * .15, im.t * 4); A.concha(c, q.x, q.y + H * .05, Math.min(H * .34, H * .15 * (1 + im.t * 1.7)), im.giro, 0, -.4); } });
    if (this.muro && plano2d) itens.push({ z: 2.2, f: () => this._desMuro() });
    const D = this.duelo, rv = D?.rival; if (plano2d && rv && D.remoto.w) itens.push({ z: rv.z - 1.1, f: () => this._desVeu(rv.x, rv.z - 1.1, 1.7, 1) });
    if (plano2d && rv && D.remoto.m > 0) itens.push({ z: rv.z - 1, f: () => this._desMuro(rv.x, rv.z - 1, { vida: D.remoto.m, sobe: 1 }) });
    if (plano2d && rv && D.remoto.k) itens.push({ z: rv.z - .2, f: () => this._desCargaRival(rv, D.remoto.k) });
    if (plano2d && rv && D.ele && !D.ele.feito) itens.push({ z: rv.z - .3, f: () => this._desCargaRival(rv, D.ele.k) });
    if (plano2d) for (const e of this.inimigos) if (e.estado === 'conjurar' && !e.soltou) itens.push({ z: e.z - .2, f: () => { const id = PODER_INIMIGO[e.nat].mao; if (id !== 'bolha') return this._desCargaRival(e, id); const q = this.proj(e.x - e.alt * .32, e.alt * .62, e.z - .2); this._desBolha(q.x, q.y, q.e * .45); } });
    const M = D?.marca || this.marca; if (M) itens.push({ z: 2.4, f: () => { const q = this.proj(M.x, 0, 2.4), r = q.e * .8, k = M.t / M.max; c.lineWidth = 6; for (const [f, cor] of [[1, A.NANQUIM], [.94, '#ffc247'], [k, '#fff0b8']]) { c.strokeStyle = cor; c.beginPath(); c.ellipse(q.x, q.y, r * f, r * f * .28, 0, 0, 7); c.stroke(); } this._letra(t('Saia daí!'), q.x, this.H * .7, H * .06, '#ffc247'); } });
    itens.sort((a, b) => b.z - a.z).forEach(i => i.f());
    if (this.raios && plano2d) this._desRaios();
    if (!(this.leve > 1)) A.envelhecer(c, this.fundo);
    if (plano2d && (this.carga || this.sopro) && !this.calmo) this._linhas(this.carga ? .3 : .5);
    if (rv && !this.duelo.encerrada && D.remoto.maos.length) this._desSinaisRival(rv, D.remoto);
    if (this.ativo() || this.modo === 'pausa') this._desMaos();
    if (this.dor > 0) { const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(178,40,28,0)'); g.addColorStop(1, `rgba(178,40,28,${this.dor * .75})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (this.clarao > 0) { c.fillStyle = `rgba(255,248,224,${this.clarao * (this.calmo ? .25 : .7)})`; c.fillRect(-20, -20, W + 40, H + 40); }
    for (const x of this.textos) this._letra(x.s, x.x, x.y - x.t * H * .06, H * x.tam, x.cor, Math.min(1, (1 - x.t) * 3));
    if (this.faixa) this._desFaixa();
  }
  _letra(s, x, y, tam, cor, alfa = 1) { const c = this.c; c.save(); c.globalAlpha = alfa; c.font = `${tam}px "Yuji Syuku", "Yu Mincho", serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = tam * .22; c.strokeStyle = A.NANQUIM; c.strokeText(s, x, y); c.fillStyle = cor; c.fillText(s, x, y); c.restore(); }
  _desInimigo(e) {
    if (e.cla === 'lesma' && e.y < .2) this._rastroLesma(e);
    const c = this.c, s = this.proj(e.x, 0, e.z), p = this.proj(e.x, e.y, e.z), k = e.alt * p.e / 200;
    c.fillStyle = 'rgba(19,32,38,.32)'; c.beginPath(); c.ellipse(s.x, s.y, 52 * k, 11 * k, 0, 0, 7); c.fill();
    c.save(); if (e.some !== undefined) c.globalAlpha = e.some; c.translate(p.x, p.y); c.scale(k, k * (1 - .32 * (e.baixo || 0))); if (e.estado === 'empurrado') { c.translate(0, -90); c.rotate(Math.sin(Math.min(1, e.t / .95) * Math.PI) * (e.vx < 0 ? -.7 : .7)); c.translate(0, 90); } e.tipo === 'boneco' ? A.desenharBoneco(c, e) : A.mostrarInimigo(c, e, this.t); c.restore();
    if (e.tipo === 'rival' ? this.duelo?.ele && !this.duelo.ele.feito : e.estado === 'preparar') this._letra('!', p.x, p.y - 238 * k, this.H * .09, '#ffc247');
    if (e.vida < e.max && e.tipo !== 'mestre' && e.tipo !== 'rival') { const w = 70 * k, y = p.y - 246 * k; c.fillStyle = A.NANQUIM; c.fillRect(p.x - w / 2 - 2, y - 2, w + 4, 9); c.fillStyle = '#e2583a'; c.fillRect(p.x - w / 2, y, w * Math.max(0, e.vida / e.max), 5); }
    const nat = NATUREZAS[e.nat]; if (nat && e.some === undefined) { const r = Math.max(8, 15 * k), y = p.y - (e.tipo === 'mestre' ? 236 : 268) * k; c.beginPath(); c.arc(p.x, y, r, 0, 7); c.fillStyle = nat.cor; c.fill(); c.lineWidth = Math.max(1.5, r * .14); c.strokeStyle = '#fff4dc'; c.stroke(); c.font = `${r * 1.3}px "Yuji Boku", "Yu Mincho", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fffaf0'; c.fillText(nat.kanji, p.x, y + r * .06); c.textBaseline = 'alphabetic'; }
  }
  /** Duelo: os sinais que o rival está fazendo, acima dele. Os já aceitos ficam menores, à esquerda. */
  _desSinaisRival(e, { maos, seq }) {
    const c = this.c, p = this.proj(e.x, e.y, e.z), k = e.alt * p.e / 200, h = this.H * .085, ant = maos.length > 1 && seq.at(-1) === maos[0] && maos[0] === maos[1] ? seq.slice(0, -1) : seq;
    const larg = (l, a) => a * (l.length > 1 ? 1.5 : .75), pq = h * .62, w = larg(maos, h) + ant.length * (larg([0, 0], pq) + h * .08) + h * .3, y = Math.max(this.H * .13 + h, p.y - 300 * k), x0 = lim(p.x - w / 2, 8, this.W - w - 8);
    c.save(); c.globalAlpha = .9; c.fillStyle = A.PAPEL; c.strokeStyle = A.NANQUIM; c.lineWidth = Math.max(2, h * .05); c.beginPath(); c.roundRect(x0, y - h * 1.08, w, h * 1.16, h * .16); c.fill(); c.stroke(); c.globalAlpha = 1;
    let x = x0 + h * .15; for (const s of ant) { c.globalAlpha = .65; c.drawImage(A.sinalPintado([s, s]), x, y - pq * 1.05, pq * 1.5, pq); x += pq * 1.5 + h * .08; } c.globalAlpha = 1;
    c.drawImage(A.sinalPintado(maos), x, y - h, larg(maos, h), h); c.restore();
  }
  _desCorte(k) {
    const c = this.c, s = this.proj(k.x, k.y, k.z);
    if (k.t < 1.25) A.tufao3d(c, this._plano({ x: k.x, y: k.y, z: k.z, vx: 0, vy: 0, vz: 1 }, .42 + Math.sin(k.t * 9) * .07, .2, .9), lim(s.e * .025, 1.5, 7), k.giro);
    if (k.esfera) { const q = Math.min(1, (k.t - 1.1) / .5), sai = lim((2.05 - k.t) / .3, 0, 1); A.esferaVento(c, s.x, s.y, Math.min(this.H * .75, (.3 + 2 * (1 - Math.pow(1 - q, 3))) * s.e), k.t, sai); }
  }
  _desTiro(p) {
    const c = this.c, s = this.proj(p.x, p.y, p.z); if (p.z < .3) return;
    if (this.em3d) { if (p.inimigo && typeof p.tipo === 'number') { const r = Math.min(this.H * .2, .5 * s.e); c.strokeStyle = 'rgba(255,96,62,.85)'; c.lineWidth = Math.max(2, r * .07); c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.stroke(); } return; }
    if (COR_TIRO[p.tipo]) return A.borrao(c, s.x, s.y, Math.min(60, (p.tipo === 'corte' ? .5 : .22) * s.e), COR_TIRO[p.tipo], 1);
    if (p.tipo === 'fogo') return A.bolaFogo(c, s.x, s.y, Math.min(this.H * .42, 1.05 * s.e), this.t);
    if (p.tipo === 'semente') return A.flor(c, s.x, s.y, Math.min(this.H * .3, .55 * s.e), this.t * 2);
    if (p.tipo === 'tufao') return A.tufao3d(c, this._plano(p, .4, -.24), lim(s.e * .025, 1.5, 8), p.rot * 1.2);
    if (p.tipo === 'lua') return A.crescente3d(c, this._plano(p, .42, Math.sin(p.rot * .25) * .12));
    if (p.tipo === 'dragao') return this._desDragao(this._corpoTiro(p));
    if (p.tipo === 'colosso') return A.concha(c, s.x, s.y, Math.min(this.H * .5, 1.2 * s.e), this.t * 12, 0, -.3);
    if (p.tipo === 'seixo') return this._desRocha(s.x, s.y, Math.min(this.H * .2, (p.r || .15) * s.e), p.rot * .4);
    if (p.tipo === 'rocha') return this._desRocha(s.x, s.y, Math.min(this.H * .4, .65 * s.e), p.rot * .3);
    if (p.tipo === 'garca') return A.garca(c, s.x, s.y, Math.min(70, .34 * s.e), p.rot, p.vx > 0 ? 1 : -1);
    const tam = Math.min(this.H * .28, (p.inimigo ? .75 : .55) * s.e);
    if (p.inimigo) { c.strokeStyle = 'rgba(226,88,58,.9)'; c.lineWidth = Math.max(2, tam * .07); c.beginPath(); c.arc(s.x, s.y, tam * .75, 0, 7); c.stroke(); }
    else { const q = this.proj(p.x - p.vx * .035, p.y - p.vy * .035, p.z - p.vz * .035); if (p.z > 2) { c.strokeStyle = 'rgba(246,234,208,.65)'; c.lineWidth = Math.max(1.5, tam * .16); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(s.x, s.y); c.stroke(); } }
    const borda = lim(tam * .045, 1.2, 7);
    if (p.tipo === 1) A.shuriken3d(c, this._plano(p, .55, -.38, .8), borda, p.rot * 1.3); else A.kunai3d(c, this._eixo(p, 1.15), borda, p.tipo === 2, this.t);
  }
  /** Base 3D alinhada ao voo: comprimento na direção da velocidade, lado na horizontal. */
  _base(p, arfa = 0, guina = 0) {
    const v = Math.hypot(p.vx, p.vz), a = Math.atan2(p.vy, v) + arfa, g = Math.atan2(p.vx, p.vz) + guina, d = [Math.sin(g) * Math.cos(a), Math.sin(a), Math.cos(g) * Math.cos(a)], h = Math.hypot(d[0], d[2]) || 1, l = [d[2] / h, 0, -d[0] / h];
    return { d, l, u: [d[1] * l[2] - d[2] * l[1], d[2] * l[0] - d[0] * l[2], d[0] * l[1] - d[1] * l[0]] };
  }
  /** Kunai no ar: sai da mão torta e se endireita em ~0,2 s; depois segue reta, com a ponta no alvo.
      Sobra só um fio de ângulo para cima, sem desvio para os lados: vista exatamente por trás, ela viraria um ponto. */
  _voo(p) {
    const q = p.inimigo ? 0 : Math.pow(1 - Math.min(1, p.rot / 16 / .22), 2), b = this._base(p, p.inimigo ? -.16 : .16 + .5 * q, -.55 * q), r = -.9 * q, c = Math.cos(r), n = Math.sin(r), k = b.u[1] < 0 ? -1 : 1, u = b.u.map(v => v * k);
    return { d: b.d, l: b.l.map((v, i) => v * c + u[i] * n), u: u.map((v, i) => v * c - b.l[i] * n) };
  }
  _eixo(p, tam) {
    const { d, l, u } = this._voo(p), s = tam;
    return (a, b, k) => { const q = this.proj(p.x + l[0] * a * tam + u[0] * b * s + d[0] * k * tam, p.y + l[1] * a * tam + u[1] * b * s + d[1] * k * tam, Math.max(.3, p.z + l[2] * a * tam + u[2] * b * s + d[2] * k * tam)); return [q.x, q.y]; };
  }
  /** Plano quase horizontal: levanta a frente (arfa) e tomba para o lado (rola), em radianos. */
  _plano(p, arfa, rola, tam = 1) {
    const { d, l } = this._base(p), f = [d[0] * Math.cos(arfa), Math.sin(arfa), d[2] * Math.cos(arfa)], r = [l[0] * Math.cos(rola), Math.sin(rola), l[2] * Math.cos(rola)];
    return (x, y, h = 0) => { const q = this.proj(p.x + (r[0] * x + f[0] * y) * tam, p.y + (r[1] * x + f[1] * y + h) * tam, Math.max(.3, p.z + (r[2] * x + f[2] * y) * tam)); return [q.x, q.y]; };
  }
  _desFx(p) {
    if (p.tipo === 'bola2' || (p.tipo === 'lasca' && !this.em3d)) { const c = this.c, s = this.proj(p.x, p.y, p.z), r = Math.min(60, p.r * s.e), f = 1 - p.t / p.max; c.globalAlpha = Math.min(1, f * 2); c.fillStyle = p.cor; c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,215,170,.35)'; c.beginPath(); c.arc(s.x - r * .3, s.y - r * .35, r * .3, 0, 7); c.fill(); c.globalAlpha = 1; return; }
    if (this.em3d && p.tipo !== 'folha' && p.tipo !== 'mariposa') return;
    const c = this.c, s = this.proj(p.x, p.y, p.z), k = 1 - p.t / p.max, r = p.r * s.e; if (s.x < -200 || s.x > this.W + 200) return;
    if (p.tipo === 'folha') { // cai balançando e girando; no chão, fica deitada
      p.n ??= Math.floor(R() * 60); const t = p.chao ?? p.t, w = p.cai ? 1.5 + p.n % 7 * .16 : 7, f = p.n * 1.7, vai = Math.sin(t * w + f);
      c.globalAlpha = Math.min(1, k * 4, p.t * 4);
      if (p.chao != null) { c.save(); c.translate(s.x + vai * .28 * s.e, s.y); c.scale(1, .34); A.folhaNoVento(c, 0, 0, Math.min(90, r * 4.4), p.n, 0, f); c.restore(); }
      else A.folhaNoVento(c, s.x + (p.cai ? vai * .28 * s.e : 0), s.y - (p.cai ? Math.abs(vai) * .1 * s.e : 0), Math.min(90, r * 4.4), p.n, t * w * 1.3 + f, f + vai * .9 + (p.cai ? 0 : t * 5));
      c.globalAlpha = 1; return;
    }
    c.fillStyle = c.strokeStyle = p.cor;
    if (p.tipo === 'bola') A.borrao(c, s.x, s.y, Math.min(this.H * .3, r * Math.min(1, k * 1.7)), p.cor, p.max);
    else if (p.tipo === 'fumo') { c.globalAlpha = Math.min(.8, k * 1.4); A.borrao(c, s.x, s.y, Math.min(this.H * .3, r * (1.3 - k * .5)), p.cor, p.max); }
    else if (p.tipo === 'anel') { c.globalAlpha = k; c.lineWidth = r * .12 * k + 1; c.beginPath(); c.arc(s.x, s.y, r * (1.1 - k), 0, 7); c.stroke(); }
    else if (p.tipo === 'faisca') { const q = this.proj(p.x - p.vx * .04, p.y - p.vy * .04, p.z); c.lineWidth = Math.max(1.5, r); c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(q.x, q.y); c.stroke(); }
    else { const b = Math.sin(p.t * 22 + p.max * 9) * .8 + 1; c.globalAlpha = Math.min(1, k * 3); for (const l of [-1, 1]) A.forma(c, [[s.x, s.y + r * .5], [s.x + l * r * 1.5 * b, s.y - r], [s.x + l * r * 1.1 * b, s.y + r * .7]], p.cor); }
    c.globalAlpha = 1;
  }
  /** Energia que o rival está juntando: avisa qual ataque vem. */
  _desCargaRival(e, id) {
    const c = this.c, q = this.proj(e.x - .62, 1.5 * (1 - .32 * (e.baixo || 0)), e.z - .2), r = Math.max(16, q.e * .42), { x, y } = q;
    if (id === 'fogo') A.bolaFogo(c, x, y, r, this.t); else if (id === 'semente') A.flor(c, x, y, r * .8, this.t * 2.2); else if (id === 'lua') A.crescente(c, x, y, r * 1.5, Math.sin(this.t * 5) * .12);
    else if (id === 'tufao') A.tufao3d(c, (a, b, h) => [x + a * r, y - (b * .42 + h) * r], Math.max(1.2, r * .04), this.t * 11); else if (id === 'espiral') A.concha(c, x, y, r, this.t * 16, 0, -.55); else if (id === 'punho') this._desPunho(x, y, r); else if (id === 'colosso') A.concha(c, x, y, r * 1.5, this.t * 12, 0, -.3); else if (id === 'rocha' || id === 'granito') this._desRocha(x, y, r, this.t * .5); else A.ondulacao(c, x, y, r, this.t);
  }
  _desMuro(cx = 0, cz = 2.2, muro = this.muro) {
    const c = this.c, h = 1.02 * muro.sobe;
    for (let i = cz > 3 ? -1 : -3; i <= (cz > 3 ? 1 : 3); i++) {
      const x = cx + i * .95, a = h + ((i * 37 % 5 + 5) % 5 - 2) * .06, p = [[x - .5, 0], [x - .46, a - .1], [x - .1, a], [x + .42, a - .06], [x + .5, 0]].map(([u, v]) => { const s = this.proj(u, Math.max(0, v), cz); return [s.x, s.y]; });
      A.forma(c, p, muro.vida > 2 ? '#8a9a94' : '#a08f7c', 9); A.forma(c, [p[2], p[3], p[4], [(p[2][0] + p[4][0]) / 2, p[4][1]]], '#647674');
    }
  }
  /** Céu da tempestade e o círculo que mostra onde o dragão vai cair. */
  _desNuvens(d) {
    const { c, W, H } = this, k = lim(Math.min(d.t / .35, (QUEDA + .6 - d.t) / .3), 0, 1), g = c.createLinearGradient(0, 0, 0, this.hor * 1.25); g.addColorStop(0, `rgba(24,16,44,${.82 * k})`); g.addColorStop(.6, `rgba(44,28,62,${.5 * k})`); g.addColorStop(1, 'rgba(44,28,62,0)');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, this.hor * 1.25 + 20); if (d.rival || d.t > QUEDA) return;
    const q = this.proj(d.x, 0, d.z), r = 1.5 * q.e * (1.5 - .5 * d.t / QUEDA); c.strokeStyle = `rgba(255,205,96,${.9 * k})`; c.lineWidth = Math.max(2, q.e * .06); c.beginPath(); c.ellipse(q.x, q.y, r, r * .28, 0, 0, 7); c.stroke();
  }
  _desRaios() {
    const c = this.c; let n = Math.floor(this.raios.semente + this.t * 24); const r = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647; c.lineJoin = 'round';
    for (const a of this.raios.alvos.length ? this.raios.alvos : [{ x: 0, z: 12 }]) {
      const s = this.proj(a.x, 0, a.z), pts = [[s.x + (r() - .5) * 200, -20]]; for (let i = 1; i < 9; i++) pts.push([s.x + (r() - .5) * 130 * (1 - i / 10), s.y * i / 9]); pts.push([s.x, s.y]);
      for (const [w, k] of [[26, 'rgba(255,199,92,.35)'], [13, '#e8a02c'], [5, '#fffbe6']]) { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
    }
  }
  /* Versões simples, para aparelhos sem 3D. */
  _faisca(x0, y0, x1, y1, alfa = 1, larg = 1) {
    const c = this.c, d = Math.hypot(x1 - x0, y1 - y0) * .16, pts = [[x0, y0]]; for (let i = 1; i < 6; i++) pts.push([x0 + (x1 - x0) * i / 6 + (R() - .5) * d, y0 + (y1 - y0) * i / 6 + (R() - .5) * d]); pts.push([x1, y1]);
    c.save(); c.globalAlpha = alfa; c.lineJoin = c.lineCap = 'round'; for (const [w, cor] of [[11, 'rgba(224,162,28,.4)'], [5, '#e8a02c'], [2, '#fffbe6']]) { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.lineWidth = w * larg; c.strokeStyle = cor; c.stroke(); } c.restore();
  }
  _desPunho(x, y, r) {
    const c = this.c, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fffbe6'); g.addColorStop(.45, '#ffd45c'); g.addColorStop(1, 'rgba(224,150,28,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, b = a + 1.4 + R() * 2, q = i < 5 ? .85 : 1.6; this._faisca(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, x + Math.cos(i < 5 ? b : a) * r * q, y + Math.sin(i < 5 ? b : a) * r * q, 1, .6); }
  }
  _desRocha(x, y, r, giro) {
    const c = this.c, n = 9, p = Array.from({ length: n }, (_, i) => { const a = i * 6.283 / n + giro, q = r * (.82 + .22 * Math.abs(Math.sin(i * 2.7))); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); A.forma(c, p, '#857867', Math.max(2, r * .06));
    c.fillStyle = 'rgba(40,30,24,.3)'; c.beginPath(); c.moveTo(x, y); for (const q of [2, 3, 4, 5]) c.lineTo(...p[q]); c.fill();
  }
  /** Poça de lama no chão, com ondas lentas e reflexo do céu. */
  /** Chão coberto de cinza que se acende por baixo. */
  _desCinzas(l) {
    const c = this.c, a = Math.min(1, l.t / .5, (l.max - l.t) / .7), fogo = lim((l.t - l.acende) / .3, 0, 1); if (a <= 0) return; c.save();
    const p = this.proj(l.x, 0, Math.max(1.4, l.z)), topo = this.proj(l.x, 0, Math.max(1.4, l.z) + 2.4).y, baixo = this.proj(l.x, 0, Math.max(1.1, l.z - 2.4)).y, rx = l.larg * p.e * 1.15, ry = Math.max(4, (baixo - topo) / 2 * 1.15);
    const mancha = (k, dx, cor, alfa) => { c.save(); c.translate(p.x + dx * rx, (topo + baixo) / 2); c.scale(rx * k, ry * k); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, cor); g.addColorStop(.55, cor); g.addColorStop(1, cor + '00'); c.globalAlpha = a * alfa; c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    mancha(1.1, 0, '#231c1a', .85);
    if (fogo) for (let i = 0; i < 7; i++) { const u = Math.sin(i * 2.7 + 1) * .55, pulso = .75 + Math.sin(this.t * (5 + i) + i * 2) * .25; mancha(.42 + (i % 3) * .1, u, i % 2 ? '#e0581a' : '#ff9a35', fogo * .42 * pulso); }
    c.restore();
  }
  _desBolha(x, y, r) { const c = this.c, g = c.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); g.addColorStop(0, 'rgba(220,246,255,.35)'); g.addColorStop(.75, 'rgba(60,150,200,.3)'); g.addColorStop(1, 'rgba(190,236,255,.75)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, Math.max(1, r), 0, 7); c.fill(); }
  _desVeu(x, z, l, a) {
    const c = this.c, p = this.proj(x - l, 2.8, z), q = this.proj(x + l, 0, z), w = q.x - p.x, h = q.y - p.y; c.save(); c.globalAlpha = a * .5; const g = c.createLinearGradient(0, p.y, 0, q.y); g.addColorStop(0, '#2a7fb8'); g.addColorStop(1, '#d8f3ff'); c.fillStyle = g; c.fillRect(p.x, p.y, w, h);
    c.strokeStyle = '#f2fcff'; c.lineWidth = Math.max(1, w * .004); for (let i = 0; i < 26; i++) { const k = (this.t * 1.6 + i * .37) % 1, u = p.x + w * ((i * .618) % 1); c.beginPath(); c.moveTo(u, p.y + h * k); c.lineTo(u, p.y + h * Math.min(1, k + .2)); c.stroke(); } c.restore();
  }
  _desRacha(p) {
    const c = this.c, k = Math.min(1, p.t / .12), a = Math.min(1, (p.max - p.t) / .6); c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 9; i++) { const g = i * .698 + p.s, n = 4; c.beginPath(); for (let j = 0; j <= n; j++) { const r = p.r * k * j / n * (.7 + .3 * Math.sin(i * 5 + p.s)), h = g + Math.sin(i * 3.1 + j * 2.3 + p.s) * .28, q = this.proj(p.x + Math.cos(h) * r, .01, Math.max(.8, p.z + Math.sin(h) * r)); c[j ? 'lineTo' : 'moveTo'](q.x, q.y); } c.strokeStyle = p.cor; c.lineWidth = Math.max(1.5, this.proj(0, 0, p.z).e * .045); c.stroke(); }
    c.restore();
  }
  _desLama(l) {
    const c = this.c, a = Math.min(1, l.t / .5, (l.max - l.t) / .8), zm = (l.z0 + l.z1) / 2, dz = (l.z1 - l.z0) / 2; if (a <= 0) return;
    const borda = (k, f = 0) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const g = i * Math.PI / 14, q = k * (.9 + .07 * Math.sin(g * 3 + 1 + f) + .05 * Math.sin(g * 7 + f * 2)), p = this.proj(l.x + Math.cos(g) * l.larg * q, 0, Math.max(.7, zm + Math.sin(g) * dz * q)); c[i ? 'lineTo' : 'moveTo'](p.x, p.y); } c.closePath(); };
    const longe = this.proj(l.x, 0, l.z1), perto = this.proj(l.x, 0, Math.max(.7, l.z0)); c.save(); c.globalAlpha = a;
    borda(a * 1.06); c.fillStyle = 'rgba(48,32,20,.55)'; c.fill(); borda(a); const g = c.createLinearGradient(0, longe.y, 0, perto.y); g.addColorStop(0, '#8a6343'); g.addColorStop(.35, '#5a3d27'); g.addColorStop(1, '#38251a'); c.fillStyle = g; c.fill();
    const n = this.leve ? 2 : 4; for (let i = 0; i < n; i++) { const k = (this.t * .12 + i / n) % 1; borda(k * a * .97, 0); c.lineWidth = Math.max(1.5, this.H * .006 * k); c.strokeStyle = `rgba(222,170,122,${.34 * (1 - k)})`; c.stroke(); }
    for (let i = 0; i < 7; i++) { const u = Math.sin(i * 12.9) * .7, w = Math.sin(i * 7.7 + this.t * .2) * .75, p = this.proj(l.x + u * l.larg, 0, zm + w * dz), r = p.e * (.35 + .25 * Math.abs(u)); c.fillStyle = 'rgba(245,190,140,.17)'; c.beginPath(); c.ellipse(p.x, p.y, r, r * .16, 0, 0, 7); c.fill(); }
    c.restore();
  }
  _desVaga(v) {
    const c = this.c, [l, h, a] = this._medidaVaga(v), n = 18, topo = [], base = []; c.globalAlpha = .25 + .65 * a;
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = v.x + u * l, p = this.proj(x, h * (1 - u * u * .35) * (.92 + .08 * Math.sin(i * 2.1 + this.t * 7)), v.z), q = this.proj(x, 0, v.z); topo.push([p.x, p.y]); base.unshift([q.x, q.y]); }
    A.forma(c, [...topo, ...base], '#2a7fb8', 6); c.lineCap = 'round'; for (const [w, cor, dy] of [[this.H * .03, '#f2fbff', 0], [this.H * .012, '#8fd0ee', this.H * .05]]) { c.lineWidth = w; c.strokeStyle = cor; c.beginPath(); topo.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1] + dy)); c.stroke(); } c.globalAlpha = 1;
  }
  _linhas(alfa) { const c = this.c, { W, H } = this; c.fillStyle = `rgba(29,26,28,${alfa * .8})`; for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = W * (.42 + R() * .12), x = W / 2 + Math.cos(a) * d, y = H / 2 + Math.sin(a) * d * .75, e = .012; A.forma(c, [[x, y], [W / 2 + Math.cos(a - e) * W, H / 2 + Math.sin(a - e) * W], [W / 2 + Math.cos(a + e) * W, H / 2 + Math.sin(a + e) * W]], c.fillStyle); } }
  _desMaos() {
    const c = this.c, ms = this.entrada.maos, uma = ms.length === 1, m = this.mira;
    this._desConcentra();
    if (ms.length && !this.carga) { const e = this.alvoEm(m.x, m.y); if (e) { const p = this.proj(e.x, e.y + e.alt * .55, e.z), r = Math.max(22, p.e * e.alt * .42); c.strokeStyle = '#ffc247'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(p.x, p.y, r, i * 1.571 + .3 + this.t, i * 1.571 + 1.15 + this.t); c.stroke(); } } }
    if (ms.length > 1) { // um ponto em cada mão e a mira no meio
      c.lineCap = 'round'; for (const h of ms) for (const [r, cor] of [[.011, A.NANQUIM], [.007, '#ffb238']]) { c.fillStyle = cor; c.beginPath(); c.arc(h.x, h.y, this.H * r, 0, 7); c.fill(); }
      this._desMira(m.x, m.y, true, false);
    }
    for (const h of ms) {
      const u = this.H * .115; if (this.mostrarMaos) A.desenharMao(c, h.pts, u); else if (uma) this._desMira(m.x, m.y, false, this.entrada.camera && h.sinal === 'punho');
      if (this.mostrarMaos && uma && !this.carga && h.sinal === 'punho' && this.recarga <= 0) A.desenharArma(c, this.arma, h.x, h.y - u * .7, u * 1.9, .35);
    }
    if (this.sopro && !this.em3d) { const k = Math.min(1, this.sopro.t / .6); A.bolaFogo(c, lim(m.x, this.W * .12, this.W * .88), lim(m.y, this.H * .3, this.H * .7), this.H * .36 * k * k + 4, this.t); }
    if (this.carga) {
      const k = Math.min(1, this.carga.t / .8), x = m.x, y = m.y - this.H * .06, r = this.H * .13 * k * (1 + Math.sin(this.t * 14) * .04);
      if (this.em3d) { /* já desenhado na camada 3D */ }
      else if (this.carga.id === 'repulsao') { for (const h of ms) A.ondulacao(c, h.x, h.y, this.H * .11 * k, this.t); }
      else if (this.carga.id === 'punho') this._desPunho(x, y, r); else if (this.carga.id === 'granito') this._desRocha(x, y, r, this.t * .8); else if (this.carga.id === 'colosso') A.concha(c, x, y, r * 1.8, this.t * 12, 0, -.3); else if (this.carga.id === 'rocha') this._desRocha(x, this.H * 1.15 + (y - this.H * 1.15) * k, this.H * .14, this.t * .5); else if (this.carga.id === 'espiral') A.concha(c, x, y, r * 1.15, this.t * 16, lim((this.W / 2 - x) / this.W, -.5, .5), -.55);
      else if (this.carga.id === 'semente') A.flor(c, x, y, r, this.t * 2.2, k); else if (this.carga.id === 'tufao') A.tufao3d(c, (a, b, h) => [x + (a - b * .12) * r * 1.35, y - (b * .42 + a * .16 + h) * r * 1.35], Math.max(1.5, r * .04), this.t * 11); else A.crescente(c, x, y - this.H * .05, r * 2.1, Math.sin(this.t * 5) * .12);
      if (k === 1) this._letra(t(this.entrada.camera ? (this.carga.id === 'repulsao' ? 'Mostre as duas palmas!' : DE_PERTO.includes(this.carga.id) ? (this.aoAlcance() ? 'Empurre a palma!' : 'Espere chegar perto') : 'Feche e abra a mão!') : DE_PERTO.includes(this.carga.id) && !this.aoAlcance() ? 'Espere chegar perto' : this.entrada.toque ? 'Toque para soltar' : 'Clique para soltar'), x, Math.min(this.H * .93, y + this.H * .27), this.H * .034, '#fff0b8');
    }
  }
  _desMira(x, y, selos, pronta) { // pronta: mão fechada, é só abrir
    const c = this.c, r = this.H * (pronta ? .013 : .02); c.lineCap = 'round';
    for (const [w, cor] of [[7, A.NANQUIM], [3, selos || pronta ? '#ffb238' : '#f6ead0']]) {
      c.lineWidth = w; c.strokeStyle = c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 7); if (pronta) c.fill();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * r * 1.35, y + b * r * 1.35); c.lineTo(x + a * r * 1.9, y + b * r * 1.9); }
      c.stroke();
    }
  }
  _desFaixa() {
    const c = this.c, { W, H } = this, { nome, kanji, cor, t } = this.faixa, ent = 1 - Math.pow(1 - Math.min(1, t / .16), 3), sai = Math.max(0, (t - 1.2) / .3), y = H * (this.faixa.baixa ? .66 : .27), h = H * (this.faixa.baixa ? .09 : .13); // embaixo quando o poder vem do céu
    c.save(); c.globalAlpha = 1 - sai; c.translate(W / 2, y); c.rotate(-.045);
    const f = this.fundo.faixa, fw = f.width * Math.max(.02, ent); // a pincelada corre pela tela
    c.drawImage(f, 0, 0, fw, f.height, -f.width / 2, -f.height / 2, fw, f.height);
    if (ent > .7) { c.textBaseline = 'middle'; let q = h * .62; c.font = `${q}px "Yuji Syuku", "Yu Mincho", serif`; const w = c.measureText(nome).width; c.fillStyle = cor; c.font = `${h * 1.5}px "Yuji Boku", "Yu Mincho", serif`; c.textAlign = 'right'; c.lineWidth = h * .12; c.strokeStyle = A.PAPEL; c.lineJoin = 'round'; c.strokeText(kanji, -w / 2 + h * .25, 0); c.fillText(kanji, -w / 2 + h * .25, 0); c.font = `${q}px "Yuji Syuku", "Yu Mincho", serif`; c.textAlign = 'left'; c.fillStyle = '#f6ead0'; c.fillText(nome, -w / 2 + h * .5, -h * .02); }
    c.restore();
  }
}
