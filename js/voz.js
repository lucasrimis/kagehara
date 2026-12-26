// Comandos de voz. Principal: Vosk, que roda neste computador. Reserva: Web Speech API do navegador.
const VOSK = 'https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js';
const MODELO = 'https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-pt-0.3.tar.gz';
// Palavras comuns: sem elas, qualquer conversa seria forçada a virar o nome de uma técnica.
const COMUNS = 'chácara espero esperar esperando espiar a o e é de da do das dos em na no nas nos um uma que não sim eu você ele ela nós eles meu minha seu sua isso isto esse essa aqui ali lá agora hoje ontem amanhã já vou vai vamos foi ser está estou tem tenho ter fazer faz quero quer pode posso para pra por com sem mais menos muito pouco bem bom boa mal mas ou se como quando onde porque quem qual tudo nada todo toda gente casa dia noite hora tempo mãe pai irmão amigo olha vem sai pega deixa espera calma caramba nossa então assim também só até depois antes jogo jogar ganhei perdi cartão gato carro cara tão são mão pão chão banco mesa'.split(' ');
const GRAMATICA = ['chácara espiral', 'espiral', 'repulsão celeste', 'repulsão', 'raio', 'celeste', 'tufão esmeralda', 'tufão', 'esmeralda', 'bola de fogo', 'bola', 'fogo', 'semente solar', 'semente', 'lua cortante', 'lua', 'mil garças', 'garças', 'papel bomba', 'bomba', 'estrela', ...COMUNS, '[unk]'];
const COMANDOS = [
  ['espiral', /\bespira(l|is)\b/],
  ['repulsao', /\brepulsao\b/],
  ['tufao', /\btufao\b|\besmeraldas?\b/],
  ['brasa', /\bbolas? de fogo\b|\bfogo\b/],
  ['semente', /\bsementes?\b|\bsolar\b/], ['lua', /\blua\b|\bcortantes?\b/], ['garcas', /\bgarcas?\b|\bgracas\b/],
  ['arma0', /\b(kunai|cunai|cunhai|kunais|cunais)\b/], ['arma1', /\b(shuriken|xuriken|churiquen|shurikens|estrela)\b/], ['arma2', /\b(bomba|papel)\b/],
];
export const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Último comando falado na frase, ou null. */
export function interpretar(texto) {
  const s = normalizar(texto); let melhor = null, pos = -1;
  for (const [id, re] of COMANDOS) for (const m of s.matchAll(new RegExp(re, 'g'))) if (m.index > pos) { pos = m.index; melhor = id; }
  return melhor;
}
const COMPLETO = /ch[a-z]* espiral|repulsao celeste|tufao esmeralda|bola de fogo|semente solar|lua cortante|mil garcas|papel bomba/;

export class Voz {
  constructor(aoComando, aoEstado, aoOuvir = () => {}) { this.aoComando = aoComando; this.aoEstado = aoEstado; this.aoOuvir = aoOuvir; this.feitos = new Map(); this.ligada = false; this.nivel = 0; this.dito = null; }
  /** No celular, o redutor de ruído do aparelho trata a voz distante como ruído; por isso fica desligado. */
  async iniciar(celular = false) {
    this.celular = celular;
    this.aoEstado('carregando');
    let mic;
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: !this.celular, autoGainControl: true } }); }
    catch (e) { console.error(e); return this.aoEstado(e.name === 'NotFoundError' ? 'semMicrofone' : 'negada'); }
    try { await this.carregarLocal(); }
    catch (e) { console.warn('Reconhecedor local falhou; usando o do navegador.', e); mic.getTracks().forEach(t => t.stop()); return this._navegador(); }
    const c = this.ctx = new AudioContext(); await c.resume();
    const mudo = c.createGain(); mudo.gain.value = 0;
    try {
      await c.audioWorklet.addModule(new URL('./captura.js', import.meta.url));
      this.no = new AudioWorkletNode(c, 'captura', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      this.no.port.onmessage = e => this.receberAmostras(e.data, c.sampleRate);
    } catch (e) {
      console.warn('AudioWorklet indisponível; usando a captura simples.', e);
      this.no = c.createScriptProcessor(4096, 1, 1);
      this.no.onaudioprocess = e => this.receberAmostras(e.inputBuffer.getChannelData(0).slice(), c.sampleRate);
    }
    c.createMediaStreamSource(mic).connect(this.no); this.no.connect(mudo).connect(c.destination);
    // Ligações, notificações e troca de aplicativo podem suspender o áudio no celular.
    const retomar = () => { if (!document.hidden && c.state !== 'running') c.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', retomar); addEventListener('pointerdown', retomar);
    this.aoEstado('ouvindo');
  }
  async carregarLocal() {
    if (!window.Vosk) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = VOSK; s.onload = ok; s.onerror = () => erro(new Error('vosk.js não carregou')); document.head.append(s); });
    let limite;
    this.modelo = await Promise.race([window.Vosk.createModel(MODELO), new Promise((_, erro) => { limite = setTimeout(() => erro(new Error('tempo esgotado')), 120000); })]);
    clearTimeout(limite);
  }
  receberAudio(buf) { this.receberAmostras(buf.getChannelData(0).slice(), buf.sampleRate); }
  receberAmostras(d, taxa) {
    if (!this.rec) {
      this.rec = new this.modelo.KaldiRecognizer(taxa, JSON.stringify(GRAMATICA));
      this.rec.on('partialresult', m => this._texto(m.result.partial, false));
      this.rec.on('result', m => this._texto(m.result.text, true));
    }
    const rms = this._reforcar(d, taxa); if (this.celular && !this._temSom(rms, d, taxa)) return;
    this.rec.acceptWaveformFloat(d, taxa);
  }
  /** Corta o ronco grave e aproxima o volume de quem fala longe do aparelho ao de quem fala perto. */
  _reforcar(d, taxa) {
    const a = Math.exp(-2 * Math.PI * 100 / taxa); let x0 = this._x || 0, y0 = this._y || 0, s = 0;
    for (let i = 0; i < d.length; i++) { const x = d[i]; y0 = a * (y0 + x - x0); x0 = x; d[i] = y0; s += y0 * y0; }
    this._x = x0; this._y = y0;
    const rms = Math.sqrt(s / d.length); this.pico = Math.max(rms, (this.pico || .02) * Math.exp(-d.length / taxa / 2.5));
    const alvo = Math.min(10, Math.max(1, .12 / Math.max(.004, this.pico))), g0 = this.ganho || 1, g1 = this.ganho = alvo < g0 ? alvo : g0 + (alvo - g0) * .35;
    for (let i = 0; i < d.length; i++) { const v = d[i] * (g0 + (g1 - g0) * i / d.length); d[i] = Math.abs(v) > .7 ? Math.sign(v) * (.7 + .3 * Math.tanh((Math.abs(v) - .7) / .3)) : v; }
    this.nivel = Math.max(this.nivel * .7, Math.min(1, rms * g1 * 7)); return rms;
  }
  /** No celular, o silêncio não é analisado: sobra processador para ler a mão. O começo da fala vem do trecho guardado. */
  _temSom(rms, d, taxa) {
    const dur = d.length / taxa; this.fundo = Math.min(rms, (this.fundo ?? rms) * (1 + dur * .25) + 1e-6);
    if (rms > this.fundo * 1.5 + .0004) this.falaAte = 1.6; else this.falaAte = (this.falaAte || 0) - dur;
    if (this.falaAte > 0) { for (const g of this.guarda || []) this.rec.acceptWaveformFloat(g, taxa); this.guarda = []; return true; }
    (this.guarda ||= []).push(d); while (this.guarda.length * dur > .6) this.guarda.shift(); return false;
  }
  /** Parcial: só o nome completo dispara. Final: uma parte do nome vale se foi dita sozinha. */
  _texto(texto, final) {
    const limpo = (texto || '').replaceAll('[unk]', ' ').trim();
    if (limpo) this.aoOuvir(limpo.replaceAll('chácara', 'chakra')); // o reconhecedor não tem a palavra “chakra”
    const id = limpo && (COMPLETO.test(normalizar(limpo)) || (final && limpo.split(/\s+/).length <= 2)) ? interpretar(limpo) : null;
    if (id && this.dito !== id) this.aoComando(id);
    this.dito = final ? null : id || this.dito;
  }
  _navegador() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return this.aoEstado('indisponivel');
    const r = this.r = new SR(); this.ligada = true; this.falhas = 0;
    Object.assign(r, { lang: 'pt-BR', continuous: true, interimResults: true, maxAlternatives: 3 });
    r.onstart = () => { this.feitos.clear(); if (!this.falhas) this.aoEstado('navegador'); };
    r.onresult = e => this.receber(e);
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.ligada = false; this.aoEstado('negada'); }
      else if (e.error === 'network' && ++this.falhas > 2) { this.ligada = false; this.aoEstado('indisponivel'); }
    };
    r.onend = () => { if (this.ligada) setTimeout(() => { try { r.start(); } catch { /* já iniciado */ } }, 250); };
    r.start();
  }
  receber(e) {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i]; this.aoOuvir(res[0].transcript);
      for (let k = 0; k < res.length; k++) {
        const id = interpretar(res[k].transcript);
        if (!id) continue;
        if (this.feitos.get(i) !== id) { this.feitos.set(i, id); this.falhas = 0; this.aoComando(id); }
        break;
      }
    }
  }
}
