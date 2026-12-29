// Interpretação de gestos: funções puras, sem câmera nem DOM.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

/**
 * Quais dedos (indicador, médio, anelar, mínimo) estão esticados.
 * Com a leitura anterior, o dedo só muda de estado quando a diferença é clara; assim o sinal não fica piscando.
 */
export function dedosEsticados(p, antes) {
  return [5, 9, 13, 17].map((m, i) => {
    const [minCos, minDist] = !antes ? [.5, 1.08] : antes[i] ? [.35, 1.03] : [.62, 1.12];
    const mcp = p[m], pip = p[m + 1], tip = p[m + 3];
    const a = [pip.x - mcp.x, pip.y - mcp.y, (pip.z || 0) - (mcp.z || 0)];
    const b = [tip.x - pip.x, tip.y - pip.y, (tip.z || 0) - (pip.z || 0)];
    const cos = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / ((Math.hypot(...a) * Math.hypot(...b)) || 1);
    return cos > minCos && dist(p[0], tip) > dist(p[0], pip) * minDist;
  });
}

const SINAIS = { '0000': 'punho', '1111': 'palma', '1000': 'um', '1100': 'lamina', '1110': 'tres', '1001': 'chifre' };
export const sinalDosDedos = d => SINAIS[d.map(Number).join('')] || null;
export const sinalDaMao = p => sinalDosDedos(dedosEsticados(p));

/** Mão sintética (21 pontos): usada nos ícones, no modo mouse e nos testes. */
export function criarMao(dedos, polegar = false) {
  const p = [{ x: 0, y: 0, z: 0 }];
  p.push(...(polegar
    ? [[-.33, -.22], [-.6, -.46], [-.8, -.68], [-.95, -.88]]
    : [[-.33, -.22], [-.5, -.48], [-.34, -.66], [-.08, -.66]]).map(([x, y]) => ({ x, y, z: -.1 })));
  [[-.36, -.94, -.16], [-.12, -1, -.04], [.13, -.96, .06], [.35, -.84, .2]].forEach(([x, y, inc], i) => {
    const c = [.9, 1, .93, .74][i];
    p.push({ x, y, z: 0 });
    if (dedos[i]) for (const s of [.42, .7, .93]) p.push({ x: x + inc * s * c, y: y - s * c, z: 0 });
    else p.push({ x, y: y - .2, z: -.26 }, { x, y: y - .02, z: -.38 }, { x, y: y + .2, z: -.24 });
  });
  return p;
}
export const POSES = {
  punho: criarMao([0, 0, 0, 0]), palma: criarMao([1, 1, 1, 1], true), lamina: criarMao([1, 1, 0, 0]),
  chifre: criarMao([1, 0, 0, 1]), um: criarMao([1, 0, 0, 0]), tres: criarMao([1, 1, 1, 0]),
};

/**
 * Combinações de sinais com as duas mãos. As três primeiras são sequências (as duas mãos com o mesmo sinal);
 * a última é um gesto só: dois dedos numa mão e punho na outra. Não usa a palma, porque punho e palma já lançam a arma.
 * Nenhuma pode terminar com outra inteira, senão a mais curta dispararia antes.
 */
export const COMBOS = [['chifre', 'punho'], ['palma', 'lamina', 'chifre'], ['lamina', 'punho', 'palma'], ['lamina', 'punho']];
const MISTO = 3, FIRME = 200, FIRME_MISTO = 400, FIRME_TROCA = 700; // ms parado no sinal; o misto pede mais, e mais ainda logo depois da Lâmina, quando uma mão pode só ter fechado antes da outra
export const NOMES_SELO = { lamina: 'Lâmina', punho: 'Pedra', palma: 'Céu', chifre: 'Chifre' };
const SINAL_ARMA = { um: 0, lamina: 1, tres: 2 };

/**
 * Regra central: DUAS mãos na câmera = selos; UMA mão = armas.
 * atualizar(mãos, ms) devolve eventos: arma, lancar, palmas (contínuo), empurrar, selo, tecnica (i = posição em COMBOS).
 */
export class MotorGestos {
  constructor() { this.zerar(); }
  zerar() {
    this.sequencia = []; this.ultimoSelo = -1e9; this.duasMaos = -1e9;
    this.sinal = null; this.sinalDesde = 0; this.sinalVisto = 0; this.emitido = false;
    this.armado = false; this.fechadaDesde = null; this.fechadaVista = -1e9;
    this.alvo = null; this.palmasDesde = null; this.palmasVistas = -1e9;
    this.tamanhos = []; this.empurrao = -1e9; this.modo = null; this.vista = -1e9; this.posMisto = false;
  }
  _segurar(sinal, t, ms, folga = 130) { // verdadeiro uma vez, quando o sinal fica estável
    if (sinal && sinal === this.sinal) this.sinalVisto = t;
    else if (sinal || t - this.sinalVisto > folga) {
      this.sinal = sinal; this.sinalDesde = this.sinalVisto = t; this.emitido = false;
    }
    if (this.sinal && sinal && !this.emitido && t - this.sinalDesde >= ms) return this.emitido = true;
    return false;
  }
  atualizar(maos, t) {
    const ev = [];
    if (this.sequencia.length && t - this.ultimoSelo > 4000) this.sequencia = [];
    if (!maos.length) {
      if (t - this.vista > 250) { this.modo = null; this.armado = this.posMisto = false; this.fechadaDesde = null; this.tamanhos = []; this._segurar(null, t, 0); }
      return ev;
    }
    this.vista = t;
    if (maos.length >= 2) {
      if (this.modo !== 'selos') { this.modo = 'selos'; this.sinal = null; this.tamanhos = []; }
      this.duasMaos = t; this.armado = false; this.fechadaDesde = null;
      if (maos[0].sinal === 'palma' && maos[1].sinal === 'palma') { // as duas palmas abertas e firmes
        if (t - this.palmasVistas > 200) this.palmasDesde = t;
        this.palmasVistas = t; if (t - this.palmasDesde >= 120) ev.push({ tipo: 'palmas' });
      }
      const [a, b] = [maos[0].sinal, maos[1].sinal], misto = (a === 'lamina' && b === 'punho') || (a === 'punho' && b === 'lamina');
      const s = misto ? 'misto' : a === b && NOMES_SELO[a] ? a : null;
      const trocando = this.sequencia.at(-1) === 'lamina' && t - this.ultimoSelo < 1500;
      if (!this._segurar(s, t, misto ? (trocando ? FIRME_TROCA : FIRME_MISTO) : FIRME, this.sinal === 'misto' ? 260 : 130)) return ev;
      if (misto) { this.sequencia = []; this.posMisto = true; ev.push({ tipo: 'tecnica', i: MISTO }); return ev; }
      if (this.sequencia.at(-1) !== s) {
        this.sequencia = [...this.sequencia, s].slice(-4); this.ultimoSelo = t;
        ev.push({ tipo: 'selo', nome: s });
        const i = COMBOS.findIndex((seq, n) => n !== MISTO && seq.every((x, k) => this.sequencia[this.sequencia.length - seq.length + k] === x));
        if (i >= 0) { this.sequencia = s === 'palma' ? [s] : []; ev.push({ tipo: 'tecnica', i }); }
      }
      return ev;
    }
    // Se uma das mãos sumiu por um instante no meio dos selos, não lance nada.
    if (t - this.duasMaos < 500) return ev;
    if (this.modo !== 'armas') { this.modo = 'armas'; this.sinal = null; }
    const m = maos[0];
    if (m.sinal && m.sinal !== 'punho') this.posMisto = false;
    if (m.sinal === 'punho' && !this.posMisto) { // o punho que sobrou do gesto de dois dedos e punho não arma lançamento
      this.fechadaDesde ??= t; this.fechadaVista = t; this.alvo = { x: m.x, y: m.y };
      if (t - this.fechadaDesde >= 80) this.armado = true;
    } else {
      if (t - this.fechadaVista > 450) this.armado = false;
      if (this.armado && (m.sinal === 'palma' || m.sinal === 'tres')) {
        this.armado = false; ev.push({ tipo: 'lancar', ...this.alvo }); // mira de quando a mão ainda estava fechada
      }
      if (m.sinal) this.fechadaDesde = null;
    }
    this.tamanhos = this.tamanhos.filter(a => t - a.t < 380);
    if (m.sinal === 'palma' && this.tamanhos.length && t - this.empurrao > 900 &&
        m.tam > Math.min(...this.tamanhos.map(a => a.tam)) * 1.32) {
      this.empurrao = t; ev.push({ tipo: 'empurrar', x: m.x, y: m.y });
    }
    this.tamanhos.push({ t, tam: m.tam });
    if (this._segurar(m.sinal, t, 380) && m.sinal in SINAL_ARMA && t - this.duasMaos > 1200) ev.push({ tipo: 'arma', i: SINAL_ARMA[m.sinal] });
    return ev;
  }
}
