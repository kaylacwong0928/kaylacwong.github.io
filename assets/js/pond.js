/* =====================================================================
   The living pond: water, ripples and swimming koi.
   You do not need to edit this file to update your portfolio.

   It draws with WebGL. If WebGL is missing, or a visitor has asked their
   device for reduced motion, this script steps aside and the still
   pond that is already in the page stays, with every link working.
   ===================================================================== */
(function () {
  'use strict';

  var pond = document.querySelector('[data-pond]');
  if (!pond || !window.KOI_TEXTURES) return;

  var BAKE = window.KOI_BAKE || null;           // only used to make the still images
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var isHome = pond.getAttribute('data-pond') === 'home';
  var canvas = pond.querySelector('canvas');
  var started = false, stop = function () {};

  function boot() {
    if (reduce.matches && !BAKE) return;
    try { started = true; stop = start() || stop; }
    catch (e) { started = false; pond.classList.remove('is-live'); }
  }
  function onMotionChange() {
    if (reduce.matches) { stop(); started = false; }
    else if (!started) boot();
  }
  if (reduce.addEventListener) reduce.addEventListener('change', onMotionChange);
  boot();

  /* ------------------------------------------------------------------ */
  function start() {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: !!BAKE });
    if (!gl) { started = false; return; }

    /* ---------- shaders ---------- */
    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
        var s = gl.createShader(d[0]);
        gl.shaderSource(s, d[1]); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link');
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
      return { p: p, u: u };
    }
    var PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
    var QUAD = 'attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }';

    var water = program(QUAD, PREC + [
      'varying vec2 v; uniform vec2 size; uniform float t; uniform vec4 pool; uniform vec4 rip[16];',
      'float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y); }',
      'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
      'float fbm(vec2 p){ return n(p)*.55+n(p*2.1+7.3)*.28+n(p*4.3+1.7)*.17; }',
      'void main(){',
      '  vec2 px=vec2(v.x,1.-v.y)*size;',
      '  vec2 rp=vec2(0.); float ring=0.;',
      '  for(int i=0;i<16;i++){ vec4 r=rip[i]; if(r.w>0.){ vec2 d=px-r.xy; float l=length(d)+.001; float R=r.z*46.; float k=(l-R)/(9.+r.z*4.);',
      '    float w=exp(-k*k)*cos(k*3.2)*r.w; ring+=w*(.65+.35*dot(d/l,vec2(-.6,-.8))); rp+=d/l*w*7.; } }',
      '  vec2 q=(px+rp)/340.;',
      /* deeper, calmer water behind the words; pale shallows at the edges */
      '  vec2 c=(px-pool.xy)/pool.zw; float d=length(c)+(fbm(q*1.1+t*.012)-.5)*.75;',
      '  float s=smoothstep(.35,1.75,d);',
      '  vec3 deep=vec3(.232,.402,.382), mid=vec3(.385,.560,.520), pale=vec3(.605,.715,.650);',
      '  vec3 col=mix(deep,mid,smoothstep(0.,.62,s)); col=mix(col,pale,smoothstep(.5,1.,s)*.9);',
      '  float cl=fbm(q*vec2(1.5,2.1)+vec2(t*.02,-t*.014)); col+= (cl-.5)*vec3(.075,.10,.085);',
      '  col=mix(col,vec3(.62,.74,.61),smoothstep(.55,.85,fbm(q*.8+vec2(9.,3.)-t*.008))*.28*s);',
      /* slow light net on the pond floor */
      '  vec2 w=q*2.3; w+=vec2(fbm(w*.8+t*.05),fbm(w*.8+5.2-t*.045))*1.7;',
      '  float a=1.-abs(2.*n(w+t*.05)-1.); float b=1.-abs(2.*n(w*1.37+3.7-t*.04)-1.);',
      '  float net=pow(a*b,3.4); col+=net*vec3(.185,.19,.16)*(.35+.75*s);',
      /* broken sky reflections on the surface */
      '  vec2 g=(px+rp*2.)*mat2(.86,.5,-.5,.86)/vec2(150.,64.); float gl=n(g+vec2(t*.03,t*.02))*n(g*2.3+vec2(-t*.05,4.));',
      '  col+=smoothstep(.52,.95,gl)*vec3(.40,.41,.37)*(.35+.65*s);',
      '  col+=ring*vec3(.24,.26,.23);',
      '  gl_FragColor=vec4(col,clamp(net*1.4+max(ring,0.)*.4,0.,1.)); }'
    ].join('\n'));

    var blit = program(QUAD, PREC + 'varying vec2 v; uniform sampler2D s; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }' +
      'void main(){ gl_FragColor=vec4(texture2D(s,v).rgb+(h(gl_FragCoord.xy)-.5)/170.,1.); }');

    var koi = program(
      'attribute vec2 p; attribute vec2 uv; varying vec2 v; varying vec2 sc; uniform vec2 size; uniform vec2 off; uniform vec4 rip[16];' +
      'void main(){ v=uv; vec2 q=p; for(int i=0;i<16;i++){ vec4 r=rip[i]; if(r.w>0.){ vec2 d=p-r.xy; float l=length(d)+1.; float k=(l-r.z*46.)/(12.+r.z*4.); q+=d/l*exp(-k*k)*r.w*3.; } }' +
      ' q+=off; sc=q/size; gl_Position=vec4(sc.x*2.-1.,1.-sc.y*2.,0.,1.); }',
      PREC + 'varying vec2 v; varying vec2 sc; uniform sampler2D s; uniform sampler2D w; uniform float shadow; uniform float glow; uniform float lit; uniform vec2 size; uniform vec4 words;' +
      /* koi sink a little deeper when they pass beneath the introduction */
      'void main(){ vec2 e=abs(sc*size-words.xy)-words.zw; float k=mix(.16,1.,smoothstep(0.,34.,length(max(e,0.))));' +
      ' if(shadow>0.){ float a=texture2D(s,v,3.2).a*k; gl_FragColor=vec4(vec3(.07,.20,.19)*a*shadow,a*shadow); return; }' +
      ' vec4 c=texture2D(s,v,-.5); float l=lit*texture2D(w,vec2(sc.x,1.-sc.y)).a;' +
      ' c.rgb=mix(c.rgb,vec3(.42,.62,.58)*c.a,.07*lit); c.rgb+=c.a*(l*vec3(.17,.17,.13)+glow*vec3(.10,.09,.07)); gl_FragColor=c*k; }');

    var halo = program(
      'attribute vec2 p; varying vec2 v; uniform vec2 size; uniform vec3 at; void main(){ v=p; vec2 q=(at.xy+p*at.z)/size; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }',
      PREC + 'varying vec2 v; uniform vec4 tint; void main(){ float a=1.-smoothstep(0.,1.,length(v)); a=a*a*tint.a; gl_FragColor=vec4(tint.rgb*a,a); }');

    var quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    var wTex = gl.createTexture(), wFbo = gl.createFramebuffer(), wW = 0, wH = 0;

    /* ---------- koi anatomy ---------- */
    var BODY = 0.64;                 // body share of total length, the rest is tail
    var J = 30;                      // joints along the spine
    var U0 = -0.05, HALF = 0.16;     // must match the painted artwork
    var BN = 34, BM = 6;             // body mesh
    var FS = 9, FT = 12;             // fin mesh

    /* angles are measured from "straight back", opening away from the body */
    var FINS_UNDER = [
      { u: 0.60, u1: 0.70, off: 0.62, a0: 0.10, a1: 0.95, len: 0.20, curl: 0.45, tex: 0, ph: 1.7 },
      { u: 0.215, u1: 0.315, off: 0.70, a0: 0.22, a1: 1.42, len: 0.37, curl: 0.62, tex: 0, ph: 0 },
      { u: 0.235, u1: 0.30, off: 0.72, a0: 0.62, a1: 1.62, len: 0.25, curl: 0.50, tex: 1, ph: 0.6 }
    ];
    var TAIL = [
      { a0: -0.74, a1: 0.16, len: 0.60, ph: 0 },
      { a0: -0.16, a1: 0.74, len: 0.56, ph: 0.9 },
      { a0: -0.36, a1: 0.36, len: 0.42, ph: 1.8 }
    ];
    var DORSAL = { u: 0.33, u1: 0.72, off: 0.02, a0: 0.10, a1: 0.34, len: 0.17, curl: 0.1, tex: 0, ph: 2.2 };

    var idx = [], vcount = 0;
    function grid(a, b) {
      for (var i = 0; i < a - 1; i++) for (var j = 0; j < b - 1; j++) {
        var k = vcount + i * b + j; idx.push(k, k + b, k + 1, k + 1, k + b, k + b + 1);
      }
      vcount += a * b;
    }
    var f;
    for (f = 0; f < FINS_UNDER.length * 2; f++) grid(FS, FT);
    for (f = 0; f < TAIL.length; f++) grid(FS, FT);
    grid(BN, BM); grid(FS, FT);
    var ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    function widthAt(u) {
      var P = [[0, 0], [.03, .048], [.12, .084], [.32, .112], [.45, .108], [.6, .087], [.75, .06], [.88, .036], [1, .030]];
      for (var i = 1; i < P.length; i++) if (u <= P[i][0]) { var k = (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; }
      return .03;
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

    /* ---------- fish ---------- */
    var fish = [].map.call(pond.querySelectorAll('[data-koi]'), function (el, i) {
      return {
        el: el, id: el.getAttribute('data-koi'), big: el.hasAttribute('data-big'),
        hit: el.querySelector('.koi-hit'), label: el.querySelector('.koi-label'),
        x: 0, y: 0, th: 0, om: 0, L: 200, sp: 1, ph: i * 1.9, glow: 0, hot: false, placed: false,
        jx: new Float32Array(J), jy: new Float32Array(J), nx: new Float32Array(J), ny: new Float32Array(J), sx: new Float32Array(J), sy: new Float32Array(J),
        verts: new Float32Array(vcount * 4), vbo: gl.createBuffer(), tex: null, tx: 0, ty: 0, tT: 0, lx: 0, ly: 0
      };
    });
    var tether = pond.querySelector('.tethers');
    var NS = 'http://www.w3.org/2000/svg';
    if (tether) { tether.textContent = ''; fish.forEach(function (k) { k.line = document.createElementNS(NS, 'path'); tether.appendChild(k.line); }); }

    /* ---------- textures ---------- */
    var need = fish.length, ready = false, dead = false;
    fish.forEach(function (k) {
      var im = new Image();
      im.onload = function () {
        if (dead) return;
        k.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, k.tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var an = gl.getExtension('EXT_texture_filter_anisotropic');
        if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        if (--need === 0) { ready = true; pond.classList.add('is-live'); layout(); }
      };
      im.src = window.KOI_TEXTURES[k.id];
    });

    /* ---------- layout: every koi gets its own stretch of water ---------- */
    var W = 0, H = 0, dpr = 1, pool = [0, 0, 1, 1], words = [-9999, -9999, 1, 1];
    function zones() {
      var z = {};
      if (!isHome) {
        var narrow = W < 760, sr = pond.getBoundingClientRect(), a = pond.querySelector('.shore-text h1').getBoundingClientRect(), b = pond.querySelector('.shore-text p').getBoundingClientRect();
        var right = Math.max(a.right, b.right), left = a.left;
        words = [(left + right) / 2 - sr.left, (a.top + b.bottom) / 2 - sr.top, (right - left) / 2, (b.bottom - a.top) / 2];
        fish.forEach(function (k) { z[k.id] = narrow ? { x: W * .30, y: H - 190, w: W * .68, h: 180 } : { x: W * .54, y: 84, w: W * .44, h: H - 110 }; });
        pool = [W * .28, H * .55, W * .42, H * .62];
        return z;
      }
      var pr = pond.getBoundingClientRect(), t = pond.querySelector('.intro').getBoundingClientRect();
      var tx = t.left - pr.left, ty = t.top - pr.top, tb = ty + t.height, top = isHome ? pond.querySelector('.bar').getBoundingClientRect().bottom - pr.top + 8 : 0;
      pool = [tx + t.width / 2, ty + t.height / 2, Math.max(t.width * .62, 200), Math.max(t.height * .85, 150)];
      words = [tx + t.width / 2, ty + t.height / 2, t.width / 2, t.height / 2 - 4];
      var g = 14, wide = getComputedStyle(pond).getPropertyValue('--wide').trim() === '1';
      if (wide) {
        var cw = tx - g * 2, mid = top + (H - top) * .5, rx = tx + t.width + g;
        z.gaming = { x: g, y: top, w: cw, h: mid - top - 6 };
        z.kissa = { x: rx, y: top, w: cw, h: mid - top - 6 };
        z.ugc = { x: g, y: mid + 6, w: cw, h: H - mid - 16 };
        z.resume = { x: rx, y: mid + 6, w: cw, h: H - mid - 16 };
        z.about = { under: true, x: tx, y: tb + 6, w: t.width, h: H - tb - 16 };
      } else {
        var hw = W / 2, r = (H - tb - 14) / 2;
        z.gaming = { x: 6, y: top, w: W - 12, h: ty - top - 20 };
        z.kissa = { under: true, x: 4, y: tb + 4, w: hw - 6, h: r - 4 };
        z.ugc = { under: true, x: hw + 2, y: tb + 4, w: hw - 6, h: r - 4 };
        z.about = { x: 4, y: tb + r + 6, w: hw - 6, h: r };
        z.resume = { x: hw + 2, y: tb + r + 6, w: hw - 6, h: r };
      }
      return z;
    }
    function layout() {
      W = BAKE ? BAKE.w : pond.clientWidth; H = BAKE ? BAKE.h : pond.clientHeight;
      dpr = BAKE ? BAKE.dpr : Math.min(window.devicePixelRatio || 1, W * H > 1500000 ? 1.5 : 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var q = BAKE ? 1 : W < 700 ? .75 : .5;
      wW = Math.max(2, Math.round(W * q)); wH = Math.max(2, Math.round(H * q));
      gl.bindTexture(gl.TEXTURE_2D, wTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wW, wH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, wFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      var z = BAKE ? {} : zones(); if (BAKE) pool = [W / 2, H / 2, W * .27, H * .30];
      fish.forEach(function (k) {
        k.z = BAKE ? { x: 0, y: 0, w: W, h: H } : z[k.id];
        k.lw = k.label ? k.label.offsetWidth : 0; k.lh = k.label ? k.label.offsetHeight : 0;
        var room = k.z.h - k.lh;
        k.L = BAKE ? BAKE.L : clamp(Math.min(k.z.w * .80, room * 1.06) * (k.big ? 1.12 : 1), 96, isHome ? (k.big ? 400 : 340) : 460);
        if (!isHome && !BAKE) k.L = Math.min(k.z.w * .8, k.z.h * 1.25, 430);
        var lip = !isHome ? 0 : k.z.under ? k.L * .15 : Math.min(k.L * .08, 22);
        k.water = { x: k.z.x, y: k.z.y + lip, w: k.z.w, h: room - 4 - lip };   // where the fish itself swims
        if (!k.placed || k.px !== W || k.py !== H) place(k);
        k.px = W; k.py = H;
      });
    }
    function place(k) {
      var i, w = k.water, right = (k.id === 'gaming' || k.id === 'ugc' || k.id === 'about');
      k.th = right ? .12 : Math.PI - .15; if (!isHome) k.th = Math.PI + .1;
      k.x = w.x + w.w / 2 + Math.cos(k.th) * k.L * .42; k.y = w.y + w.h / 2 + Math.sin(k.th) * k.L * .4;
      if (BAKE) { k.th = BAKE.th; k.x = BAKE.x; k.y = BAKE.y; }
      var bx = k.x, by = k.y, a = k.th, st = k.L / (J - 1);
      for (i = 0; i < J; i++) { k.jx[i] = bx; k.jy[i] = by; bx -= Math.cos(a) * st; by -= Math.sin(a) * st; a += BAKE ? BAKE.bend[i / J < .5 ? 0 : 1] / J : .5 / J; }
      k.placed = true; k.fresh = true; aim(k);
    }
    function aim(k) {
      var w = k.water, mx = Math.min(k.L * .20, w.w * .3), my = Math.min(k.L * .20, w.h * .3), i, x, y;
      for (i = 0; i < 8; i++) {
        x = rnd(w.x + mx, w.x + w.w - mx); y = rnd(w.y + my, w.y + w.h - my);
        if (Math.hypot(x - k.x, y - k.y) > k.L * .5) break;
      }
      k.tx = x; k.ty = y; k.tT = rnd(6, 13);
    }

    /* ---------- ripples ---------- */
    var rip = new Float32Array(64), ripN = 0, nextRip = 1.2;
    function ripple(x, y, s) { var i = (ripN++ % 16) * 4; rip[i] = x; rip[i + 1] = y; rip[i + 2] = .08; rip[i + 3] = s; }

    /* ---------- swimming ---------- */
    function swim(k, dt, t) {
      var i, w = k.water;
      k.tT -= dt;
      var dx = k.tx - k.x, dy = k.ty - k.y;
      if (k.tT < 0 || Math.hypot(dx, dy) < k.L * .22) { aim(k); dx = k.tx - k.x; dy = k.ty - k.y; }
      var want = Math.atan2(dy, dx) + Math.sin(t * .37 + k.ph * 3) * .35;
      /* lean back toward open water near the edge of this koi's zone */
      var m = k.L * .16, ex = k.x < w.x + m ? 1 : k.x > w.x + w.w - m ? -1 : 0, ey = k.y < w.y + m ? 1 : k.y > w.y + w.h - m ? -1 : 0;
      if (ex || ey) want = Math.atan2(ey || dy / k.L * .5, ex || dx / k.L * .5);
      var maxTurn = (ex || ey) ? .62 : .40, om = clamp(wrap(want - k.th) * .8, -maxTurn, maxTurn);
      k.om += (om - k.om) * (1 - Math.exp(-dt * 1.6));
      k.th = wrap(k.th + k.om * dt);
      var drift = .5 + .5 * Math.sin(t * .23 + k.ph), sp = k.hot ? .16 : .62 + .5 * drift;
      k.sp += (sp - k.sp) * (1 - Math.exp(-dt * 1.4));
      var v = k.L * .125 * k.sp;
      k.x = clamp(k.x + Math.cos(k.th) * v * dt, w.x + 6, w.x + w.w - 6);
      k.y = clamp(k.y + Math.sin(k.th) * v * dt, w.y + 6, w.y + w.h - 6);
      k.ph += dt * (.55 + 1.5 * k.sp);
      /* each joint follows the one ahead of it */
      k.jx[0] = k.x; k.jy[0] = k.y;
      var st = k.L / (J - 1), hx = Math.cos(k.th), hy = Math.sin(k.th);
      for (i = 1; i < J; i++) {
        var ax = k.jx[i] - k.jx[i - 1], ay = k.jy[i] - k.jy[i - 1];
        if (i < 6) { var s = .10 * (6 - i) / 5; ax -= hx * st * s; ay -= hy * st * s; }   // keep the head firm
        var l = Math.hypot(ax, ay) || 1; k.jx[i] = k.jx[i - 1] + ax / l * st; k.jy[i] = k.jy[i - 1] + ay / l * st;
      }
      k.glow += ((k.hot ? 1 : 0) - k.glow) * (1 - Math.exp(-dt * 5));
    }

    function spine(k) {
      var i, a, b, dx, dy, l, p;
      for (i = 0; i < J; i++) {
        a = Math.max(0, i - 1); b = Math.min(J - 1, i + 1);
        dx = k.jx[a] - k.jx[b]; dy = k.jy[a] - k.jy[b]; l = Math.hypot(dx, dy) || 1;
        k.nx[i] = -dy / l; k.ny[i] = dx / l;
      }
      for (i = 0; i < J; i++) {
        p = i / (J - 1);
        var amp = k.L * (.006 + .060 * p * p) * (.55 + .45 * k.sp), o = Math.sin(k.ph * 1.55 - p * 5.2) * amp;
        k.sx[i] = k.jx[i] + k.nx[i] * o; k.sy[i] = k.jy[i] + k.ny[i] * o;
      }
      for (i = 0; i < J; i++) {
        a = Math.max(0, i - 1); b = Math.min(J - 1, i + 1);
        dx = k.sx[a] - k.sx[b]; dy = k.sy[a] - k.sy[b]; l = Math.hypot(dx, dy) || 1;
        k.nx[i] = -dy / l; k.ny[i] = dx / l;
      }
    }
    var P = { x: 0, y: 0, nx: 0, ny: 0 };
    function at(k, s) {                       // s: 0 nose .. 1 tail tip, may run a little past
      var q = clamp(s, 0, 1) * (J - 1), i = Math.min(J - 2, q | 0), r = q - i;
      P.nx = k.nx[i] + (k.nx[i + 1] - k.nx[i]) * r; P.ny = k.ny[i] + (k.ny[i + 1] - k.ny[i]) * r;
      P.x = k.sx[i] + (k.sx[i + 1] - k.sx[i]) * r; P.y = k.sy[i] + (k.sy[i + 1] - k.sy[i]) * r;
      if (s < 0 || s > 1) { var e = (s < 0 ? s : s - 1) * k.L; P.x += -P.ny * e; P.y += P.nx * e; }
    }

    function build(k, t) {
      spine(k);
      var V = k.verts, o = 0, B = k.L * BODY, i, j, n;
      function put(x, y, u, v) { V[o++] = x; V[o++] = y; V[o++] = u; V[o++] = v; }
      function fin(F, side) {
        for (var a = 0; a < FS; a++) for (var b = 0; b < FT; b++) {
          var s = a / (FS - 1), q = b / (FT - 1), u = F.u1 + (F.u - F.u1) * q;
          at(k, u * BODY);
          var bx = P.x, by = P.y, w = widthAt(u) * B * F.off * side, nx = P.nx, ny = P.ny, kx = -ny, ky = nx;   // k = backwards
          var open = 1 + .13 * Math.sin(k.ph * .8 + F.ph + side * .5) - .16 * clamp(k.om * side * 2, -1, 1);
          var len = F.len * B * (.72 + .28 * Math.sin(Math.PI * (.18 + .75 * q))) * 1.5;
          var ang = (F.a0 + (F.a1 - F.a0) * q) * open, x = bx + nx * w, y = by + ny * w, st = len / (FS - 1);
          for (var c = 0; c < a; c++) {
            var cs = c / (FS - 1), g = ang - F.curl * cs * cs + .20 * cs * Math.sin(k.ph * 1.15 - cs * 3 + F.ph + q * 1.6);
            x += (kx * Math.cos(g) + nx * side * Math.sin(g)) * st; y += (ky * Math.cos(g) + ny * side * Math.sin(g)) * st;
          }
          put(x, y, (F.tex * .5) + .004 + s * .492, .504 + q * .492);
        }
      }
      for (n = 0; n < FINS_UNDER.length; n++) { fin(FINS_UNDER[n], 1); fin(FINS_UNDER[n], -1); }
      for (n = 0; n < TAIL.length; n++) {
        var T = TAIL[n];
        for (i = 0; i < FS; i++) for (j = 0; j < FT; j++) {
          var s = i / (FS - 1), q = j / (FT - 1), g = T.a0 + (T.a1 - T.a0) * q;
          var ln = T.len * (.86 + .14 * Math.sin(q * Math.PI)) * (1 + .35 * Math.abs(g));
          at(k, BODY * .955 + s * ln * Math.cos(g * (1 - .25 * s)));
          var lat = (.018 * (q - .5) * 2 * BODY + Math.sin(g * (1.12 - .30 * s)) * s * ln * .86) * k.L;
          lat += Math.sin(k.ph * 1.5 - s * 4 + T.ph + q * 2.2) * s * s * .030 * k.L;
          put(P.x + P.nx * lat, P.y + P.ny * lat, .504 + s * .492, .504 + (n === 1 ? 1 - q : q) * .492);
        }
      }
      for (i = 0; i < BN; i++) {
        var u = U0 + (1 - U0) * i / (BN - 1);
        at(k, u * BODY);
        for (j = 0; j < BM; j++) { var c = j / (BM - 1), y = (c * 2 - 1) * HALF * B; put(P.x + P.nx * y, P.y + P.ny * y, i / (BN - 1), .002 + c * .371); }
      }
      fin(DORSAL, k.om > 0 ? 1 : 1);
    }

    /* ---------- labels and tap areas follow their koi ---------- */
    function follow(k, dt) {
      if (!k.label) return;
      var i, x0 = 1e9, x1 = -1e9, y1 = -1e9, z = k.z, n = Math.round(J * .8);
      for (i = 0; i < n; i++) { x0 = Math.min(x0, k.sx[i]); x1 = Math.max(x1, k.sx[i]); y1 = Math.max(y1, k.sy[i]); }
      var hw = k.lw / 2, hh = k.lh / 2, cx = (x0 + x1) / 2;
      var gx = clamp(cx, z.x + hw, z.x + z.w - hw), gy = clamp(y1 + k.L * .15 + hh, z.y + hh, z.y + z.h - hh);
      if (k.fresh) { k.lx = gx; k.ly = gy; k.fresh = false; }
      var e = 1 - Math.exp(-dt * 1.8); k.lx += (gx - k.lx) * e; k.ly += (gy - k.ly) * e;
      k.lx = clamp(k.lx, z.x + hw, z.x + z.w - hw); k.ly = clamp(k.ly, z.y + hh, z.y + z.h - hh);
      k.label.style.transform = 'translate(' + (k.lx - hw).toFixed(2) + 'px,' + (k.ly - hh).toFixed(2) + 'px)';
      var m = Math.round(J * .36), a = Math.atan2(k.sy[2] - k.sy[J * .7 | 0], k.sx[2] - k.sx[J * .7 | 0]);
      var w = Math.max(k.L * .74, 60), h = Math.max(k.L * .30, 44);
      k.hit.style.width = w.toFixed(0) + 'px'; k.hit.style.height = h.toFixed(0) + 'px';
      k.hit.style.transform = 'translate(' + (k.sx[m] - w / 2).toFixed(1) + 'px,' + (k.sy[m] - h / 2).toFixed(1) + 'px) rotate(' + a.toFixed(3) + 'rad)';
      if (k.line) {
        var px = k.sx[m], py = k.sy[m], ly = k.ly - hh + 2;
        k.line.setAttribute('d', ly - py > 8 ? 'M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'Q' + px.toFixed(1) + ' ' + ((py + ly) / 2 + 6).toFixed(1) + ' ' + k.lx.toFixed(1) + ' ' + ly.toFixed(1) : '');
      }
    }

    /* ---------- draw ---------- */
    function bindQuad(p) {
      gl.useProgram(p.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.disableVertexAttribArray(1); var l = gl.getAttribLocation(p.p, 'p');
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    }
    function render(t) {
      if (!BAKE || BAKE.water) {
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, wFbo); gl.viewport(0, 0, wW, wH);
        bindQuad(water);
        gl.uniform2f(water.u.size, W, H); gl.uniform1f(water.u.t, t % 4000); gl.uniform4fv(water.u.pool, pool); gl.uniform4fv(water.u.rip, rip);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        bindQuad(blit); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, wTex); gl.uniform1i(blit.u.s, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      if (BAKE && BAKE.water) return;

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      fish.forEach(function (k) {
        if (k.glow < .01) return;
        bindQuad(halo); gl.uniform2f(halo.u.size, W, H); gl.uniform3f(halo.u.at, k.sx[10], k.sy[10], k.L * .72); gl.uniform4f(halo.u.tint, 1, .97, .90, .34 * k.glow);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.useProgram(koi.p);
      gl.uniform2f(koi.u.size, W, H); gl.uniform4fv(koi.u.words, words); gl.uniform4fv(koi.u.rip, rip); gl.uniform1i(koi.u.s, 0); gl.uniform1i(koi.u.w, 1); gl.uniform1f(koi.u.lit, BAKE ? 0 : 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wTex); gl.activeTexture(gl.TEXTURE0);
      var lp = gl.getAttribLocation(koi.p, 'p'), lu = gl.getAttribLocation(koi.p, 'uv');
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      for (var pass = 0; pass < 2; pass++) fish.forEach(function (k) {
        gl.bindBuffer(gl.ARRAY_BUFFER, k.vbo);
        if (!pass) gl.bufferData(gl.ARRAY_BUFFER, k.verts, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(lu);
        gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 16, 8);
        gl.bindTexture(gl.TEXTURE_2D, k.tex);
        gl.uniform1f(koi.u.shadow, pass ? 0 : .30); gl.uniform1f(koi.u.glow, k.glow);
        gl.uniform2f(koi.u.off, pass ? 0 : k.L * .035, pass ? 0 : k.L * .075);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      });
    }

    /* ---------- time ---------- */
    var T = rnd(20, 200), last = 0, raf = 0, seen = true;
    function step(dt) {
      T += dt; var i;
      for (i = 0; i < 64; i += 4) if (rip[i + 3] > 0) { rip[i + 2] += dt * .85; rip[i + 3] -= dt * .30 * (rip[i + 3] + .22); if (rip[i + 3] < .01) rip[i + 3] = 0; }
      if ((nextRip -= dt) < 0) { nextRip = rnd(3.5, 7); ripple(rnd(.05, .95) * W, rnd(.12, .95) * H, rnd(.35, .6)); }
      fish.forEach(function (k) { swim(k, dt, T); build(k, T); follow(k, dt); });
    }
    function frame(now) {
      raf = 0; if (dead) return;
      if (ready) { var dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now; step(dt); render(T); }
      wake();
    }
    function wake() { if (!raf && !dead && seen && !document.hidden) raf = requestAnimationFrame(frame); }
    if (BAKE) { BAKE.draw = function () { layout(); fish.forEach(function (k) { k.ph = BAKE.ph; place(k); build(k, 0); }); render(BAKE.t || 40); }; BAKE.isReady = function () { return ready; }; return; }

    var ro = null, rt = 0;
    function resized() { clearTimeout(rt); rt = setTimeout(function () { if (ready && !dead && (pond.clientWidth !== W || pond.clientHeight !== H)) { layout(); last = 0; } }, 80); }
    window.addEventListener('resize', resized);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ready && !dead) layout(); });
    document.addEventListener('visibilitychange', function () { last = 0; wake(); });
    if ('IntersectionObserver' in window) { ro = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; last = 0; wake(); }); ro.observe(pond); }
    canvas.addEventListener('webglcontextlost', function () { shut(); });

    fish.forEach(function (k) {
      if (!k.label) return;
      function on() { if (!k.hot) { k.hot = true; ripple(k.sx[8], k.sy[8], .75); } }
      function off() { k.hot = false; }
      k.el.addEventListener('pointerenter', on); k.el.addEventListener('pointerleave', off);
      k.el.addEventListener('focus', on); k.el.addEventListener('blur', off);
    });
    pond.addEventListener('pointerdown', function (e) { var r = pond.getBoundingClientRect(); ripple(e.clientX - r.left, e.clientY - r.top, .9); });

    /* the cursor leaves a trail of small ripples as it crosses the water */
    var mx = -999, my = -999, mt = 0;
    pond.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || (e.target.closest && e.target.closest('.bar'))) return;
      var r = pond.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(x - mx, y - my);
      if (e.timeStamp - mt < 105 || d < 20) return;
      ripple(x, y, clamp(.55 + d / 260, .62, .95)); mx = x; my = y; mt = e.timeStamp;
    }, { passive: true });

    function shut() {
      dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', resized); if (ro) ro.disconnect();
      pond.classList.remove('is-live');
      fish.forEach(function (k) { if (k.label) { k.label.style.transform = ''; k.hit.style.cssText = ''; } });
      if (tether) tether.textContent = '';
      var c = canvas.cloneNode(false); canvas.parentNode.replaceChild(c, canvas); canvas = c;   // a fresh canvas, in case motion is switched back on
    }
    window.__pond = { step: step, fish: fish, render: function () { render(T); }, size: function () { return [W, H]; } };
    wake();
    return shut;
  }
})();
