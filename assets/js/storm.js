/* The storm scene: clouds, rain, lightning, blue flame, wet ground, and the people standing in it.
   Any element like <div class="scene" data-storm="0.9" data-people="1"></div> becomes a scene.
   data-storm   0 (calm) to 1 (full storm)
   data-people  how many figures stand on the horizon
   data-lit     how many of them carry a green light (default: all)            */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var scenes = [];

  function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function isStill() {
    var s = stored("tlw-effects");
    return s === "still" || (s !== "moving" && reduce.matches);
  }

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

  /* People, drawn as silhouettes. Two outlines, varied by height and width. */
  var HOOD = "M101 2C90 5 78 16 73 32C69 45 68 56 62 66C46 73 26 80 21 102L10 182C7 202 4 222 9 240C13 250 25 248 28 236L38 196C40 244 34 300 14 356C6 378 -14 392 -30 398C-6 402 8 398 18 394L12 416L38 400L44 420L60 402L70 404L66 462C60 470 48 474 46 483L93 483L97 400L101 330L106 400L112 483L158 483C156 474 145 470 138 462L133 404L144 402L158 414L164 398L184 404C176 344 162 250 162 196L172 236C175 248 188 250 191 240C196 222 193 202 190 182L179 102C174 80 154 73 138 66C132 56 131 45 128 33C123 17 112 6 101 2Z";
  var HOODIN = "M101 18C90 22 83 34 83 48C83 64 92 76 101 80C110 76 118 64 118 48C118 34 111 22 101 18ZM83 72L99 128L101 330M119 72L103 128M62 66L38 196M138 66L162 196";
  var BARE = "M100 8C84 8 75 20 76 36C76 50 82 58 88 64L87 74C72 82 48 82 42 102L30 190C28 212 28 232 34 252C38 260 46 258 47 248L54 196C56 226 56 246 54 270L60 372L62 462C56 470 48 474 46 482L92 482L97 376L100 290L104 376L110 482L154 482C152 474 146 470 140 462L142 372L148 270C146 246 146 226 148 196L154 248C156 258 164 260 167 252C173 232 172 212 170 190L158 102C152 82 128 82 113 74L112 64C119 58 124 50 124 36C125 20 116 8 100 8Z";
  var uid = 0;
  function person(i, lit) {
    var id = "p" + (uid++), d = i % 2 ? BARE : HOOD;
    return '<svg class="person" viewBox="0 0 200 486" aria-hidden="true">' +
      '<defs><radialGradient id="' + id + 'g"><stop offset="0" stop-color="#d9ffe6"/><stop offset=".18" stop-color="#39ff88"/><stop offset=".5" stop-color="#12c95f" stop-opacity=".34"/><stop offset="1" stop-color="#12c95f" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1=".2" x2="1" y2="0"><stop offset="0" stop-color="#1f5cff" stop-opacity=".35"/><stop offset=".5" stop-color="#3f86ff" stop-opacity=".5"/><stop offset=".8" stop-color="#8dbaff"/><stop offset="1" stop-color="#eaf3ff"/></linearGradient></defs>' +
      '<g class="body"><path d="' + d + '" fill="#000207"/><path class="rim" d="' + d + '" fill="none" stroke="url(#' + id + 'r)" stroke-width="2.6" stroke-linejoin="round"/>' + (i % 2 ? "" : '<path class="rim in" d="' + HOODIN + '" fill="none" stroke="#3f7dff" stroke-width="1.4"/>') +
      (lit ? '<circle class="heart" cx="100" cy="142" r="46" fill="url(#' + id + 'g)"/>' : "") + "</g></svg>";
  }
  var SPOTS = { /* [x offset in figure-widths, scale] */
    1: [[0, 1]],
    2: [[-.42, 1], [.42, .93]],
    3: [[-.8, .9], [0, 1], [.78, .94]],
    5: [[-1.6, .88], [-.8, .97], [0, 1], [.8, .9], [1.58, .95]],
    7: [[-2.3, .84], [-1.55, .95], [-.78, .9], [0, 1], [.78, .93], [1.52, .86], [2.28, .96]]
  };

  function Scene(el) {
    var self = this;
    this.el = el;
    this.s = this.target = parseFloat(el.dataset.storm || ".8");
    this.sky = document.createElement("canvas"); this.sky.className = "scene-sky";
    this.fxc = document.createElement("canvas"); this.fxc.className = "scene-fx";
    this.crowd = document.createElement("div"); this.crowd.className = "scene-people";
    el.setAttribute("aria-hidden", "true");
    el.append(this.sky, this.crowd, this.fxc);
    if (el.dataset.prop) { var pr = new Image(); pr.className = "scene-prop"; pr.alt = ""; pr.src = "assets/img/icons/" + el.dataset.prop + ".svg"; el.append(pr); el.classList.add(+el.dataset.people > 1 ? "prop-over" : "prop-side"); }
    this.draw = makeGL(this.sky);
    if (!this.draw) el.classList.add("no-gl");
    this.ctx = this.fxc.getContext("2d");
    this.people(+(el.dataset.people || 1), el.dataset.lit);
    this.t = 20 + Math.random() * 60; this.f = 0; this.fx = .5; this.bolt = null; this.next = 1.1; this.seen = false; this.lastStrike = -9;
    this.drops = []; this.embers = [];
    for (var i = 0; i < 170; i++) this.drops.push([Math.random(), Math.random(), .5 + Math.random() * .5]);
    for (i = 0; i < 16; i++) this.embers.push([Math.random(), Math.random(), Math.random()]);
    this.size();
    new ResizeObserver(function () { self.size(); if (isStill()) self.still(); }).observe(el);
    new IntersectionObserver(function (e) { self.seen = e[0].isIntersecting; if (self.seen) wake(); }).observe(el);
    var host = el.parentElement;
    host.addEventListener("pointerdown", function (e) {
      if (isStill() || e.target.closest("a,button,input,summary")) return;
      var b = el.getBoundingClientRect(); self.strike((e.clientX - b.left) / b.width);
    });
  }
  Scene.prototype.people = function (n, lit) {
    this.n = n; var spots = SPOTS[n] || [], k = lit === undefined ? n : +lit;
    this.crowd.innerHTML = spots.map(function (p, i) {
      return '<div class="stand" style="--x:' + p[0] + ";--k:" + p[1] + '">' + person(n === 1 ? 0 : i, i < k) + person(n === 1 ? 0 : i, i < k).replace('class="person"', 'class="person mirror"') + "</div>";
    }).join("");
  };
  Scene.prototype.size = function () {
    var b = this.el.getBoundingClientRect(), small = innerWidth < 700;
    this.w = Math.max(1, b.width); this.hh = Math.max(1, b.height);
    var q = Math.min(1, (small ? 620 : 900) / Math.max(this.w, this.hh));
    this.sky.width = this.w * q | 0; this.sky.height = this.hh * q | 0;
    this.dpr = Math.min(1.5, devicePixelRatio || 1);
    this.fxc.width = this.w * this.dpr | 0; this.fxc.height = this.hh * this.dpr | 0;
    /* In a page header, the horizon sits just above the heading and the people fit the sky above it. */
    var h1 = this.el.parentElement.matches(".hero,.page-head") && this.el.parentElement.querySelector("h1,h2");
    if (h1) {
      var gap = small ? 26 : 34, sky = h1.getBoundingClientRect().top - b.top - gap, over = this.el.classList.contains("prop-over"), bar = (document.querySelector(".top") || h1).offsetHeight + 20;
      this.el.style.setProperty("--prop", (over ? Math.min(170, (sky - bar) * .36) : Math.min(230, (sky - bar) * .62, this.w * .34)).toFixed(0) + "px");
      this.el.style.setProperty("--horizon", (1 - sky / this.hh).toFixed(4));
      this.el.style.setProperty("--fig", Math.max(110, Math.min((sky - bar) * (over ? .62 : 1), 520, this.w / (this.n * .34 + .1))).toFixed(0) + "px");
    }
    this.hz = parseFloat(getComputedStyle(this.el).getPropertyValue("--horizon")) || .4;
  };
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
  window.TLW_makeBolt = makeBolt;

  Scene.prototype.strike = function (x) {
    if (this.t - this.lastStrike < .9) return;           /* never faster than about one flash a second */
    this.lastStrike = this.t;
    if (x === undefined) { x = .5 + (Math.random() - .5) * .5; }
    this.fx = x; this.f = 1; this.life = 1;
    var top = x + (Math.random() - .5) * .16, W = this.w, H = this.hh;
    this.bolt = makeBolt(top * W, -20, x * W, H * (1 - this.hz), Math.random);
    document.documentElement.style.setProperty("--flash-x", (x * 100).toFixed(1) + "%");
  };
  Scene.prototype.paint = function (dt) {
    var c = this.ctx, W = this.w, H = this.hh, d = this.dpr, ground = H * (1 - this.hz), i;
    this.s += (this.target - this.s) * Math.min(1, dt * 1.4);
    if (this.draw) this.draw({ t: this.t, f: this.f * this.f, fx: this.fx, s: this.s, h: this.hz });
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    if (this.bolt && this.life > .02) {
      var a = this.life; c.lineJoin = "round"; c.lineCap = "round"; c.globalCompositeOperation = "lighter";
      var base = Math.max(1.6, Math.min(W, H) / 330);
      [[13, "rgba(28,84,255," + .10 * a + ")"], [5.5, "rgba(58,130,255," + .26 * a + ")"], [1.5, "rgba(226,240,255," + a + ")"]].forEach(function (L) {
        c.strokeStyle = L[1];
        this.bolt.forEach(function (g) {
          c.lineWidth = Math.max(.5, L[0] * g.w * base); c.beginPath(); c.moveTo(g.p[0][0], g.p[0][1]);
          for (var j = 1; j < g.p.length; j++) c.lineTo(g.p[j][0], g.p[j][1]);
          c.stroke();
        });
      }, this);
      c.globalCompositeOperation = "source-over";
    }
    var n = Math.round(this.drops.length * Math.max(0, this.s - .12) * Math.min(1, W / 900 + .35)), len = 26 + 26 * this.s;
    c.strokeStyle = "rgba(160,195,255," + (.16 + .22 * this.f) + ")"; c.lineWidth = 1; c.beginPath();
    for (i = 0; i < n; i++) {
      var p = this.drops[i], y = p[1] * (H + 80) - 40, xx = p[0] * (W + 120) - 60;
      c.moveTo(xx, y); c.lineTo(xx - len * .16 * p[2], y + len * p[2]);
      p[1] += dt * 1.5 * p[2]; p[0] -= dt * .03; if (p[1] > 1) { p[1] = 0; p[0] = Math.random() * 1.1; }
    }
    c.stroke();
    for (i = 0; i < this.embers.length; i++) {
      var e = this.embers[i], k = (this.t * .05 * (.6 + e[2]) + e[1]) % 1;
      c.fillStyle = "rgba(57,255,136," + (.75 * Math.sin(k * Math.PI) * (i % 3 ? .55 : 1)) + ")";
      c.beginPath(); c.arc(W / 2 + (e[0] - .5) * Math.min(W * .9, 620) + Math.sin(this.t * .6 + i) * 10, ground - k * ground * .75, .8 + e[2] * 1.2, 0, 7); c.fill();
    }
    this.el.parentElement.style.setProperty("--flash", this.f.toFixed(3));
  };
  Scene.prototype.step = function (dt) {
    this.t += dt;
    this.f *= Math.exp(-dt * 2.6); if (this.f < .004) this.f = 0;
    this.life = (this.life || 0) * Math.exp(-dt * 3.4);
    this.next -= dt;
    if (this.next < 0 && this.target > .3) { this.strike(); this.next = 4.5 + Math.random() * 6 / this.target; }
    this.paint(dt);
  };
  Scene.prototype.still = function () {
    this.s = this.target; this.t = 42; this.f = 0; this.bolt = null;
    if (this.target > .3) { var k = 7, r = function () { k = (k * 16807) % 2147483647; return k / 2147483647; }; this.f = .62; this.life = .85; this.fx = .6; this.bolt = makeBolt(this.w * .68, -20, this.w * .6, this.hh * (1 - this.hz), r); }
    this.paint(0);
  };
  Scene.prototype.weather = function (v) { this.target = v; if (isStill()) this.still(); else wake(); };

  var running = false, last = 0;
  function loop(now) {
    var any = false, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!isStill() && !document.hidden) scenes.forEach(function (s) { if (s.seen) { any = true; s.step(dt); } });
    if (any) requestAnimationFrame(loop); else running = false;
  }
  function wake() { if (!running && !isStill()) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function refresh() {
    document.documentElement.classList.toggle("still", isStill());
    if (isStill()) scenes.forEach(function (s) { s.still(); }); else wake();
  }
  document.addEventListener("visibilitychange", wake);
  reduce.addEventListener("change", refresh);

  window.TLW_storm = {
    isStill: isStill,
    setStill: function (v) { try { localStorage.setItem("tlw-effects", v ? "still" : "moving"); } catch (e) {} this.forced = v; refresh(); },
    weather: function (v) { scenes.forEach(function (s) { s.weather(v); }); },
    scenes: scenes
  };
  document.querySelectorAll(".scene").forEach(function (el) { scenes.push(new Scene(el)); });
  refresh();
})();
