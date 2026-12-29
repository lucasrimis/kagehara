// Duelo 1 contra 1. Quem é atacado decide se foi atingido: assim, o desvio que você vê é o desvio que vale.
import { t } from './idioma.js';
import { NATUREZAS, ELEMENTO, fator, DOMINIO } from './natureza.js';
import { POSES } from './gestos.js';
import { AURAS, NOVOS, CHEGA, iniciar, protecao, limpar } from './poderes.js';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, a, b) => lim(Number.isFinite(+v) ? +v : 0, a, b), R = Math.random;
export const LONGE = 11, ESPELHO = 1.5, VITORIAS = 2;
/** Dano, velocidade e largura de cada ataque recebido. alto: dá para passar por baixo. */
export const ATAQUES = {
  0: { dano: 5, vel: 13, larg: .5, alto: true, pausa: .5 }, 1: { dano: 6, vel: 13, larg: .45, alto: true, pausa: .85 }, 2: { dano: 12, vel: 10.5, larg: .95, pausa: 1.1 },
  fogo: { dano: 20, vel: 9.5, larg: 1 }, semente: { dano: 18, vel: 15, larg: .65, alto: true }, lua: { dano: 18, vel: 11, larg: 9, alto: true }, tufao: { dano: 26, vel: 10, larg: 1.1 },
  garca: { dano: 2, vel: 11, larg: .5 }, raio: { dano: 14 }, espiral: { dano: 24 }, punho: { dano: 22 }, repulsao: { dano: 8 }, mare: { dano: 12, vel: 9.5 }, lama: { dano: 3 }, trovao: { dano: 23 }, dragao: { dano: 25, vel: 9.5, larg: 1.15 }, bolha: { dano: 8 }, cinzas: { dano: 13 }, brasas: { dano: 3 }, granito: { dano: 23 }, rocha: { dano: 22, vel: 11, larg: .85 }, colosso: { dano: 27, vel: 8.5, larg: 1.25 },
  vagalume: { dano: 2, vel: 11, larg: .5 }, peixe: { dano: 2, vel: 10, larg: .5 }, corte: { dano: 8, vel: 12, larg: .5, alto: true }, seixo: { dano: 6, vel: 13, larg: .5 }, lava: { dano: 20 }, espinhos: { dano: 20 }, pedras: { dano: 20 }, gelo: { dano: 14 }, vendaval: { dano: 19 }, rede: { dano: 11 }, corrente: { dano: 17 }, lanca: { dano: 23 }, calmaria: { dano: 2 },
};
/** Sinais de mão que chegam do rival: texto com nomes separados por vírgula; só valem os conhecidos, no máximo n. */
const sinaisDe = (v, n) => (typeof v === 'string' ? v.slice(0, 40).split(',') : []).slice(0, n).filter(s => Object.hasOwn(POSES, s));
const CARGAS = ['semente', 'lua', 'tufao', 'repulsao', 'espiral', 'punho', 'fogo', 'colosso', 'rocha', 'granito'];
/** Ataques que marcam o chão: tempo até cair e meia largura. */
const MARCAS = { raio: [.75, .75], trovao: [1.1, .85], bolha: [.8, .75], cinzas: [.9, .85], lava: [CHEGA.lava, .75], espinhos: [CHEGA.espinhos, .75], pedras: [CHEGA.pedras, .85], gelo: [CHEGA.gelo, .8], vendaval: [CHEGA.vendaval, .9], rede: [CHEGA.rede, .85], corrente: [CHEGA.corrente, .7], lanca: [CHEGA.lanca, .6] };
/** Poderes que são vários projéteis pequenos que perseguem de leve. */
const ENXAME = ['garca', 'vagalume', 'peixe'];
/** Poderes que deixam quem foi atingido lento: segundos. */
const LENTO = { gelo: 2, rede: 2.5 };
const CORPO = ['espiral', 'punho', 'granito'];

export class Duelo {
  /** ui: { rodada(), fim(venci), aviso(texto) } */
  constructor(jogo, rede, ui) { this.j = jogo; this.rede = rede; this.ui = ui; this.zerarPlacar(); this.ativo = false; }
  zerarPlacar() { this.n = 0; this.meus = this.dele = 0; this.quero = this.quer = false; this.acabou = false; }
  get rival() { return this.j.inimigos.find(e => e.tipo === 'rival'); }
  iniciar() { this.ativo = true; this.natRival = null; this.ping = null; this.ouvido = performance.now(); this.j.duelo = this; this.zerarPlacar(); if (this.rede.dono) this._novaRodada(1); }
  encerrar() { this.ativo = false; clearTimeout(this.relogio); this.j.duelo = null; }
  _novaRodada(n) { this.rede.enviar({ t: 'rodada', n, h: this.meus, g: this.dele }); this._comecar(n); }
  _comecar(n) {
    const j = this.j; this.n = n; this.encerrada = false; this.eu = this.ele = null; this.afasta = 0; this.marca = null; this.esqT = 0; this.golpeT = 0; this.remoto = { x: 0, b: 0, k: null, m: 0, maos: [], seq: [] }; this.envT = 0;
    j.comecar('duelo'); j.trava = 3; j.criar('rival', 0, LONGE).nat = this.natRival; this.ui.rodada(); j.anunciar(t('Rodada {0}', n), '戦', '#b23b2a'); j.som.tocar('onda');
  }

  /* ----- o que eu faço ----- */
  disparou(tipo, erro) { this.rede.enviar({ t: 'a', k: tipo, o: erro, n: this.j.natureza }); }
  usou(id) {
    const j = this.j;
    if (id === 'muralha') j.muro.t = j.natureza === 'pedra' ? 5.5 : 4;
    else if (id === 'garcas') this.disparou('garca', 0);
    else if (id === 'vagalumes' || id === 'cardume') this.disparou(id === 'cardume' ? 'peixe' : 'vagalume', 0);
    else if (id === 'calmaria' || (NOVOS[id] && MARCAS[id])) this.disparou(id, 0);
    else if (id === 'dragao' || id === 'trovao' || id === 'raio' || id === 'bolha' || id === 'cinzas') this.disparou(id, 0);
    else if (id === 'repulsao' || id === 'mare' || id === 'lama') this.disparou(id, 0);
  }
  investir() { const j = this.j; if (this.eu || this.ele || !j.carga) return; const k = j.carga.id; j.carga = null; j.recarga = 1.2; this.eu = { t: 0, k }; this.disparou(k, 0); j.som.tocar('lancar'); }

  /* ----- o que chega ----- */
  receber(m) {
    this.ouvido = performance.now(); const j = this.j;
    if ((m.t === 'a' || m.t === 'e') && typeof m.n === 'string' && Object.hasOwn(NATUREZAS, m.n)) { this.natRival = m.n; if (this.rival) this.rival.nat = m.n; }
    if (m.t === 'p') this.rede.enviar({ t: 'q', h: m.h });
    else if (m.t === 'q') this.ping = Math.round(num(performance.now() - m.h, 0, 9999));
    else if (m.t === 'e') { if (this.remoto) Object.assign(this.remoto, { x: num(m.x, -1.5, 1.5), b: num(m.b, 0, 1), k: CARGAS.includes(m.k) ? m.k : null, m: num(m.m, 0, 4), w: !!m.w, u: Object.hasOwn(AURAS, m.u) ? m.u : null, uq: Math.max(0, Math.min(6, m.uq | 0)), maos: sinaisDe(m.s, 2), seq: sinaisDe(m.q, 3) }); if (this.rival && !this.encerrada) this.rival.vida = num(m.v, 0, 100); }
    else if (m.t === 'a') this._atacado(m);
    else if (m.t === 'r') this._resultado(m);
    else if (m.t === 'rodada' && !this.rede.dono) { this.dele = num(m.h, 0, 9); this.meus = num(m.g, 0, 9); if (m.n === 1) { this.quero = this.quer = this.acabou = false; } this._comecar(num(m.n, 1, 9)); }
    else if (m.t === 'caiu' && this.rede.dono && m.n === this.n) this._fimRodada(true);
    else if (m.t === 'fimr' && !this.rede.dono) { this.dele = num(m.h, 0, 9); this.meus = num(m.g, 0, 9); this._aplicarFim(!m.dono); }
    else if (m.t === 'revanche') { this.quer = true; this.ui.aviso('Seu rival quer revanche!'); this._revanche(); }
  }
  _atacado(m) {
    const j = this.j, k = String(m.k), A = ATAQUES[k], e = this.rival; if (!A || !e || this.encerrada || j.modo !== 'duelo') return;
    const x = j.cam.x - num(m.o, -9, 9) / ESPELHO; this.golpeT = .28;
    if (k === 'raio') { this._marcar(k); j.brota = { rival: true, e: null, x: j.cam.x, z: 2.8, t: 0, bat: 0, ini: .75 }; j.som.tocar('alerta'); return; }
    if (k === 'trovao') { this._marcar(k); j.trovao = { rival: true, e: null, x: j.cam.x, z: 2.8, t: 0 }; j.som.tocar('alerta'); j.som.tocar('vento'); return; }
    if (k === 'bolha') { this._marcar(k); j.som.tocar('alerta'); return; }
    if (k === 'cinzas') { this._marcar(k); j.cinzas = { rival: true, x: j.cam.x, z: 2.9, t: 0, acende: .9, max: 4.4, larg: 1, bat: 0 }; j.som.tocar('alerta'); j.som.tocar('vento'); return; }
    if (NOVOS[k] && MARCAS[k]) { this._marcar(k); Object.assign(iniciar(j, k, { x: j.cam.x, z: 2.7, de: e.x }) || {}, { de: k === 'corrente' || k === 'lanca' ? e.x : 9.5 }); j.som.tocar('alerta'); return; }
    if (k === 'calmaria') { j.lentoT = 4; j.som.tocar('vento'); j.texto('Lento!', j.W / 2, j.H * .62, '#bff0dc', .045); return this._levar(k); }
    if (k === 'brasas') return; // só existe como resultado das Cinzas Vivas
    if (CORPO.includes(k)) { this.ele = { t: 0, x: j.cam.x, k }; j.som.tocar('alerta'); return; }
    if (k === 'repulsao') { j.som.tocar('repulsao'); return j.depois(.32, () => { j.tremor = 1; if (j.muro) { j.muro = null; j.som.tocar('pedra'); return this._responder('blo', k); } j.carga = j.sopro = null; this._levar(k); this.afasta = 1; }); }
    if (k === 'mare') { // não dá para desviar: só a muralha segura
      j.som.tocar('mare'); j.vagaRival = { x: e.x, z: e.z - .8, vel: A.vel };
      return j.depois((e.z - 2.2) / A.vel, () => { if (this.encerrada) return; j.tremor = .9; if (j.muro) { j.muro = null; j.vagaRival = null; j.som.tocar('pedra'); return this._responder('blo', k); } j.carga = j.sopro = null; this._levar(k); this.afasta = 1; });
    }
    if (k === 'lama') { j.lamaT = 5; j.som.tocar('lama'); j.texto('Atolado!', j.W / 2, j.H * .62, '#e0b088', .045); return this._levar(k); } // prende os pés: por 5 s o desvio fica lento
    if (ENXAME.includes(k)) { for (let i = 0; i < 10; i++) j.depois(i * .09, () => this._vem(k, j.cam.x + (R() - .5) * 1.6, 1.2 + R() * .5)); j.som.tocar(k === 'peixe' ? 'mare' : 'garcas'); return; }
    j.som.tocar(k === 'fogo' || k === 'dragao' ? k : k === 'tufao' ? 'vento' : k === 'colosso' ? 'colosso' : k === 'rocha' || k === 'seixo' ? 'lancar' : k.length > 1 ? 'lua' : 'lancar');
    for (const d of k === '1' || k === 'corte' ? [-.75, 0, .75] : [0]) this._vem(k, x + d, 1.4);
  }
  _marcar(k) { this.marca = { x: this.j.cam.x, t: 0, k, max: MARCAS[k][0], larg: MARCAS[k][1] }; }
  /** A marca no chão venceu: a muralha segura, sair do lugar desvia. */
  _cair() {
    const j = this.j, { k, x, larg } = this.marca; this.marca = null;
    if (j.muro) { j.muro = null; if (k === 'cinzas') j.cinzas = null; j.som.tocar('pedra'); return this._responder('blo', k); }
    if (Math.abs(j.cam.x - x) >= larg) return this._esquivei();
    if (k === 'bolha' && j.soltoT <= 0) { j.presoT = 1.5; j.soltoT = 4.5; j.carga = j.sopro = null; j.som.tocar('mare'); j.texto('Preso!', j.W / 2, j.H * .62, '#a9e4f7', .05); } // logo depois de sair, não dá para prender de novo
    if (LENTO[k]) { j.lentoT = LENTO[k]; j.texto('Lento!', j.W / 2, j.H * .62, '#bff0dc', .045); }
    this._levar(k);
  }
  queimar() { if (!this.encerrada) this._levar('brasas'); }
  _vem(k, x, y) {
    const j = this.j, e = this.rival; if (!e) return; const A = ATAQUES[k], z = e.z - .6, T = (z - .45) / A.vel, tipo = k.length > 1 ? k : +k;
    j.tiros.push({ tipo, k, duelo: true, inimigo: true, x: e.x, y: 1.3, z, vx: (x - e.x) / T, vy: (y - 1.3) / T, vz: -A.vel, rot: R() * 6, vida: 4, atingidos: new Set() });
  }
  /** Um projétil do rival avançou; devolve true quando ele termina. */
  chegada(p, dt) {
    const j = this.j, A = ATAQUES[p.k]; if (this.encerrada) return true;
    if (ENXAME.includes(p.k) && p.z > 2.5) p.vx += lim(j.cam.x - (p.x + p.vx * (p.z / A.vel)), -1, 1) * dt * 9;
    if (j.veu && p.z < 2.7) { const forte = p.k.length > 1 && !ENXAME.includes(p.k) && p.k !== 'corte' && p.k !== 'seixo'; j.engolir(p, ENXAME.includes(p.k) ? 1 : 5); if (forte) j.veu = null; this._responder('blo', p.k); return true; } // um poder forte desfaz o véu
    if (j.muro && p.z < 2.4) { if (ENXAME.includes(p.k)) j.muro.vida += .7; else if (p.k.length > 1 && p.k !== 'corte' && p.k !== 'seixo') j.muro.vida = 1; j.bloquear(); this._responder('blo', p.k); return true; }
    if ((p.k === '0' || p.k === '1') && p.z < 5 && p.z > .6 && j.mira.vel > 1.5) {
      const s = j.proj(p.x, p.y, p.z);
      if (Math.hypot(s.x - j.mira.x, s.y - j.mira.y) < j.H * .16) { j.som.tocar('metal'); j.texto('Rebatida!', s.x, s.y, '#ffc75c', .045); this.devolver(p); return true; }
    }
    if (p.z > .5) return false;
    if (Math.abs(p.x - j.cam.x) > A.larg || (A.alto && j.cam.y < 1.15)) { if (Math.abs(p.x - j.cam.x) < 2.2) this._esquivei(); }
    else this._levar(p.k);
    return true;
  }
  devolver(p) { const j = this.j, e = this.rival; if (!e) return; const T = (e.z - p.z) / 16; j.tiros.push({ tipo: p.tipo, x: p.x, y: p.y, z: Math.max(1, p.z), vx: (e.x - p.x) / T, vy: (1.1 - p.y) / T, vz: 16, alvo: null, rot: 0, vida: 2, vel: 16, dano: 0, atingidos: new Set() }); this.disparou(0, 0); }
  _responder(r, k, d) { this.rede.enviar({ t: 'r', r, k, v: this.j.vida, d, p: this.j.presoT > 1.2 ? 1 : 0 }); }
  /** Dano com a roda das naturezas: vantagem sobre mim e domínio do rival sobre o próprio poder. */
  _dano(k) { return Math.max(1, Math.round(ATAQUES[k].dano * fator(ELEMENTO[k] || this.natRival, this.j.natureza) * (ELEMENTO[k] && ELEMENTO[k] === this.natRival ? DOMINIO : 1) * protecao(this.j))); }
  _esquivei() { const j = this.j; if (this.esqT > 0) return; this.esqT = .5; j.som.tocar('esquiva'); j.texto('Esquiva!', j.W / 2, j.H * .62, '#8be0cf', .045); j.ki = Math.min(100, j.ki + 5); this._responder('esq', ''); }
  _levar(k) {
    const j = this.j; if (this.encerrada || !j.vida || j.modo !== 'duelo') return;
    if (k === 'fogo' || k === 'dragao' || k === 'semente') j.ef?.estouro(j.cam.x, .7, 1.9, 1.5, k === 'semente' ? 'sol' : 'fogo');
    if (k === 'rocha') j.estilhacar(j.cam.x, .9, 1.9); if (k === 'colosso') this.afasta = 1;
    const d = this._dano(k); j.vida = Math.max(0, j.vida - d); j.dor = Math.min(1, .4 + d / 30); j.tremor = Math.max(j.tremor, .3 + d / 40); j.combo = 0; j.som.tocar(d > 9 ? 'explosao' : 'dano'); if (d > 9) j.som.tocar('dano');
    this._responder('dano', k, d); if (j.vida > 0) return;
    if (this.rede.dono) this._fimRodada(false); else { j.trava = 99; this.rede.enviar({ t: 'caiu', n: this.n }); }
  }
  _resultado(m) {
    const j = this.j, e = this.rival; if (!e || this.encerrada) return; const p = j.proj(e.x, e.alt * .8, e.z);
    if (m.r === 'dano' && ATAQUES[m.k]) {
      if (m.k === 'fogo' || m.k === 'dragao' || m.k === 'semente') j.ef?.estouro(e.x, .95, e.z - .3, 2.4, m.k === 'semente' ? 'sol' : 'fogo');
      const d = num(m.d, 0, 99) || ATAQUES[m.k].dano, f = fator(ELEMENTO[m.k] || j.natureza, e.nat); if (f > 1) j.texto('Vantagem!', p.x, p.y - j.H * .09, '#ffd35c', .036); e.vida = num(m.v, 0, 100); e.flash = .14; j.combo++; j.comboT = 2.6; j.maxCombo = Math.max(j.maxCombo, j.combo); j.pontos += d * 10; j.som.tocar('acerto'); j.faiscas(e, '#ffc247', 8); j.texto(`-${d}`, p.x + (R() - .5) * 60, p.y - 30, '#ffc75c', .05);
      if (+m.k <= 2) j.ki = Math.min(100, j.ki + 4);
      if (m.k === 'rocha') j.estilhacar(e.x, 1, e.z - .2);
      if (m.k === 'repulsao' || m.k === 'mare' || m.k === 'colosso') this.afasta = 1;
      if (m.k === 'bolha' && !j.bolha && m.p) j.prenderBolha(e); if (m.k === 'brasas') return;
      if (CORPO.includes(m.k) && this.eu) { this.eu = null; j.impacto = { id: m.k, e, t: 0, bat: 0, giro: j.t * 16 }; }
    } else {
      j.texto(m.r === 'blo' ? 'Bloqueou!' : 'Esquivou!', p.x, p.y - 30, '#8be0cf', .045); if (m.r === 'blo') j.som.tocar('pedra'); if (this.eu) this.eu.volta = true;
    }
  }

  /* ----- a cada quadro ----- */
  atualizar(dt) {
    const j = this.j; this.esqT -= dt; this.golpeT -= dt; this.afasta = Math.max(0, this.afasta - dt);
    if (j.trava > 0 && j.trava < 90 && (j.trava -= dt) <= 0) { j.trava = 0; j.anunciar('Lutem!', '戦', '#b23b2a'); j.som.tocar('onda'); }
    if (this.marca && (this.marca.t += dt) >= this.marca.max) this._cair();
    if (this.ele && (this.ele.t += dt) > .8 && !this.ele.feito) { const q = this.ele; q.feito = true; if (j.muro) { j.muro = null; j.som.tocar('pedra'); j.tremor = .8; this._responder('blo', q.k); } else if (Math.abs(j.cam.x - q.x) < .75) { if (q.k === 'punho') j.som.tocar('punho'); if (q.k === 'granito') j.rachar(j.cam.x, 2.2); this._levar(q.k); } else this._esquivei(); }
    if (this.ele?.t > 1.15) this.ele = null;
    if (this.eu && ((this.eu.t += dt) > 2.4 || (this.eu.volta && this.eu.t > .8))) this.eu = null;
    if ((this.envT -= dt) <= 0) { this.envT = .06; this.rede.enviar({ t: 'e', x: +j.cam.x.toFixed(2), b: +lim((1.55 - j.cam.y) / .75, 0, 1).toFixed(2), v: j.vida, k: j.sopro ? 'fogo' : j.carga?.id || null, m: j.muro ? j.muro.vida : 0, w: j.veu ? 1 : 0, u: j.novos.find(n => AURAS[n.id])?.id || '', uq: j.novos.find(n => n.id === 'armadura')?.itens.length || 0, n: j.natureza, s: j.sinais?.maos.join() || '', q: j.sinais?.seq.join() || '' }); }
  }
  /** Leva o ninja rival para onde o outro jogador está, espelhado. */
  mover(e, dt) {
    const r = this.remoto, x0 = e.x, perto = this.ele && !this.ele.feito ? this.ele.t / .7 : this.eu && !this.eu.volta ? this.eu.t / .7 : 0;
    if (this.j.impacto?.e === e) return;
    const z = perto ? LONGE - (LONGE - 2.4) * Math.min(1, perto) ** 1.6 : LONGE + Math.sin(this.afasta * Math.PI) * 6;
    e.x += (-r.x * ESPELHO - e.x) * Math.min(1, dt * 14); e.z += (z - e.z) * Math.min(1, dt * (perto ? 30 : 9)); e.y = Math.sin(this.afasta * Math.PI) * .9;
    e.baixo = (e.baixo || 0) + (r.b - (e.baixo || 0)) * Math.min(1, dt * 14);
    const anda = Math.abs(e.x - x0) / Math.max(dt, .001) > .8 || perto; e.fase += dt * (anda ? 11 : 2);
    e.estado = this.golpeT > 0 ? 'golpe' : r.k ? 'preparar' : anda ? 'correr' : 'parado';
  }

  /* ----- rodadas ----- */
  _fimRodada(venci) { // só quem criou a sala decide, para os dois verem o mesmo placar
    if (this.encerrada) return; venci ? this.meus++ : this.dele++;
    this.rede.enviar({ t: 'fimr', n: this.n, dono: venci, h: this.meus, g: this.dele }); this._aplicarFim(venci);
    if (!this.acabou) this.relogio = setTimeout(() => this.ativo && this._novaRodada(this.n + 1), 3600);
  }
  _aplicarFim(venci) {
    const j = this.j; if (this.encerrada) return; this.encerrada = true; j.trava = 99; j.carga = j.sopro = null; j.tiros = []; j.vaga = j.vagaRival = j.lama = j.dragao = j.trovao = j.brota = j.bolha = j.veu = j.cinzas = null; limpar(j); j.lamaT = j.presoT = j.lentoT = 0; if (this.rival) this.rival.preso = false; this.eu = this.ele = this.marca = null; this.ui.rodada();
    if (venci) { const e = this.rival; if (e) { j.impacto = null; j.inimigos = []; j.som.tocar('explosao'); j.congela = .12; for (let i = 0; i < 26; i++) j.fx.push({ tipo: 'fumo', x: e.x + R() - .5, y: e.alt * R(), z: e.z, vx: (R() - .5) * 4, vy: 1 + R() * 3, vz: 0, t: 0, max: .7 + R() * .9, r: .25 + R() * .45, cor: '#1d1a1c' }); } }
    this.acabou = this.meus >= VITORIAS || this.dele >= VITORIAS;
    j.anunciar(this.acabou ? (venci ? 'Vitória!' : 'Derrota') : venci ? 'Rodada vencida' : 'Rodada perdida', venci ? '勝' : '敗', venci ? '#2c6a62' : '#b23b2a');
    if (this.acabou) this.relogio = setTimeout(() => { if (!this.ativo) return; j.modo = 'fim'; j.som.tensao = 0; this.ui.fim(venci); }, 1800);
  }
  pedirRevanche() { if (this.quero) return; this.quero = true; this.rede.enviar({ t: 'revanche' }); this.ui.aviso('Esperando seu rival aceitar…'); this._revanche(); }
  _revanche() { if (!this.quero || !this.quer || !this.rede.dono) return; this.zerarPlacar(); this._novaRodada(1); }
}
