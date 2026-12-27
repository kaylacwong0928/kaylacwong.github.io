// Soap bubbles over the inner pages: the same film colours and window light as the ones on the home film, on a clear layer.
{
const canvas = document.getElementById('bub'), still = matchMedia('(prefers-reduced-motion: reduce)');
const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
if (gl) {
const N = 5, frag = `precision highp float;uniform vec2 uRes;uniform float uT,uPx;uniform vec4 uB[${N}];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 soap(float x){x=fract(x)*4.;vec3 a=vec3(1.,.56,.74),b=vec3(.70,.60,1.),c=vec3(.42,.74,1.),d=vec3(.52,.95,.76);return x<1.?mix(a,b,smoothstep(0.,1.,x)):x<2.?mix(b,c,smoothstep(1.,2.,x)):x<3.?mix(c,d,smoothstep(2.,3.,x)):mix(d,a,smoothstep(3.,4.,x));}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y*uPx-gl_FragCoord.y)/uPx;vec4 o=vec4(0.);
for(int i=0;i<${N};i++){vec4 b=uB[i];if(b.z<1.)continue;vec2 d=(p-b.xy)/b.z;float r=length(d);if(r>1.02)continue;
float in1=1.-smoothstep(.985,1.,r),a=atan(d.y,d.x),sw=n(d*2.1+b.w*9.+uT*.035)*1.3+n(d*4.3-uT*.02)*.35;
vec3 film=mix(soap(r*r*1.55+a*.159+b.w+uT*.012+sw),soap(r*7.+a*.318+b.w*2.+sw*.5),smoothstep(.80,.97,r)*.75);
float al=.12+.58*pow(r,3.)+smoothstep(.93,.985,r)*.22;vec2 u=d/max(r,.01);
float ca=a+2.24,wr=smoothstep(.60,.655,r)*(1.-smoothstep(.84,.885,r)),wn=wr*(1.-smoothstep(.30,.42,abs(ca)))*(.35+.65*smoothstep(.012,.045,abs(ca+.03)));
float ec=smoothstep(.70,.75,r)*(1.-smoothstep(.83,.87,r))*(1.-smoothstep(.16,.30,abs(a-.92)));vec2 sp=d-vec2(-.30,-.62);
float ring=smoothstep(.945,.972,r)*(1.-smoothstep(.985,1.,r))*(.45+.55*smoothstep(-.2,1.,dot(u,vec2(-.6,-.8)))),bk=smoothstep(.76,.93,r)*(1.-smoothstep(.93,.97,r))*smoothstep(.2,1.,dot(u,vec2(.6,.8)));
float g=min(1.,wn*.92+ec*.55+exp(-dot(sp,sp)*420.)+ring*.85+bk*.55);film*=1.-smoothstep(.93,.985,r)*.16;
vec4 q=vec4(mix(film,vec3(1.),g),1.)*max(al,g)*in1;o=q+o*(1.-q.a);}gl_FragColor=o;}`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
const u = k => gl.getUniformLocation(pr, k), uR = u('uRes'), uT = u('uT'), uP = u('uPx'), uB = u('uB');
// x, y, radius (share of the short side), drift with scroll, seed. Kept to the margins, clear of the text.
const SETS = {
  home: [[.955,.18,.085,.10,.1],[.03,.72,.060,.16,.7],[.90,1.28,.050,.14,.4],[.965,2.12,.090,.08,.9],[.45,2.62,.040,.20,.3]],   // placed below the film, in screens from its end
  ritual: [[.93,.30,.085,.10,.1],[.60,.13,.035,.16,.5],[.985,.74,.045,.22,.8],[.015,.90,.055,.13,.3]],
  'our-story': [[.40,.44,.060,.12,.4],[.02,.30,.040,.18,.7],[.985,.86,.075,.09,.2],[.33,.93,.028,.24,.9]],
  menu: [[.955,.50,.080,.08,.6],[.505,.30,.042,.15,.2],[.01,.72,.060,.12,.9],[.49,.88,.026,.22,.4]],
  order: [[.60,.16,.075,.07,.3],[.985,.60,.050,.14,.8],[.008,.55,.045,.18,.5]],
  receipt: [[.93,.24,.095,.06,.2],[.05,.34,.055,.12,.6],[.90,.82,.045,.18,.9],[.10,.90,.070,.10,.4]],
}, arr = new Float32Array(N * 4);
const film = document.getElementById('film');
let set = null, live = false, W = 0, H = 0, last = 0;
function size() { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = W * d; canvas.height = H * d; gl.viewport(0, 0, canvas.width, canvas.height); kick(); }
function paint(t) {
  if (!set || document.hidden) { live = false; return; }
  if (still.matches) live = false; else requestAnimationFrame(paint);
  if (t - last < 30) return; last = t; t /= 1000; arr.fill(0); const k = Math.min(W, H * .95);
  set.forEach(([x, y, r, rise, s], i) => { const slim = W < 700, R = r * k * (slim ? .72 : 1), span = 1 + 3 * r; if (slim) x = x < .5 ? -.01 : 1.01; /* on phones they peek in from the edges */ let yy = y - rise * scrollY / H; if (Pages.page === 'home') yy = y + (film.offsetHeight - scrollY) / H * (1 + rise); else yy = ((yy + 1.5 * r) % span + span) % span - 1.5 * r; arr.set([x * W + Math.sin(t * .11 + s * 20) * R * .25, yy * H + Math.cos(t * .09 + s * 31) * R * .22, R, s * 3], i * 4); });
  gl.uniform4fv(uB, arr); gl.uniform2f(uR, W, H); gl.uniform1f(uT, still.matches ? 4 : t); gl.uniform1f(uP, canvas.width / W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function kick() { if (!live && set) { live = true; last = 0; requestAnimationFrame(paint); } }
addEventListener('resize', size); document.addEventListener('visibilitychange', kick); if (still.matches) addEventListener('scroll', kick, { passive: true });
Pages.on(p => { set = SETS[p] || null; canvas.style.visibility = set ? '' : 'hidden'; kick(); }); size();
}
}
