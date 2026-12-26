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
  async iniciar() {
    this.aoEstado('carregando');
    let mic;
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { console.error(e); return this.aoEstado(e.name === 'NotFoundError' ? 'semMicrofone' : 'negada'); }
    try { await this.carregarLocal(); }
    catch (e) { console.warn('Reconhecedor local falhou; usando o do navegador.', e); mic.getTracks().forEach(t => t.stop()); return this._navegador(); }
    const c = this.ctx = new AudioContext(); await c.resume();
    this.no = c.createScriptProcessor(4096, 1, 1);
    this.no.onaudioprocess = e => this.receberAudio(e.inputBuffer);
    const mudo = c.createGain(); mudo.gain.value = 0;
    c.createMediaStreamSource(mic).connect(this.no); this.no.connect(mudo).connect(c.destination);
    this.aoEstado('ouvindo');
  }
  async carregarLocal() {
    if (!window.Vosk) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = VOSK; s.onload = ok; s.onerror = () => erro(new Error('vosk.js não carregou')); document.head.append(s); });
    let limite;
    this.modelo = await Promise.race([window.Vosk.createModel(MODELO), new Promise((_, erro) => { limite = setTimeout(() => erro(new Error('tempo esgotado')), 120000); })]);
    clearTimeout(limite);
  }
  receberAudio(buf) {
    if (!this.rec) {
      this.rec = new this.modelo.KaldiRecognizer(buf.sampleRate, JSON.stringify(GRAMATICA));
      this.rec.on('partialresult', m => this._texto(m.result.partial, false));
      this.rec.on('result', m => this._texto(m.result.text, true));
    }
    const d = buf.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i += 8) s += d[i] * d[i];
    this.nivel = Math.max(this.nivel * .7, Math.min(1, Math.sqrt(s / (d.length / 8)) * 7));
    this.rec.acceptWaveform(buf);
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
