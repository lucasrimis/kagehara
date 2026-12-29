// Comandos de voz. Principal: Vosk, que roda neste computador. Reserva: Web Speech API do navegador.
import { idioma, local } from './idioma.js';
const VOSK = 'https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js';
const MODELOS = 'https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-';
// frases: nomes ouvidos; comuns: palavras do dia a dia, sem as quais qualquer conversa viraria uma técnica;
// completo: nomes inteiros, que valem antes mesmo de a pessoa terminar de falar.
const FALAS = {
  pt: {
    modelo: 'pt-0.3', frases: ['chácara espiral', 'espiral', 'repulsão celeste', 'repulsão', 'raio', 'celeste', 'tufão esmeralda', 'tufão', 'esmeralda', 'bola de fogo', 'bola', 'fogo', 'semente solar', 'semente', 'lua cortante', 'lua', 'mil garças', 'garças', 'papel bomba', 'bomba', 'estrela', 'maré alta', 'maré', 'alta', 'punho relâmpago', 'punho', 'relâmpago', 'espiral gigante', 'gigante', 'lama movediça', 'lama', 'rocha flutuante', 'rocha', 'flutuante', 'dragão de fogo', 'dragão do trovão', 'dragão', 'trovão', 'bolha abissal', 'bolha', 'abissal', 'véu da cascata', 'véu', 'cascata', 'cinzas vivas', 'cinzas', 'vivas', 'punho de granito', 'granito', 'enxame de vagalumes', 'vagalumes', 'enxame', 'trilha de lava', 'lava', 'trilha', 'manto de brasas', 'manto', 'brasas', 'leque de vento', 'leque', 'olho do vendaval', 'vendaval', 'calmaria', 'corrente dourada', 'corrente', 'dourada', 'rede de faíscas', 'rede', 'faíscas', 'lança de luz', 'lança', 'luz', 'espinhos de pedra', 'espinhos', 'chuva de pedras', 'chuva', 'pedras', 'armadura de argila', 'armadura', 'argila', 'cardume de prata', 'cardume', 'prata', 'agulhas de gelo', 'agulhas', 'gelo', 'fonte serena', 'fonte', 'serena'],
    comuns: 'chácara espero esperar esperando espiar a o e é de da do das dos em na no nas nos um uma que não sim eu você ele ela nós eles meu minha seu sua isso isto esse essa aqui ali lá agora hoje ontem amanhã já vou vai vamos foi ser está estou tem tenho ter fazer faz quero quer pode posso para pra por com sem mais menos muito pouco bem bom boa mal mas ou se como quando onde porque quem qual tudo nada todo toda gente casa dia noite hora tempo mãe pai irmão amigo olha vem sai pega deixa espera calma caramba nossa então assim também só até depois antes jogo jogar ganhei perdi cartão gato carro cara roxa cama lado tão são mão pão chão banco mesa',
    comandos: [
  ['espiral', /\bespira(l|is)\b/],
  ['repulsao', /\brepulsao\b/],
  ['tufao', /\btufao\b|\besmeraldas?\b/],
  ['brasa', /\bbolas? de fogo\b|(?<!dragao de )\bfogo\b/],
  ['semente', /\bsementes?\b|\bsolar\b/], ['lua', /\blua\b|\bcortantes?\b/], ['garcas', /\bgarcas?\b|\bgracas\b/],
  ['mare', /\bmare\b/], ['punho', /\bpunhos?\b(?! de grani)|\brelampagos?\b/], ['granito', /\bgranitos?\b/], ['bolha', /\bbolhas?\b|\babiss(al|ais|o)\b/], ['veu', /\bcascatas?\b|\bveus?\b/], ['cinzas', /\bcinzas?\b/],
  ['dragao', /\bdragao\b(?! d[oea] trova)|\bdragoes\b/], ['trovao', /\btrova(o|oes)\b|\btrovoes\b/], ['colosso', /\bgigantes?\b/], ['lama', /\blama\b|\bmovedicas?\b/], ['rocha', /\brochas?\b|\bflutuantes?\b/],
  ['vagalumes', /\bvagalumes?\b|\benxames?\b/], ['lava', /\blava\b/], ['manto', /\bmanto\b/], ['leque', /\bleques?\b/], ['vendaval', /\bvendava(l|is)\b/], ['calmaria', /\bcalmaria\b/], ['corrente', /\bcorrente dourada\b|\bdourada\b/], ['rede', /\brede de fa|\bfaiscas?\b/], ['lanca', /\blanca de luz\b/],
  ['espinhos', /\bespinhos?\b/], ['pedras', /\bchuva de pedras?\b/], ['armadura', /\barmaduras?\b|\bargila\b/], ['cardume', /\bcardumes?\b/], ['gelo', /\bagulhas?\b|\bgelo\b/], ['fonte', /\bfonte\b|\bserena\b/],
  ['arma0', /\b(kunai|cunai|cunhai|kunais|cunais)\b/], ['arma1', /\b(shuriken|xuriken|churiquen|shurikens|estrela)\b/], ['arma2', /\b(bomba|papel)\b/],
    ],
    completo: /ch[a-z]* espiral|repulsao celeste|tufao esmeralda|bola de fogo|semente solar|lua cortante|mil garcas|papel bomba|mare alta|punho relampago|espiral gigante|lama movedica|rocha flutuante|dragao de fogo|dragao do trovao|bolha abissal|veu da cascata|cinzas vivas|punho de granito|enxame de vagalumes|trilha de lava|manto de brasas|leque de vento|olho do vendaval|corrente dourada|rede de faiscas|lanca de luz|espinhos de pedra|chuva de pedras|armadura de argila|cardume de prata|agulhas de gelo|fonte serena/,
  },
  en: {
    modelo: 'en-us-0.15', frases: ['fireball', 'fire ball', 'fire', 'ball', 'sun seed', 'sun', 'seed', 'moon blade', 'moon', 'blade', 'thousand cranes', 'thousand', 'cranes', 'emerald typhoon', 'emerald', 'typhoon', 'sky repulsion', 'sky', 'repulsion', 'spiral chakra', 'chakra spiral', 'spiral', 'chakra', 'paper bomb', 'paper', 'bomb', 'star', 'great wave', 'great', 'wave', 'lightning fist', 'lightning', 'fist', 'giant spiral', 'giant', 'quick sand', 'quicksand', 'quick', 'sand', 'floating rock', 'floating', 'rock', 'fire dragon', 'thunder dragon', 'thunder', 'dragon', 'abyss bubble', 'abyss', 'bubble', 'waterfall veil', 'waterfall', 'veil', 'burning ash', 'burning', 'ash', 'granite fist', 'granite', 'firefly swarm', 'firefly', 'swarm', 'lava trail', 'lava', 'trail', 'ember cloak', 'ember', 'cloak', 'wind fan', 'wind', 'fan', 'eye of the storm', 'storm', 'dead calm', 'calm', 'golden chain', 'golden', 'chain', 'spark net', 'spark', 'net', 'light spear', 'light', 'spear', 'stone spikes', 'stone', 'spikes', 'rock rain', 'rain', 'clay armor', 'clay', 'armor', 'silver school', 'silver', 'school', 'ice needles', 'ice', 'needles', 'healing spring', 'healing', 'spring'],
    comuns: 'the a an and or but if so i you he she it we they me him her us them my your his our their this that these those is are was were be been am do does did done have has had can could will would should may might must not no yes okay oh hey hello hi what when where why who how which all some any many much more most less very really just only also too again now then here there today tomorrow yesterday day night morning time year week go going went come came get got give take make made see saw look looking say said tell know think want need like love wait stop start play playing game win won lost lose good bad great nice cool big small little new old one two three four five six seven eight nine ten for from with without of to in on at by up down out off over under into about after before house home car dog cat man woman people friend mother father brother sister water food phone door hand hands head son some sons see seat seed soon noon room mood fall call wall tall blue play played red white black far fur fired five fine call stone start stars',
    comandos: [
      ['espiral', /(?<!giant )\bspiral\b/], ['colosso', /\bgiant spiral\b/], ['dragao', /\bfire dragon\b/], ['trovao', /\bthunder ?dragon\b/], ['lama', /\bquick ?sand\b/], ['rocha', /\bfloating rock\b/], ['repulsao', /\brepulsion\b/], ['tufao', /\btyphoon\b|\bemerald\b/], ['brasa', /\bfire ?ball\b/], ['semente', /\bsun seed\b/], ['lua', /\bmoon blade\b/], ['garcas', /\bcranes\b/], ['mare', /\bgreat wave\b/], ['punho', /\blightning fist\b/], ['granito', /\bgranite\b/], ['bolha', /\bbubble\b/], ['veu', /\bwaterfall\b/], ['cinzas', /\bburning ash\b/],
      ['vagalumes', /\bfire ?fly\b/], ['lava', /\blava trail\b/], ['manto', /\bember cloak\b|\bcloak\b/], ['leque', /\bwind fan\b/], ['vendaval', /\beye of the storm\b/], ['calmaria', /\bdead calm\b/], ['corrente', /\bgolden chain\b/], ['rede', /\bspark net\b/], ['lanca', /\blight spear\b/], ['espinhos', /\bspikes\b/], ['pedras', /\brock rain\b/], ['armadura', /\bclay armou?r\b/], ['cardume', /\bsilver school\b/], ['gelo', /\bice needles\b/], ['fonte', /\bhealing spring\b/],
      ['arma0', /\bkunai\b/], ['arma1', /\bshuriken\b|\bstar\b/], ['arma2', /\bpaper bomb\b|\bbomb\b/],
    ],
    completo: /spiral chakra|chakra spiral|sky repulsion|emerald typhoon|fire ?ball|sun seed|moon blade|thousand cranes|paper bomb|great wave|lightning fist|giant spiral|quick ?sand|floating rock|fire dragon|thunder ?dragon|abyss bubble|waterfall veil|burning ash|granite fist|firefly swarm|lava trail|ember cloak|wind fan|eye of the storm|dead calm|golden chain|spark net|light spear|stone spikes|rock rain|clay armor|silver school|ice needles|healing spring/,
  },
  de: {
    modelo: 'de-0.15', frases: ['feuerball', 'feuer ball', 'feuer', 'ball', 'sonnen samen', 'sonnen', 'samen', 'mond klinge', 'mond', 'klinge', 'tausend kraniche', 'tausend', 'kraniche', 'smaragd taifun', 'smaragd', 'taifun', 'himmels stoß', 'himmels', 'stoß', 'spiral chakra', 'chakra spirale', 'spirale', 'spiral', 'chakra', 'papier bombe', 'papier', 'bombe', 'stern', 'sturm flut', 'sturm', 'flut', 'blitz faust', 'blitz', 'faust', 'riesen spirale', 'riesen', 'treib sand', 'treib', 'sand', 'fels brocken', 'fels', 'brocken', 'feuer drache', 'donner drache', 'donner', 'drache', 'wasser blase', 'blase', 'wasser schleier', 'schleier', 'glut asche', 'glut', 'asche', 'granit faust', 'granit', 'glühwürmchen', 'lava spur', 'lava', 'spur', 'glut mantel', 'mantel', 'wind fächer', 'wind', 'fächer', 'auge des sturms', 'auge', 'sturms', 'wind stille', 'stille', 'goldene kette', 'goldene', 'kette', 'funken netz', 'funken', 'netz', 'licht speer', 'licht', 'speer', 'stein stacheln', 'stein', 'stacheln', 'stein regen', 'regen', 'lehm rüstung', 'lehm', 'rüstung', 'silber schwarm', 'silber', 'schwarm', 'eis nadeln', 'eis', 'nadeln', 'heil quelle', 'heil', 'quelle'],
    comuns: 'der die das ein eine einen und oder aber wenn weil dass ich du er sie es wir ihr mich dich ihn uns euch mein dein sein unser ist sind war waren bin bist habe hast hat haben hatte kann kannst können will willst wollen soll muss müssen darf nicht kein keine ja nein okay hallo hey was wann wo warum wer wie welche alle alles etwas nichts viel viele mehr wenig sehr nur auch schon noch wieder jetzt dann hier dort da heute morgen gestern tag nacht zeit jahr woche gehen geht ging komm kommen kommt machen macht gemacht sehen sieh schau sagen sagt gesagt wissen weiß denken glaube brauche mag liebe warte warten stopp start spiel spielen spielt gewonnen verloren gut schlecht toll schön groß klein neu alt eins zwei drei vier fünf sechs sieben acht neun zehn für von mit ohne zu in im an am auf aus bei bis nach vor über unter um durch haus auto hund katze mann frau leute freund mutter vater bruder schwester wasser essen handy tür hand hände kopf himmel sonne sommer montag sonntag groß bloß los fall fallen bald feier teuer steuer kling klingel gern gestern',
    comandos: [
      ['espiral', /(?<!riesen )\bspirale?\b/], ['colosso', /\briesen ?spirale\b/], ['dragao', /\bfeuer ?drache\b/], ['trovao', /\bdonner ?drache\b/], ['lama', /\btreib ?sand\b/], ['rocha', /\bfels ?brocken\b/], ['repulsao', /\bhimmels ?sto(ß|ss)(?![a-zß])/], ['tufao', /\btaifun\b|\bsmaragd\b/], ['brasa', /\bfeuer ?ball\b/], ['semente', /\bsonnen ?samen\b/], ['lua', /\bmond ?klinge\b/], ['garcas', /\bkraniche\b/], ['mare', /\bsturm ?flut\b/], ['punho', /\bblitz ?faust\b/], ['granito', /\bgranit ?faust\b|\bgranit\b/], ['bolha', /\bwasser ?blase\b/], ['veu', /\bwasser ?schleier\b/], ['cinzas', /\bglut ?asche\b/],
      ['vagalumes', /\bgluhwurmchen\b/], ['lava', /\blava ?spur\b/], ['manto', /\bglut ?mantel\b/], ['leque', /\bwind ?facher\b/], ['vendaval', /\bauge des sturms\b/], ['calmaria', /\bwind ?stille\b/], ['corrente', /\bgoldene kette\b/], ['rede', /\bfunken ?netz\b/], ['lanca', /\blicht ?speer\b/], ['espinhos', /\bstein ?stacheln\b/], ['pedras', /\bstein ?regen\b/], ['armadura', /\blehm ?rustung\b/], ['cardume', /\bsilber ?schwarm\b/], ['gelo', /\beis ?nadeln\b/], ['fonte', /\bheil ?quelle\b/],
      ['arma0', /\bkunai\b/], ['arma1', /\bshuriken\b|\bstern\b/], ['arma2', /\bpapier ?bombe\b|\bbombe\b/],
    ],
    completo: /spiral chakra|chakra spirale|himmels ?sto(ß|ss)|smaragd ?taifun|feuer ?ball|sonnen ?samen|mond ?klinge|tausend kraniche|papier ?bombe|sturm ?flut|blitz ?faust|riesen ?spirale|treib ?sand|fels ?brocken|feuer ?drache|donner ?drache|wasser ?blase|wasser ?schleier|glut ?asche|granit ?faust|gluhwurmchen|lava ?spur|glut ?mantel|wind ?facher|auge des sturms|wind ?stille|goldene kette|funken ?netz|licht ?speer|stein ?stacheln|stein ?regen|lehm ?rustung|silber ?schwarm|eis ?nadeln|heil ?quelle/,
  },
};
const juntar = s => idioma === 'de' ? s.replace(/\b(sonnen|mond|himmels|papier|smaragd|spiral|feuer|sturm|blitz|riesen|treib|fels|donner|wasser|glut|granit|lava|wind|funken|licht|stein|lehm|silber|eis|heil) (spur|mantel|fächer|stille|netz|speer|stacheln|regen|rüstung|schwarm|nadeln|quelle|blase|schleier|asche|flut|faust|spirale|sand|brocken|drache|samen|klinge|stoß|bombe|taifun|chakra|ball)(?![a-zß])/g, '$1$2') : idioma === 'pt' ? s.replaceAll('chácara', 'chakra') : s; // o reconhecedor separa ou troca algumas palavras
export const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Último comando falado na frase, ou null. */
export function interpretar(texto, F = FALAS[idioma]) {
  const s = normalizar(texto); let melhor = null, pos = -1;
  for (const [id, re] of F.comandos) for (const m of s.matchAll(new RegExp(re, 'g'))) if (m.index > pos) { pos = m.index; melhor = id; }
  return melhor;
}
// "Headset earpiece" é o alto-falante de ouvido do próprio celular, não um fone.
const FONE = /bluetooth|wired|headset|headphone|\bfones?\b|earbuds|\bbuds|airpods|hands-?free|kopfhörer/i, NAO_FONE = /earpiece|speakerphone|viva-?voz|webcam|c[aâ]mera/i;
const guardadoMic = () => { try { return localStorage.getItem('kagehara-mic') || ''; } catch { return ''; } };
export { FALAS };
export class Voz {
  constructor(aoComando, aoEstado, aoOuvir = () => {}) { this.F = FALAS[idioma]; this.aoComando = aoComando; this.aoEstado = aoEstado; this.aoOuvir = aoOuvir; this.feitos = new Map(); this.ligada = false; this.nivel = 0; this.dito = null; }
  /** No celular, o redutor de ruído do aparelho trata a voz distante como ruído; por isso fica desligado. */
  async iniciar(celular = false) {
    this.celular = celular;
    this.aoEstado('carregando');
    let mic;
    try { mic = await this._abrirMic(); }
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
    this._ligarMic(mic); this.no.connect(mudo).connect(c.destination);
    // Ligações, notificações e troca de aplicativo podem suspender o áudio no celular.
    const retomar = () => { if (!document.hidden && c.state !== 'running') c.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', retomar); addEventListener('pointerdown', retomar);
    this.aoEstado('ouvindo');
    navigator.mediaDevices.addEventListener?.('devicechange', () => { clearTimeout(this._espera); this._espera = setTimeout(() => this.reverMic(), 600); });
    await this.reverMic();
  }
  /** Perto da boca, o redutor de ruído ajuda; longe, no celular, ele corta a voz. */
  _abrirMic(d) {
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: !this.celular || !!d?.fone, autoGainControl: true, ...(d && { deviceId: { exact: d.id } }) } });
  }
  _ligarMic(mic, d = null) {
    const velho = this.mic; this.fonte?.disconnect(); this.mic = mic; this.micAtual = d;
    this.fonte = this.ctx.createMediaStreamSource(mic); this.fonte.connect(this.no);
    this.pico = this.fundo = undefined; this.ganho = 1; velho?.getTracks().forEach(t => t.stop());
    mic.getAudioTracks()[0].onended = () => { if (this.mic === mic) { this.micAtual = null; this.reverMic(true); } };
  }
  /** Lista os microfones e usa o escolhido; sem escolha, o do fone, se houver; senão, o padrão do aparelho. */
  async reverMic(caiu = false) {
    const vez = this._vez = (this._vez || 0) + 1;
    try {
      const todos = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId && d.label);
      const reais = todos.filter(d => d.deviceId !== 'default' && d.deviceId !== 'communications');
      this.mics = (reais.length ? reais : todos).map(d => ({ id: d.deviceId, nome: d.label, fone: !NAO_FONE.test(d.label) && (FONE.test(d.label) || (this.celular && /\busb\b/i.test(d.label))) }));
      const quer = this.mics.find(d => d.id === guardadoMic()) || this.mics.find(d => d.fone) || null;
      if (vez === this._vez && (caiu || (quer?.id || '') !== (this.micAtual?.id || ''))) {
        let mic, d = quer; try { mic = await this._abrirMic(quer); } catch (e) { console.warn('Este microfone não abriu; usando o padrão.', e); d = null; mic = await this._abrirMic(); }
        if (vez === this._vez) this._ligarMic(mic, d); else mic.getTracks().forEach(t => t.stop());
      }
    } catch (e) { console.warn('Não foi possível trocar de microfone.', e); }
    if (vez === this._vez) this.aoMics?.(this.mics || [], guardadoMic(), this.micAtual);
  }
  escolherMic(id) { try { localStorage.setItem('kagehara-mic', id); } catch { /* sem armazenamento */ } return this.reverMic(); }
  async carregarLocal() {
    if (!window.Vosk) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = VOSK; s.onload = ok; s.onerror = () => erro(new Error('vosk.js não carregou')); document.head.append(s); });
    let limite;
    this.modelo = await Promise.race([window.Vosk.createModel(MODELOS + this.F.modelo + '.tar.gz'), new Promise((_, erro) => { limite = setTimeout(() => erro(new Error('tempo esgotado')), 120000); })]);
    clearTimeout(limite);
  }
  receberAudio(buf) { this.receberAmostras(buf.getChannelData(0).slice(), buf.sampleRate); }
  receberAmostras(d, taxa) {
    if (!this.rec) {
      this.rec = new this.modelo.KaldiRecognizer(taxa, JSON.stringify([...new Set([...this.F.frases, ...this.F.comuns.split(' ')]), '[unk]']));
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
    if (limpo) this.aoOuvir(juntar(limpo));
    const id = limpo && (this.F.completo.test(normalizar(limpo)) || (final && limpo.split(/\s+/).length <= 2)) ? interpretar(limpo, this.F) : null;
    if (id && this.dito !== id) this.aoComando(id);
    this.dito = final ? null : id || this.dito;
  }
  _navegador() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return this.aoEstado('indisponivel');
    const r = this.r = new SR(); this.ligada = true; this.falhas = 0;
    Object.assign(r, { lang: local, continuous: true, interimResults: true, maxAlternatives: 3 });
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
