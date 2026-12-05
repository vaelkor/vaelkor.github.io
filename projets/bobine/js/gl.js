/* Bobine — compositeur WebGL2 : calques, effets, couleur, incrustation, masques, transitions, modes de fusion
   (repli Canvas 2D si WebGL2 indisponible) */
(function () {
  'use strict';
  const BB = window.BB;

  /* ---------- looks (presets de couleur façon LUT) ---------- */
  BB.LOOKS = {
    aucun: { nom: 'Aucun' },
    cine: { nom: 'Ciné', sat: 0.85, gain: [1.02, 1, 0.97], lift: [0.0, 0.01, 0.03], gamma: 1.05, shad: [-0.02, 0.03, 0.06], high: [0.05, 0.02, -0.03], con: 0.12 },
    teal: { nom: 'Teal & Orange', sat: 1.1, gain: [1.06, 1, 0.92], lift: [0, 0.03, 0.05], gamma: 1, shad: [-0.06, 0.04, 0.09], high: [0.09, 0.03, -0.07], con: 0.15 },
    vintage: { nom: 'Vintage', sat: 0.7, gain: [1.05, 0.98, 0.85], lift: [0.08, 0.06, 0.04], gamma: 1.08, shad: [0.03, 0.01, -0.02], high: [0.05, 0.03, -0.04], con: -0.08 },
    nb: { nom: 'N&B', sat: 0, gain: [1, 1, 1], lift: [0.01, 0.01, 0.01], gamma: 1.05, con: 0.2 },
    nbdoux: { nom: 'N&B doux', sat: 0, gain: [0.97, 0.97, 0.97], lift: [0.07, 0.07, 0.07], gamma: 0.95, con: -0.1 },
    sepia: { nom: 'Sépia', sat: 0, gain: [1.07, 0.92, 0.72], lift: [0.06, 0.04, 0.02], gamma: 1, con: 0.02 },
    neon: { nom: 'Néon', sat: 1.55, gain: [1.05, 0.9, 1.12], lift: [0.02, 0, 0.05], gamma: 0.95, shad: [0.04, -0.03, 0.1], high: [0.06, -0.02, 0.08], con: 0.2 },
    vhs: { nom: 'Rétro VHS', sat: 1.2, gain: [1.04, 0.97, 1.02], lift: [0.05, 0.03, 0.07], gamma: 1, shad: [0.02, 0, 0.05], high: [0.04, 0.02, 0], con: -0.04, vhs: 0.55 },
    chaud: { nom: 'Chaud', sat: 1.05, gain: [1.08, 1, 0.88], lift: [0.02, 0.01, 0], gamma: 1, con: 0.05 },
    froid: { nom: 'Froid', sat: 0.95, gain: [0.9, 0.98, 1.1], lift: [0, 0.01, 0.03], gamma: 1, con: 0.05 },
    delave: { nom: 'Délavé', sat: 0.6, gain: [0.95, 0.95, 0.95], lift: [0.1, 0.1, 0.11], gamma: 0.95, con: -0.15 },
    nuit: { nom: 'Nuit américaine', sat: 0.45, gain: [0.6, 0.75, 1.05], lift: [0, 0.01, 0.04], gamma: 1.25, con: 0.1 },
    pastel: { nom: 'Pastel', sat: 0.75, gain: [1, 0.98, 1.02], lift: [0.09, 0.07, 0.1], gamma: 0.9, high: [0.03, 0, 0.04], con: -0.12 },
    pop: { nom: 'Pop vif', sat: 1.45, gain: [1.03, 1.02, 1], lift: [0, 0, 0], gamma: 0.97, con: 0.18 }
  };
  function lookU(k) {
    const L = BB.LOOKS[k] || BB.LOOKS.aucun;
    return { sat: L.sat == null ? 1 : L.sat, gain: L.gain || [1, 1, 1], lift: L.lift || [0, 0, 0], gamma: L.gamma || 1, shad: L.shad || [0, 0, 0], high: L.high || [0, 0, 0], con: L.con || 0, on: k !== 'aucun' && !!BB.LOOKS[k] };
  }
  BB.lookU = lookU;

  BB.TRANSITIONS = {
    fondu: { nom: 'Fondu enchaîné', id: 0 }, noir: { nom: 'Fondu au noir', id: 1 }, blanc: { nom: 'Fondu au blanc', id: 2 },
    glissement: { nom: 'Glissement', id: 3, dir: true }, couvrir: { nom: 'Recouvrement', id: 4, dir: true }, zoom: { nom: 'Zoom', id: 5 },
    flou: { nom: 'Flou', id: 6 }, glitch: { nom: 'Glitch', id: 7 }, rotation: { nom: 'Rotation', id: 8 }, cercle: { nom: 'Cercle', id: 9 },
    rideau: { nom: 'Rideau', id: 10 }, pixel: { nom: 'Pixelisation', id: 11 }, volet: { nom: 'Volet', id: 12, dir: true },
    luma: { nom: 'Fondu luma', id: 13 }, stores: { nom: 'Stores', id: 14 }, diagonale: { nom: 'Diagonale', id: 15 },
    dissolution: { nom: 'Dissolution', id: 16 }, eclair: { nom: 'Flash', id: 17 }, tourbillon: { nom: 'Tourbillon', id: 18 }, losange: { nom: 'Losange', id: 19 }
  };
  BB.DIRS = { droite: 0, gauche: 1, haut: 2, bas: 3 };
  BB.BLENDS = { normal: ['Normal', 0], ecran: ['Écran', 1], produit: ['Produit', 2], incrustation: ['Incrustation', 3], douce: ['Lumière douce', 4], addition: ['Addition', 5], difference: ['Différence', 6], eclaircir: ['Éclaircir', 7], assombrir: ['Assombrir', 8], couleur: ['Densité couleur −', 9] };
  BB.MIROIRS = { non: 'Aucun', h: 'Retourner ↔', v: 'Retourner ↕', sym: 'Symétrie', quad: 'Kaléidoscope' };

  const VS = `#version 300 es
in vec2 aP; out vec2 vUv;
void main(){ vUv = aP*0.5+0.5; gl_Position = vec4(aP,0.,1.); }`;

  const COMMUN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float hash1(float n){ return fract(sin(n)*43758.5453); }
float luma(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;

  const FS_LAYER = COMMUN + `
uniform sampler2D uTex;
uniform vec2 uRes, uProj, uBox, uSrc;
uniform mat3 uInv;
uniform vec4 uCrop;
uniform float uRadius, uBord, uOpacity, uPx;
uniform vec3 uBordC;
uniform float uLum, uCon, uSat, uTemp, uHue;
uniform float uLookOn, uLookAmt, uLSat, uLGamma, uLCon;
uniform vec3 uLGain, uLLift, uLShad, uLHigh;
uniform float uVig, uGrain, uBlur, uSharp, uVhs, uAberr, uPixel, uGlitch, uTime;
uniform int uMirror;
uniform int uChroma; uniform vec3 uKey; uniform float uSim, uSmooth, uSpill;
uniform int uMask, uMaskInv; uniform vec4 uMaskR; uniform float uFeather;

vec4 T(vec2 s){ return texture(uTex, s); }
vec2 cbcr(vec3 c){ return vec2(-0.168736*c.r-0.331264*c.g+0.5*c.b, 0.5*c.r-0.418688*c.g-0.081312*c.b); }
vec3 hueRot(vec3 c, float a){
  const mat3 toY = mat3(0.299,0.596,0.211, 0.587,-0.274,-0.523, 0.114,-0.322,0.312);
  const mat3 toR = mat3(1.0,1.0,1.0, 0.956,-0.272,-1.106, 0.621,-0.647,1.703);
  vec3 y = toY*c; float h = atan(y.z,y.y)+a, ch = length(y.yz);
  return toR*vec3(y.x, ch*cos(h), ch*sin(h));
}
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

void main(){
  vec2 frag = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y) * (uProj/uRes);
  vec2 uv = (uInv*vec3(frag,1.)).xy;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){ o = vec4(0.); return; }
  if(uv.x<uCrop.x||uv.y<uCrop.y||uv.x>1.-uCrop.z||uv.y>1.-uCrop.w){ o = vec4(0.); return; }
  // coins arrondis + bordure (en pixels du cadre)
  vec2 bp = uv*uBox; vec2 mn = uCrop.xy*uBox, mx = (1.-uCrop.zw)*uBox;
  vec2 hs = (mx-mn)*0.5; vec2 cc = (mn+mx)*0.5;
  float rr = uRadius*min(hs.x,hs.y)*2.;
  float dEdge = sdBox(bp-cc, hs, min(rr, min(hs.x,hs.y)));
  float pxs = uPx;
  float edgeA = clamp(0.5 - dEdge/max(pxs,1e-4), 0., 1.);
  if(edgeA<=0.){ o = vec4(0.); return; }
  vec2 s = uv;
  if(uMirror==1) s.x = 1.-s.x;
  else if(uMirror==2) s.y = 1.-s.y;
  else if(uMirror==3) s.x = s.x>.5 ? 1.-s.x : s.x;
  else if(uMirror==4){ s = abs(s-.5); s = .5-s; if(s.x<s.y) s=s.yx; }
  if(uGlitch>0.){
    float tt = floor(uTime*14.);
    float row = floor(s.y*(10.+hash1(tt)*30.));
    float n = hash1(row*7.31+tt);
    if(n > 1.-uGlitch*0.55) s.x += (hash1(row*3.17+tt*1.3)-.5)*0.25*uGlitch;
  }
  if(uVhs>0.){
    s.x += (sin(s.y*90.+uTime*25.)*0.0012 + (hash1(floor(s.y*260.)+floor(uTime*30.))-.5)*0.003)*uVhs;
    float band = fract(uTime*0.13);
    s.x += smoothstep(0.03,0.,abs(s.y-band))*0.01*uVhs;
  }
  if(uPixel>0.){
    float px = 1.+pow(uPixel,1.5)*70.*uSrc.y/1080.;
    s = (floor(s*uSrc/px)+.5)*px/uSrc;
  }
  float ab = max(uAberr*0.012, uVhs*0.004);
  vec4 c;
  if(uBlur>0.){
    float r = uBlur*uBlur*0.06;
    vec2 asp = vec2(uSrc.y/uSrc.x, 1.);
    c = T(s)*1.;
    float w = 1.;
    for(int i=1;i<24;i++){
      float fi = float(i);
      float a = fi*2.39996; float d = sqrt(fi/24.)*r;
      c += T(s+vec2(cos(a),sin(a))*d*asp); w += 1.;
    }
    c /= w;
  } else if(ab>0.){
    vec2 dir = (s-.5)*ab*2. + vec2(ab*0.5,0.);
    vec4 cg = T(s); c = vec4(T(s+dir).r, cg.g, T(s-dir).b, cg.a);
  } else c = T(s);
  if(uSharp>0.){
    vec2 e = 1./uSrc;
    vec4 av = (T(s+vec2(e.x,0.))+T(s-vec2(e.x,0.))+T(s+vec2(0.,e.y))+T(s-vec2(0.,e.y)))*.25;
    c = c + (c-av)*uSharp*2.5;
  }
  float a = c.a;
  vec3 rgb = a>0. ? c.rgb/a : vec3(0.);
  rgb = clamp(rgb, 0., 1.);
  // incrustation (fond vert)
  if(uChroma==1){
    float d = distance(cbcr(rgb), cbcr(uKey));
    float k = smoothstep(uSim*0.4, uSim*0.4+uSmooth*0.3+0.002, d);
    a *= k;
    // suppression du débordement de couleur
    if(uKey.g>=uKey.r && uKey.g>=uKey.b){ float m = max(rgb.r,rgb.b); if(rgb.g>m) rgb.g = mix(rgb.g, m, uSpill); }
    else if(uKey.b>=uKey.r){ float m = max(rgb.r,rgb.g); if(rgb.b>m) rgb.b = mix(rgb.b, m, uSpill); }
    else { float m = max(rgb.g,rgb.b); if(rgb.r>m) rgb.r = mix(rgb.r, m, uSpill); }
  }
  // couleur
  rgb += uLum*0.35;
  rgb = (rgb-.5)*(1.+uCon)+.5;
  float l = luma(rgb);
  rgb = mix(vec3(l), rgb, 1.+uSat);
  rgb += vec3(uTemp*0.09, uTemp*0.015, -uTemp*0.09);
  if(uHue!=0.) rgb = hueRot(rgb, uHue);
  rgb = clamp(rgb, 0., 1.);
  if(uLookOn>0.){
    vec3 g = rgb;
    g = (g-.5)*(1.+uLCon)+.5;
    float lg = luma(g);
    g = mix(vec3(lg), g, uLSat);
    g = pow(clamp(g,0.,1.), vec3(uLGamma));
    g = g*uLGain + uLLift*(1.-g);
    float l2 = luma(g);
    g += uLShad*(1.-smoothstep(0.,.55,l2)) + uLHigh*smoothstep(.45,1.,l2);
    rgb = mix(rgb, clamp(g,0.,1.), uLookAmt);
  }
  if(uVhs>0.){
    float sl = 0.5+0.5*sin(frag.y*3.14159*0.5*uRes.y/uProj.y);
    rgb *= 1.-uVhs*0.18*sl;
    rgb += (hash(vec2(floor(frag.y*0.5), floor(uTime*30.)))-.5)*0.08*uVhs;
    rgb = mix(rgb, rgb*vec3(1.05,0.98,1.08), uVhs);
  }
  if(uGrain>0.) rgb += (hash(frag*0.73+fract(uTime*7.1)*100.)-.5)*uGrain*0.28;
  if(uVig>0.){ float d = distance(uv, vec2(.5)); rgb *= mix(1., smoothstep(0.85, 0.2, d), uVig); }
  // masque
  if(uMask>0){
    vec2 mc = uMaskR.xy, mh = max(uMaskR.zw*.5, vec2(1e-4));
    float m;
    if(uMask==1){ vec2 q = abs(uv-mc)-mh; float d = length(max(q,0.))+min(max(q.x,q.y),0.); m = 1.-smoothstep(-uFeather*.5, uFeather*.5+1e-4, d); }
    else { float d = length((uv-mc)/mh); m = 1.-smoothstep(1.-uFeather*2., 1.+uFeather*2.+1e-4, d); }
    if(uMaskInv==1) m = 1.-m;
    a *= m;
  }
  // bordure
  if(uBord>0.){ float bw = uBord; float bm = smoothstep(-bw-pxs, -bw, dEdge); rgb = mix(rgb, uBordC, bm); a = mix(a, 1., bm); }
  a *= uOpacity*edgeA;
  rgb = clamp(rgb, 0., 1.);
  o = vec4(rgb*a, a);
}`;

  const FS_TRANS = COMMUN + `
uniform sampler2D uA, uB; uniform float uP; uniform int uType, uDir; uniform vec2 uRes;
vec4 A(vec2 p){ return (p.x<0.||p.y<0.||p.x>1.||p.y>1.) ? vec4(0.) : texture(uA,p); }
vec4 B(vec2 p){ return (p.x<0.||p.y<0.||p.x>1.||p.y>1.) ? vec4(0.) : texture(uB,p); }
vec4 blurA(vec2 p, float r){ vec4 c=vec4(0.); for(int i=0;i<16;i++){ float fi=float(i); float a=fi*2.39996; float d=sqrt((fi+.5)/16.)*r; c+=A(p+vec2(cos(a),sin(a)*uRes.x/uRes.y)*d);} return c/16.; }
vec4 blurB(vec2 p, float r){ vec4 c=vec4(0.); for(int i=0;i<16;i++){ float fi=float(i); float a=fi*2.39996; float d=sqrt((fi+.5)/16.)*r; c+=B(p+vec2(cos(a),sin(a)*uRes.x/uRes.y)*d);} return c/16.; }
vec2 dirv(){ return uDir==0 ? vec2(1.,0.) : uDir==1 ? vec2(-1.,0.) : uDir==2 ? vec2(0.,1.) : vec2(0.,-1.); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
void main(){
  vec2 uv = vUv; float p = uP; vec2 asp = vec2(uRes.x/uRes.y, 1.);
  vec4 a = A(uv), b = B(uv);
  if(uType==0){ o = mix(a,b,p); }
  else if(uType==1||uType==2){ vec4 k = uType==1 ? vec4(0.,0.,0.,1.) : vec4(1.); o = p<.5 ? mix(a,k,p*2.) : mix(k,b,(p-.5)*2.); }
  else if(uType==3){ float e = p<.5 ? 4.*p*p*p : 1.-pow(-2.*p+2.,3.)/2.; vec2 d = dirv(); o = A(uv - d*e); vec4 bb = B(uv - d*(e-1.)); o = bb + o*(1.-bb.a); }
  else if(uType==4){ float e = 1.-pow(1.-p,3.); vec2 d = dirv(); vec4 bb = B(uv - d*(e-1.)); o = bb + a*(1.-bb.a); }
  else if(uType==5){ vec4 za = A((uv-.5)/(1.+p*1.5)+.5); vec4 zb = B((uv-.5)/(0.4+p*0.6)+.5); float m = smoothstep(.3,.7,p); o = mix(za, zb, m); }
  else if(uType==6){ float r = sin(p*3.14159)*0.04; o = mix(blurA(uv,r), blurB(uv,r), smoothstep(.25,.75,p)); }
  else if(uType==7){
    float t = floor(p*20.);
    float row = floor(uv.y*(8.+hash1(t)*20.));
    float n = hash1(row+t*3.1);
    float amt = sin(p*3.14159);
    vec2 q = uv + vec2((n-.5)*0.3*amt*step(0.5, hash1(row*1.7+t)), 0.);
    float sp = 0.02*amt;
    vec4 c1 = p<.5 ? A(q) : B(q);
    vec4 cr = p<.5 ? A(q+vec2(sp,0.)) : B(q+vec2(sp,0.));
    vec4 cb = p<.5 ? A(q-vec2(sp,0.)) : B(q-vec2(sp,0.));
    o = vec4(cr.r, c1.g, cb.b, c1.a);
    if(hash1(t*7.7+row)>.85) o = mix(o, vec4(o.a), .35*amt);
  }
  else if(uType==8){
    float e = p<.5 ? 4.*p*p*p : 1.-pow(-2.*p+2.,3.)/2.;
    vec2 c = (uv-.5)*asp;
    vec2 qa = rot(e*3.14159)*c*(1.+e*2.); qa = qa/asp+.5;
    vec2 qb = rot((e-1.)*3.14159)*c*(1.+(1.-e)*2.); qb = qb/asp+.5;
    o = mix(A(qa), B(qb), smoothstep(.35,.65,p));
  }
  else if(uType==9){ float d = length((uv-.5)*asp); float r = p*length(asp*.5)*1.05; float m = smoothstep(r+0.01, r-0.01, d); o = mix(a,b,m); }
  else if(uType==10){ float e = p*p*(3.-2.*p); float h = e*.5; vec2 qa = uv.x<.5 ? uv+vec2(h,0.) : uv-vec2(h,0.); vec4 ca = (uv.x<.5 && qa.x>.5) || (uv.x>=.5 && qa.x<.5) ? vec4(0.) : A(qa); o = ca + b*(1.-ca.a); }
  else if(uType==11){ float s = sin(p*3.14159); float n = max(1., s*60.); vec2 cell = n/uRes; vec2 q = (floor(uv/cell)+.5)*cell; o = mix(A(q), B(q), smoothstep(.4,.6,p)); }
  else if(uType==12){ vec2 d = dirv(); float x = dot(uv-.5, d)+.5; float e = p*1.2-.1; float m = smoothstep(e+.05, e-.05, x); o = mix(a,b,m); }
  else if(uType==13){ float l = luma(a.a>0.?a.rgb/a.a:vec3(0.)); float m = smoothstep(l-.1, l+.1, p*1.2-.1); o = mix(a,b,m); }
  else if(uType==14){ float s = fract(uv.y*8.); float m = step(s, p); o = mix(a,b,m); }
  else if(uType==15){ float x = (uv.x+ (1.-uv.y))*.5; float m = smoothstep(p*1.2-.1, p*1.2-.2, x); o = mix(a,b,m); }
  else if(uType==16){ float n = hash(floor(uv*uRes/3.)); float m = step(n, p); o = mix(a,b,m); }
  else if(uType==17){ float f = exp(-pow((p-.5)*7.,2.)); o = mix(a,b,step(.5,p)); o = mix(o, vec4(1.), f); }
  else if(uType==18){ vec2 c = (uv-.5)*asp; float r = length(c); float ang = sin(p*3.14159)*6.*(1.-smoothstep(0.,.8,r)); vec2 q = rot(ang)*c/asp+.5; o = mix(A(q), B(q), smoothstep(.4,.6,p)); }
  else { vec2 c = abs(uv-.5)*asp; float d = c.x+c.y; float r = p*(asp.x*.5+.5)*1.02; o = mix(a,b,smoothstep(r+.01, r-.01, d)); }
}`;

  const FS_BLEND = COMMUN + `
uniform sampler2D uDst, uSrc; uniform int uMode;
vec3 bl(vec3 s, vec3 d){
  if(uMode==1) return 1.-(1.-s)*(1.-d);
  if(uMode==2) return s*d;
  if(uMode==3) return mix(2.*s*d, 1.-2.*(1.-s)*(1.-d), step(.5,d));
  if(uMode==4) return mix(d-(1.-2.*s)*d*(1.-d), d+(2.*s-1.)*(sqrt(d)-d), step(.5,s));
  if(uMode==5) return min(s+d, 1.);
  if(uMode==6) return abs(s-d);
  if(uMode==7) return max(s,d);
  if(uMode==8) return min(s,d);
  if(uMode==9) return 1.-min(vec3(1.),(1.-d)/max(s,vec3(1e-3)));
  return s;
}
void main(){
  vec4 d = texture(uDst, vUv), s = texture(uSrc, vUv);
  if(s.a<=0.){ o = d; return; }
  vec3 cs = s.rgb/s.a, cd = d.a>0. ? d.rgb/d.a : vec3(0.);
  vec3 b = clamp(bl(cs,cd),0.,1.);
  float ao = s.a + d.a*(1.-s.a);
  vec3 c = s.a*(1.-d.a)*cs + s.a*d.a*b + (1.-s.a)*d.a*cd;
  o = vec4(c, ao);
}`;

  const FS_COPY = COMMUN + `
uniform sampler2D uTex; uniform vec3 uBg; uniform int uOver;
void main(){ vec4 c = texture(uTex, vUv); o = uOver==1 ? c : vec4(c.rgb + uBg*(1.-c.a), 1.); }`;

  class Compo {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', { alpha: false, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      this.gl = gl;
      if (!gl) return;
      this.ok = true;
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.pLayer = this.prog(FS_LAYER); this.pTrans = this.prog(FS_TRANS); this.pBlend = this.prog(FS_BLEND); this.pCopy = this.prog(FS_COPY);
      this.tex = new Map(); this.fbo = {};
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; });
      canvas.addEventListener('webglcontextrestored', () => { location.reload(); });
    }
    prog(fs) {
      const gl = this.gl;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name] = gl.getUniformLocation(p, inf.name); }
      return { p, u };
    }
    mkTex(w, h) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return t;
    }
    resize(w, h) {
      if (this.w === w && this.h === h) return;
      this.w = w; this.h = h; this.canvas.width = w; this.canvas.height = h;
      const gl = this.gl;
      for (const k in this.fbo) { gl.deleteFramebuffer(this.fbo[k].f); gl.deleteTexture(this.fbo[k].t); }
      for (const k of ['L0', 'L1', 'T', 'A0', 'A1']) {
        const t = this.mkTex(w, h), f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        this.fbo[k] = { f, t };
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    /* envoie une source (vidéo, image, canvas) dans une texture ; renvoie la texture ou null */
    upload(key, source, dynamique) {
      const gl = this.gl;
      let e = this.tex.get(key);
      if (e && !dynamique && e.src === source) return e.t;
      if (source instanceof HTMLVideoElement && source.readyState < 2) return e ? e.t : null;
      if (!e) { e = { t: this.mkTex() }; this.tex.set(key, e); }
      gl.bindTexture(gl.TEXTURE_2D, e.t);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); e.src = source; }
      catch (err) { return e.src ? e.t : null; }
      return e.t;
    }
    oublier(key) { const e = this.tex.get(key); if (e) { this.gl.deleteTexture(e.t); this.tex.delete(key); } }
    bindOut(k) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, k ? this.fbo[k].f : null); gl.viewport(0, 0, this.w, this.h); }
    clear(k, r, g, b, a) { const gl = this.gl; this.bindOut(k); gl.clearColor(r, g, b, a); gl.clear(gl.COLOR_BUFFER_BIT); }
    begin(bg, proj) {
      this.bg = BB.hex2rgb(bg || '#000'); this.proj = proj; this.acc = 'A0';
      this.clear('A0', 0, 0, 0, 0);
    }
    /* dessine une source transformée + effets dans un FBO calque */
    layer(tex, L, out) {
      const gl = this.gl, P = this.pLayer, u = P.u;
      this.clear(out, 0, 0, 0, 0);
      gl.useProgram(P.p); gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0);
      gl.uniform2f(u.uRes, this.w, this.h); gl.uniform2f(u.uProj, this.proj.w, this.proj.h);
      gl.uniform2f(u.uBox, L.bw, L.bh); gl.uniform2f(u.uSrc, L.sw, L.sh);
      gl.uniformMatrix3fv(u.uInv, false, L.inv);
      gl.uniform4f(u.uCrop, L.crop[0], L.crop[1], L.crop[2], L.crop[3]);
      gl.uniform1f(u.uPx, (this.proj.w / this.w) / Math.max(0.01, L.s)); gl.uniform1f(u.uRadius, L.radius); gl.uniform1f(u.uBord, L.bord); gl.uniform3fv(u.uBordC, L.bordC); gl.uniform1f(u.uOpacity, L.opacity);
      gl.uniform1f(u.uLum, L.lum); gl.uniform1f(u.uCon, L.con); gl.uniform1f(u.uSat, L.sat); gl.uniform1f(u.uTemp, L.temp); gl.uniform1f(u.uHue, L.hue);
      const lk = L.look;
      gl.uniform1f(u.uLookOn, lk.on ? 1 : 0); gl.uniform1f(u.uLookAmt, L.lookAmt); gl.uniform1f(u.uLSat, lk.sat); gl.uniform1f(u.uLGamma, lk.gamma); gl.uniform1f(u.uLCon, lk.con);
      gl.uniform3fv(u.uLGain, lk.gain); gl.uniform3fv(u.uLLift, lk.lift); gl.uniform3fv(u.uLShad, lk.shad); gl.uniform3fv(u.uLHigh, lk.high);
      gl.uniform1f(u.uVig, L.vig); gl.uniform1f(u.uGrain, L.grain); gl.uniform1f(u.uBlur, L.blur); gl.uniform1f(u.uSharp, L.sharp);
      gl.uniform1f(u.uVhs, L.vhs); gl.uniform1f(u.uAberr, L.aberr); gl.uniform1f(u.uPixel, L.pixel); gl.uniform1f(u.uGlitch, L.glitch); gl.uniform1f(u.uTime, L.time);
      gl.uniform1i(u.uMirror, L.mirror);
      gl.uniform1i(u.uChroma, L.chroma ? 1 : 0);
      if (L.chroma) { gl.uniform3fv(u.uKey, L.chroma.key); gl.uniform1f(u.uSim, L.chroma.sim); gl.uniform1f(u.uSmooth, L.chroma.smooth); gl.uniform1f(u.uSpill, L.chroma.spill); }
      gl.uniform1i(u.uMask, L.mask ? L.mask.type : 0);
      if (L.mask) { gl.uniform4f(u.uMaskR, L.mask.x, L.mask.y, L.mask.w, L.mask.h); gl.uniform1f(u.uFeather, L.mask.plume); gl.uniform1i(u.uMaskInv, L.mask.inv ? 1 : 0); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    transition(a, b, type, p, dir, out) {
      const gl = this.gl, P = this.pTrans, u = P.u;
      this.bindOut(out); gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo[a].t); gl.uniform1i(u.uA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fbo[b].t); gl.uniform1i(u.uB, 1);
      gl.uniform1f(u.uP, p); gl.uniform1i(u.uType, type); gl.uniform1i(u.uDir, dir || 0); gl.uniform2f(u.uRes, this.w, this.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }
    /* compose un calque sur l'accumulateur */
    composite(src, mode) {
      const gl = this.gl;
      if (!mode) {
        // normal : mélange GPU direct (prémultiplié)
        this.bindOut(this.acc); gl.useProgram(this.pCopy.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo[src].t); gl.uniform1i(this.pCopy.u.uTex, 0); gl.uniform1i(this.pCopy.u.uOver, 1);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
        return;
      }
      const dst = this.acc, out = dst === 'A0' ? 'A1' : 'A0', P = this.pBlend;
      this.bindOut(out); gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo[dst].t); gl.uniform1i(P.u.uDst, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fbo[src].t); gl.uniform1i(P.u.uSrc, 1);
      gl.uniform1i(P.u.uMode, mode);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
      this.acc = out;
    }
    end() {
      const gl = this.gl;
      this.bindOut(null); gl.useProgram(this.pCopy.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo[this.acc].t); gl.uniform1i(this.pCopy.u.uTex, 0);
      gl.uniform1i(this.pCopy.u.uOver, 0); gl.uniform3fv(this.pCopy.u.uBg, this.bg);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /* ---------- repli Canvas 2D (fonctions réduites) ---------- */
  class Compo2D {
    constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.ok = !!this.g; this.d2 = true; this.c = {}; }
    resize(w, h) {
      if (this.w === w && this.h === h) return;
      this.w = w; this.h = h; this.canvas.width = w; this.canvas.height = h;
      for (const k of ['L0', 'L1', 'T']) { const c = document.createElement('canvas'); c.width = w; c.height = h; this.c[k] = c; }
    }
    upload(key, source) { if (source instanceof HTMLVideoElement && source.readyState < 2) return null; return source; }
    oublier() { }
    begin(bg, proj) { this.proj = proj; this.g.fillStyle = bg || '#000'; this.g.fillRect(0, 0, this.w, this.h); }
    layer(src, L, out) {
      const g = this.c[out].getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.w, this.h);
      const k = this.w / this.proj.w;
      g.save(); g.scale(k, k);
      g.translate(L.cx, L.cy); g.rotate(L.rotRad); g.scale(L.s * (L.mirror === 1 ? -1 : 1), L.s * (L.mirror === 2 ? -1 : 1));
      g.globalAlpha = L.opacity;
      const f = [];
      if (L.lum) f.push('brightness(' + (1 + L.lum * 0.6).toFixed(2) + ')');
      if (L.con) f.push('contrast(' + (1 + L.con).toFixed(2) + ')');
      if (L.sat || (L.look.on && L.look.sat !== 1)) f.push('saturate(' + ((1 + L.sat) * (L.look.on ? L.look.sat : 1)).toFixed(2) + ')');
      if (L.hue) f.push('hue-rotate(' + (L.hue * 180 / Math.PI).toFixed(0) + 'deg)');
      if (L.blur) f.push('blur(' + (L.blur * L.blur * 40).toFixed(1) + 'px)');
      if (f.length) g.filter = f.join(' ');
      const bw = L.bw, bh = L.bh, cr = L.crop;
      g.drawImage(src, cr[0] * L.sw, cr[1] * L.sh, L.sw * (1 - cr[0] - cr[2]), L.sh * (1 - cr[1] - cr[3]), -bw / 2 + cr[0] * bw, -bh / 2 + cr[1] * bh, bw * (1 - cr[0] - cr[2]), bh * (1 - cr[1] - cr[3]));
      g.restore();
    }
    transition(a, b, type, p, dir, out) {
      const g = this.c[out].getContext('2d'); g.clearRect(0, 0, this.w, this.h);
      if (type === 3 || type === 4) { const dx = [1, -1, 0, 0][dir || 0] * this.w, dy = [0, 0, 1, -1][dir || 0] * this.h; g.drawImage(this.c[a], -dx * p, dy * p); g.drawImage(this.c[b], dx * (1 - p), -dy * (1 - p)); return; }
      if (type === 1 || type === 2) { g.globalAlpha = 1; g.drawImage(this.c[p < 0.5 ? a : b], 0, 0); g.fillStyle = type === 1 ? '#000' : '#fff'; g.globalAlpha = 1 - Math.abs(p - 0.5) * 2; g.fillRect(0, 0, this.w, this.h); g.globalAlpha = 1; return; }
      g.globalAlpha = 1 - p; g.drawImage(this.c[a], 0, 0); g.globalAlpha = p; g.drawImage(this.c[b], 0, 0); g.globalAlpha = 1;
    }
    composite(src, mode) {
      const ops = ['source-over', 'screen', 'multiply', 'overlay', 'soft-light', 'lighter', 'difference', 'lighten', 'darken', 'color-burn'];
      this.g.globalCompositeOperation = ops[mode || 0]; this.g.drawImage(this.c[src], 0, 0); this.g.globalCompositeOperation = 'source-over';
    }
    end() { }
  }

  BB.creerCompo = function (canvas, force2d) {
    if (!force2d) { try { const c = new Compo(canvas); if (c.ok) return c; } catch (e) { console.warn('WebGL2 indisponible', e); } }
    const c2 = new Compo2D(canvas); return c2;
  };
})();
