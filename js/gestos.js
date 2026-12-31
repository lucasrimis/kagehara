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
 * Combinações de sinais: sequências com as duas mãos fazendo o mesmo sinal;
 * a de posição UMA_MAO é com UMA mão: fechar e mostrar dois dedos. Nessa ordem porque dois dedos e depois punho é escolher a shuriken e lançar.
 * Nenhuma pode conter outra inteira, senão a mais curta dispararia antes.
 */
export const COMBOS = [['chifre', 'punho'], ['palma', 'lamina', 'chifre'], ['lamina', 'punho', 'palma'], ['punho', 'lamina'],
  ['chifre', 'palma'], ['chifre', 'lamina', 'punho'], ['lamina', 'palma', 'punho']];
export const UMA_MAO = 3; const FIRME = 200, FIRME_UMA = 250, JANELA_UMA = 600; // ms parado no sinal; JANELA_UMA: tempo entre fechar a mão e mostrar os dois dedos
export const NOMES_SELO = { lamina: 'Lâmina', punho: 'Pedra', palma: 'Céu', chifre: 'Chifre' };
const SINAL_ARMA = { um: 0, lamina: 1, tres: 2 };

/**
 * Regra central: DUAS mãos na câmera = selos; UMA mão = armas e o gesto punho › dois dedos.
 * atualizar(mãos, ms) devolve eventos: arma, fechar, lancar, palmas (contínuo), empurrar, selo, tecnica (i = posição em COMBOS).
 */
export class MotorGestos {
  constructor() { this.zerar(); }
  zerar() {
    this.sequencia = []; this.ultimoSelo = -1e9; this.duasMaos = -1e9;
    this.sinal = null; this.sinalDesde = 0; this.sinalVisto = 0; this.emitido = false;
    this.armado = false; this.fechadaDesde = null; this.fechadaVista = -1e9;
    this.alvo = null; this.palmasDesde = null; this.palmasVistas = -1e9;
    this.tamanhos = []; this.empurrao = -1e9; this.modo = null; this.vista = -1e9;
    this.agora = 0; this.fechou = -1e9; this.doisDesde = null; this.doisVisto = -1e9; this.usado = false; this.tresAntes = false; this.gasto = false;
  }
  /** Este fechar de mão já serviu para algo: não vira arma nem poder até a mão abrir. */
  gastar() { this.gasto = true; this.armado = false; this.fechou = -1e9; }
  /** A primeira metade do gesto de uma mão (punho) acabou de ser vista. */
  get meio() { return this.agora - this.fechou < JANELA_UMA; }
  /** Punho e depois dois dedos, com uma mão. Verdadeiro uma vez, quando os dois dedos ficam firmes. */
  _umaMao(sinal, t) {
    if (sinal === 'lamina') {
      if (this.doisDesde === null && t - this.fechou < JANELA_UMA) { this.doisDesde = t; this.usado = false; }
      this.fechou = -1e9; this.doisVisto = t;
      if (this.doisDesde !== null && !this.usado && t - this.doisDesde >= FIRME_UMA) return this.usado = true;
    } else if (sinal === 'palma' || sinal === 'punho' || t - this.doisVisto > 260) this.doisDesde = null;
    return false;
  }
  _segurar(sinal, t, ms) { // verdadeiro uma vez, quando o sinal fica estável
    if (sinal && sinal === this.sinal) this.sinalVisto = t;
    else if (sinal || t - this.sinalVisto > 130) {
      this.sinal = sinal; this.sinalDesde = this.sinalVisto = t; this.emitido = false;
    }
    if (this.sinal && sinal && !this.emitido && t - this.sinalDesde >= ms) return this.emitido = true;
    return false;
  }
  atualizar(maos, t) {
    const ev = []; this.agora = t;
    if (this.sequencia.length && t - this.ultimoSelo > 4000) this.sequencia = [];
    if (!maos.length) {
      if (t - this.vista > 250) { this.modo = null; this.armado = false; this.doisDesde = null; this.fechou = -1e9; this.fechadaDesde = null; this.tamanhos = []; this._segurar(null, t, 0); }
      return ev;
    }
    this.vista = t;
    if (maos.length >= 2) {
      if (this.modo !== 'selos') { this.modo = 'selos'; this.sinal = null; this.tamanhos = []; }
      this.duasMaos = t; this.armado = false; this.fechadaDesde = null; this.doisDesde = null; this.fechou = -1e9;
      if (maos[0].sinal === 'palma' && maos[1].sinal === 'palma') { // as duas palmas abertas e firmes
        if (t - this.palmasVistas > 200) this.palmasDesde = t;
        this.palmasVistas = t; if (t - this.palmasDesde >= 120) ev.push({ tipo: 'palmas' });
      }
      const [a, b] = [maos[0].sinal, maos[1].sinal];
      const s = a === b && NOMES_SELO[a] ? a : null;
      if (!this._segurar(s, t, FIRME)) return ev;
      if (this.sequencia.at(-1) !== s) {
        this.sequencia = [...this.sequencia, s].slice(-4); this.ultimoSelo = t;
        ev.push({ tipo: 'selo', nome: s });
        const i = COMBOS.findIndex((seq, n) => n !== UMA_MAO && seq.every((x, k) => this.sequencia[this.sequencia.length - seq.length + k] === x));
        if (i >= 0) { this.sequencia = s === 'palma' ? [s] : []; ev.push({ tipo: 'tecnica', i }); }
      }
      return ev;
    }
    // Se uma das mãos sumiu por um instante no meio dos selos, não lance nada.
    if (t - this.duasMaos < 500) return ev;
    if (this.modo !== 'armas') { this.modo = 'armas'; this.sinal = null; }
    const m = maos[0];
    if (this._umaMao(m.sinal, t)) { this.armado = false; this.sequencia = []; ev.push({ tipo: 'tecnica', i: UMA_MAO }); }
    if (m.sinal === 'punho') {
      this.fechadaDesde ??= t; this.fechadaVista = t; this.alvo = { x: m.x, y: m.y };
      if (t - this.fechadaDesde >= 80 && !this.gasto) { if (!this.armado) ev.push({ tipo: 'fechar' }); this.armado = true; this.fechou = t; }
    } else {
      if (m.sinal && t - this.fechadaVista > 90) this.gasto = false;
      if (t - this.fechadaVista > 450) this.armado = false;
      if (this.armado && (m.sinal === 'palma' || (m.sinal === 'tres' && this.tresAntes))) { // três dedos numa leitura só pode ser engano ao mostrar dois
        this.armado = false; this.fechou = -1e9; ev.push({ tipo: 'lancar', ...this.alvo }); // mira de quando a mão ainda estava fechada
      }
      if (m.sinal) this.fechadaDesde = null;
    }
    this.tresAntes = m.sinal === 'tres';
    this.tamanhos = this.tamanhos.filter(a => t - a.t < 380);
    if (m.sinal === 'palma' && this.tamanhos.length && t - this.empurrao > 900 &&
        m.tam > Math.min(...this.tamanhos.map(a => a.tam)) * 1.32) {
      this.empurrao = t; ev.push({ tipo: 'empurrar', x: m.x, y: m.y });
    }
    this.tamanhos.push({ t, tam: m.tam });
    if (this._segurar(m.sinal, t, 380) && m.sinal in SINAL_ARMA && this.doisDesde === null && t - this.duasMaos > 1200) ev.push({ tipo: 'arma', i: SINAL_ARMA[m.sinal] });
    return ev;
  }
}

/**
 * Posição de recarregar o Chakra: mãos juntas, com os dois dedos para cima.
 * Coladas, a câmera muitas vezes enxerga uma mão só. Por isso a posição começa com as duas perto uma da outra
 * (ou com uma, logo depois de as duas se aproximarem) e continua enquanto houver dedos para cima ali.
 */
export class MaosJuntas {
  constructor() { this.zerar(); }
  zerar() { this.ativa = false; this.perto = -1e9; this.vista = -1e9; this.lugar = null; }
  /** mãos com pts, x, y, tam e sinal; aspecto = largura / altura do vídeo. Devolve true enquanto a posição está feita. */
  atualizar(maos, t, aspecto = 4 / 3) {
    const longe = (a, b) => Math.hypot((a.x - b.x) * aspecto, a.y - b.y);
    const paraCima = m => (m.sinal === 'lamina' || m.sinal === 'um') && m.pts[5].y - m.pts[8].y > Math.abs(m.pts[8].x - m.pts[5].x) * aspecto * 1.2;
    if (t - this.vista > 600) this.ativa = false;
    let feita = false, onde = null;
    if (maos.length >= 2) {
      const [a, b] = maos, d = longe(a, b), tam = Math.max(a.tam, b.tam);
      if (d < tam * 2.6) this.perto = t;
      feita = d < tam * 1.5 && (paraCima(a) || paraCima(b)) && ![a, b].some(m => m.sinal === 'palma' || m.sinal === 'chifre'); onde = paraCima(a) ? a : b;
      if (d > tam * 2.2) this.ativa = false; // separou as mãos
    } else if (maos.length === 1) {
      onde = maos[0]; feita = paraCima(onde) && (this.ativa ? longe(onde, this.lugar) < onde.tam * 1.6 : t - this.perto < 1200);
    }
    if (feita) { this.ativa = true; this.vista = t; this.lugar = { x: onde.x, y: onde.y }; }
    return feita;
  }
}
