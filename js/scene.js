// scene.js — a raymarched target. The shots scattered around the bullseye sit at
// the real measured miss for whatever forecast is on screen, so the picture is
// telling the truth too. If WebGL is missing the page simply carries on without it.

(function () {
  'use strict';

  const canvas = document.getElementById('scene');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { antialias: false, alpha: true,
                                          premultipliedAlpha: false });
  if (!gl) return; // no shouting about it; the page works regardless

  const VERT = `
    attribute vec2 aPos;
    void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
  `;

  // GLSL ES 1.0: no indexing an array with a variable, so shot positions are
  // computed from a hash of the loop counter instead of looked up in a table.
  const FRAG = `
    precision highp float;
    uniform vec2  uRes;
    uniform float uTime;
    uniform float uSpread;   // how far the shots land, in ring units
    uniform float uFade;

    const float PI2 = 6.28318530718;

    float hash(float n){ return fract(sin(n * 127.1) * 43758.5453123); }

    // Where shot i lands on the plane.
    vec3 shotAt(float i){
      float a = hash(i) * PI2;
      float k = 0.40 + 1.15 * hash(i + 7.3);
      float r = uSpread * k;
      return vec3(cos(a) * r, 0.085, sin(a) * r);
    }

    float sdSphere(vec3 p, float r){ return length(p) - r; }

    // Returns distance; sets m to 1.0 for the ground, 2.0 for a shot.
    float map(vec3 p, out float m){
      float d = p.y;            // ground plane
      m = 1.0;
      for (int i = 0; i < 14; i++){
        float fi = float(i);
        float ds = sdSphere(p - shotAt(fi), 0.085);
        if (ds < d){ d = ds; m = 2.0; }
      }
      return d;
    }

    vec3 normalAt(vec3 p){
      float m;
      vec2 e = vec2(0.0015, 0.0);
      return normalize(vec3(
        map(p + e.xyy, m) - map(p - e.xyy, m),
        map(p + e.yxy, m) - map(p - e.yxy, m),
        map(p + e.yyx, m) - map(p - e.yyx, m)));
    }

    // Concentric rings drawn as a pattern on the ground, not as geometry.
    vec3 groundColour(vec3 p){
      float r = length(p.xz);
      vec3 base = vec3(0.059, 0.090, 0.165);           // page background
      // ring lines every 1.0 unit
      float ring = abs(fract(r) - 0.5) * 2.0;
      float line = 1.0 - smoothstep(0.0, 0.10, 1.0 - ring);
      float soften = 1.0 - smoothstep(2.6, 5.6, r);     // fade the far rings out
      vec3 ringCol = mix(vec3(0.20, 0.26, 0.36), vec3(0.961, 0.647, 0.141), 0.18);
      base = mix(base, ringCol, line * 0.55 * soften);
      // the bullseye: the number you were given
      float eye = 1.0 - smoothstep(0.0, 0.30, r);
      base = mix(base, vec3(0.961, 0.647, 0.141), eye * 0.85);
      return base;
    }

    void main(){
      // Pushed down the screen so the target sits under the words, never through them.
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
      uv.y += 0.34;

      // camera: a slow drift, looking down at the target
      float a = 0.22 * sin(uTime * 0.11) - 0.25;
      vec3 ro = vec3(sin(a) * 5.0, 2.45, cos(a) * 5.0);
      vec3 ta = vec3(0.0, 0.10, 0.0);
      vec3 f = normalize(ta - ro);
      vec3 rgt = normalize(vec3(-f.z, 0.0, f.x));
      vec3 up = cross(rgt, f);
      vec3 rd = normalize(uv.x * rgt + uv.y * up + 1.5 * f);

      float t = 0.0, m = 1.0, hitM = 0.0;
      bool hit = false;
      for (int i = 0; i < 90; i++){
        vec3 p = ro + rd * t;
        float d = map(p, m);
        if (d < 0.0012){ hit = true; hitM = m; break; }
        t += d * 0.92;
        if (t > 26.0) break;
      }

      vec3 col = vec3(0.0);
      float alpha = 0.0;
      if (hit){
        vec3 p = ro + rd * t;
        vec3 n = normalAt(p);
        vec3 l = normalize(vec3(-0.45, 0.85, 0.3));
        float dif = clamp(dot(n, l), 0.0, 1.0);

        if (hitM > 1.5){
          // a shot: a pale marker that catches the light
          col = vec3(0.86, 0.90, 0.96) * (0.30 + 0.70 * dif);
          float rim = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.2);
          col += vec3(0.961, 0.647, 0.141) * rim * 0.55;
          alpha = 1.0;
        } else {
          col = groundColour(p) * (0.55 + 0.45 * dif);
          // let the ground fall away into the page instead of ending in a line
          float far = 1.0 - smoothstep(6.0, 15.0, length(p.xz));
          alpha = far;
          col = mix(vec3(0.059, 0.090, 0.165), col, far);
        }
      }

      // vignette so the headline always sits on calm pixels
      float v = 1.0 - smoothstep(0.35, 1.25, length(uv));
      alpha *= v * uFade;
      gl_FragColor = vec4(col * alpha, alpha);
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('shader:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('link:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uSpread = gl.getUniformLocation(prog, 'uSpread');
  const uFade = gl.getUniformLocation(prog, 'uFade');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let spread = 1.5, target = 1.5, fade = 0, running = true;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }

  const start = performance.now();
  function frame(now) {
    if (!running) return;
    size();
    spread += (target - spread) * 0.07;      // ease to the new measured miss
    fade += (1 - fade) * 0.05;
    gl.uniform1f(uTime, still ? 0 : (now - start) / 1000);
    gl.uniform1f(uSpread, spread);
    gl.uniform1f(uFade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Stop drawing when the hero is off screen or the tab is hidden.
  function setRunning(on) {
    if (on && !running) { running = true; requestAnimationFrame(frame); }
    else running = on;
  }
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => setRunning(es[0].isIntersecting && !document.hidden),
      { threshold: 0 }).observe(canvas);
  }
  window.addEventListener('resize', size, { passive: true });

  // The page tells the scene how far the real misses were.
  window.setMissSpread = function (miss) {
    if (Number.isFinite(miss) && miss > 0) target = Math.max(0.45, Math.min(4.2, miss * 1.25));
  };
})();
