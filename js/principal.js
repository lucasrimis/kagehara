import { Jogo, ARMAS, CLAS, TECNICAS, TREINO, elenco, roundDe, POR_CLA } from './jogo.js';
import { MotorGestos, COMBOS, MaosJuntas, UMA_MAO, NOMES_SELO } from './gestos.js';
import { iconeArma, iconeSelo, iconeUmaMao, poseEm, escalaCla, prepararCla, urlPincelada } from './arte.js';
import { Rastreador } from './rastreio.js';
import { Voz } from './voz.js';
import { Som } from './som.js';
import { Rede, explicar, limparCodigo } from './rede.js';
import { Duelo } from './duelo.js';
import { NATUREZAS, ELEMENTO, PODERES, perdePara, guardar } from './natureza.js';
import { t, idioma, local, traduzirPagina, trocarIdioma } from './idioma.js';
traduzirPagina();
const $ = s => document.querySelector(s), som = new Som(), motor = new MotorGestos();
const telas = ['inicio', 'modos', 'natureza', 'online', 'pausa', 'fim'];
const mostrar = id => { for (const t of telas) $('#' + t).hidden = t !== id; $('#hud').hidden = !!id && id !== 'pausa'; if (id) $('#' + id).querySelector('button')?.focus(); };
// Celular e tablet: toque no lugar de mouse e teclado.
const toque = matchMedia('(hover: none) and (pointer: coarse)').matches; document.body.classList.toggle('toque', toque);
// Celular com pouca memória ou poucos núcleos já começa no modo mais leve. ?fraco=1 na página força, para testar.
const memoria = navigator.deviceMemory || 8, fraco = new URLSearchParams(location.search).get('fraco') === '1' || (toque && (memoria <= 4 || (navigator.hardwareConcurrency || 8) <= 4));
const TOQUE = { mao: 'Toque na tela para mirar.', acerto: 'Toque em um boneco para lançar.', arma: 'Toque em outra arma, embaixo.', esquiva: 'Segure ◀ ou ▶.', combo: 'Toque em Muralha de Pedra.', chakra: 'Segure o botão Chakra até completar.', brasa: 'Toque em Bola de Fogo.', semente: 'Toque em Semente Solar.', soltar: 'Toque na tela para soltar.', empurrou: 'Toque em Repulsão Celeste e depois na tela.', perfurou: 'Toque em Chakra Espiral e depois na tela.' };
const NOMES_TOQUE = { mao: 'Mire', acerto: 'Lance a arma', arma: 'Troque de arma', esquiva: 'Desvie', combo: 'Muralha de Pedra', chakra: 'Recarregue o Chakra', brasa: 'Bola de Fogo', semente: 'Semente Solar', soltar: 'Solte a técnica', empurrou: 'Repulsão Celeste', perfurou: 'Chakra Espiral' };
const DICA_VOZ = t(toque ? 'Toque no nome do poder' : 'Use as teclas da lista de poderes');
for (const b of document.querySelectorAll('#idiomas button')) { b.setAttribute('aria-pressed', b.dataset.l === idioma); b.onclick = () => trocarIdioma(b.dataset.l); }
let volta = null; // onde a luta recomeça depois de uma derrota
const jogo = new Jogo($('#tela'), som, {
  fim(venceu, j) {
    $('#fim h2').textContent = t(venceu ? 'O vale está salvo' : 'Você caiu');
    $('#fim p').textContent = venceu ? t('O Mestre Mariposa foi derrotado.') : t('O {0} venceu no round {1}.', t(CLAS[j.cla || 'mariposa'][0]), roundDe(j.onda));
    $('#fim dl').innerHTML = `<div><dt>${t('Pontos')}</dt><dd>${j.pontos.toLocaleString(local)}</dd></div><div><dt>${t('Maior combo')}</dt><dd>${j.maxCombo}</dd></div>`;
    volta = venceu ? null : j.volta; $('#deNovo').textContent = volta?.onda > 1 ? t('Recomeçar no {0}', t(CLAS[j.cla][0])) : t('Lutar de novo');
    setTimeout(() => mostrar('fim'), 900);
  },
});
let rastreador = null, camera = false, mouse = { x: innerWidth / 2, y: innerHeight * .55, baixo: false }, teclas = new Set(), estadoVoz = '', ouviT = 0;

/* HUD */
// Os 20 primeiros poderes têm tecla fixa; J, K e L são os três últimos da sua natureza. No treino, os outros saem com um clique na lista.
const TECLAS = '1234567890-=rtyuiofg', EXTRAS = 'jkl', IDS = Object.keys(TECNICAS);
const teclaDe = id => TECLAS[IDS.indexOf(id)] || (ELEMENTO[id] === jogo.natureza ? EXTRAS[PODERES[jogo.natureza].indexOf(id) - 4] : null);
for (const [n, cor, k] of [['tinta', '#1d1a1c', 5], ['carmim', '#c4361f', 9], ['papel', '#f0e5cb', 13], ['mar', '#2c6a62', 17], ['ouro', '#d9a040', 21]]) document.documentElement.style.setProperty('--p-' + n, urlPincelada(cor, k));
// Combinação de sinais de cada poder. No celular com câmera ela aparece em emoji.
const COMBO = {}; for (const l of Object.values(PODERES)) l.forEach((id, i) => { COMBO[id] = i; });
// Treino com câmera: a pessoa escolhe os 7 poderes que saem por gesto, um para cada combinação. Começa com os da natureza dela.
let escolha = [], escolhaDe = '';
const escolhidos = () => { if (escolhaDe !== jogo.natureza) { escolhaDe = jogo.natureza; escolha = [...PODERES[escolhaDe]]; } return escolha; };
const escolher = id => { escolhidos()[COMBO[id]] = id; motor.sequencia = []; som.tocar('selo'); };
const escolhendo = () => camera && jogo.modo === 'treino';
const EMOJI = { lamina: '✌️', punho: '✊', palma: '✋', chifre: '🤘' }, LANCAR = '<i>✊</i>›<i>✋</i>';
const umaMao = i => i === UMA_MAO; // punho e depois dois dedos, com uma mão só
const gestoDe = id => (umaMao(COMBO[id]) ? '1× ' : '2× ') + COMBOS[COMBO[id]].map(s => `<i role="img" aria-label="${t(NOMES_SELO[s])}">${EMOJI[s]}</i>`).join('›');
const iconesDe = id => COMBOS[COMBO[id]].map(s => `<img src="${umaMao(COMBO[id]) ? iconeUmaMao(s) : iconeSelo(s)}" alt="${t(NOMES_SELO[s])}" title="${t(NOMES_SELO[s])}">`).join('') + (umaMao(COMBO[id]) ? `<em>${t('uma mão')}</em>` : '');
$('#armas').innerHTML = ARMAS.map((a, i) => `<li><img src="${iconeArma(i)}" alt=""><b>${t(a.nome)}</b><small data-cam="${i + 1} ${t(i ? 'dedos' : 'dedo')}" data-tec="${t('tecla')} ${'QWE'[i]}"></small><span class="ges">${['☝️', '✌️', `3 ${t('dedos')}`][i]}</span><span class="ges lancar">${LANCAR}</span></li>`).join('');
$('#tecnicas').innerHTML = Object.entries(PODERES).map(([n, l]) => `<li class="grupo" data-n="${n}" style="--cor:${NATUREZAS[n].cor}"><i aria-hidden="true">${NATUREZAS[n].kanji}</i>${t(NATUREZAS[n].nome)}</li>` + l.map(id => [id, TECNICAS[id]]).map(([id, T]) => `<li data-id="${id}" style="--cor:${T.cor}"><b>${t(T.nome)}</b><span class="custo">${T.custo}</span><span class="como cam">${iconesDe(id)}${T.mais ? `<em>${t(T.mais)}</em>` : ''}</span><span class="como tec"></span><span class="ges">${gestoDe(id)}</span></li>`).join('')).join('');
const el = { vida: $('#vida i'), ki: $('#ki i'), onda: $('#onda'), pontos: $('#pontos'), combo: $('#combo'), armas: [...$('#armas').children], tecs: [...$('#tecnicas').querySelectorAll('[data-id]')], grupos: [...$('#tecnicas').querySelectorAll('.grupo')], treino: $('#treino'), aviso: $('#aviso'), chefe: $('#chefe') };
const por = (n, v) => { if (n.textContent !== v) n.textContent = v; };
let listaDe = '';
/** Treino: a lista rola e começa na natureza da pessoa. Luta e duelo: só os sete poderes dela, sem rolagem. */
function arrumarLista() {
  const chave = `${jogo.livre}${jogo.natureza}`; if (chave === listaDe) return; listaDe = chave; document.body.classList.toggle('rolando', jogo.livre);
  for (const g of el.grupos) { g.hidden = !jogo.livre; g.style.order = g.dataset.n === jogo.natureza ? 0 : 1; }
  for (const li of el.tecs) { const id = li.dataset.id, k = teclaDe(id); li.style.order = ELEMENTO[id] === jogo.natureza ? 0 : 1; por(li.querySelector('.tec'), k ? `${t('tecla')} ${k.toUpperCase()}` : t('clique')); }
  const ul = $('#tecnicas'); ul.scrollTop = 0; if (jogo.livre) { ul.tabIndex = 0; ul.setAttribute('aria-label', t('Poderes do treino')); } else ul.removeAttribute('tabindex');
}
function hud() {
  arrumarLista();
  el.vida.style.clipPath = `inset(0 ${100 - jogo.vida}% 0 0)`; el.ki.style.clipPath = `inset(0 ${100 - jogo.ki}% 0 0)`;
  por(el.onda, duelo.ativo ? `${t('Rodada {0}', duelo.n)} · ${t('{0} a {1}', duelo.meus, duelo.dele)}` : jogo.modo === 'treino' ? t('Treino') : `${t(CLAS[jogo.cla || 'sapo'][0])} · ${t('Round {0} de {1}', roundDe(Math.max(1, jogo.onda)), POR_CLA)}`); por(el.pontos, jogo.pontos.toLocaleString(local)); por(el.combo, jogo.combo > 1 ? t('{0} acertos', jogo.combo) : '');
  el.armas.forEach((li, i) => li.classList.toggle('ativa', i === jogo.arma)); por(el.armas[2].querySelector('b'), `${t('Papel bomba')} ×${jogo.bombas}`);
  for (const li of el.tecs) {
    const id = li.dataset.id; li.classList.toggle('sem', jogo.ki < jogo.custo(id)); li.hidden = !jogo.temPoder(id); li.classList.toggle('minha', jogo.livre && ELEMENTO[id] === jogo.natureza); { const e = escolhendo(), sim = e && escolhidos()[COMBO[id]] === id; li.classList.toggle('escolhida', sim); li.classList.toggle('outra', e && !sim); if (e) li.setAttribute('aria-pressed', sim); else li.removeAttribute('aria-pressed'); } por(li.querySelector('.custo'), String(jogo.custo(id)));
    if (!li.hidden) { const s = umaMao(COMBO[id]) ? (motor.meio ? ['punho'] : []) : motor.sequencia, seq = COMBOS[COMBO[id]]; let n = 0; for (let k = Math.min(seq.length, s.length); k > 0; k--) if (seq.slice(0, k).every((x, i) => s[s.length - k + i] === x)) { n = k; break; } for (const q of ['img', '.ges i']) li.querySelectorAll(q).forEach((im, i) => im.classList.toggle('feito', i < n)); }
  }
  const ch = jogo.inimigos.find(e => e.tipo === 'mestre' || e.tipo === 'rival'); el.chefe.hidden = !ch; if (ch) por($('#nomeChefe'), t(ch.tipo === 'rival' ? 'Rival' : 'Mestre Mariposa')); if (ch) el.chefe.querySelector('i').style.clipPath = `inset(0 ${100 - Math.max(0, ch.vida / ch.max) * 100}% 0 0)`;
  el.treino.hidden = jogo.modo !== 'treino';
  document.body.classList.toggle('escolhendo', escolhendo()); por($('#dicaGestos'), escolhendo() ? t(toque ? 'Toque nos poderes da lista para escolher quais saem por gesto.' : 'Clique nos poderes da lista para escolher quais saem por gesto.') : '');
  if (jogo.modo === 'treino') { const p = TREINO[jogo.passo]; por($('#treino strong'), p ? `${jogo.passo + 1}/${TREINO.length}  ${t(toque && !camera ? NOMES_TOQUE[p[0]] : p[1])}` : t('Treino completo')); por($('#treino p'), t(p ? camera ? p[2] : toque ? TOQUE[p[0]] : p[3] : 'Continue praticando ou vá para o combate.')); $('#pular').hidden = !p; }
  let a = ''; if (duelo.ativo && performance.now() - duelo.ouvido > 2500) a = t('Conexão instável: esperando o rival…'); else if (camera && jogo.ativo()) { if (!rastreador.maos.length) a = t('Mostre suas mãos para a câmera'); else if (!rastreador.corpo) a = t('Afaste-se um pouco: preciso ver seu rosto e ombros'); else if (motor.modo === 'selos') a = motor.sequencia.length ? t('Selos: ') + motor.sequencia.map(s => t(NOMES_SELO[s])).join(' › ') : t('Duas mãos: modo selos'); }
  document.body.classList.toggle('pedras', jogo.pedras);
  if (jogo.pedras && jogo.ativo() && (!a || motor.modo === 'selos' && !motor.sequencia.length)) a = t(camera ? 'Mire em uma pedra e feche a mão' : toque ? 'Toque na pedra que quer lançar' : 'Clique na pedra que quer lançar');
  if (jogo.semKi > 0 && jogo.ativo()) a = t(camera ? 'Junte as mãos com dois dedos para cima e segure para recarregar' : toque ? 'Segure o botão Chakra para recarregar' : 'Segure a barra de espaço para recarregar');
  if (jogo.concentra?.t > .6 && jogo.ativo()) a = t(jogo.enchendo ? 'Chakra enchendo: segure até onde quiser' : 'Continue segurando para recarregar o Chakra');
  $('#ki').classList.toggle('enchendo', jogo.enchendo);
  por(el.aviso, a); voz.nivel *= .96; $('#mic i').style.transform = `scaleX(${voz.nivel})`;
}

/* Entrada */
function gesto(ev) {
  if (!jogo.ativo()) return;
  if (concentrando() && (ev.tipo === 'arma' || ev.tipo === 'lancar' || ev.tipo === 'fechar' || ev.tipo === 'empurrar' || (ev.tipo === 'tecnica' && umaMao(ev.i)))) return;
  if (ev.tipo === 'arma') jogo.selecionarArma(ev.i);
  else if (ev.tipo === 'fechar') { if (jogo.fechar()) motor.gastar(); } // pedras da armadura: saem ao fechar, não ao abrir
  else if (ev.tipo === 'lancar') jogo.arremessar(naTela(ev.x, ev.y));
  else if (ev.tipo === 'palmas') { if (jogo.repelir()) motor.sequencia = []; }
  else if (ev.tipo === 'empurrar') { if (jogo.carga) jogo.soltar(); }
  else if (ev.tipo === 'selo') { som.tocar('selo'); if (ev.nome === 'palma' && motor.sequencia.at(-2) === 'punho' && jogo.carga) { motor.sequencia = []; jogo.arremessar(jogo.mira); } } // com o poder na mão, fechar e abrir as duas também solta
  else if (ev.tipo === 'tecnica') { jogo.feitos.add('combo'); if (!jogo.carga) jogo.tecnica((escolhendo() ? escolhidos() : PODERES[jogo.natureza])[ev.i]); }
}
const juntas = new MaosJuntas(), concentrando = () => jogo.concentra?.t > .3; // com as mãos juntas a câmera pode ver uma só: ela não troca de arma nem lança
const naTela = (x, y) => ({ x: ((x - .5) / .72 + .5) * jogo.W, y: ((y - .5) / .74 + .5) * jogo.H });
function lerCamera(agora) {
  rastreador.querDuas = motor.modo === 'selos' || jogo.carga?.id === 'repulsao';
  if (!rastreador.processar(agora)) return;
  const asp = rastreador.video.videoWidth / rastreador.video.videoHeight, u = jogo.H * .115;
  jogo.entrada.maos = rastreador.maos.map(m => { const p = naTela(m.x, m.y), k = u / Math.max(.03, m.tam); return { ...p, sinal: m.sinal, pts: m.pts.map(q => ({ x: p.x + (q.x - m.x) * asp * k, y: p.y + (q.y - m.y) * k, z: q.z })) }; });
  jogo.entrada.intervalo = rastreador.intervalo / 1000; if (rastreador.moveu) jogo.entrada.leitura = (jogo.entrada.leitura || 0) + 1;
  const c = rastreador.corpo; jogo.entrada.lado = c ? Math.sign(c.lado) * Math.max(0, Math.abs(c.lado) - .08) * 1.9 : 0; jogo.entrada.baixo = c ? Math.max(0, c.baixo - .15) * 1.6 : 0;
  for (const ev of motor.atualizar(rastreador.maos, agora)) gesto(ev);
  jogo.entrada.recarrega = juntas.atualizar(rastreador.maos, agora, asp);
  if (jogo.concentra?.t > 1.5) { motor.sequencia = []; motor.gastar(); } // recarregando: separar as mãos depois não lança arma nem completa um sinal
  const vistos = rastreador.maos.map(m => m.sinal); jogo.sinais = vistos.length && vistos.every(Boolean) ? { maos: vistos, seq: motor.sequencia.slice(-3) } : vistos.length ? jogo.sinais : null; // o duelo mostra ao rival; sinal incerto mantém o último
}
function lerMouse() {
  const k = jogo.W / innerWidth, x = mouse.x * k, y = mouse.y * k, s = mouse.baixo || (!jogo.carga && jogo.recarga <= 0) ? 'punho' : 'palma';
  jogo.entrada.maos = [{ x, y, sinal: s, pts: poseEm(s, x, y, jogo.H * .115) }];
  jogo.entrada.recarrega = teclas.has(' ');
  jogo.entrada.lado = (teclas.has('d') || teclas.has('arrowright') ? 1 : 0) - (teclas.has('a') || teclas.has('arrowleft') ? 1 : 0); jogo.entrada.baixo = teclas.has('s') || teclas.has('arrowdown') ? 1 : 0;
}
addEventListener('pointermove', e => { if (e.target.closest?.('button, li, #tecnicas')) return; mouse.x = e.clientX; mouse.y = e.clientY; });
$('#tela').addEventListener('pointerdown', e => { if (!camera) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.baixo = true; lerMouse(); jogo._maos(.016); jogo.acionar(); } }); addEventListener('pointerup', () => mouse.baixo = false);
addEventListener('keydown', e => {
  if (e.target.closest?.('input, select')) return; if (e.key === ' ' && jogo.ativo()) e.preventDefault();
  const k = e.key.toLowerCase(); if (e.repeat) return; teclas.add(k);
  if (k === 'escape' || k === 'p') return pausar(); if (k === 'm') return por($('#mudo'), t(som.alternar() ? 'Som desligado (M)' : 'Som ligado (M)'));
  if (k === 'h') jogo.mostrarMaos = !jogo.mostrarMaos;
  if (k === 'c' && rastreador) rastreador.calibrar(); if (!jogo.ativo()) return;
  if ('qwe'.includes(k)) jogo.selecionarArma('qwe'.indexOf(k)); if (TECLAS.includes(k)) jogo.tecnica(IDS[TECLAS.indexOf(k)]); else if (EXTRAS.includes(k)) jogo.tecnica(PODERES[jogo.natureza][4 + EXTRAS.indexOf(k)]);
});
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden && jogo.ativo() && !duelo.ativo) pausar(); });

for (const b of document.querySelectorAll('#esquiva button, #recarregar')) { b.onpointerdown = () => teclas.add(b.dataset.dir); b.onpointerup = b.onpointercancel = b.onpointerleave = () => teclas.delete(b.dataset.dir); }
// No treino vale o clique, e não o encostar do dedo: assim dá para rolar a lista sem soltar um poder.
el.tecs.forEach(li => { li.addEventListener('pointerdown', () => { if (jogo.ativo() && toque && !jogo.livre) jogo.tecnica(li.dataset.id); }); li.addEventListener('click', () => { if (!jogo.ativo() || !jogo.livre) return; if (escolhendo()) escolher(li.dataset.id); else jogo.tecnica(li.dataset.id); }); });
el.armas.forEach((li, i) => li.addEventListener('pointerdown', () => { if (toque && jogo.ativo()) jogo.selecionarArma(i); }));
$('#menuToque').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ac === 'pausa') pausar(); else if (b.dataset.ac === 'som') b.classList.toggle('mudo', som.alternar()); else rastreador?.calibrar(); };
addEventListener('contextmenu', e => { if (toque) e.preventDefault(); });
/** No celular: tela cheia, deitada e sem apagar. O que o aparelho não permitir é ignorado. */
async function telaCheia() {
  if (!toque) return;
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* iPhone não permite */ }
}
let acesa = null;
async function manterAcesa() { try { if (!acesa || acesa.released) acesa = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ } }

let antes = null;
function pausar() { $('#avisoPausa').hidden = !duelo.ativo; if (duelo.ativo) { if (jogo.modo === 'duelo') mostrar($('#pausa').hidden ? 'pausa' : null); return; } if (jogo.ativo()) { antes = jogo.modo; jogo.modo = 'pausa'; som.tensao = 0; mostrar('pausa'); } else if (jogo.modo === 'pausa') { jogo.modo = antes; som.tensao = 1; mostrar(null); } }
/* Natureza: escolhida antes de cada combate e de cada duelo */
let depoisDaNatureza = null;
const SEUS = n => Object.keys(TECNICAS).filter(id => ELEMENTO[id] === n).map(id => t(TECNICAS[id].nome)).join(', ');
$('#naturezas').innerHTML = Object.entries(NATUREZAS).map(([id, N]) => `<li><button data-n="${id}" style="--cor:${N.cor}"><i aria-hidden="true">${N.kanji}</i><b>${t(N.nome)}</b><span>${SEUS(id)}</span><small>${t('Vence {0}', t(NATUREZAS[N.vence].nome))}<br>${t('Perde para {0}', t(NATUREZAS[perdePara(id)].nome))}</small></button></li>`).join('');
const marcarNatureza = () => { for (const b of document.querySelectorAll('#naturezas button')) b.setAttribute('aria-pressed', b.dataset.n === jogo.natureza); const N = NATUREZAS[jogo.natureza], h = $('#minhaNatureza'); h.style.setProperty('--cor', N.cor); h.innerHTML = `<i aria-hidden="true">${N.kanji}</i>${t(N.nome)}`; };
const escolherNatureza = f => { depoisDaNatureza = f; marcarNatureza(); mostrar('natureza'); };
for (const b of document.querySelectorAll('#naturezas button')) b.onclick = () => { jogo.natureza = b.dataset.n; guardar(jogo.natureza); marcarNatureza(); som.tocar('selo'); depoisDaNatureza?.(); };
$('#voltarNatureza').onclick = () => mostrar('modos'); marcarNatureza();
const comecar = (modo, de = null) => { telaCheia(); manterAcesa(); motor.zerar(); mostrar(null); jogo.comecar(modo, de); };
/* Duelo online */
const rede = new Rede({
  aoLigar() { por($('#estadoSala'), ''); motor.zerar(); telaCheia(); manterAcesa(); mostrar(null); duelo.iniciar(); },
  aoReceber: m => { if (duelo.ativo) duelo.receber(m); },
  aoCair(motivo) { const jogava = duelo.ativo; sairDuelo(); irOnline(); erroSala(motivo === 'cheia' ? explicar({ type: 'cheia' }) : jogava ? 'Seu rival saiu ou perdeu a conexão.' : 'A conexão caiu. Tente de novo.'); },
});
const duelo = new Duelo(jogo, rede, {
  rodada() { $('#deNovo').disabled = false; mostrar(null); },
  aviso: s => por($('#fim p'), t(s)),
  fim(venci) { $('#fim h2').textContent = t(venci ? 'Você venceu o duelo' : 'Seu rival venceu'); $('#fim p').textContent = t(duelo.quer ? 'Seu rival quer revanche!' : 'Quer tentar de novo?'); $('#deNovo').textContent = t('Revanche'); $('#fim dl').innerHTML = `<div><dt>${t('Rodadas')}</dt><dd>${t('{0} a {1}', duelo.meus, duelo.dele)}</dd></div>`; mostrar('fim'); },
});
const erroSala = x => { const s = $('#estadoSala'); s.className = 'erro'; s.textContent = t(x); }, avisoSala = x => { const s = $('#estadoSala'); s.className = ''; s.textContent = x && t(x); };
function sairDuelo() { duelo.encerrar(); rede.fechar(); jogo.zerar(); som.tensao = 0; $('#deNovo').textContent = t('Lutar de novo'); $('#deNovo').disabled = false; }
function irOnline() { $('#escolha').hidden = false; $('#sala').hidden = true; avisoSala(''); mostrar('online'); }
const linkSala = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('sala', $('#codigoSala').textContent); return u.href; };
$('#irOnline').onclick = () => escolherNatureza(irOnline); $('#voltarOnline').onclick = () => { rede.fechar(); mostrar('modos'); };
$('#criarSala').onclick = async () => {
  $('#escolha').hidden = true; avisoSala('Criando a sala…');
  try { const cod = await rede.criar(); $('#codigoSala').textContent = cod; $('#sala').hidden = false; avisoSala('Esperando seu amigo entrar…'); }
  catch (e) { if (e.message === 'cancelado') return; console.warn(e); rede.fechar(); $('#escolha').hidden = false; erroSala(explicar(e)); }
};
$('#codigo').oninput = e => { e.target.value = limparCodigo(e.target.value); };
$('#entrarSala').onsubmit = async ev => {
  ev.preventDefault(); const cod = limparCodigo($('#codigo').value); if (cod.length < 6) return erroSala('O código tem 6 letras.');
  $('#codigo').blur(); $('#escolha').hidden = true; avisoSala('Entrando na sala…');
  try { await rede.entrar(cod); } catch (e) { if (e.message === 'cancelado') return; console.warn(e); $('#escolha').hidden = false; erroSala(explicar(e)); }
};
$('#convidar').onclick = async () => {
  const url = linkSala(), text = t('Duelo no Kagehara! Código da sala: {0}', $('#codigoSala').textContent);
  try { if (toque && navigator.share) await navigator.share({ title: 'Kagehara', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); avisoSala('Convite copiado. Cole em uma mensagem para o seu amigo.'); } }
  catch (e) { if (e.name !== 'AbortError') avisoSala('Não consegui copiar. Passe as 6 letras para o seu amigo.'); }
};
const convite = limparCodigo(new URLSearchParams(location.search).get('sala')); if (convite.length === 6) $('#codigo').value = convite;
const aposEntrada = () => convite.length === 6 && !rede.usouConvite ? (rede.usouConvite = true, escolherNatureza(irOnline)) : mostrar('modos');
setInterval(() => { if (duelo.ativo && performance.now() - duelo.ouvido > 15000 && !document.hidden) { sairDuelo(); irOnline(); erroSala('Seu rival saiu ou perdeu a conexão.'); } }, 1000);
setInterval(() => { if (duelo.ativo) rede.enviar({ t: 'p', h: performance.now() }); }, 1000);

const voz = new Voz(id => { if (!jogo.ativo()) return; id.startsWith('arma') ? jogo.selecionarArma(+id[4]) : jogo.tecnica(id); },
  s => { estadoVoz = s; por($('#voz'), { carregando: t('Voz: carregando ({0} MB na primeira vez)…', { pt: 32, en: 41, de: 46 }[idioma]), ouvindo: t('Voz: pode falar'), navegador: t('Voz: ouvindo pelo navegador'), negada: t('Voz: microfone bloqueado. ') + DICA_VOZ, semMicrofone: t('Voz: nenhum microfone encontrado. ') + DICA_VOZ, indisponivel: t('Voz indisponível. ') + DICA_VOZ }[s]); $('#voz').classList.toggle('ruim', !['ouvindo', 'navegador', 'carregando'].includes(s)); },
  x => { por($('#ouvi'), t('Ouvi: “{0}”', x)); clearTimeout(ouviT); ouviT = setTimeout(() => por($('#ouvi'), ''), 4000); });

$('#comCamera').onclick = async () => {
  som.iniciar(); const b = $('#comCamera'), st = $('#estado'); b.disabled = true; st.className = '';
  try { rastreador = new Rastreador($('#video'), $('#previa')); await rastreador.iniciar(s => st.textContent = t(s), toque, fraco); camera = true; jogo.entrada.camera = true; jogo.ajustar(); document.body.classList.add('camera'); if (toque) som.ajustarVolume(.2); voz.iniciar(toque); st.textContent = ''; aposEntrada(); }
  catch (e) {
    console.error(e); rastreador?.stream?.getTracks().forEach(t => t.stop()); rastreador = null; st.className = 'erro';
    st.textContent = t({ NotAllowedError: 'A câmera foi bloqueada. Permita a câmera nas configurações do site, na barra de endereço, e tente de novo.', NotFoundError: 'Nenhuma câmera encontrada. Conecte uma ou jogue sem câmera.', NotReadableError: 'A câmera está em uso por outro programa. Feche-o e tente de novo.' }[e.name] || 'Não consegui carregar o reconhecimento. Verifique a internet e tente de novo.');
  }
  b.disabled = false;
};
$('#comMouse').onclick = () => { som.iniciar(); aposEntrada(); };
$('#irTreino').onclick = () => comecar('treino'); $('#irCombate').onclick = $('#lutar').onclick = () => { if (jogo.ativo()) jogo.zerar(); escolherNatureza(() => comecar('combate')); }; $('#deNovo').onclick = () => { if (!duelo.ativo) return comecar('combate', volta); $('#deNovo').disabled = true; duelo.pedirRevanche(); };
$('#pular').onclick = () => { jogo.passo++; jogo.feitos.clear(); }; $('#continuar').onclick = () => { telaCheia(); manterAcesa(); pausar(); };
for (const b of document.querySelectorAll('.sair')) b.onclick = () => { if (duelo.ativo) sairDuelo(); jogo.zerar(); som.tensao = 0; mostrar('modos'); };

document.fonts.load('40px "Yuji Boku"', 'Aãç炎岩雷陽月鶴蛾戦嵐波渦風潮').catch(() => {}); document.fonts.load('40px "Yuji Syuku"', 'Aãç').catch(() => {});
/* Qualidade automática: se os quadros demoram, desenha menor e com menos efeitos. */
let ritmo = 16, lentoPor = 0;
const usarLeve = n => { jogo.leve = n; jogo.ajustar(); try { localStorage.setItem('kagehara-leve', n); } catch { /* sem armazenamento */ } };
try { const n = +localStorage.getItem('kagehara-leve'); if (n === 1 || n === 2) usarLeve(n); } catch { /* sem armazenamento */ }
if (fraco && !jogo.leve) { jogo.leve = memoria <= 2 ? 2 : 1; jogo.ajustar(); }
function vigiar(dt) {
  if (dt > .5 || document.hidden) return; ritmo += (dt * 1000 - ritmo) * .05;
  if (!jogo.ativo() || (jogo.leve || 0) > 1) { lentoPor = 0; return; }
  lentoPor = ritmo > 30 ? lentoPor + dt : 0; if (lentoPor > 3) { lentoPor = 0; ritmo = 20; usarLeve((jogo.leve || 0) + 1); }
}
setInterval(() => { // ajuda a saber se a lentidão é do aparelho, da leitura da mão ou da internet
  if ($('#hud').hidden || !(toque || camera || duelo.ativo)) return;
  por($('#medidor'), t('Tela {0}/s', Math.round(1000 / ritmo)) + (camera ? ' · ' + t('Mão {0}/s', Math.round(1000 / rastreador.intervalo)) : '') + (duelo.ativo ? ' · ' + t('Rede {0} ms', duelo.ping ?? '…') : ''));
}, 1000);
// ?diag=1 na página: separa a demora da leitura da falta de imagens da câmera (comum com pouca luz).
if (new URLSearchParams(location.search).get('diag') === '1') {
  let n0 = 0, t0 = 0;
  setInterval(() => {
    if (!camera || $('#hud').hidden) return;
    const n = $('#video').getVideoPlaybackQuality?.().totalVideoFrames, agora = performance.now(), hz = t0 && n !== undefined ? Math.round((n - n0) * 1000 / (agora - t0)) : '…'; n0 = n; t0 = agora;
    const r = rastreador, v = $('#video');
    $('#medidor').textContent += ` · Câmera ${hz}/s ${v.videoWidth}×${v.videoHeight} · Leitura ${Math.round(r.total || 0)} ms (mão ${Math.round(r.ms || 0)}) ${r.motor || ''} ${r.uma ? '1' : '2'}${r.apoio?.w ? `+${r.apoio.leve ? 'leve' : '1'} ${Math.round(r.apoio.ms || 0)} ms` : ''} · ${navigator.hardwareConcurrency || '?'} núcleos ${navigator.deviceMemory || '?'} GB${fraco ? ' fraco' : ''}`;
  }, 1000);
}
let ult = performance.now();
function quadro(agora) {
  const dt = (agora - ult) / 1000; ult = agora; vigiar(dt);
  try { if (camera) lerCamera(agora); else lerMouse(); } catch (e) { console.error(e); }
  if (jogo.modo !== 'pausa') for (let r = Math.min(dt, .25); r > 0; r -= .05) jogo.atualizar(Math.min(r, .05)); // sem câmera lenta em aparelho fraco
  jogo.desenhar(); if (!$('#hud').hidden) hud();
  requestAnimationFrame(quadro);
}
jogo.entrada.toque = toque; if (toque) $('#comMouse').textContent = t('Jogar com toques na tela');
mostrar('inicio'); requestAnimationFrame(quadro); escalaCla(toque || fraco ? 1 : 1.5); prepararCla([['rival'], ...elenco(1)], 300);
// Escolha do microfone, no menu e na pausa; o fone aparece ao lado de "pode falar".
voz.aoMics = (lista, escolhido, atual) => {
  for (const l of document.querySelectorAll('.mic')) {
    l.hidden = !lista.length; const s = l.querySelector('select');
    s.replaceChildren(new Option(t('Automático (fone, se houver)'), ''), ...lista.map(d => new Option((d.fone ? '🎧 ' : '') + d.nome, d.id)));
    s.value = lista.some(d => d.id === escolhido) ? escolhido : ''; s.onchange = () => voz.escolherMic(s.value);
  }
  if (estadoVoz === 'ouvindo') por($('#voz'), t('Voz: pode falar') + (atual?.fone ? ' 🎧' : ''));
};
window.kagehara = { get rastreador() { return rastreador; }, jogo, motor, voz, gesto, rede, duelo };
