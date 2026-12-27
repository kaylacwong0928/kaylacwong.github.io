// The painted surface over the film: faded pastel wash, porcelain paper, ink lettering and soap bubbles.
// It only recolours what is on screen. The film frames themselves are untouched.
window.Pearl = (() => {
const film = document.getElementById('c'), canvas = document.getElementById('g'), title = document.getElementById('title');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl) return { film() {}, scroll() {} };

const N = 7, frag = `
precision highp float;
uniform sampler2D uFilm,uInk; uniform vec2 uRes; uniform float uT,uS,uTall,uInkA,uPx; uniform vec4 uB[${N}];
const vec3 MATCHA=vec3(.70,.83,.75),PINK=vec3(.929,.702,.749),BLUE=vec3(.612,.737,.878),LAV=vec3(.784,.737,.894),PAPER=vec3(.949,.937,.906),OLIVE=vec3(.271,.275,.220);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 band(vec3 a,vec3 b,vec3 c,vec3 d,float x){x=fract(x)*4.;return x<1.?mix(a,b,smoothstep(0.,1.,x)):x<2.?mix(b,c,smoothstep(1.,2.,x)):x<3.?mix(c,d,smoothstep(2.,3.,x)):mix(d,a,smoothstep(3.,4.,x));}
vec3 iris(float x){return band(PINK,LAV,BLUE,MATCHA,x);}
vec3 soap(float x){return band(vec3(1.,.56,.74),vec3(.70,.60,1.),vec3(.42,.74,1.),vec3(.52,.95,.76),x);}   // thin-film colours, for the bubbles only
vec3 scene(vec2 p){                                   // p in css px from the top left
  vec2 uv=p/uRes; float asp=uRes.x/uRes.y; vec2 q=vec2(uv.x*asp,uv.y);
  vec3 c=texture2D(uFilm,uv).rgb; float l=dot(c,vec3(.3,.59,.11));
  float w1=fb(q*.75+vec2(uT*.014,uS*.3)),w2=fb(q*.9+vec2(uS*.22,-uT*.015)+w1*.6);
  // the bowl, whisk and matcha keep their own colour; only the pale backdrop picks up mother-of-pearl
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/max(hi,.01);
  float back=(1.-smoothstep(.042,.082,sat))*smoothstep(.66,.84,l);
  c=mix(vec3(l),c,1.30); c=mix(c,c*c*(3.-2.*c),.16);
  c=mix(c,mix(vec3(l),iris(w1*1.5+w2*.9),.62)*1.04,back*.46);
  // porcelain paper, dissolving into the film along a watercolour edge
  float e=fb(q*3.1+3.)*.7+fb(q*9.)*.3, d=uTall>.5?(1.-uv.y)*1.02:uv.x;
  float at=uTall>.5?.40:.305, m=1.-smoothstep(-.055,.075,d-at-(e-.5)*.24);
  m=max(m,(1.-smoothstep(0.,.15,uv.y+(e-.5)*.10))*.72);
  float fib=n(p*vec2(.9,.12))*.5+n(p*.55)*.5;
  vec3 pap=PAPER+(fib-.5)*.026; float s2=fb(q*2.2-vec2(uT*.012,uS*.2)+w2*1.4);
  pap=mix(pap,iris(s2*1.7+w1),.36*smoothstep(.42,.72,s2));
  c=mix(c,pap,m); c=mix(c,iris(e*1.6+uT*.01),.60*smoothstep(0.,.5,m)*(1.-smoothstep(.5,1.,m)));
  // the logo, drawn exactly as supplied
  c=mix(c,OLIVE*.72,texture2D(uInk,uv).r*uInkA);
  return c;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uPx-gl_FragCoord.y)/uPx, at=p; vec3 glow=vec3(0.); float veil=0.,edge=0.; vec3 tint=vec3(0.);
  for(int i=0;i<${N};i++){ vec4 b=uB[i]; if(b.z<1.)continue; vec2 d=(p-b.xy)/b.z; float r=length(d); if(r>1.02)continue;
    float in1=1.-smoothstep(.985,1.,r), z=sqrt(max(0.,1.-r*r)), a=atan(d.y,d.x);
    at=mix(at,b.xy+d*b.z*(mix(.70,1.12,pow(r,4.))-.55*pow(r,14.)),in1);
    // soap film: colour bands crowd toward the rim, where the film is seen edge-on
    float sw=n(d*2.1+b.w*9.+uT*.035)*1.3+n(d*4.3-uT*.02)*.35, e=pow(r,3.);
    vec3 film=soap(r*r*1.55+a*.159+b.w+uT*.012+sw), rimc=soap(r*7.+a*.318+b.w*2.+sw*.5);
    film=mix(film,rimc,smoothstep(.80,.97,r)*.75);
    tint=mix(tint,film,in1); veil=max(veil,in1*(.13+.62*e*(1.-.35*smoothstep(.97,1.,r))));
    edge=max(edge,in1*(smoothstep(.93,.985,r)*.34+smoothstep(.35,1.,r)*.05));
    // window light, upper left, with a crossbar, and its small inverted echo lower right
    float ca=atan(d.y,d.x)+2.24, wr=smoothstep(.60,.655,r)*(1.-smoothstep(.84,.885,r)), wn=wr*(1.-smoothstep(.30,.42,abs(ca)))*(.35+.65*smoothstep(.012,.045,abs(ca+.03)));
    float cb=atan(d.y,d.x)-.92, ec=smoothstep(.70,.75,r)*(1.-smoothstep(.83,.87,r))*(1.-smoothstep(.16,.30,abs(cb)));
    vec2 sp=d-vec2(-.30,-.62); float dot1=exp(-dot(sp,sp)*420.);
    float ring=smoothstep(.945,.972,r)*(1.-smoothstep(.985,1.,r))*(.45+.55*smoothstep(-.2,1.,dot(d/max(r,.01),vec2(-.6,-.8))));
    float back=smoothstep(.76,.93,r)*(1.-smoothstep(.93,.97,r))*smoothstep(.2,1.,dot(d/max(r,.01),vec2(.6,.8)));
    glow+=in1*(wn*.92+ec*.55+dot1+ring*.85+back*.55+.05*z);
  }
  vec3 c=scene(at); c=mix(c,c*(1.-edge)+tint*edge*.35,1.); c=mix(c,mix(tint,c*tint*1.18,.52),veil); c+=(1.-c)*min(glow,1.);
  c+=(h(floor(p*1.25)+fract(floor(uT*10.)*.137)*91.)-.5)*.036;
  gl_FragColor=vec4(c,1.);
}`;
const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return { film() {}, scroll() {} };
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
const U = k => gl.getUniformLocation(pr, k), u = {}; for (const k of ['uFilm','uInk','uRes','uT','uS','uTall','uInkA','uPx','uB']) u[k] = U(k);
const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
tex(0); tex(1); gl.uniform1i(u.uFilm, 0); gl.uniform1i(u.uInk, 1);
document.documentElement.classList.add('gl');

// ---------- the logo is drawn to a texture so the bubbles can bend it as they pass
const ink = document.createElement('canvas'), ik = ink.getContext('2d');
const logo = title.querySelector('img'); let W = 0, H = 0, px = 1, dirtyFilm = true;
function lettering() {
  const d = Math.min(devicePixelRatio || 1, 2); ink.width = W * d; ink.height = H * d; ik.scale(d, d);
  ik.fillStyle = '#000'; ik.fillRect(0, 0, W, H); ik.fillStyle = '#fff'; ik.textBaseline = 'alphabetic';
  const box = canvas.getBoundingClientRect();
  if (logo.complete && logo.naturalWidth && logo.getBoundingClientRect().width > 1) {
    const r = logo.getBoundingClientRect(), k = document.createElement('canvas'), kc = k.getContext('2d'); k.width = Math.round(r.width * d); k.height = Math.round(r.height * d);
    kc.imageSmoothingQuality = 'high'; kc.drawImage(logo, 0, 0, k.width, k.height); kc.globalCompositeOperation = 'source-in'; kc.fillStyle = '#fff'; kc.fillRect(0, 0, k.width, k.height);
    ik.drawImage(k, r.left - box.left, r.top - box.top, r.width, r.height);
  }
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, ink);
}
function size() {
  const r = canvas.getBoundingClientRect(); if (!r.width) return;
  W = r.width; H = r.height; px = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * px); canvas.height = Math.round(H * px); gl.viewport(0, 0, canvas.width, canvas.height);
  lettering(); dirtyFilm = true; kick();
}

// ---------- bubbles: x, y, radius (share of the short side), rise with scroll, seed
const SET = [[.292,.66,.118,.014,.1],[.045,.80,.034,.16,.5],[.365,.17,.050,.10,.8],[.52,.90,.026,.22,.3],[.90,.80,.070,.12,.6],[.955,.33,.022,.20,.9],[.215,.90,.018,.26,.2]];
const TALL = [[.80,.60,.155,.04,.1],[.10,.45,.050,.12,.5],[.92,.27,.040,.10,.8],[.30,.13,.028,.16,.3],[.90,.84,.060,.08,.6],[0,0,0,0,0],[0,0,0,0,0]];
const push = SET.map(() => [0, 0]), arr = new Float32Array(N * 4); let mx = -1e4, my = -1e4, s = 0, t0 = performance.now(), last = 0, seen = true, live = false;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
function bubbles(t) {
  const tall = W / H <= 1, k = Math.min(W, H);
  (tall ? TALL : SET).forEach(([x, y, r, rise, seed], i) => {
    const R = r * k, span = 1 + 2.4 * r; let yy = y - rise * s * 1.4; yy = ((yy + 1.2 * r) % span + span) % span - 1.2 * r;
    let X = x * W + Math.sin(t * .11 + seed * 20) * R * .22, Y = yy * H + Math.cos(t * .09 + seed * 31) * R * .20;
    const top = canvas.getBoundingClientRect().top, dx = X - mx, dy = Y - (my - top), d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / (R * 2 + 60));
    push[i][0] += (dx / d * f * 46 - push[i][0]) * .03; push[i][1] += (dy / d * f * 46 - push[i][1]) * .025;
    arr.set([X + push[i][0], Y + push[i][1], R * (1 + .012 * Math.sin(t * .35 + seed * 9)), seed * 3], i * 4);
  });
}
function paint(now) {
  if (!live) return; if (!still.matches && seen && !document.hidden) requestAnimationFrame(paint); else live = false;
  last = now; if (!W || !film.width) return;
  const t = still.matches ? 4 : (now - t0) / 1000;
  if (dirtyFilm) { gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film); dirtyFilm = false; }
  bubbles(t); gl.uniform4fv(u.uB, arr); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uPx, canvas.width / W); gl.uniform1f(u.uT, t); gl.uniform1f(u.uS, s);
  gl.uniform1f(u.uTall, W / H <= 1 ? 1 : 0); gl.uniform1f(u.uInkA, parseFloat(getComputedStyle(title).opacity)); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function kick() { if (!live) { live = true; requestAnimationFrame(paint); } }
new ResizeObserver(size).observe(canvas); logo.addEventListener('load', size);
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) kick(); }).observe(canvas);
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
return { film() { dirtyFilm = true; kick(); }, scroll(v) { s = v; kick(); } };
})();
