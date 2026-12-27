// Efeitos gravados (pasta sons, licença CC0) e música sintetizada. Se uma gravação não carregar, toca a versão sintetizada.
const GRAVADOS = { lancar: 3, esquiva: 2, acerto: 3, metal: 2, dano: 2, explosao: 2, bomba: 2, fogo: 2, raio: 2, pedra: 2, lua: 1, garcas: 1, onda: 1, repulsao: 1, vento: 1, carga: 1, selo: 1, negado: 1, alerta: 1, mare: 1, punho: 1, choque: 2, lama: 1, rocha: 2, colosso: 1, dragao: 1 };
const RESERVA = { bomba: 'explosao', repulsao: 'explosao', vento: 'lua', mare: 'pedra', punho: 'raio', choque: 'metal', lama: 'pedra', rocha: 'explosao', colosso: 'vento', dragao: 'fogo' };
export class Som {
  constructor() { this.mudo = false; this.volume = .5; this.gravados = {}; this.ultimo = {}; }
  iniciar() {
    if (this.c) return this.c.resume();
    const c = this.c = new AudioContext();
    this.mestre = c.createGain(); this.mestre.gain.value = this.volume;
    const lim = c.createDynamicsCompressor(); this.mestre.connect(lim).connect(c.destination);
    this.ruidoBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.passo = 0; this.prox = c.currentTime + .1; this.tensao = 0;
    setInterval(() => this._musica(), 60);
    for (const [n, q] of Object.entries(GRAVADOS)) for (let i = 1; i <= q; i++) this._carregar(n, i);
  }
  async _carregar(n, i) {
    try {
      const r = await fetch(`sons/${n}-${i}.mp3`); if (!r.ok) return;
      const b = await this.c.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0);
      let k = 0; while (k < d.length && Math.abs(d[k]) < .012) k++; // o MP3 começa com um trecho mudo
      (this.gravados[n] ||= []).push({ b, ini: Math.max(0, k / b.sampleRate - .004) });
    } catch { /* fica o som sintetizado */ }
  }
  alternar() { this.mudo = !this.mudo; if (this.c) this.mestre.gain.value = this.mudo ? 0 : this.volume; return this.mudo; }
  ajustarVolume(v) { this.volume = v; if (this.c && !this.mudo) this.mestre.gain.setTargetAtTime(v, this.c.currentTime, .1); }
  tom(f0, f1, dur, vol = .3, tipo = 'sine', t = 0) {
    if (!this.c) return; const c = this.c, a = Math.max(c.currentTime, t), o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), a + dur);
    g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(.001, a + dur);
    o.connect(g).connect(this.mestre); o.start(a); o.stop(a + dur);
  }
  ruido(f0, f1, dur, vol = .3, tipo = 'bandpass', q = 1) {
    if (!this.c) return; const c = this.c, a = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruidoBuf; f.type = tipo; f.Q.value = q;
    f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + dur);
    g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(.001, a + dur);
    s.connect(f).connect(g).connect(this.mestre); s.start(a, Math.random()); s.stop(a + dur);
  }
  tocar(n) {
    if (!this.c) return; const l = this.gravados[n], a = this.c.currentTime;
    if (a - (this.ultimo[n] ?? -1) < .04) return; this.ultimo[n] = a;
    if (!l?.length) return this._sintetizar(RESERVA[n] || n);
    let g = l[Math.floor(Math.random() * l.length)]; if (l.length > 1 && g === l.atual) g = l[(l.indexOf(g) + 1) % l.length]; l.atual = g;
    const s = this.c.createBufferSource(); s.buffer = g.b; s.playbackRate.value = .95 + Math.random() * .1; s.connect(this.mestre); s.start(0, g.ini);
  }
  _sintetizar(n) {
    ({
      lancar: () => this.ruido(1800, 5200, .16, .35, 'bandpass', 3),
      acerto: () => { this.ruido(1200, 200, .14, .5, 'lowpass'); this.tom(180, 60, .14, .4, 'triangle'); },
      metal: () => { this.tom(2300, 2100, .25, .12, 'square'); this.tom(3470, 3300, .18, .08, 'square'); },
      explosao: () => { this.ruido(900, 60, .8, .9, 'lowpass'); this.tom(110, 28, .7, .7); },
      dano: () => { this.tom(140, 45, .3, .6, 'sawtooth'); this.ruido(500, 100, .2, .5, 'lowpass'); },
      esquiva: () => this.ruido(600, 2600, .22, .3, 'bandpass', 2),
      selo: () => { this.tom(520, 780, .14, .2, 'triangle'); this.tom(1040, 1560, .1, .08); },
      carga: () => { this.tom(160, 900, 1, .16, 'sawtooth'); this.ruido(300, 3000, 1, .15, 'bandpass', 4); },
      fogo: () => this.ruido(260, 900, 1.6, .9, 'lowpass'),
      raio: () => { this.ruido(6000, 300, .5, .8, 'highpass'); this.tom(70, 30, .9, .7, 'sawtooth'); },
      pedra: () => { this.ruido(200, 80, .7, .9, 'lowpass'); this.tom(70, 40, .5, .5, 'triangle'); },
      lua: () => { this.tom(1400, 300, .8, .2, 'triangle'); this.ruido(5000, 700, .7, .4, 'bandpass', 3); },
      garcas: () => { for (let i = 0; i < 5; i++) this.tom(700 + i * 160, 1100 + i * 160, .16, .1, 'triangle', (this.c?.currentTime || 0) + i * .06); },
      alerta: () => this.tom(880, 880, .1, .1, 'square'),
      negado: () => this.tom(200, 140, .18, .2, 'square'),
      onda: () => { this.tom(90, 40, .9, .8); this.tom(392, 390, 1.2, .12, 'triangle'); },
    })[n]?.();
  }
  _musica() {
    if (this.c.state !== 'running' || !this.tensao) { this.prox = this.c.currentTime + .1; return; }
    const esc = [146.8, 155.6, 196, 220, 233.1, 293.7], dur = 60 / 126 / 2;
    while (this.prox < this.c.currentTime + .18) {
      const p = this.passo++ % 32, t = this.prox; this.prox += dur;
      if ([0, 3, 6, 8, 11, 14].includes(p % 16)) this.tom(p % 8 ? 88 : 105, 42, .24, p % 8 ? .16 : .26, 'sine', t);
      if (this.tensao > 1 && p % 4 === 2) this.tom(210, 130, .07, .1, 'triangle', t);
      if ([0, 5, 7, 12, 18, 21, 26].includes(p)) this.tom(esc[(p * 5 + (this.passo >> 5) * 2) % 6], esc[(p * 5 + (this.passo >> 5) * 2) % 6] * .995, .5, .05, 'triangle', t);
    }
  }
}
