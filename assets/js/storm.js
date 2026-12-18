/* The storm. Two kinds:
   1. <section class="storm" data-horizon="..."> : a painted scene with live lightning, rain and firelight on top.
      The lightning lights the scene by fading in a second, brightly lit version of the same picture.
   2. <div class="scene" data-storm="0.8"> : a fully live sky whose weather can change (A Song for the Moment).
   Visitors can switch all of it off in the footer, and it is off for anyone who asks their device for less motion. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)"), scenes = [];
  function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function isStill() { var s = stored("tlw-effects"); return s === "still" || (s !== "moving" && reduce.matches); }
  function canvas(cls, before) { var c = document.createElement("canvas"); c.className = cls; c.setAttribute("aria-hidden", "true"); before.el.insertBefore(c, before.ref || null); return c; }

  function makeBolt(x0, y0, x1, y1, rand) {
    var out = [];
    function seg(ax, ay, bx, by, dev, width, depth) {
      var pts = [[ax, ay], [bx, by]];
      while (dev > 2) {
        var nx = [pts[0]];
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i], o = (rand() - .5) * dev, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
          var m = [(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o];
          nx.push(m, b);
          if (depth < 3 && dev > 9 && rand() < (depth ? .13 : .24)) {
            var len = (.22 + rand() * .4) * Math.hypot(bx - ax, by - ay) * (1 - i / pts.length * .5);
            var ang = Math.atan2(by - ay, bx - ax) + (rand() < .5 ? -1 : 1) * (.35 + rand() * .55);
            seg(m[0], m[1], m[0] + Math.cos(ang) * len, m[1] + Math.sin(ang) * len, len * .2, width * .42, depth + 1);
          }
        }
        pts = nx; dev *= .52;
      }
      out.push({ p: pts, w: width });
    }
    seg(x0, y0, x1, y1, Math.hypot(x1 - x0, y1 - y0) * .26, 1, 0);
    return out;
  }

  function strokeBolt(c, bolt, a, base) {
    c.lineJoin = c.lineCap = "round"; c.globalCompositeOperation = "lighter";
    [[15, "rgba(28,84,255," + .09 * a + ")"], [6, "rgba(64,136,255," + .24 * a + ")"], [1.5, "rgba(232,243,255," + a + ")"]].forEach(function (L) {
      c.strokeStyle = L[1];
      bolt.forEach(function (g) { c.lineWidth = Math.max(.5, L[0] * g.w * base); c.beginPath(); c.moveTo(g.p[0][0], g.p[0][1]); for (var j = 1; j < g.p.length; j++) c.lineTo(g.p[j][0], g.p[j][1]); c.stroke(); });
    });
    c.globalCompositeOperation = "source-over";
  }
  function rain(c, drops, n, W, H, dt, alpha, len) {
    c.strokeStyle = "rgba(170,200,255," + alpha + ")"; c.lineWidth = 1; c.beginPath();
    for (var i = 0; i < n; i++) {
      var p = drops[i], y = p[1] * (H + 80) - 40, x = p[0] * (W + 120) - 60;
      c.moveTo(x, y); c.lineTo(x - len * .16 * p[2], y + len * p[2]);
      p[1] += dt * 1.5 * p[2]; p[0] -= dt * .03; if (p[1] > 1) { p[1] = 0; p[0] = Math.random() * 1.1; }
    }
    c.stroke();
  }
  function makeDrops(n) { var d = []; for (var i = 0; i < n; i++) d.push([Math.random(), Math.random(), .5 + Math.random() * .5]); return d; }
  function watch(self, host) {
    new ResizeObserver(function () { self.size(); if (isStill()) self.still(); }).observe(self.el);
    new IntersectionObserver(function (e) { self.seen = e[0].isIntersecting; if (self.seen) wake(); }).observe(self.el);
    host.addEventListener("pointerdown", function (e) {
      if (isStill() || e.target.closest("a,button,input,summary")) return;
      var b = self.el.getBoundingClientRect(); self.strike((e.clientX - b.left) / b.width);
    });
  }
  var seeded = function (k) { return function () { k = (k * 16807) % 2147483647; return k / 2147483647; }; };

  /* ---------- 1. painted storm ---------- */
  function Painted(el) {
    this.el = el; this.back = canvas("storm-back", { el: el, ref: el.querySelector("h1") }); this.front = canvas("storm-front", { el: el, ref: el.querySelector(".storm-foot") });
    this.b = this.back.getContext("2d"); this.f2 = this.front.getContext("2d");
    this.drops = makeDrops(130); this.t = Math.random() * 50; this.f = 0; this.life = 0; this.next = 1; this.last = -9;
    this.size(); watch(this, el);
  }
  Painted.prototype.size = function () {
    var b = this.el.getBoundingClientRect(), img = this.el.querySelector(".storm-base"), tall = matchMedia("(max-aspect-ratio: 6/5)").matches;
    this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.dpr = Math.min(1.5, devicePixelRatio || 1);
    [this.back, this.front].forEach(function (c) { c.width = this.w * this.dpr | 0; c.height = this.h * this.dpr | 0; }, this);
    this.m = JSON.parse(this.el.dataset[tall ? "tall" : "wide"]);       /* where things are inside the picture */
    var iw = this.m.size[0], ih = this.m.size[1], k = Math.max(this.w / iw, this.h / ih), pos = getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    this.map = function (x, y) { return [(this.w - iw * k) * pos[0] / 100 + x * iw * k, (this.h - ih * k) * pos[1] / 100 + y * ih * k]; };
    this.k = iw * k;
  };
  Painted.prototype.strike = function (x, rnd) {
    if (this.t - this.last < .9) return;                              /* never faster than about one flash a second */
    this.last = this.t; rnd = rnd || Math.random;
    var r = this.m.sky, gx = x === undefined ? this.map(r[0] + rnd() * (r[1] - r[0]), 0)[0] : x * this.w, gy = this.map(0, this.m.horizon)[1];
    this.gy = gy; this.f = 1; this.life = 1; this.bolt = makeBolt(gx + (rnd() - .5) * this.w * .2, -20, gx, gy, rnd);
  };
  Painted.prototype.paint = function (dt) {
    var c = this.b, W = this.w, H = this.h, d = this.dpr, i, t = this.t;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
    (this.m.fires || []).forEach(function (p, n) {                     /* firelight breathes */
      var q = this.map(p[0], p[1]), R = p[2] * this.k * 3.2, a = .13 + .09 * Math.sin(t * 5.1 + n * 2.3) * Math.sin(t * 2.7 + n) + .05 * Math.sin(t * 11 + n * 5);
      var g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], R); g.addColorStop(0, "rgba(70,140,255," + a + ")"); g.addColorStop(1, "rgba(20,60,255,0)"); c.fillStyle = g; c.fillRect(q[0] - R, q[1] - R, R * 2, R * 2);
    }, this);
    if (this.bolt && this.life > .02) {
      var base = Math.max(1.5, Math.min(W, H) / 340); strokeBolt(c, this.bolt, this.life, base);
      c.save(); c.translate(0, this.gy * 1.5); c.scale(1, -.5); c.globalAlpha = .3; strokeBolt(c, this.bolt, this.life * .6, base * 1.3); c.restore();
    }
    c.globalCompositeOperation = "source-over";
    var f = this.f2; f.setTransform(d, 0, 0, d, 0, 0); f.clearRect(0, 0, W, H);
    rain(f, this.drops, Math.round(this.drops.length * Math.min(1, W / 900 + .3)), W, H, dt, .15 + .2 * this.f, 44);
    if (!this.el.dataset.custom) {
    var L = this.map(this.m.lantern[0], this.m.lantern[1]), r2 = this.k * .11, al = .30 + .08 * Math.sin(t * 1.9) + .04 * Math.sin(t * 7.3), g2 = f.createRadialGradient(L[0], L[1], 0, L[0], L[1], r2);
    g2.addColorStop(0, "rgba(45,255,134," + al + ")"); g2.addColorStop(.35, "rgba(45,255,134," + al * .28 + ")"); g2.addColorStop(1, "rgba(45,255,134,0)");
    f.globalCompositeOperation = "lighter"; f.fillStyle = g2; f.fillRect(L[0] - r2, L[1] - r2, r2 * 2, r2 * 2); f.globalCompositeOperation = "source-over";
    }
    this.el.style.setProperty("--flash", Math.pow(this.f, 1.25).toFixed(3));
  };
  Painted.prototype.step = function (dt) {
    this.t += dt; this.f *= Math.exp(-dt * 2.3); if (this.f < .004) this.f = 0; this.life *= Math.exp(-dt * 3.2); this.next -= dt;
    if (this.next < 0) { this.strike(); this.next = 5 + Math.random() * 6; }
    this.paint(dt);
  };
  Painted.prototype.still = function () { this.t = 42; this.last = -9; this.bolt = null; this.strike(undefined, seeded(11)); this.f = .5; this.life = .9; this.paint(0); this.t = 42; this.last = -9; };
  Painted.prototype.weather = function () {};

  /* ---------- 2. live sky ---------- */
  var FRAG = [
    "precision highp float;",
    "uniform vec2 r;uniform float t,f,fx,s,h;",
    "float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(ha(i),ha(i+vec2(1,0)),u.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),u.x),u.y);}",
    "float b(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}",
    "vec3 sky(vec2 p,float y,float ux){",
    " vec2 q=vec2(p.x*1.1+t*.018,y*2.6-t*.006);",
    " float w=b(q*1.3+4.);float c=b(q+w*1.15);",
    " float top=smoothstep(0.,.9,y);",
    " float d=smoothstep(.28,.82,c+top*.18*s);",
    " vec3 k=mix(vec3(.004,.008,.024),vec3(.035,.075,.21),d*(.45+.55*(1.-top)));",
    " k+=vec3(.02,.11,.42)*exp(-y*5.5)*(.55+.45*s);",
    " k+=vec3(.03,.34,.30)*exp(-y*8.)*(1.-s)*.75;",
    " float dx=abs(ux-fx);",
    " k+=f*vec3(.34,.52,1.)*(exp(-dx*3.2)*(.16+.95*d)*(.35+.65*top)+.05);",
    " vec2 g=vec2(p.x,y)*90.,ce=floor(g);float st=step(.986,ha(ce))*smoothstep(.22,.0,length(fract(g)-.5))*(1.-smoothstep(.3,.6,c));",
    " k+=st*max(0.,.6-s)*vec3(.7,.82,1.)*1.6;",
    " return k;}",
    "vec3 fire(vec2 p,float y){",
    " float v=b(vec2(p.x*9.+3.,y*3.4-t*1.1));",
    " float v2=b(vec2(p.x*19.-5.,y*6.-t*1.9));",
    " float env=.34+.66*b(vec2(p.x*1.7+t*.05,9.));",
    " float a=v*.75+v2*.35-y*(7.6-3.6*s)/env*.55;",
    " float m=smoothstep(.2,.82,a)*smoothstep(-.01,.015,y);",
    " vec3 k=mix(vec3(.0,.05,.32),vec3(.07,.36,1.),smoothstep(.05,.45,m));",
    " k=mix(k,vec3(.62,.88,1.),smoothstep(.5,1.,m)*.8);",
    " return k*m*(.35+.65*s);}",
    "void main(){",
    " vec2 u=gl_FragCoord.xy/r;vec2 p=vec2((u.x-.5)*r.x/r.y,u.y);",
    " vec3 k;",
    " if(u.y>h){float y=u.y-h;k=sky(p,y,u.x)+fire(p,y);}",
    " else{float g=(h-u.y);float dn=g/h;",
    "  float rp=(b(vec2(p.x*14.,g*95.+t*.7))-.5)*(.05+.16*dn);",
    "  float y=g*1.25+abs(rp)*.25;vec2 q=vec2(p.x+rp,0.);",
    "  k=(sky(q,y,u.x+rp)*.62+fire(q,y*.8)*.72)*(1.-dn*.82);",
    "  k+=vec3(.05,.16,.5)*exp(-g*60.)*.5;}",
    " k+=(ha(gl_FragCoord.xy+fract(t))-.5)*.014;",
    " gl_FragColor=vec4(k,1.);}"
  ].join("\n");

  function makeGL(canvas) {
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) return null;
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var v = sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}");
    var fr = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!v || !fr) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, fr); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["r", "t", "f", "fx", "s", "h"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    return function (o) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.r, canvas.width, canvas.height);
      gl.uniform1f(U.t, o.t); gl.uniform1f(U.f, o.f); gl.uniform1f(U.fx, o.fx); gl.uniform1f(U.s, o.s); gl.uniform1f(U.h, o.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }


  function Live(el) {
    this.el = el; this.s = this.target = parseFloat(el.dataset.storm || ".8"); el.setAttribute("aria-hidden", "true");
    this.sky = canvas("scene-sky", { el: el }); var who = document.createElement("div"); who.className = "scene-figure";
    who.innerHTML = '<img src="assets/img/art/figure-lantern.webp" alt=""><img src="assets/img/art/figure-lantern.webp" alt="" class="mirror">'; el.append(who);
    this.fxc = canvas("scene-fx", { el: el }); this.draw = makeGL(this.sky); if (!this.draw) el.classList.add("no-gl"); this.c = this.fxc.getContext("2d");
    this.drops = makeDrops(170); this.t = 20 + Math.random() * 60; this.f = 0; this.fx = .5; this.next = 1.2; this.last = -9; this.life = 0;
    this.size(); watch(this, el.parentElement);
  }
  Live.prototype.size = function () {
    var b = this.el.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height);
    var q = Math.min(1, (innerWidth < 700 ? 620 : 900) / Math.max(this.w, this.h)); this.sky.width = this.w * q | 0; this.sky.height = this.h * q | 0;
    this.dpr = Math.min(1.5, devicePixelRatio || 1); this.fxc.width = this.w * this.dpr | 0; this.fxc.height = this.h * this.dpr | 0;
    this.hz = parseFloat(getComputedStyle(this.el).getPropertyValue("--horizon")) || .3;
  };
  Live.prototype.strike = function (x, rnd) {
    if (this.t - this.last < .9) return; this.last = this.t; rnd = rnd || Math.random;
    if (x === undefined) x = .5 + (rnd() - .5) * .8; this.fx = x; this.f = 1; this.life = 1;
    this.bolt = makeBolt((x + (rnd() - .5) * .16) * this.w, -20, x * this.w, this.h * (1 - this.hz), rnd);
  };
  Live.prototype.paint = function (dt) {
    var c = this.c, d = this.dpr; this.s += (this.target - this.s) * Math.min(1, dt * 1.4);
    if (this.draw) this.draw({ t: this.t, f: this.f * this.f, fx: this.fx, s: this.s, h: this.hz });
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h);
    if (this.bolt && this.life > .02) strokeBolt(c, this.bolt, this.life, Math.max(1.6, Math.min(this.w, this.h) / 330));
    rain(c, this.drops, Math.round(170 * Math.max(0, this.s - .12) * Math.min(1, this.w / 900 + .35)), this.w, this.h, dt, .16 + .22 * this.f, 26 + 26 * this.s);
  };
  Live.prototype.step = function (dt) {
    this.t += dt; this.f *= Math.exp(-dt * 2.6); if (this.f < .004) this.f = 0; this.life *= Math.exp(-dt * 3.4); this.next -= dt;
    if (this.next < 0 && this.target > .3) { this.strike(); this.next = 4.5 + Math.random() * 6 / this.target; }
    this.paint(dt);
  };
  Live.prototype.still = function () { this.s = this.target; this.t = 42; this.last = -9; this.f = 0; this.bolt = null; if (this.target > .3) { this.strike(.9, seeded(23)); this.f = .5; this.life = .6; } this.paint(0); this.last = -9; };
  Live.prototype.weather = function (v) { this.target = v; if (isStill()) this.still(); else wake(); };

  /* ---------- clock ---------- */
  var running = false, last = 0;
  function loop(now) {
    var any = false, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!isStill() && !document.hidden) scenes.forEach(function (s) { if (s.seen) { any = true; s.step(dt); } });
    if (any) requestAnimationFrame(loop); else running = false;
  }
  function wake() { if (!running && !isStill()) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function refresh() { document.documentElement.classList.toggle("still", isStill()); if (isStill()) scenes.forEach(function (s) { s.still(); }); else wake(); }
  document.addEventListener("visibilitychange", wake); reduce.addEventListener("change", refresh);

  window.TLW_storm = {
    isStill: isStill, scenes: scenes, repaint: refresh,
    setStill: function (v) { try { localStorage.setItem("tlw-effects", v ? "still" : "moving"); } catch (e) {} refresh(); },
    weather: function (v) { scenes.forEach(function (s) { s.weather(v); }); }
  };
  document.querySelectorAll(".storm").forEach(function (el) { scenes.push(new Painted(el)); });
  document.querySelectorAll(".scene").forEach(function (el) { scenes.push(new Live(el)); });
  refresh();
})();
