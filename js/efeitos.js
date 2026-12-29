// Poderes em 3D: volumes de fogo, malhas com luz e partículas, desenhados na placa de vídeo (WebGL 2).
// Usa a mesma câmera do jogo; o resultado é colado na cena. Sem WebGL, o jogo volta aos desenhos em 2D.
const R = Math.random, TAU = Math.PI * 2, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const cores = new Map();
const rgb = h => { let c = cores.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; cores.set(h, c); } return c; };

const CAM = `uniform vec4 uC; uniform float uO;
vec4 proj(vec3 p){ return vec4((p.x-uC.x)*uC.z, (p.y-uC.y)*uC.w + p.z*uO, 1.0033*p.z-.2003, p.z); }`;
const RUIDO = `uniform sampler2D uN;
float n3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); vec2 a=texture(uN,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg; return mix(a.x,a.y,f.z); }
float fbm(vec3 p){ return n3(p)*.55+n3(p*2.1+3.1)*.29+n3(p*4.3+7.7)*.16; }
float mac(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture(uN,(i+f+.5)/256.).r; }
float nuv(vec2 p){ return mac(p)*.5+mac(p*2.1+9.3)*.3+mac(p*4.3+21.1)*.2; }
float n2(vec2 p){ return texture(uN,p/16.).r*.62+texture(uN,p/7.3+.37).r*.38; }`;
const TOPO = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';

/* Partículas: cada uma é uma cápsula entre A e B; A = B vira uma bola de luz, chama ou fumaça. */
const V_PART = TOPO + CAM + `
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in float aR; layout(location=3) in vec4 aCor; layout(location=4) in vec3 aX;
uniform vec2 uTela; out vec3 vP; out vec4 vCor; out vec3 vX;
void main(){ vec2 q=vec2(gl_VertexID%2*2-1, gl_VertexID/2*2-1); vec4 a=proj(aA), b=proj(aB); vec2 h=uTela*.5, pa=a.xy/a.w*h, pb=b.xy/b.w*h, d=pb-pa; float L=length(d), r=min(aR*uC.w*h.y/a.w, uTela.y*.6);
 float g=aX.y*6.28+aX.z*(aX.y-.5)*3.; vec2 u=L>.5?d/L:vec2(cos(g),sin(g)), w=vec2(-u.y,u.x); if(L<=.5) L=0.;
 vec2 s=mix(pa,pb,q.x*.5+.5)+u*q.x*r+w*q.y*r; vP=vec3((q.x*.5+.5)*L/r+q.x, q.y, L/r); vCor=aCor; vCor.a*=smoothstep(.45,1.35,a.w); vX=aX; gl_Position=vec4(s/h, a.z/a.w, 1.); }`;
const F_PART = TOPO + RUIDO + `
in vec3 vP; in vec4 vCor; in vec3 vX; out vec4 o;
void main(){ float d=length(vec2(vP.x-clamp(vP.x,0.,vP.z), vP.y)); if(d>1.) discard; int k=int(vX.x+.5); float v=vX.z; vec3 c=vCor.rgb;
 if(k==0){ float a=(1.-d)*(1.-d); c*=a*vCor.a; o=vec4(c,max(c.r,max(c.g,c.b))); return; }
 if(k==1){ float n=nuv(vP.xy*2.3+vX.y*97.+vec2(0.,-v*2.6)); float m=smoothstep(0.,.42,(1.-d)*1.25-n*(.55+v*.75)); float q=m*(1.-v*.85); c=mix(c*vec3(.75,.35,.25),c,q)+vec3(1.,.72,.34)*pow(q,3.)*.75*(1.-v); float a=m*(1.-v*v)*vCor.a; o=vec4(min(c,1.)*a,a*.9); return; }
 if(k==2){ vec2 p=vP.xy*2.1+vX.y*91.+v*.6; float n=nuv(p), l=nuv(p+vec2(.22,.3)); float m=smoothstep(.02,.75,(1.-d)*1.5-n*.85); float a=m*(1.-v)*vCor.a; c*=1.02+(n-l)*.9+(vP.y*.2); o=vec4(clamp(c,0.,1.)*a,a); return; }
 if(k==3){ float a=pow(1.-d,2.2)*.75, b=exp(-d*d*16.); c=(c*a+vec3(b))*vCor.a; c=min(c,1.); o=vec4(c,max(c.r,max(c.g,c.b))); return; }
 float a=exp(-pow((d-.88)*17.,2.))*(.35+1.1*nuv(vP.xy*4.+vX.y*9.)); c=(c+a*.35)*a*vCor.a; o=vec4(min(c,1.),a*vCor.a); }`;

/* Volumes: um quadrado voltado para a câmera onde o sombreador percorre o interior da bola. */
const V_VOL = TOPO + CAM + `uniform vec3 uP; uniform float uR; out vec2 q; void main(){ q=vec2(gl_VertexID%2*2-1, gl_VertexID/2*2-1)*1.75; gl_Position=proj(uP+vec3(q*uR,0.)); }`;
const fVol = passos => TOPO + RUIDO + `
in vec2 q; out vec4 o; uniform float uT,uF,uA,uK,uS; uniform vec3 uCor,uCor2,uV; uniform float uGiro;
vec3 brasa(float t){ return mix(mix(vec3(.42,.035,.01),vec3(1.,.27,.03),smoothstep(0.,.35,t)),mix(vec3(1.,.72,.2),vec3(1.,.97,.82),smoothstep(.55,1.,t)),smoothstep(.25,.7,t)); }
void main(){ float r2=dot(q,q);
 if(uK<.5){ // fogo: densidade rasgada por ruído que sobe; na explosão (uF) ele abre, esfria e vira fumaça
  if(r2>3.05) discard; vec3 c=vec3(0.); float a=0., h=3./float(${passos}), z=-1.5+h*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
  for(int i=0;i<${passos};i++){ vec3 p=vec3(q,z); z+=h; float ab=1.+uF*.55; vec3 e=p/ab; e.y*=e.y>0.?.74:1.12; float r=length(e); if(r>1.45) continue;
   vec3 s=p*1.9-uV*uT+vec3(uS,uS*.7,0.); float n=fbm(s+fbm(s*.8)*.9); float d=1.02-r+(n-.52)*(1.7+uF*1.5)-uF*uF*.9; if(d<=0.) continue;
   float t=clamp(d*1.2+(.6-r)*.6+.08-uF*.62,0.,1.); vec3 k=mix(brasa(t)*(1.1+t*.7),vec3(.13,.105,.1)*(1.+n),smoothstep(.45,1.,uF)*(1.-t)); float b=clamp(d*3.4,0.,1.)*h*2.3; b=min(b,1.); c+=(1.-a)*b*k; a+=(1.-a)*b; if(a>.97) break; }
  a*=uA; o=vec4(min(c*uA,vec3(a)*1.),a); return; }
 float ra=length(q);
 if(uK<1.5){ // estrela: superfície de plasma, borda acesa e coroa de raios
  float s=.72; if(ra<s){ vec3 n=vec3(q/s,-sqrt(max(0.,1.-r2/(s*s)))); float g=uT*.7; n.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*n.xz; float f=fbm(n*3.2+vec3(0.,uT*.5,0.)), v=abs(f-.5)*2.; vec3 c=mix(vec3(1.,.96,.72),mix(uCor,uCor2,f),smoothstep(.0,.42,v)); float m=1.-ra/s; c=mix(vec3(1.,.8,.36),c,smoothstep(0.,.35,m)); c*=1.12; o=vec4(min(c,1.)*uA,uA); }
  else { float an=atan(q.y,q.x), l=n3(vec3(cos(an)*3.,sin(an)*3.,uT*1.6))*.75+n3(vec3(cos(an)*9.,sin(an)*9.,uT*2.4-ra*2.))*.4; float a=pow(s/ra,5.-l*2.6)*smoothstep(1.7,1.,ra)*uA; vec3 c=mix(uCor2,vec3(1.,.85,.45),a)*a; o=vec4(min(c,1.),min(1.,a*.95)); } return; }
 // casca de vento ou de energia: frente e fundo da esfera com correntes girando
 if(ra>1.) { float a=pow(max(0.,1.-(ra-1.)/.6),3.)*.45*uA; o=vec4(uCor*a,a); return; }
 float zz=sqrt(1.-r2); vec3 c=vec3(0.); float a=0.;
 for(int i=0;i<2;i++){ vec3 n=vec3(q,i==0?-zz:zz); float la=n.y, lo=atan(n.x,n.z)+uGiro*(i==0?1.:1.)+la*2.2; float f=fbm(vec3(cos(lo)*2.2,la*7.,sin(lo)*2.2)+uS); float l=smoothstep(.5,.78,f)*(i==0?1.:.5); c+=mix(uCor,uCor2,f)*l*(1.-a); a+=l*(1.-a)*.85; }
 float fr=pow(1.-zz,2.4); c+=mix(uCor,vec3(1.),fr*.6)*fr; a=min(1.,a+fr*.9+.1); c+=uCor*.1; o=vec4(min(c,vec3(a))*uA,a*uA); }`;

/* Discos de energia: planos inclinados no espaço; várias camadas dão a espessura. */
const V_DISCO = TOPO + CAM + `uniform vec3 uP,uX,uY; out vec2 q; void main(){ q=vec2(gl_VertexID%2*2-1, gl_VertexID/2*2-1); gl_Position=proj(uP+uX*q.x+uY*q.y); }`;
const F_DISCO = TOPO + RUIDO + `
in vec2 q; out vec4 o; uniform float uT,uA,uK,uS,uGiro; uniform vec3 uCor,uCor2;
void main(){ float r=length(q); if(r>1.) discard; float a=atan(q.y,q.x), v; vec3 c;
 if(uK<.5){ // tufão: quatro velas de vento com fio aceso e centro vazado
  float g=a-uGiro+r*1.25, s=fract(g*4./6.28318), fio=smoothstep(.0,.03,s)*exp(-s*22.), corpo=pow(1.-s,2.2)*smoothstep(0.,.04,s); float larg=smoothstep(.2,.36,r)*smoothstep(1.,.78,r);
  float n=n2(vec2(g*2.4+uS,r*5.-uT*1.3)); v=(corpo*(.35+n*.85)+fio*1.3)*larg; v+=smoothstep(.62,.8,n2(vec2(r*9.,(a-uGiro*.6)*1.7+uS)))*.55*smoothstep(.3,.6,r)*smoothstep(1.,.85,r); float an=exp(-pow((r-.3)*20.,2.))*.7; v+=an;
  c=mix(uCor,uCor2,smoothstep(.45,.85,n)*.8+an*.4)+vec3(.85,1.,.9)*fio*larg; }
 else { // espiral: correntes de vento que se fecham em torno de um centro aberto
  float g=a+log(r+.06)*2.6-uGiro, n=n2(vec2(g*1.9+uS,r*3.4)), f=n2(vec2(g*4.1-uS,r*6.)); float br=pow(.5+.5*sin(g*5.),3.); v=(br*(.4+n*.8)+smoothstep(.55,.8,f)*.65)*smoothstep(.12,.3,r)*smoothstep(1.,.7,r); c=mix(uCor,uCor2,clamp(br*n*1.5,0.,1.)); }
 v=clamp(v,0.,1.)*uA; o=vec4(min(c,1.)*v,v*.92); }`;

/* Malhas: aço, pano, papel, pedra e lâmina de energia; a face de cada triângulo dá a luz. */
const V_MALHA = TOPO + CAM + `layout(location=0) in vec4 aP; uniform vec3 uP,uX,uY,uZ; uniform float uT,uBate; out vec3 vW,vL; out float vK;
void main(){ vec3 l=aP.xyz; if(uBate!=0.){ if(uBate>0.) l.y+=aP.w*sin(uBate)*.55; else l.y+=aP.w*sin(uT*22.+l.z*9.)*.09; } vL=l; vK=aP.w; vW=uP+uX*l.x+uY*l.y+uZ*l.z; gl_Position=proj(vW); }`;
const F_MALHA = TOPO + RUIDO + `
in vec3 vW,vL; in float vK; out vec4 o; uniform vec4 uC; uniform float uT,uK,uA,uS; uniform vec3 uCor,uCor2,uLuz; uniform vec4 uLP;
void main(){ vec3 V=normalize(vec3(uC.xy,0.)-vW), N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,V)<0.) N=-N;
 if(uK>4.5){ float n=fbm(vec3(vL.x*2.2,vL.y*2.2-uT*5.,vL.z*3.+uS));
  if(uK<5.5){ float fio=pow(vK,5.), fr=pow(1.-abs(dot(N,V)),1.6); vec3 c=mix(uCor,uCor2,smoothstep(.35,.8,n+vK*.35)); c+=vec3(1.)*(fio*1.1+fr*.06)+uCor2*smoothstep(.6,.75,n)*.5; float a=clamp(.58+fio+fr*.08+n*.35,0.,1.)*uA; o=vec4(min(c,1.)*a,a); return; }
  if(uK>6.5){ // vagalhão: água escura na base, clara e translúcida no alto, com espuma na crista
   vec2 p=vec2(vW.x*.9, vK*2.6-uT*1.5); float m=nuv(p*vec2(1.6,.8)), e=nuv(vec2(vW.x*1.7,vK*4.-uT*2.6)+7.); vec3 M=normalize(N+vec3(m-.5,e-.5,m-e)*1.1), L=normalize(vec3(.42,.62,-.55)), S=normalize(vec3(.55,.3,.8));
   float d=max(0.,dot(M,L)), sp=pow(max(0.,dot(reflect(-L,M),V)),24.), at=pow(max(0.,dot(-V,S)),2.); vec3 c=mix(vec3(.015,.13,.24),mix(uCor,uCor2,vK*.8),smoothstep(.0,.95,vK*.75+m*.35))*(.55+d*.7)+vec3(1.,.74,.45)*at*vK*.35+sp*.7;
   float esp=smoothstep(.62,.95,vK+(e-.5)*.75)+smoothstep(.62,.8,nuv(vec2(vW.x*2.6,vK*1.5-uT*1.2)))*.45*vK+smoothstep(.16,.0,vK)*smoothstep(.4,.6,e)*.8; c=mix(c,vec3(.93,.98,1.),clamp(esp,0.,1.)*.92); float bo=smoothstep(1.,.8,abs(vL.x)); float a=.94*uA*bo; o=vec4(min(c,1.)*a,a); return; }
  float s=fbm(vec3(vL.x*7.,vL.y*3.-uT*2.5,vL.z*7.)), a=(smoothstep(.42,.75,s)*.8+exp(-vL.y*9.)*.55*smoothstep(0.,.07,vL.y)+exp(-pow((vL.y-.42)*7.,2.))*.25)*smoothstep(1.,.55,vL.y)*uA; vec3 c=mix(uCor,uCor2,s); a*=smoothstep(0.,.05,vL.y); o=vec4(min(c,1.)*a,a); return; }
 vec3 L=normalize(vec3(.42,.62,-.55)), L2=normalize(vec3(.55,.25,.8)); float d=max(0.,dot(N,L)), b=max(0.,dot(N,L2)), sp=pow(max(0.,dot(reflect(-L,N),V)),28.), fr=pow(1.-max(0.,dot(N,V)),3.); vec3 c;
 if(uK<.5){ vec3 r=reflect(-V,N); float e=n2(vL.xz*9.+vL.y*5.); vec3 amb=mix(vec3(.16,.13,.12),mix(vec3(.95,.66,.42),vec3(.42,.52,.66),smoothstep(0.,.7,r.y)),smoothstep(-.15,.12,r.y)); c=amb*(.62+e*.3)+vec3(1.,.9,.75)*(sp*1.3+d*.22)+fr*vec3(.9,.7,.5)*.5; }
 else if(uK<1.5) c=uCor*(.35+d*.75+b*.3)*(.75+.4*n2(vL.xz*22.));
 else if(uK<2.5){ vec2 s=vec2(vL.x,vL.z+.95); float t=step(abs(length(s*vec2(1.,.62))-.055),.014)+step(abs(s.x),.012)*step(abs(s.y),.2); c=mix(vec3(.93,.86,.68),vec3(.75,.12,.07),min(1.,t))*(.5+d*.6+b*.25); }
 else if(uK<3.5){ vec3 w=uS>90.?vL*.8:vW, p=w*1.6+uS; float n=fbm(p*1.7), f=fbm(p*5.); c=mix(vec3(.25,.24,.235),vec3(.53,.49,.43),n)*(.7+f*.55); c=mix(c,vec3(.22,.28,.13),smoothstep(.55,.8,n2(w.xz*2.+w.y))*max(0.,N.y)*.8); c*=.32+d*.95+b*.35; float r=abs(fbm(p*1.25+5.)-.5); c+=vec3(1.,.42,.1)*smoothstep(.028,0.,r)*uA*.9; o=vec4(c,1.); }
 else { c=mix(uCor,uCor2,vK*.6)*(.55+d*.5+b*.35)+uCor2*fr*.7; }
 if(uLP.w>0.){ vec3 D=uLP.xyz-vW; float q=dot(D,D); c+=uLuz*max(.15,dot(N,normalize(D)))*uLP.w/(1.+q); }
 o=vec4(min(c,1.),1.); }`;

/* ----- malhas (x, y, z, peso) ----- */
const tri = (l, ...p) => { for (let i = 1; i < p.length - 1; i++) l.push(...p[0], ...p[i], ...p[i + 1]); };
const P4 = (x, y, z, w = 0) => [x, y, z, w];
function tubo(l, pts, r, n = 7, fecha = false) { // tubo ao longo de pontos no plano xz ou eixo z
  const a = pts.map((p, i) => { const q = pts[(i + 1) % pts.length], o = pts[(i - 1 + pts.length) % pts.length], A = fecha || (i && i < pts.length - 1) ? o : i ? o : p, B = fecha || (i && i < pts.length - 1) ? q : i ? p : q; let d = [B[0] - A[0], B[2] - A[2]], h = Math.hypot(...d) || 1; return Array.from({ length: n }, (_, k) => { const g = k * TAU / n; return P4(p[0] - d[1] / h * Math.cos(g) * r, p[1] + Math.sin(g) * r, p[2] + d[0] / h * Math.cos(g) * r); }); });
  for (let i = 0; i < a.length - (fecha ? 0 : 1); i++) for (let k = 0; k < n; k++) tri(l, a[i][k], a[i][(k + 1) % n], a[(i + 1) % a.length][(k + 1) % n], a[(i + 1) % a.length][k]);
}
const MALHAS = {
  lamina() { const l = []; for (const s of [1, -1]) for (const x of [1, -1]) { const e = P4(0, .06 * s, .02); tri(l, P4(.17 * x, 0, .1), e, P4(0, .035 * s, .4), P4(.09 * x, 0, .42)); tri(l, P4(.09 * x, 0, .42), P4(0, .035 * s, .4), P4(0, 0, .74)); tri(l, P4(.17 * x, 0, .1), e, P4(.045 * x, 0, -.06)); tri(l, e, P4(.045 * x, 0, -.06), P4(0, .045 * s, -.06)); } tubo(l, Array.from({ length: 14 }, (_, i) => [Math.cos(i * TAU / 14) * .095, 0, -.52 + Math.sin(i * TAU / 14) * .095]), .022, 6, true); return l; },
  cabo() { const l = []; tubo(l, Array.from({ length: 12 }, (_, i) => [0, 0, -.44 + i * .035]), .045, 8); for (let i = 0; i < 5; i++) { const z = -.4 + i * .075; tubo(l, [[0, 0, z], [0, 0, z + .03]], .054, 8); } return l; },
  tira() { const l = [], n = 10; for (let i = 0; i < n; i++) { const a = -.6 - i * .065, b = a - .065, p = i / n, q = (i + 1) / n; tri(l, P4(-.11, 0, a, p), P4(.11, 0, a, p), P4(.11, 0, b, q), P4(-.11, 0, b, q)); } return l; },
  estrela() { const l = [], p = (r, a, h) => P4(Math.cos(a) * r, h, Math.sin(a) * r), n = 8; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = i * TAU / 4, m = TAU / 8, ponta = p(.52, a + .1, 0), v0 = p(.15, a - m, 0), v1 = p(.15, a + m, 0), cr = p(.17, a, .04 * s), i0 = p(.07, a - m, .03 * s), i1 = p(.07, a + m, .03 * s), im = p(.07, a, .03 * s); tri(l, ponta, v0, cr); tri(l, ponta, cr, v1); tri(l, v0, i0, im, cr); tri(l, cr, im, i1, v1); } for (let i = 0; i < n; i++) { const a = i * TAU / n, b = a + TAU / n; tri(l, p(.07, a, .03), p(.07, b, .03), p(.07, b, -.03), p(.07, a, -.03)); } return l; },
  crescente() { const l = [], n = 44, s = i => { const a = Math.PI * i / n, x = Math.cos(a) * 2.5, e = Math.sin(a), h = .2 * Math.pow(e, .7); return [P4(x, 0, e * 1.72, 1), P4(x, h, e * 1.3, 0), P4(x, 0, e * .74, .72), P4(x, -h, e * 1.3, 0)]; }; for (let i = 0; i < n; i++) { const a = s(i), b = s(i + 1); for (let k = 0; k < 4; k++) tri(l, a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]); } return l; },
  garca() { const l = [], bico = P4(0, .5, 1.02), pes = P4(0, .55, .8), peito = P4(0, .02, .32), costas = P4(0, .3, 0), ventre = P4(0, -.12, 0), rabo = P4(0, .5, -1.05), anca = P4(0, .03, -.34); for (const s of [1, -1]) { const f = P4(.13 * s, .1, 0); tri(l, f, peito, costas); tri(l, f, costas, anca); tri(l, f, ventre, peito); tri(l, f, anca, ventre); tri(l, peito, P4(.06 * s, .16, .34), pes, P4(0, .12, .5)); tri(l, pes, P4(.035 * s, .52, .82), bico); tri(l, anca, P4(.05 * s, .14, -.36), rabo); const w = P4(1.15 * s, .26, -.1, 1), m = P4(.55 * s, .24, .24, .4), t = P4(.55 * s, .2, -.32, .4); tri(l, P4(.08 * s, .18, .26), m, t, P4(.08 * s, .18, -.28)); tri(l, m, w, t); } return l; },
  dragao() { // cabeça em brasa: focinho em cunha, chifres para trás e leque de labaredas
    const l = [], M = P4(0, .26, .98, .4), T = P4(0, .42, -.1, .2), K = P4(0, .1, -.55), G = P4(0, -.36, .84, .6), V = P4(0, -.34, .02);
    for (const s of [1, -1]) {
      const B = P4(.3 * s, .34, .15, .75), C = P4(.42 * s, 0, -.12, .1), N = P4(.13 * s, .16, 1.04, .8), J = P4(.34 * s, -.07, .05, .2), U = P4(.11 * s, .03, 1.02, .9), Q = P4(.3 * s, -.2, .02, .3);
      tri(l, T, B, M); tri(l, B, N, M); tri(l, B, J, U, N); tri(l, M, N, U, P4(0, .05, 1)); tri(l, B, C, J); tri(l, T, C, B); tri(l, T, K, C); tri(l, C, K, V, Q); tri(l, Q, G, V); tri(l, Q, P4(0, -.2, .3), G);
      const a = [P4(.12 * s, .4, .02, .5), P4(.3 * s, .34, -.04, .5), P4(.2 * s, .32, -.2, .5)], m = [P4(.34 * s, .84, -.5, .8), P4(.46 * s, .78, -.52, .8), P4(.4 * s, .72, -.6, .8)], p = P4(.3 * s, 1.12, -1.25, 1);
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri(l, a[i], a[j], m[j], m[i]); tri(l, m[i], m[j], p); }
      for (let i = 0; i < 4; i++) { const y = .26 - i * .15; tri(l, P4(.38 * s, y + .08, -.1, .2), P4(.38 * s, y - .08, -.16, .2), P4((1.05 - i * .1) * s, y * 1.9 + .1, -.75, 1)); }
    } return l;
  },
  trovao() { // cabeça do trovão: máscara larga de placas, galhada ramificada e barbatanas abertas
    const l = [], haste = (a, b, r, q = 0) => { for (let i = 0; i < 3; i++) { const g = i * TAU / 3, h = g + TAU / 3, o = (p, w, k, z) => P4(p[0] + Math.cos(w) * k, p[1] + Math.sin(w) * k * .5, p[2] + Math.sin(w) * k, z); tri(l, o(a, g, r, .3), o(a, h, r, .3), o(b, h, q, 1), o(b, g, q, 1)); } };
    for (const s of [1, -1]) {
      const T = P4(0, .5, .1, .3), F = P4(0, .3, .62, .7), N = P4(.2 * s, .12, .7, .9), B = P4(.46 * s, .36, .2, .8), J = P4(.5 * s, -.1, .1, .2), Q = P4(.2 * s, -.42, .5, .9), K = P4(0, .12, -.6), V = P4(0, -.36, .1);
      tri(l, T, B, N, F); tri(l, F, N, P4(0, -.02, .74, 1)); tri(l, B, J, N); tri(l, N, J, Q); tri(l, P4(0, -.46, .55, .8), Q, J, V); tri(l, T, K, B); tri(l, B, K, J); tri(l, J, K, V);
      const a = [.2 * s, .46, 0], m = [.5 * s, .95, -.35], f = [.42 * s, 1.5, -.7]; haste(a, m, .08, .055); haste(m, f, .055); haste(m, [.98 * s, 1.2, -.4], .05); haste([.35 * s, .7, -.18], [.72 * s, .74, .12], .045); haste([.46 * s, 1.2, -.52], [.16 * s, 1.5, -.42], .035);
      for (let i = 0; i < 3; i++) tri(l, P4(.44 * s, .2 - i * .16, 0, .2), P4((1.2 - i * .2) * s, .42 - i * .42, -.5, 1), P4(.4 * s, .06 - i * .16, -.25, .4));
    } return l;
  },
  gomo() { // anel do corpo: placas sobrepostas, com borda acesa e crista
    const l = [], n = 8, p = (k, r, z, w) => { const a = k * TAU / n + TAU / 16; return P4(Math.cos(a) * r, Math.sin(a) * r, z, w); };
    for (let k = 0; k < n; k++) { tri(l, p(k, .4, .55, 0), p(k + 1, .4, .55, 0), p(k + 1, .6, -.3, .25), p(k, .6, -.3, .25)); tri(l, p(k, .6, -.3, .25), p(k + 1, .6, -.3, .25), p(k + 1, .5, -.42, 1), p(k, .5, -.42, 1)); }
    for (const s of [1, -1]) tri(l, P4(.05 * s, .42, .45, .2), P4(.12 * s, .5, -.3, .5), P4(0, 1.15, -.65, 1)); return l;
  },
  rocha() { // pedregulho facetado: esfera amassada por ruído
    const l = [], nu = 11, nv = 7, ac = (a, b) => { const v = Math.sin((a % nu) * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const p = (i, j) => { const h = (j / nv - .5) * Math.PI, g = i / nu * TAU + (j % 2) * .28, q = j === 0 || j === nv ? .84 : .76 + ac(i, j) * .34; return P4(Math.cos(h) * Math.cos(g) * q * 1.12, Math.sin(h) * q * .9, Math.cos(h) * Math.sin(g) * q); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { tri(l, p(i, j), p(i + 1, j), p(i + 1, j + 1)); tri(l, p(i, j), p(i + 1, j + 1), p(i, j + 1)); } return l;
  },
  pedra() { // bloco facetado, com faces irregulares
    const l = [], nx = 4, ny = 7, nz = 3, ac = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) - .5; };
    const p = (i, j, k) => { const u = i / nx - .5, v = j / ny, w = k / nz - .5, f = 1 - v * .26; return P4((u + ac(i, j, k) * .13) * f, v + (j ? ac(j, k, i) * .07 : 0), (w * .55 + ac(k, i, j) * .11) * f); };
    const face = (a, b, c, d) => { tri(l, a, b, c); tri(l, a, c, d); };
    for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) for (const k of [0, nz]) face(p(i, j, k), p(i + 1, j, k), p(i + 1, j + 1, k), p(i, j + 1, k)); for (let k = 0; k < nz; k++) for (const i of [0, nx]) face(p(i, j, k), p(i, j, k + 1), p(i, j + 1, k + 1), p(i, j + 1, k)); }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) face(p(i, ny, k), p(i + 1, ny, k), p(i + 1, ny, k + 1), p(i, ny, k + 1)); return l;
  },
  vaga() { // costas inclinadas, crista e a língua que se enrola para a frente (z)
    const l = [], n = 64, perfil = [[0, -1.5, 0], [.1, -1.05, .1], [.3, -.62, .3], [.55, -.28, .55], [.8, -.02, .8], [.96, .2, .95], [1, .42, 1], [.94, .64, 1], [.78, .78, .9], [.62, .76, .8], [.5, .55, .6], [.3, .38, .35], [0, .4, .05]], m = perfil.length - 1;
    const p = (i, j) => { const u = i / n * 2 - 1, k = (1 - u * u * .4) * (.9 + .1 * Math.sin(u * 17) * Math.sin(u * 6 + 1)), [y, z, w] = perfil[j]; return P4(u, y * k, z * k - u * u * 1.2 + Math.sin(u * 11) * .12, w); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) tri(l, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); return l;
  },
  veu() { // cortina de água: arqueada, com o peso crescendo de cima para baixo para a água cair
    const l = [], n = 28, m = 10, p = (i, j) => { const u = i / n * 2 - 1, y = j / m; return P4(u, y, u * u * -.35 + Math.sin(u * 13) * .05 * (1 - y) + (1 - y) ** 3 * -.18, 1 - y); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) tri(l, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); return l;
  },
  onda() { const l = [], n = 40, m = 7, p = (i, j) => { const a = Math.PI * i / n, e = j / m; return P4(Math.cos(a) * Math.cos(e * 1.1), e, Math.sin(a) * Math.cos(e * 1.1)); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) tri(l, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); return l; },
};
const ACO = 0, PANO = 1, PAPEL = 2, PEDRA = 3, DOBRA = 4, FIO = 5, ONDA = 6, AGUA = 7, MAX = 1500, N = 14;

export class Efeitos {
  constructor() {
    this.tela = document.createElement('canvas'); const g = this.g = this.tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!g) throw new Error('sem WebGL 2');
    this.ok = true; this.tela.addEventListener('webglcontextlost', () => { this.ok = false; });
    this.prog = { part: this._prog(V_PART, F_PART), disco: this._prog(V_DISCO, F_DISCO), malha: this._prog(V_MALHA, F_MALHA) }; this.vols = {};
    const px = new Uint8Array(256 * 256 * 4), v = Array.from({ length: 65536 }, () => R() * 256 | 0);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x; px[i * 4] = v[i]; px[i * 4 + 1] = v[(y + 17 & 255) * 256 + (x + 37 & 255)]; }
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, px);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    this.vazio = g.createVertexArray(); this.malhas = {};
    for (const n in MALHAS) { const d = new Float32Array(MALHAS[n]()), a = g.createVertexArray(); g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); this.malhas[n] = { a, n: d.length / 4 }; }
    this.dados = new Float32Array(MAX * N); this.buf = g.createBuffer(); this.vaoP = g.createVertexArray(); g.bindVertexArray(this.vaoP); g.bindBuffer(g.ARRAY_BUFFER, this.buf); g.bufferData(g.ARRAY_BUFFER, this.dados.byteLength, g.DYNAMIC_DRAW);
    let o = 0; [3, 3, 1, 4, 3].forEach((q, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, q, g.FLOAT, false, N * 4, o * 4); g.vertexAttribDivisor(i, 1); o += q; });
    this.ps = []; this.estouros = []; this._limpar();
  }
  _prog(v, f) {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = g.getActiveUniform(p, i); u[name] = g.getUniformLocation(p, name); } return { p, u };
  }
  _limpar() { this.solidos = []; this.energia = []; this.sprites = []; this.luzes = []; this.perto = 1e9; }
  zerar() { this.ps = []; this.estouros = []; this._limpar(); }
  tamanho(W, H, k) { const w = Math.round(W * k), h = Math.round(H * k); if (this.tela.width !== w || this.tela.height !== h) { this.tela.width = w; this.tela.height = h; } }

  /* ----- partículas próprias ----- */
  solta(o) { const max = [900, 420, 200][this.leve || 0]; if (this.ps.length < max) this.ps.push({ vx: 0, vy: 0, vz: 0, t: 0, g: 0, arrasto: 0, cresce: 0, a: 1, s: R(), ...o }); }
  /** Quantas partículas soltar neste quadro, dado o ritmo por segundo. */
  _qtd(ritmo, dt) { const n = ritmo * dt * [1, .5, .25][this.leve || 0]; return Math.floor(n) + (R() < n % 1 ? 1 : 0); }
  passo(dt) {
    for (const p of this.ps) { p.t += dt; const k = Math.exp(-p.arrasto * dt); p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; if (p.turb) { p.vx += Math.sin(p.t * 9 + p.s * 40) * p.turb * dt; p.vz += Math.cos(p.t * 8 + p.s * 70) * p.turb * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.cresce * dt; if (p.quica && p.y < .04) { p.y = .04; p.vy *= -.35; p.vx *= .6; } }
    this.ps = this.ps.filter(p => p.t < p.max && p.z > .25); this.estouros = this.estouros.filter(e => (e.t += dt) < e.max);
  }
  rastroFogo(p, dt) {
    for (let i = this._qtd(95, dt); i--;) { const a = R() * TAU, q = R() * .75; this.solta({ k: 1, x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, z: p.z - .2 - R() * .5, vx: (R() - .5) * 1.2, vy: .7 + R() * 1.4, vz: p.vz * .22, max: .3 + R() * .4, r: .2 + R() * .26, cresce: .2, a: .8, cor: R() < .5 ? '#ff6a14' : '#ff9a2a', arrasto: 1 }); }
    for (let i = this._qtd(60, dt); i--;) this.solta({ k: 3, x: p.x + (R() - .5), y: p.y + (R() - .5), z: p.z, vx: (R() - .5) * 5, vy: 1 + R() * 3.5, vz: p.vz * .3, max: .5 + R() * .7, r: .016 + R() * .014, cor: '#ffa63a', turb: 16, g: -.4, arrasto: 1.2 });
    for (let i = this._qtd(18, dt); i--;) this.solta({ k: 2, x: p.x + (R() - .5), y: p.y + .5, z: p.z - .6, vy: 1.1, max: .8 + R() * .5, r: .4, cresce: .9, cor: '#3a322f', a: .42 });
  }
  rastroSol(p, dt) { for (let i = this._qtd(80, dt); i--;) { const a = R() * TAU, v = 1.5 + R() * 2; this.solta({ k: R() < .4 ? 3 : 0, x: p.x + Math.cos(a) * .4, y: p.y + Math.sin(a) * .4, z: p.z, vx: -Math.sin(a) * v, vy: Math.cos(a) * v, vz: (p.vz || 0) * .3, max: .35 + R() * .5, r: .03 + R() * .06, cor: R() < .5 ? '#ffc247' : '#ff8a2c', arrasto: 1.5 }); } }
  rastroLua(p, dt) { for (let i = this._qtd(110, dt); i--;) { const a = R() * Math.PI, x = Math.cos(a) * 2.4; this.solta({ k: R() < .55 ? 3 : 0, x: p.x + x, y: p.y + (R() - .5) * .2, z: p.z + Math.sin(a) * 1, vx: x * .35 + (R() - .5), vy: (R() - .35) * 1.6, vz: p.vz * .25, max: .3 + R() * .4, r: .018 + R() * .04, cor: R() < .5 ? '#5ff0dc' : '#d8fffa', arrasto: 1.6 }); } }
  rastroVento(x, y, z, vz, raio, dt, a = '#7dffc0', b = '#ffe08a', plano = .3) { for (let i = this._qtd(120, dt); i--;) { const g = R() * TAU, q = raio * (.6 + R() * .55), v = 6 + R() * 5; this.solta({ k: 3, x: x + Math.cos(g) * q, y: y + Math.sin(g) * q * plano, z: z + Math.sin(g) * q * (1 - plano) * .5, vx: -Math.sin(g) * v, vy: Math.cos(g) * v * plano + .3, vz: Math.max(vz * .3, 0), max: .14 + R() * .24, r: .014 + R() * .018, cor: R() < .7 ? a : b, a: .6, longo: .022 }); } }
  /** Energia que converge para a mão. */
  juntar(x, y, z, raio, dt, a, b) { for (let i = this._qtd(70, dt); i--;) { const g = R() * TAU, q = raio * (1.6 + R() * 1.6), T = .28 + R() * .22; this.solta({ k: R() < .5 ? 3 : 0, x: x + Math.cos(g) * q, y: y + Math.sin(g) * q, z, vx: (-Math.cos(g) - Math.sin(g) * .7) * q / T, vy: (-Math.sin(g) + Math.cos(g) * .7) * q / T, max: T, r: raio * (.025 + R() * .05), cor: R() < .6 ? a : b, longo: .03 }); } }
  estouro(x, y, z, raio, tipo = 'fogo') {
    const f = tipo === 'fogo', m = [1, .55, .3][this.leve || 0]; this.estouros.push({ x, y, z, r: raio, t: 0, max: f ? 1.15 : .85, s: R() * 50, tipo });
    for (let i = 0; i < 70 * m; i++) { const a = R() * TAU, b = R() * 1.4, v = (3 + R() * 9) * raio / 3; this.solta({ k: 3, x, y, z: z - .2, vx: Math.cos(a) * Math.cos(b) * v, vy: Math.sin(b) * v + 1.5, vz: Math.sin(a) * Math.cos(b) * v * .6, g: 9, quica: true, max: .5 + R() * .9, r: .016 + R() * .022, cor: R() < .6 ? '#ffb347' : '#fff0b8', arrasto: .8 }); }
    for (let i = 0; i < 16 * m; i++) { const a = R() * TAU; this.solta({ k: 2, x: x + Math.cos(a) * raio * .35, y: y + R() * raio * .3, z: z + (R() - .5), vx: Math.cos(a) * 1.6, vy: 1.2 + R() * 1.8, max: 1 + R() * 1.1, r: raio * .22, cresce: raio * .3, cor: f ? '#2e2725' : '#4a3a2e', a: .6, arrasto: 1.1 }); }
    for (let i = 0; i < 14 * m; i++) { const a = i / 14 * TAU; this.solta({ k: 2, x, y: .12, z, vx: Math.cos(a) * raio * 3, vy: .3, vz: Math.sin(a) * raio * 1.6, max: .55 + R() * .3, r: .3, cresce: 1.3, cor: '#8a7358', a: .4, arrasto: 2.5 }); }
  }

  /* ----- o que aparece neste quadro ----- */
  inicio(leve) { this._limpar(); this.leve = leve || 0; }
  _marca(z) { if (z < this.perto) this.perto = z; }
  luz(x, y, z, raio, cor, f = 1) { this.luzes.push({ x, y, z, raio, cor, f }); }
  brilho(k, x, y, z, r, cor, a = 1, s = 0, v = 0) { this.sprites.push([k, x, y, z, x, y, z, r, cor, a, s, v]); this._marca(z); }
  risco(a, b, r, cor, al = 1) { this.sprites.push([3, a[0], a[1], a[2], b[0], b[1], b[2], r, cor, al, 0, 0]); this._marca(a[2]); }
  malha(n, mat, p, X, Y, Z, o = {}) { (mat >= FIO ? this.energia : this.solidos).push({ tipo: 'malha', n, mat, p, X, Y, Z, z: p[2], ...o }); this._marca(p[2]); }
  volume(k, p, r, o = {}) { this.energia.push({ tipo: 'vol', k, p, r, z: p[2], ...o }); this._marca(p[2]); }
  disco(k, p, X, Y, o = {}) { this.energia.push({ tipo: 'disco', k, p, X, Y, z: p[2] + (o.dz || 0), ...o }); this._marca(p[2]); }

  fogo(x, y, z, r, t, v = [0, 1.7, 0]) { this.volume(0, [x, y, z], r, { v, s: 3 }); this.brilho(0, x, y, z + .05, r * 2.7, '#ff7a1c', .5 + Math.sin(t * 23) * .05); this.luz(x, y, z, r * 5, '#ff8a30', 1); }
  sol(x, y, z, r, t) { this.volume(1, [x, y, z], r, { cor: '#ff7a14', cor2: '#ffc02e' }); this.brilho(0, x, y, z + .05, r * 2.8, '#ffb02c', .55); this.luz(x, y, z, r * 6, '#ffc060', 1); }
  casca(x, y, z, r, giro, a, cor, cor2) { this.volume(2, [x, y, z], r, { giro, a, cor, cor2 }); this.brilho(0, x, y, z + .05, r * 1.7, cor, .3 * a); this.luz(x, y, z, r * 4, cor, a * .8); }
  /** Lâmina curva de energia: X é o lado, Z a frente do corte. */
  lua(p, X, Y, Z, tam, a = 1) {
    const m = (v, k) => v.map(c => c * k); this.malha('crescente', FIO, p, m(X, tam), m(Y, tam), m(Z, tam), { a: .95 * a, cor: '#0fa99c', cor2: '#9dfff0' });
    for (let i = 0; i < 9; i++) { const g = Math.PI * (i + .5) / 9, x = Math.cos(g) * 2.5 * tam, f = Math.sin(g) * 1.3 * tam; this.brilho(0, p[0] + X[0] * x + Z[0] * f, p[1] + X[1] * x + Z[1] * f, p[2] + X[2] * x + Z[2] * f, (.3 + .45 * Math.sin(g)) * tam, '#1fd8c6', .42 * a); }
    this.luz(p[0], p[1], p[2], tam * 7, '#3fe0d0', a);
  }
  tufao(p, X, Y, U, tam, giro, a = 1) {
    const m = (v, k) => v.map(c => c * k), n = this.leve > 1 ? 2 : 4;
    for (let i = 0; i < n; i++) { const h = (i - (n - 1) / 2) * .13 * tam * 4 / n, k = tam * 1.75 * (1 - Math.abs(i - (n - 1) / 2) * .11); this.disco(0, [p[0] + U[0] * h, p[1] + U[1] * h, p[2] + U[2] * h], m(X, k), m(Y, k), { giro: giro * .8 - i * .13, s: i * 3.7, a: a * (i ? .72 : .95), cor: '#19c98a', cor2: '#ffd76a', dz: -i * .01 }); }
    this.brilho(0, p[0], p[1], p[2] + .1, tam * 2, '#1fc487', .3 * a); this.luz(p[0], p[1], p[2], tam * 5, '#58ffb4', a);
  }
  /** Funil aberto de vento: camadas menores vão para a frente, sem brilho no centro. */
  espiral(x, y, z, r, giro, a = 1) {
    const n = this.leve > 1 ? 3 : 5; for (let i = 0; i < n; i++) { const k = r * 1.35 * (1 - i * .13 * 5 / n), f = i * .13 * r * 5 / n; this.disco(1, [x, y + f * .25, z + f], [k, 0, 0], [0, k * .9, k * .34], { giro: giro * (1 + i * .12), s: i * 5.3, a: a * (.9 - i * .1), cor: '#3fb4ff', cor2: '#eefbff' }); }
    this.brilho(4, x, y, z, r * 1.5, '#8fdcff', .4 * a, giro % 1); this.luz(x, y, z, r * 5, '#6fcaff', a);
  }
  arma(i, p, L, U, D, tam, t) {
    const m = (v, k) => v.map(c => c * k); if (i === 1) return this.malha('estrela', ACO, p, m(L, tam), m(U, tam), m(D, tam));
    const e = [p, m(L, tam), m(U, tam), m(D, tam)]; this.malha('lamina', ACO, ...e); this.malha('cabo', PANO, ...e, { cor: '#8c2f28' }); if (i === 2) { this.malha('tira', PAPEL, ...e, { bate: -1 }); this.brilho(0, p[0] - D[0] * tam * .9, p[1] - D[1] * tam * .9, p[2] - D[2] * tam * .9, .16 * tam, '#ff6a2a', .35 + Math.sin(t * 30) * .2); }
  }
  garca(p, vx, vz, r, bate) { const h = Math.hypot(vx, vz) || 1, z = [vx / h, 0, vz / h], x = [z[2], 0, -z[0]]; this.malha('garca', DOBRA, p, x.map(c => c * r), [0, r, 0], z.map(c => c * r), { bate: bate + 7, cor: '#efe3c4', cor2: '#ffd98a' }); this.brilho(0, p[0], p[1], p[2] + .05, r * 1.5, '#ffd98a', .28); }
  muralha(cx, cz, sobe, vida, quem) {
    const n = quem ? 1 : 3; for (let i = -n; i <= n; i++) { const a = (i * 37 % 7 + 7) % 7 / 7, h = (1.05 + a * .32) * sobe, g = (a - .5) * .7, c = Math.cos(g) * 1.22, s = Math.sin(g) * 1.1; this.malha('pedra', PEDRA, [cx + i * .93, -.05 - (1 - sobe) * .3, cz + (i & 1 ? .16 : 0)], [c, 0, s], [(a - .5) * .16 * h, h, 0], [-s, 0, c], { s: i * 4.3 + 20, a: lim((3 - vida) / 3, 0, 1) }); }
  }
  /** Raio com galhos, que muda de forma várias vezes por segundo. */
  raio(x, z, semente, forca) {
    let n = Math.floor(semente) || 1; const r = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647;
    const ramo = (a, b, larg, passos, desvio, nivel) => { let p = a; for (let i = 1; i <= passos; i++) { const k = i / passos, s = desvio * (1 - k * .75), q = i === passos ? b : [a[0] + (b[0] - a[0]) * k + (r() - .5) * s, a[1] + (b[1] - a[1]) * k + (r() - .5) * s * .4, a[2] + (b[2] - a[2]) * k + (r() - .5) * s * .4]; this.risco(p, q, larg * 4.5, '#ffb52e', .3 * forca); this.risco(p, q, larg, '#ffd873', forca); if (nivel && r() < .42) ramo(q, [q[0] + (r() - .5) * 3.4, q[1] - .5 - r() * 1.6, q[2] + (r() - .5)], larg * .45, 4, .5, 0); p = q; } };
    const alto = 4 + z * .62; ramo([x + (r() - .5) * 2, alto, z], [x, .02, z], .055 + z * .003, 13, 1.5, 1); ramo([x + (r() - .5) * 1.6, alto, z], [x + (r() - .5) * .3, .02, z], .024, 12, 1.9, 0);
    for (let i = 0; i < 5; i++) ramo([x, .06, z], [x + (r() - .5) * 3.2, .05, z + (r() - .5) * 2], .018, 4, .4, 0);
    this.brilho(0, x, .3, z - .05, 2, '#ffd36a', .8 * forca); this.luz(x, .5, z, 6, '#ffd98a', forca * 1.4);
  }
  /** Descargas que sobem do chão. k: preparo (0 a 1, depois já brotou); f: força. */
  brota(x, z, k, f, t) {
    const subiu = k >= 1, m = [1, .7, .5][this.leve || 0], raio = subiu ? 1.15 : .4 + k * .6;
    for (let i = Math.ceil(7 * m); i--;) { const g = R() * TAU; this.arco([x, .05, z], [x + Math.cos(g) * raio * 1.4, .05, z + Math.sin(g) * raio * .8], .022, .35, t, (subiu ? .9 : k) * f, 5); } // rachaduras de luz
    this.brilho(0, x, .15, z - .05, raio * 1.3, '#ffb52e', (subiu ? .75 : k * .6) * f); this.luz(x, .4, z, 7, '#ffd98a', (subiu ? 1.5 : k * .7) * f); if (!subiu) return;
    for (let i = Math.ceil(6 * m); i--;) { const g = i / Math.ceil(6 * m) * TAU + R() * .7, h = 2 + R() * 1.7, c = Math.cos(g), s = Math.sin(g); this.arco([x + c * .55, .03, z + s * .35], [x + c * (.25 + R() * .9), h, z + s * .4], .05, .75, t, f, 8); if (R() < .5) this.arco([x + c * .5, h * .5, z], [x + c * 1.5, h * .5 + R(), z], .022, .35, t, .8 * f, 4); }
    this.brilho(0, x, 1.2, z + .1, 1.7, '#ff9d1a', .4 * f);
  }
  onda(x, r, a) { this.malha('onda', ONDA, [x, 0, 0], [r, 0, 0], [0, Math.min(4.2, 1.6 + r * .16), 0], [0, 0, r], { a, cor: '#e89a1c', cor2: '#fff0b0' }); this.perto = Math.min(this.perto, r * .72); this.luz(x, .3, Math.max(1.2, r * .9), 5, '#ffd27a', a);
    const n = [16, 9, 5][this.leve || 0], pt = (g, h) => [x + Math.cos(g) * r, h, Math.sin(g) * r]; // descargas correndo pela frente da onda
    for (let i = 0; i < n; i++) { const g = .3 + (i + R()) / n * 2.5, h = R() * 1.3; this.arco(pt(g, h), pt(g + (R() - .5) * .5, h + .4 + R() * 1.2), .02 + r * .0022, .5 + r * .03, 0, a * .9, 5); }
  }
  /** Repulsão Celeste na palma: bolha de eletricidade com faíscas curtas. */
  palma(x, y, z, r, t) {
    this.casca(x, y, z, r, t * 6, .85, '#e89a1c', '#fff2b8');
    for (let i = [5, 3, 2][this.leve || 0]; i--;) { const g = R() * TAU, h = g + (R() - .5) * 2, q = 1.1 + R() * .5; this.arco([x + Math.cos(g) * r * .8, y + Math.sin(g) * r * .8, z], [x + Math.cos(h) * r * q, y + Math.sin(h) * r * q, z], r * .035, r * .4, t, .9, 4); }
  }

  /** Vagalhão da Maré Alta. s = 1 vai para longe; s = -1 vem na direção do jogador. */
  vaga(x, z, larg, alt, a, s = 1) {
    this.malha('vaga', AGUA, [x, -.03, z], [larg, 0, 0], [0, alt, 0], [0, 0, alt * .62 * s], { a, cor: '#1f7fae', cor2: '#7fd6ea' });
    for (let i = -3; i <= 3; i++) this.brilho(2, x + i * larg * .26, .15, z - .8 * s, .55 + alt * .2, '#dff4fb', .4 * a, (i + 3) / 7, .25); this.luz(x, .6, z, 6, '#7fd6ea', .7 * a);
  }
  /** Descarga quebrada entre dois pontos; muda de forma várias vezes por segundo. */
  arco(a, b, larg, desvio, t, f = 1, passos = 7) {
    let p = a; for (let i = 1; i <= passos; i++) { const k = i / passos, s = desvio * Math.sin(k * Math.PI), q = i === passos ? b : a.map((v, n) => v + (b[n] - v) * k + (R() - .5) * s * (n === 2 ? .3 : 1)); this.risco(p, q, larg * 4, '#ffae22', .28 * f); this.risco(p, q, larg, '#ffe08a', f); p = q; }
  }
  /** Punho Relâmpago: esfera de eletricidade dourada, com descargas correndo pela superfície e escapando para fora. */
  punho(x, y, z, r, t) {
    const pt = (g, h, q) => [x + Math.cos(g) * Math.cos(h) * r * q, y + Math.sin(h) * r * q, z - Math.sin(g) * Math.cos(h) * r * q * .5], m = [1, .6, .4][this.leve || 0], pulsa = 1 + Math.sin(t * 31) * .04;
    this.volume(2, [x, y, z], r * .92 * pulsa, { giro: t * 7, a: .8, cor: '#d98a12', cor2: '#fff0a8', s: Math.floor(t * 9) * 1.3 });
    for (let i = Math.ceil(8 * m); i--;) { const g = R() * TAU, h = (R() - .5) * 2.4, g2 = g + (R() - .5) * 2.6, h2 = h + (R() - .5) * 1.8; this.arco(pt(g, h, .92), pt(g2, h2, .92), r * .032, r * .5, t, .95, 5); }
    for (let i = Math.ceil(6 * m); i--;) { const g = R() * TAU, h = (R() - .5) * 2.6, q = 1.4 + R() * .8; this.arco(pt(g, h, .85), pt(g + (R() - .5) * .6, h, q), r * .024, r * .45, t, .85, 5); }
    this.brilho(0, x, y, z, r * .75, '#fff2b8', .75 + R() * .2); this.brilho(0, x, y, z + .1, r * 2.3, '#ff9d1a', .42 + R() * .12); this.luz(x, y, z, r * 6, '#ffc85a', .8 + R() * .5);
  }
  /** Espiral Gigante: roda de vento em pé, aberta no meio, com uma segunda roda girando ao contrário. */
  gigante(x, y, z, r, giro, a = 1) {
    const n = this.leve > 1 ? 2 : 4; for (let i = 0; i < n; i++) { const k = r * 1.3 * (1 - i * .12 * 4 / n); this.disco(1, [x, y, z + i * r * .09], [k, 0, k * .12], [0, k, k * .1], { giro: giro * (1 + i * .15), s: 11 + i * 4.1, a: a * (.95 - i * .12), cor: '#3fb4ff', cor2: '#eefbff' }); }
    this.disco(1, [x, y, z + r * .4], [-r * .8, 0, 0], [0, r * .8, 0], { giro: giro * 1.3, s: 31, a: .55 * a, cor: '#7fd4ff', cor2: '#ffffff' });
    this.brilho(4, x, y, z, r * 1.42, '#8fdcff', .45 * a, giro % 1); this.luz(x, y, z, r * 4, '#6fcaff', a);
  }
  /** Dragão de brasa: nos vai da cabeça à cauda; placas escuras com bordas acesas e chamas na crina. */
  dragao(nos, r, t, dir = null) {
    if (nos.length < 3) return; const base = (a, b) => { const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], h = Math.hypot(...d) || 1, Z = d.map(v => v / h), w = Math.hypot(Z[0], Z[2]) || 1, X = [Z[2] / w, 0, -Z[0] / w]; return [X, [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], Z]; }, m = (v, k) => v.map(c => c * k), n = nos.length;
    for (let i = 1; i < n; i++) {
      const p = nos[i], g = r * (.95 - .75 * (i / n) ** 1.6), [X, Y, Z] = base(nos[i - 1], nos[Math.min(n - 1, i + 1)]), y = Y[1] < 0 ? -1 : 1, v = (t * 1.7 + i * .37) % 1;
      this.malha('gomo', DOBRA, p, m(X, g), m(Y, g * y), m(Z, Math.max(g, r * .62)), { cor: '#a3200c', cor2: '#ffb02e' }); this.brilho(0, p[0], p[1], p[2] + .2, g * 1.9, '#ff5a12', .38);
      if (!this.leve || i % 2) this.brilho(1, p[0], p[1] + g * (.75 + v * .7), p[2] + .25, g * (.5 + v * .3), '#ff7a1c', .85, i * .13 % 1, .1 + v * .6);
    }
    const c = nos[0], [X, Y, Z] = dir ? base(dir, [0, 0, 0]) : base(c, nos[2]), k = r * 1.75, y = Y[1] < 0 ? -1 : 1, em = (u, v, w) => c.map((q, i) => q + (X[i] * u + Y[i] * v * y + Z[i] * w) * k);
    this.malha('dragao', DOBRA, c, m(X, k), m(Y, k * y), m(Z, k), { cor: '#a8240c', cor2: '#ff9a2e' }); for (const s of [1, -1]) this.brilho(3, ...em(.3 * s, .25, .3), r * .2, '#fff2b0', 1);
    for (let i = this.leve ? 3 : 6; i--;) { const v = (t * 1.9 + i / 6) % 1; this.brilho(1, ...em((i % 3 - 1) * .35, .25 + v * .45, -.65 - v * .5), r * (.5 + v * .3), '#ff7a1c', .9, i * .17, .1 + v * .55); }
    this.brilho(0, c[0], c[1], c[2] + .4, r * 3, '#ff7a1c', .5); this.luz(...c, r * 8, '#ff8a30', 1.2);
  }
  /** Dragão do Trovão: corpo de eletricidade dourada, com um anel de tambores acesos girando no pescoço. */
  trovao(nos, r, t, cabeca) {
    const n = nos.length; if (n < 2) return; const m = (v, k) => v.map(c => c * k), un = v => { const h = Math.hypot(...v) || 1; return v.map(c => c / h); };
    const base = (a, b) => { const Z = un([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), f = [0, 0, -1], h = f[0] * Z[0] + f[1] * Z[1] + f[2] * Z[2], Y = un(f.map((v, i) => v - Z[i] * h)); return [[Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]], Y, Z]; };
    for (let i = 1; i < n; i++) {
      const p = nos[i], g = r * (1 - .7 * (i / n) ** 1.5), [X, Y, Z] = base(nos[i - 1], nos[Math.min(n - 1, i + 1)]);
      this.malha('gomo', DOBRA, p, m(X, g), m(Y, g), m(Z, Math.max(g * 1.3, r * .9)), { cor: '#8a5a10', cor2: '#ffe27a' }); this.brilho(0, p[0], p[1], p[2] + .2, g * 2.1, '#ffb52e', .4);
      if (!this.leve || i % 2) this.arco(nos[i - 1].map((v, q) => v + (q < 2 ? (R() - .5) * g * 1.6 : -.2)), p.map((v, q) => v + (q < 2 ? (R() - .5) * g * 1.6 : -.2)), r * .05, r * .5, t, .95, 4);
    }
    const c = nos[0], [X, Y, Z] = base(c, nos[Math.min(2, n - 1)]);
    if (cabeca) {
      const k = r * 1.7, em = (u, v, w) => c.map((q, i) => q + (X[i] * u + Y[i] * v + Z[i] * w) * k);
      this.malha('trovao', DOBRA, c, m(X, k), m(Y, k), m(Z, k), { cor: '#a86c12', cor2: '#fff0a8' }); for (const s of [1, -1]) this.brilho(3, ...em(.3 * s, .34, .42), r * .22, '#ff8f7a', 1);
      for (let i = 0; i < 6; i++) { const g = t * 5 + i * TAU / 6, d = em(Math.cos(g) * 1.35, Math.sin(g) * 1.35, -.75); this.brilho(4, ...d, r * .42, '#ffd873', .95, .5); this.brilho(0, ...d, r * .3, '#ff8f7a', .8); }
      if (R() < .7) this.arco(em(0, 0, .5), em((R() - .5) * 3, (R() - .5) * 2, 2), r * .06, r, t, .9, 5);
    }
    this.brilho(0, c[0], c[1], c[2] + .4, r * 3.4, '#ffb52e', .5); this.luz(...c, r * 11, '#ffd98a', 1.4);
  }
  /** Rocha solta no ar; brasa acende as rachaduras. */
  rocha(x, y, z, r, giro, brasa = 0) {
    const c = Math.cos(giro), s = Math.sin(giro), q = Math.cos(giro * .6 + 1), w = Math.sin(giro * .6 + 1); this.malha('rocha', PEDRA, [x, y, z], [c * r, 0, s * r], [s * w * r, q * r, -c * w * r], [-s * q * r, w * r, c * q * r], { s: 120, a: brasa * .8 });
    if (brasa) this.luz(x, y - r, z, r * 4, '#e8b070', .5 * brasa);
  }
  /** Pedras que se juntam em volta da mão: uma grande no meio e outras orbitando, com poeira quente entre elas. */
  granito(x, y, z, r, t) {
    this.rocha(x, y, z, r * .72, t * .6, .8); const n = [7, 5, 4][this.leve || 0];
    for (let i = 0; i < n; i++) { const g = i / n * TAU + t * 1.7, h = Math.sin(i * 2.4 + t * 1.3) * .75; this.rocha(x + Math.cos(g) * r, y + h * r * .8, z + Math.sin(g) * r * .4, r * (.2 + (i * 37 % 5) * .035), t * 2 + i * 9, 0); }
    this.brilho(0, x, y, z + .1, r * 1.8, '#d9a066', .3);
  }
  bolha(x, y, z, r, t) { this.volume(2, [x, y, z], r, { giro: t * .8, a: .62, cor: '#1f86b8', cor2: '#c4f1ff', s: 3 }); this.brilho(0, x - r * .38, y + r * .42, z - r * .3, r * .22, '#ffffff', .7); this.luz(x, y, z, r * 3, '#7fd6ff', .5); }
  veu(x, z, l, h, a) { this.malha('veu', AGUA, [x, 0, z], [l, 0, 0], [0, h, 0], [0, 0, 1], { a: a * .6, cor: '#2a8fc0', cor2: '#a9e4f7' }); this.luz(x, .4, z, 4, '#8fdcf5', .5 * a);
    const t = performance.now() / 1000; for (let i = [150, 70, 30][this.leve || 0]; i--;) { // fios de água caindo na frente da cortina
      const u = (i * .618) % 1, k = (t * (1.1 + (i * .37) % .6) + i * .271) % 1, px = x + (u * 2 - 1) * l * .95, y = h * (1 - k * k), y2 = Math.min(h, y + .5 + k * .7); this.risco([px, y, z - .06], [px, y2, z - .06], i % 3 ? .05 + (i % 4) * .02 : .012, i % 3 ? '#8fd6f5' : '#f4fcff', a * (i % 3 ? .13 + k * .12 : .25 + k * .4)); }
    for (let i = -4; i <= 4; i++) this.brilho(2, x + i * l * .23, .1, z - .1, .32, '#e6f8ff', .4 * a, (i + 5) / 9, .3); }
  /** Cinzas Vivas: antes de acender, uma nuvem escura com brasas; depois, línguas de fogo rentes ao chão. */
  cinzas(c, dt) {
    const px = () => c.x + (R() - .5) * c.larg * 1.8, pz = () => c.z + (R() - .5) * 3.6, vivo = c.t > c.acende;
    if (c.t < c.max - .6) {
      for (let i = this._qtd(vivo ? 12 : 55, dt); i--;) this.solta({ k: 2, x: px(), y: vivo ? .8 : 1.8 - c.t * 1.4 + R(), z: pz(), vx: (R() - .5), vy: vivo ? 1 : -.7, max: .7 + R() * .6, r: .35, cresce: .7, a: .5, cor: '#3b3330' });
      for (let i = this._qtd(vivo ? 45 : 35, dt); i--;) this.solta({ k: 3, x: px(), y: .1 + R() * (vivo ? .4 : 1.8), z: pz(), vx: (R() - .5) * 1.5, vy: vivo ? 1 + R() * 2 : .2, max: .5 + R() * .7, r: .014 + R() * .014, cor: '#ff9a3a', turb: 12, arrasto: 1 });
      if (vivo) for (let i = this._qtd(110, dt); i--;) this.solta({ k: 1, x: px(), y: .12, z: pz(), vx: (R() - .5) * .4, vy: 1 + R() * 1.3, max: .3 + R() * .4, r: .2 + R() * .22, a: .8, cor: R() < .5 ? '#ff6a14' : '#ff9a2a', arrasto: .5 });
    }
  }
  /** Espinho de pedra que brota inclinado, com um menor ao lado. */
  espinho(x, z, h, g) { for (const [k, l] of [[1, 0], [.55, .42]]) { const a = Math.cos(g + l * 5) * .3, w = .3 * k; this.malha('rocha', PEDRA, [x + l * Math.cos(g), h * k * .55, z + l * Math.sin(g) * .5], [w, 0, 0], [a * h * k, h * k, -.1 * h], [0, 0, w], { s: 100 + g, a: 0 }); } }
  /** Agulha de gelo: cristal fino, claro por dentro. */
  agulha(x, y, z, h, g, a) { if (a <= 0) return; const w = .11 * a + .02, i = Math.cos(g) * .16; this.malha('rocha', DOBRA, [x, y + h * .5, z], [w, 0, 0], [i * h, h * .75, 0], [0, 0, w], { cor: '#5fb8d8', cor2: '#f2fdff' }); this.brilho(0, x, y + h * .5, z + .05, h * .55, '#9fe4ff', .45 * a); }
  /** Peixe de água: corpo que ondula, cauda aberta e brilho prateado. */
  peixe(p, t) {
    const v = Math.hypot(p.vx, p.vy, p.vz) || 1, d = [p.vx / v, p.vy / v, p.vz / v], l = [d[2], 0, -d[0]], o = Math.sin(p.rot * 1.3) * .1, em = (k, s, y = 0) => [p.x - d[0] * k + l[0] * s, p.y - d[1] * k + y, p.z - d[2] * k + l[2] * s];
    const a = em(-.24, 0), b = em(.1, o), c = em(.36, -o); this.risco(a, b, .13, '#5fb4d8', .95); this.risco(b, c, .08, '#8fd6f0', .95); this.risco(a, b, .045, '#f4fdff', 1); for (const s of [1, -1]) this.risco(c, em(.56, -o * 1.5 + s * .1, s * .15), .035, '#c9efff', .9); this.brilho(0, p.x, p.y, p.z + .05, .42, '#3f9fd0', .4);
  }
  /** Vendaval: funil de vento em pé, largo em cima, girando em camadas. */
  vendaval(x, z, t, a, leve) {
    const n = [8, 6, 4][leve]; for (let i = 0; i < n; i++) { const k = i / (n - 1), r = (.55 + k * 2) * a, s = Math.sin(t * 2 + k * 3) * .22; this.disco(1, [x + s, .2 + k * 3.7, z], [r, 0, 0], [0, r * .3, r * .9], { giro: t * (13 - k * 5), s: i * 4.7, a: .8 * a, cor: '#2fae8e', cor2: '#eafff6' }); }
    this.brilho(2, x, .2, z, 1.1 * a, '#cdbb98', .4 * a, .3, .3); this.luz(x, 1, z, 6, '#8ff0d0', .5 * a);
  }
  /** Eletricidade correndo pelo corpo de quem foi agarrado. */
  descarga(x, y, z, alt, t) { for (let i = 0; i < 4; i++) this.arco([x + (R() - .5) * .5, y + alt * R(), z], [x + (R() - .5) * 1.5, y + alt * R(), z - .1], .02, .35, t, .9, 4); }

  /** Desenha tudo. Devolve a tela pronta para colar ou null se não há nada. */
  pintar(j) {
    const g = this.g; if (!this.ok || g.isContextLost()) return null;
    for (const p of this.ps) { const f = 1 - p.t / p.max, l = p.longo || .028; this.sprites.push(p.k === 3 ? [3, p.x, p.y, p.z, p.x - p.vx * l, p.y - p.vy * l, p.z, p.r, p.cor, p.a * Math.min(1, f * 2), 0, 0] : [p.k, p.x, p.y, p.z, p.x, p.y, p.z, p.r, p.cor, p.a * (p.k ? 1 : Math.min(1, f * 2)), p.s, 1 - f]); }
    for (const e of this.estouros) {
      const k = e.t / e.max, ab = 1 - Math.pow(1 - Math.min(1, k * 2.4), 3);
      if (e.tipo === 'fogo') this.volume(0, [e.x, e.y + k * e.r * .35, e.z], e.r * (.24 + .36 * ab), { v: [0, 1.6, 0], s: e.s, f: k, a: lim((1 - k) * 3, 0, 1) }); else this.volume(1, [e.x, e.y, e.z], e.r * (.25 + .55 * ab), { cor: '#ff7a14', cor2: '#ffc02e', a: Math.pow(1 - k, 1.5) });
      this.brilho(0, e.x, e.y, e.z, e.r * (1.2 + ab), '#ff9a3c', Math.pow(1 - k, 3)); this.brilho(4, e.x, e.y, e.z, e.r * (.4 + ab * 1.3), '#ffdca0', Math.pow(1 - k, 2.5) * .5); this.luz(e.x, e.y, e.z, e.r * 3.2, '#ff9a40', Math.pow(1 - k, 1.6) * 1.5);
    }
    if (!this.sprites.length && !this.solidos.length && !this.energia.length) return null;
    const { width: w, height: h } = this.tela; g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const cam = p => { g.useProgram(p.p); g.uniform4f(p.u.uC, j.cam.x, j.cam.y, 2 * j.f / j.W, 2 * j.f / j.H); g.uniform1f(p.u.uO, 1 - 2 * j.hor / j.H); return p.u; }, t = j.t % 600;
    const l0 = this.luzes[0]; let atual = null, u;
    const uso = p => { if (atual !== p) { atual = p; u = cam(p); g.uniform1f(u.uT, t); if (u.uLP) { if (l0) { g.uniform4f(u.uLP, l0.x, l0.y, l0.z, l0.f * 2); g.uniform3fv(u.uLuz, rgb(l0.cor)); } else g.uniform4f(u.uLP, 0, 0, 0, 0); } } };
    const item = o => {
      uso(o.tipo === 'malha' ? this.prog.malha : o.tipo === 'disco' ? this.prog.disco : this._vol()); g.uniform3fv(u.uP, o.p); g.uniform1f(u.uA, o.a ?? 1); g.uniform1f(u.uS, o.s || 0); if (o.cor && u.uCor) g.uniform3fv(u.uCor, rgb(o.cor)); if (o.cor2 && u.uCor2) g.uniform3fv(u.uCor2, rgb(o.cor2));
      if (o.tipo === 'malha') { const m = this.malhas[o.n]; g.uniform3fv(u.uX, o.X); g.uniform3fv(u.uY, o.Y); g.uniform3fv(u.uZ, o.Z); g.uniform1f(u.uK, o.mat); g.uniform1f(u.uBate, o.bate || 0); g.bindVertexArray(m.a);
        if (o.mat === FIO || o.mat === AGUA) { // só a face da frente: primeiro a profundidade, depois a cor
          g.depthMask(true); g.colorMask(false, false, false, false); g.drawArrays(g.TRIANGLES, 0, m.n); g.colorMask(true, true, true, true); g.depthMask(false); g.depthFunc(g.LEQUAL); g.drawArrays(g.TRIANGLES, 0, m.n); g.depthFunc(g.LESS);
          if (!this.solidos.length) { g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.depthMask(false); } return;
        }
        g.drawArrays(g.TRIANGLES, 0, m.n); return; }
      g.bindVertexArray(this.vazio); g.uniform1f(u.uK, o.k); g.uniform1f(u.uGiro, (o.giro || 0) % (TAU * 40)); if (o.tipo === 'disco') { g.uniform3fv(u.uX, o.X); g.uniform3fv(u.uY, o.Y); } else { g.uniform1f(u.uR, o.r); g.uniform1f(u.uF, o.f || 0); g.uniform3fv(u.uV, o.v || [0, 0, 0]); } g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    };
    this.solidos.forEach(item); g.depthMask(false);
    const s = this.sprites.sort((a, b) => b[3] - a[3]); const lote = lista => {
      const n = Math.min(MAX, lista.length), d = this.dados; if (!n) return; for (let i = 0; i < n; i++) { const q = lista[i], c = rgb(q[8]), o = i * N; d[o] = q[1]; d[o + 1] = q[2]; d[o + 2] = Math.max(.25, q[3]); d[o + 3] = q[4]; d[o + 4] = q[5]; d[o + 5] = Math.max(.25, q[6]); d[o + 6] = q[7]; d[o + 7] = c[0]; d[o + 8] = c[1]; d[o + 9] = c[2]; d[o + 10] = q[9]; d[o + 11] = q[0]; d[o + 12] = q[10]; d[o + 13] = q[11]; }
      uso(this.prog.part); g.uniform2f(u.uTela, w, h); g.bindVertexArray(this.vaoP); g.bindBuffer(g.ARRAY_BUFFER, this.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, d, 0, n * N); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n);
    };
    lote(s.filter(q => q[0] === 2)); this.energia.sort((a, b) => b.z - a.z).forEach(item); lote(s.filter(q => q[0] !== 2));
    return this.tela;
  }
  /** O fogo em volume percorre menos pontos em aparelho fraco. */
  _vol() { const n = [13, 9, 6][this.leve || 0]; return this.vols[n] ||= this._prog(V_VOL, fVol(n)); }
}

/* ---------- Cenário: vale ao entardecer, calculado uma única vez na placa de vídeo ---------- */
const V_TELA = TOPO + 'out vec2 q; void main(){ q=vec2(gl_VertexID%2,gl_VertexID/2); gl_Position=vec4(q*2.-1.,0.,1.); }';
const F_CENA = TOPO + RUIDO + `
in vec2 q; out vec4 o; uniform vec2 uTela; uniform float uK,uE;
float f5(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n3(vec3(p,float(i)*3.7)); p=p*2.03+1.7; a*=.5; } return s; }
float crista(float x,float s){ float v=0.,a=.5; for(int i=0;i<7;i++){ v+=a*(1.-abs(2.*n3(vec3(x,s,float(i)))-1.)); x=x*2.05+3.1; a*=.48; } return v; }
const vec3 SOL=vec3(1.,.62,.3);
void main(){
 if(uK<.5){ // céu: y de 0 (horizonte) a 1 (topo)
  float asp=uTela.x/uTela.y, y=q.y; vec2 p=vec2((q.x-.64)*asp,y-.34); float d=length(p);
  vec3 c=mix(vec3(.93,.56,.33),vec3(.62,.46,.47),smoothstep(0.,.34,y)); c=mix(c,vec3(.17,.23,.36),smoothstep(.22,1.,y)); c+=SOL*(exp(-d*4.2)*.55+exp(-d*1.6)*.16);
  vec2 w=vec2(q.x*asp*1.1/(.45+y*.75),7.5*log(.25+y)); float n=f5(w*1.25+f5(w*.7)*1.1), m=f5(w*1.25+vec2(-.12,.1)+f5(w*.7)*1.1); float k=smoothstep(.46,.72,n)*smoothstep(.0,.16,y);
  vec3 nu=mix(vec3(.3,.27,.36),vec3(1.,.72,.5),clamp(.42+(n-m)*5.+exp(-d*2.)*.35,0.,1.)); c=mix(c,nu,k*.82); float disco=smoothstep(.092,.086,d); c=mix(c,vec3(1.,.9,.68),disco*(1.-k*.75)); o=vec4(c,1.); return; }
 if(uK<2.5){ // serras: longe (1) e perto (2), com luz de lado e névoa no vale
  float s=uK, asp=uTela.x/uTela.y, x=q.x*asp*(s<1.5?1.05:1.75)+s*9.3, hh=(s<1.5?.30:.06)+crista(x,s*7.)*(s<1.5?.66:.44)*(.75+.35*n3(vec3(x*.6,s,1.))); if(q.y>hh) discard;
  float e=(hh-q.y); vec2 p=vec2(x*1.6,q.y*4.); float r=f5(p*2.2+vec2(e*1.5,0.)), r2=f5(p*2.2+vec2(e*1.5,0.)+vec2(.08,.05)); float l=clamp(.5+(r-r2)*7.+(crista(x-.05,s*7.)-crista(x+.05,s*7.))*1.6,0.,1.);
  vec3 c=s<1.5?mix(vec3(.21,.22,.31),vec3(.72,.5,.42),l):mix(vec3(.075,.1,.1),vec3(.4,.31,.2),l*.85); if(s<1.5) c=mix(c,vec3(.93,.8,.74),smoothstep(.56,.7,r+(hh-.72)*.9)*smoothstep(.16,.0,e)*.6); else c*=.72+.6*f5(vec2(x*22.,q.y*34.));
  float nev=smoothstep(s<1.5?.5:.24,0.,q.y)*(.72+.28*f5(vec2(x*1.4,q.y*5.))); c=mix(c,vec3(.89,.63,.46),nev*(s<1.5?.86:.8)+(s<1.5?.16:0.)); float a=smoothstep(0.,.006,e)*(s>1.5?1.-smoothstep(.05,0.,q.y)*.35:1.); o=vec4(c*a,a); return; }
 // chão visto da altura dos olhos: q.y=1 no horizonte; uE = f*altura dos olhos, em pixels
 float yy=(1.-q.y)*uTela.y+.5, e=yy/1.55, z=uE/e, x=(q.x-.5)*uTela.x/e; vec2 g=vec2(x,z); float px=z*z/uE;
 float n=f5(g*.55), m=f5(g*2.6), f=mix(f5(g*13.),.48,smoothstep(.02,.16,px)), b=n2(vec2(g.x*34.,g.y*7.));
 vec3 rel=mix(vec3(.12,.155,.07),vec3(.36,.36,.16),clamp(n*.7+m*.5-.2,0.,1.)); rel*=.55+f*.6+(b-.5)*.8*smoothstep(.12,.01,px);
 float caminho=smoothstep(3.05,2.35,abs(x+(n-.5)*1.1)+(m-.5)*.9); vec3 terra=mix(vec3(.31,.225,.155),vec3(.56,.43,.3),clamp(m*.75+f*.5-.12,0.,1.)); float sulco=exp(-pow((abs(x)-1.15)*2.6,2.)); terra*=1.-sulco*.2;
 float pd=f5(g*7.), pe=smoothstep(.62,.68,pd); terra=mix(terra,vec3(.55,.5,.45)*(.55+f*.8),pe*.75*smoothstep(.14,.02,px)); terra*=.8+.34*f5(g*21.);
 vec3 c=mix(rel,terra,caminho); float brilho=exp(-abs(x-z*.14)*.32)*smoothstep(4.,30.,z); c+=SOL*brilho*.2; c*=vec3(1.08,.98,.88); c=mix(c,vec3(.89,.62,.45),1.-exp(-max(0.,z-4.)*.055)); c*=mix(.62,1.,smoothstep(1.2,6.,z)); o=vec4(c,1.); }`;
/** Pinta céu, serras e chão. Devolve telas 2D prontas ou null, se não der. */
export function pintarCenario(ef, W, H, hor, L) {
  if (!ef?.ok) return null; const g = ef.g, p = ef.cena ||= ef._prog(V_TELA, F_CENA), { width, height } = ef.tela, lim = g.getParameter(g.MAX_RENDERBUFFER_SIZE), f = H * .92;
  const parte = (k, w, h, esc = 1) => {
    const a = Math.min(lim, Math.round(w * esc)), b = Math.min(lim, Math.round(h * esc)); ef.tela.width = a; ef.tela.height = b; g.viewport(0, 0, a, b); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(p.p); g.bindVertexArray(ef.vazio); g.uniform2f(p.u.uTela, w, h); g.uniform1f(p.u.uK, k); g.uniform1f(p.u.uE, f * 1.55); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    const s = document.createElement('canvas'); s.width = a; s.height = b; s.getContext('2d').drawImage(ef.tela, 0, 0); return s;
  };
  const alt = Math.ceil(H * .34), cw = Math.ceil(W + 2 * (H - hor)), ch = Math.ceil((H - hor) * 1.95), esc = Math.min(1, 2400 / cw) * (ef.leve ? .7 : 1);
  const r = { ceu: parte(0, L, Math.ceil(hor) + 2), longe: parte(1, L, alt), perto: parte(2, L, alt), alt, chao: parte(3, cw, ch, esc), cw, ch };
  ef.tela.width = width; ef.tela.height = height; return r;
}
