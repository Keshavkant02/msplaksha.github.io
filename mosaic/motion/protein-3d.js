/* MOSAIC hero, 3D layer: GAT1 (7Y7W) as a real ribbon in a round patch of membrane, drawn by the graphics chip (WebGL2, no library).
   transporter.js owns the transport cycle, the pointer and the ions; this file only draws one frame from what it is told.
   The three poses (closed, inward-open, outward-open) are built once as meshes; the chip blends between them, so a frame costs almost no script time. */
(function () {
  "use strict";
  var TAU = Math.PI * 2, CAM = 300;   // CAM: distance of the eye in Å; smaller = stronger perspective
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  // the look: soft washes along the chain, an ink edge, a paler inside on every helix; coral = a gate that is moving
  var ST = { a: "#86a3dc", b: "#8fcab6", c: "#ecd29c", inner: "#f4ecda", gate: "#ff7d5e", ink: "#0c0d12", line: 1.5, head: ["#e6a98f", "#b9b2dc", "#e4c98e"], tail: "#a39c8f", tw: 0.3, hr: 1.55, half: 1.6, thin: 0.3 };

  // ---------- meshes ----------
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; } function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function cat(p, i, f, n) { var o = [0, 0, 0], a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n - 1, i + 1)], d = p[Math.min(n - 1, i + 2)], f2 = f * f, f3 = f2 * f;
    for (var k = 0; k < 3; k++) o[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3); return o; }
  function pose(D, d, amp) { var out = []; for (var i = 0; i < D.n; i++) { var v = [0, 0, 0]; if (d) { for (var k = 0; k < 3; k++) v[k] = d[3 * i + k] / 10 * amp; var l = Math.hypot(v[0], v[1], v[2]); if (l > 9) v = v.map(function (q) { return q * 9 / l; }); } out.push([D.ca[3 * i] / 10 + v[0], D.ca[3 * i + 1] / 10 + v[1], D.ca[3 * i + 2] / 10 + v[2]]); }
    if (d) for (var pass = 0; pass < 2; pass++) { var q = out.map(function (p) { return p.slice(); }), base = pose.base; for (var j = 1; j < D.n - 1; j++) for (var m = 0; m < 3; m++) { var s = function (x) { return q[x][m] - base[x][m]; }; out[j][m] = base[j][m] + (s(j - 1) + 2 * s(j) + s(j + 1)) / 4; } }
    return out; }
  function build(D, P, SUB, SIDES) {   // one pose → rings of vertices: position and normal
    var n = D.n, H = D.ss, C, w = [], i, k;
    for (i = 0; i < n; i++) w.push(H[i] === "H" ? 1 : 0);
    // a helix follows its atoms; a coil runs smoother than they do
    C = P.map(function (p, i2) { if (w[i2]) return p;
      var a = P[Math.max(0, i2 - 1)], b = P[Math.min(n - 1, i2 + 1)]; return [0, 1, 2].map(function (m2) { return (a[m2] + 2 * p[m2] + b[m2]) / 4; }); });
    var O = [], prev = null; for (i = 0; i < n; i++) { var od = [D.o[3 * i] - D.ca[3 * i], D.o[3 * i + 1] - D.ca[3 * i + 1], D.o[3 * i + 2] - D.ca[3 * i + 2]]; od = unit(od); if (prev && dot(prev, od) < 0) od = [-od[0], -od[1], -od[2]]; O.push(od); prev = od; }
    for (k = 0; k < 2; k++) O = O.map(function (o, i3) { var a = O[Math.max(0, i3 - 1)], b = O[Math.min(n - 1, i3 + 1)]; return unit([a[0] + 2 * o[0] + b[0], a[1] + 2 * o[1] + b[1], a[2] + 2 * o[2] + b[2]]); });
    var rings = (n - 1) * SUB + 1, pos = new Float32Array(rings * SIDES * 3), nor = new Float32Array(rings * SIDES * 3), at = 0;
    for (var r = 0; r < rings; r++) {
      var i0 = Math.min(n - 2, Math.floor(r / SUB)), f = (r - i0 * SUB) / SUB, c = cat(C, i0, f, n), c2 = f < 0.98 ? cat(C, i0, f + 0.02, n) : c, c1 = f < 0.98 ? c : cat(C, i0, f - 0.02, n), T = unit(sub(c2, c1));
      var U = lerp3(O[i0], O[i0 + 1], f), dt = dot(U, T); U = unit([U[0] - T[0] * dt, U[1] - T[1] * dt, U[2] - T[2] * dt]); var V = cross(T, U);
      var h = w[i0] + (w[i0 + 1] - w[i0]) * (f * f * (3 - 2 * f)), cr = 0.42, ha = cr + (ST.half - cr) * h, hb = cr + (ST.thin - cr) * h;
      for (var s2 = 0; s2 < SIDES; s2++) { var th = (s2 + 0.5) / SIDES * TAU, cs = Math.cos(th), sn = Math.sin(th);
        var nx = cs / ha, ny = sn / hb, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        for (var k2 = 0; k2 < 3; k2++) { pos[at + k2] = c[k2] + U[k2] * cs * ha + V[k2] * sn * hb; nor[at + k2] = U[k2] * nx + V[k2] * ny; } at += 3; }
    }
    return { pos: pos, nor: nor, rings: rings };
  }
  function gates(D, S) {   // how much each residue belongs to the outer and the inner gate, from how far it moves on its own side
    var n = D.n, out = {}; ["out", "in"].forEach(function (key) { var d = S[key], m = []; for (var i = 0; i < n; i++) { var y = D.ca[3 * i + 1] / 10, side = key === "out" ? (y + 4) / 10 : (4 - y) / 10; m.push(i < 5 || i > n - 8 ? 0 : Math.hypot(d[3 * i], d[3 * i + 1], d[3 * i + 2]) * Math.max(0.05, Math.min(1, side))); }
      var q = m.map(function (_, i2) { var s = 0, c = 0; for (var o = -4; o <= 4; o++) if (m[i2 + o] != null) { s += m[i2 + o]; c++; } return s / c; }), z = q.slice().sort(function (a, b) { return a - b; }), lo = z[Math.floor(n * 0.7)], hi = z[Math.floor(n * 0.96)];
      out[key] = q.map(function (v) { return Math.max(0, Math.min(1, (v - lo) / (hi - lo + 1e-6))); }); }); return out;
  }

  // ---------- shaders ----------
  var VIEW = "uniform vec4 uView; uniform vec3 uGeo; uniform vec2 uSize;" +   // uView: cos/sin yaw, cos/sin pitch. uGeo: cx, cy, px per Å
    "vec3 turn(vec3 p){ float x=p.x*uView.x+p.z*uView.y, z=-p.x*uView.y+p.z*uView.x; return vec3(x, p.y*uView.z-z*uView.w, p.y*uView.w+z*uView.z); }" +
    "vec4 put(vec3 v, vec2 px){ float f=" + CAM + ".0/(" + CAM + ".0-v.z); vec2 s=uGeo.xy+vec2(v.x,-v.y)*f*uGeo.z+px; return vec4(s.x/uSize.x*2.-1., 1.-s.y/uSize.y*2., -v.z/140., 1.); }";
  var HEAD = "#version 300 es\nprecision highp float;\n";
  var PV = HEAD + "layout(location=0) in vec3 p0; layout(location=1) in vec3 pi; layout(location=2) in vec3 po; layout(location=3) in vec3 n0; layout(location=4) in vec3 ni; layout(location=5) in vec3 no; layout(location=6) in vec4 a; layout(location=7) in vec2 g;" + VIEW +
    "uniform vec2 uW, uAct; uniform float uHull; out vec3 vN; out vec4 vA; out float vG, vZ; void main(){ vec3 p=turn(p0+pi*uW.x+po*uW.y), n=normalize(turn(n0+ni*uW.x+no*uW.y)); vN=n; vA=a; vZ=p.z;" +
    "vG=clamp(max(g.x*(.16+.4*uW.y+.9*uAct.x), g.y*(.16+.4*uW.x+.9*uAct.y)),0.,1.); vec2 e=n.xy/max(.35,length(n.xy)); gl_Position=put(p, vec2(e.x,-e.y)*uHull); if(uHull>0.) gl_Position.z+=.004; }";
  var PF = HEAD + "in vec3 vN; in vec4 vA; in float vG, vZ; out vec4 o; uniform vec3 uA,uB,uC,uIn,uGate,uInk,uBg; uniform float uHull, uFade;" +
    "float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }" +
    "void main(){ vec3 N=normalize(vN), L=normalize(vec3(-.42,.62,.66)); float d=dot(N,L), t=vA.x, fog=smoothstep(16.,-30.,vZ); float g=smoothstep(.05,.75,vG);" +
    "vec3 c=t<.5?mix(uA,uB,t*2.):mix(uB,uC,t*2.-1.); float side=step(0., -vA.z);" +
    "if(uHull>0.){ o=vec4(uInk,1.)*uFade; return; }" +
    "c=mix(c,mix(uIn,c,.35),side*vA.w); c=mix(c,uGate,g); float b=.62+.24*smoothstep(-.12,.02,d)+.2*smoothstep(.5,.62,d); c*=b; c+=.10*smoothstep(.93,.97,dot(N,normalize(L+vec3(0,0,1))))*(1.-g); c*=.97+.06*hash(floor(gl_FragCoord.xy*.7)); c=mix(c,uBg,fog*.55);" +
    "o=vec4(c,1.)*uFade; }";
  // lipids: a = vertex (kind, along, edge, which tail); i = instance (x, z, side, phase), j = (colour index, angle, height jitter)
  var LV = HEAD + "layout(location=0) in vec4 a; layout(location=1) in vec4 i; layout(location=2) in vec3 j;" + VIEW +
    "uniform float uT,uTw,uHr,uHalf,uClear; uniform vec3 uH0,uH1,uH2,uTail; out vec2 vUv; out vec4 vC; out float vK;" +
    "void main(){ float y=i.z*(uHalf+j.z); vec3 p; vec2 px=vec2(0); vK=a.x; if(a.x<.5){ p=vec3(i.x,y+sin(uT*.9+i.w)*.35,i.y); px=a.yz*uHr*uGeo.z; vUv=a.yz; vC=vec4(j.x<.5?uH0:j.x<1.5?uH1:uH2,1.); }" +
    "else { float s=a.y, w=s*s*1.5; vec2 dir=vec2(cos(j.y),sin(j.y))*(a.w*1.5+ (s>.5?(s-.5)*2.4*a.w:0.)); p=vec3(i.x+dir.x+sin(uT*1.1+i.w+s*3.1+a.w)*w, mix(y-i.z*1.6, i.z*1.1, s), i.y+dir.y+cos(uT*.9+i.w*1.7+s*2.7)*w); px=vec2(a.z*uTw*uGeo.z,0.); vUv=vec2(a.z,s); vC=vec4(uTail,.9-.45*s); }" +
    "vec3 v=turn(p), m=turn(vec3(i.x,y,i.y)); float f=" + CAM + ".0/(" + CAM + ".0-v.z); float front=smoothstep(-2.,12.,m.z)*(1.-smoothstep(uClear,uClear+12.,abs(m.x))); vC.a*=1.-front*(a.x<.5?.86:.97); float fog=smoothstep(10.,-58.,v.z); vC.a*=1.-fog*.62; gl_Position=put(v,px*f*(a.x<.5?1.-front*.45:1.)); }";
  var LF = HEAD + "in vec2 vUv; in vec4 vC; in float vK; out vec4 o; uniform float uFade; void main(){ vec3 c=vC.rgb; float a=vC.a; if(vK<.5){ float r=length(vUv), w=fwidth(r); if(r>1.) discard; a*=1.-smoothstep(1.-w*1.5,1.,r); vec3 N=vec3(vUv.x,-vUv.y,sqrt(max(0.,1.-r*r))); float d=dot(N,normalize(vec3(-.42,.62,.66)));" +
    "c*=.66+.2*smoothstep(-.05,.05,d)+.2*smoothstep(.55,.65,d); c=mix(c,vec3(.047,.05,.07),smoothstep(.74-w,.74+w,r)); }" +
    "else { float w=fwidth(vUv.x); a*=1.-smoothstep(1.-w,1.,abs(vUv.x)); } if(a<.012) discard; a*=uFade; o=vec4(c*a,a); }";

  function program(gl, v, f) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("protein-3d: " + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.linkProgram(p);
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p: p, u: u }; }

  window.MosaicProtein3D = { CAM: CAM, mount: function (cv, D, S, amp) {
    var gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); if (!gl) return null;
    var prot = program(gl, PV, PF), lipP = program(gl, LV, LF), G = gates(D, S), shape = null, lip = null, lost = false, W = 1, H = 1, dpr = 1;
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; });
    function mesh() {
      if (shape) return shape; var SUB = 8, SIDES = 8; pose.base = null; var P0 = pose(D); pose.base = P0;
      var A = build(D, P0, SUB, SIDES), I = build(D, pose(D, S["in"], amp), SUB, SIDES), O = build(D, pose(D, S.out, amp), SUB, SIDES), nv = A.rings * SIDES, F = 24, buf = new Float32Array(nv * F), idx = new Uint32Array((A.rings - 1) * SIDES * 6), q = 0;
      for (var v = 0; v < nv; v++) { var r = Math.floor(v / SIDES), s = v % SIDES, res = r / SUB, i0 = Math.min(D.n - 1, Math.round(res)), o = v * F;
        for (var k = 0; k < 3; k++) { var c = 3 * v + k; buf[o + k] = A.pos[c]; buf[o + 3 + k] = I.pos[c] - A.pos[c]; buf[o + 6 + k] = O.pos[c] - A.pos[c]; buf[o + 9 + k] = A.nor[c]; buf[o + 12 + k] = I.nor[c] - A.nor[c]; buf[o + 15 + k] = O.nor[c] - A.nor[c]; }
        var th = (s + 0.5) / SIDES * TAU; buf[o + 18] = res / D.n; buf[o + 19] = res; buf[o + 20] = Math.sin(th); buf[o + 21] = D.ss[i0] === "H" ? 1 : 0; buf[o + 22] = G.out[i0]; buf[o + 23] = G["in"][i0]; }
      for (var a = 0; a < A.rings - 1; a++) for (var b = 0; b < SIDES; b++) { var x = a * SIDES + b, y = a * SIDES + (b + 1) % SIDES; idx[q++] = x; idx[q++] = y; idx[q++] = x + SIDES; idx[q++] = y; idx[q++] = y + SIDES; idx[q++] = x + SIDES; }
      var vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
      [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 4], [7, 2]].reduce(function (off, e) { gl.enableVertexAttribArray(e[0]); gl.vertexAttribPointer(e[0], e[1], gl.FLOAT, false, F * 4, off); return off + e[1] * 4; }, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return shape = { vao: vao, n: idx.length };
    }
    function lipids(rad) {   // a round patch on a loose hexagonal grid, with a hole where the protein sits
      if (lip && lip.rad === rad) return lip; var seed = 11, rnd = function () { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }, inst = [], area = 58, ring = [];
      for (var i = 0; i < D.n; i++) { var y = D.ca[3 * i + 1] / 10; if (Math.abs(y) < 23) ring.push([D.ca[3 * i] / 10, D.ca[3 * i + 2] / 10, y]); }
      // a sunflower spiral (golden angle): even spacing with no rows, whichever way the patch is turned
      [1, -1].forEach(function (side) { for (var k = 0, N = Math.floor(Math.PI * rad * rad / area); k < N; k++) {
        var rr = Math.sqrt((k + 0.5) / N) * rad, th = k * 2.39996 * side + (side > 0 ? 0 : 1.3), x = Math.cos(th) * rr + (rnd() - 0.5) * 1.6, z = Math.sin(th) * rr + (rnd() - 0.5) * 1.6, p = rnd(), an = rnd() * TAU, ph = rnd() * TAU, j = (rnd() - 0.5) * 2;
        if (ring.some(function (q) { return q[2] * side > -4 && Math.hypot(q[0] - x, q[1] - z) < 5.5; })) continue; inst.push(x, z, side, ph, p < 0.6 ? 0 : p < 0.85 ? 1 : 2, an, j); } });
      var v = [0, -1, -1, 0, 0, 1, -1, 0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, -1, 1, 0], SEG = 7; [-1, 1].forEach(function (tail) { for (var s = 0; s < SEG; s++) { var a = s / SEG, b = (s + 1) / SEG; v.push(1, a, -1, tail, 1, a, 1, tail, 1, b, 1, tail, 1, a, -1, tail, 1, b, 1, tail, 1, b, -1, tail); } });
      if (lip) { gl.deleteVertexArray(lip.vao); lip.bufs.forEach(function (b) { gl.deleteBuffer(b); }); }
      var vao = gl.createVertexArray(), b0 = gl.createBuffer(), b1 = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null);
      return lip = { rad: rad, vao: vao, bufs: [b0, b1], n: v.length / 4, count: inst.length / 7 };
    }
    return {
      ok: function () { return !lost; },
      resize: function (w, h, d) { W = w; H = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); },
      // f: { yaw, pitch, wIn, wOut, act:[outer, inner], cx, cy, sc, t, fade, bg:[r,g,b] 0-255 }
      draw: function (f) {
        if (lost) return; var M = mesh(), bg = f.bg.map(function (v) { return v / 255; }), Lp = lipids(Math.round(Math.max(36, Math.min(62, W / 2 / f.sc * 0.87))));
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.BLEND);
        function common(p) { gl.useProgram(p.p); gl.uniform4f(p.u.uView, Math.cos(f.yaw), Math.sin(f.yaw), Math.cos(f.pitch), Math.sin(f.pitch)); gl.uniform3f(p.u.uGeo, f.cx, f.cy, f.sc); gl.uniform2f(p.u.uSize, W, H); gl.uniform1f(p.u.uFade, f.fade); if (p.u.uBg) gl.uniform3fv(p.u.uBg, bg); }
        common(prot); var u = prot.u; gl.uniform2f(u.uW, f.wIn, f.wOut); gl.uniform2f(u.uAct, f.act[0], f.act[1]); gl.uniform3fv(u.uA, hex(ST.a)); gl.uniform3fv(u.uB, hex(ST.b)); gl.uniform3fv(u.uC, hex(ST.c)); gl.uniform3fv(u.uIn, hex(ST.inner)); gl.uniform3fv(u.uGate, hex(ST.gate)); gl.uniform3fv(u.uInk, hex(ST.ink));
        gl.bindVertexArray(M.vao);
        gl.uniform1f(u.uHull, 0); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, M.n, gl.UNSIGNED_INT, 0);
        gl.cullFace(gl.FRONT); gl.uniform1f(u.uHull, ST.line); gl.drawElements(gl.TRIANGLES, M.n, gl.UNSIGNED_INT, 0);
        common(lipP); u = lipP.u; gl.disable(gl.CULL_FACE); gl.uniform1f(u.uT, f.t); gl.uniform1f(u.uTw, ST.tw); gl.uniform1f(u.uHr, ST.hr); gl.uniform1f(u.uHalf, 20); gl.uniform1f(u.uClear, 26); gl.uniform3fv(u.uH0, hex(ST.head[0])); gl.uniform3fv(u.uH1, hex(ST.head[1])); gl.uniform3fv(u.uH2, hex(ST.head[2])); gl.uniform3fv(u.uTail, hex(ST.tail));
        gl.bindVertexArray(Lp.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, Lp.n, Lp.count); gl.bindVertexArray(null);
      }
    };
  } };
})();
