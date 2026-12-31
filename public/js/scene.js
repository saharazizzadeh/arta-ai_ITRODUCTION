/* صحنهٔ Three.js: یک مجموعه بلوک که با اسکرول شکل عوض می‌کند
   سبلان ← حباب گفتگو ← پلنر هفتگی ← گزارش موبایل ← ساعت. برای شکل تازه، یک تابع به shapes اضافه کنید. */
{
  const N = ARTA.blocks, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const col = h => new THREE.Color(h), SNOW = col("#f7fffc"), MID = col("#1d9c9b"), LOW = col("#0a6a6d"), LAKE = col("#5ff0e2"), RED = col("#ff4b33"), PALE = col("#9fd8d1");
  const sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // هر سلول: x,y,z,sx,sy,sz,color
  const spot = [];
  for (let i = -24; i <= 24; i++) for (let j = -24; j <= 24; j++) spot.push([i, j, Math.hypot(i, j)]);
  spot.sort((a, b) => a[2] - b[2]); spot.length = N;

  const height = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    const ridge = 1 + .2 * Math.sin(a * 5 + 1) * sstep(.6, 3, r) + .1 * Math.sin(a * 11 + r * 2) * sstep(1, 2.6, r);
    let h = 5.4 * Math.exp(-Math.pow(r / 2.75, 1.35)) * ridge;
    h += 1.7 * Math.exp(-((x - 3.5) ** 2 + (z + .6) ** 2) / 1.5) + 1.3 * Math.exp(-((x + 3.3) ** 2 + (z - 1.6) ** 2) / 1.8);
    if (r < .8) h = 3.75;
    return h + .12 + .1 * Math.sin(x * 3.1) * Math.cos(z * 2.7);
  };
  const plate = (w, h, g, cell) => { // صفحهٔ عمودی از بلوک‌ها
    const out = [];
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const c = cell(i, j); if (c) out.push([(i - (w - 1) / 2) * g, (j - (h - 1) / 2) * g + 2.3, c[0] / 2, g * .9, g * .9, c[0], c[1]]); }
    return out;
  };
  const shapes = [
    () => spot.map(([i, j]) => { const g = .29, x = i * g, z = j * g, r = Math.hypot(x, z), h = height(x, z); return [x, h / 2 - .6, z, g * .88, h, g * .88, r < .8 ? LAKE : h > 2.9 ? SNOW : h > 2.1 ? PALE : h > .9 ? MID : LOW]; }),
    () => plate(46, 38, .19, (i, j) => {
      const y = j - 8, cx = Math.max(0, Math.abs(i - 22.5) - 14.5), cy = Math.max(0, Math.abs(y - 14.5) - 6.5);
      const body = y >= 0 && Math.hypot(cx, cy) <= 8.3, tail = y < 0 && i >= 8 && i < 8 + (9 + y) * 1.1;
      if (!body && !tail) return;
      for (const d of [13, 22.5, 32]) if (Math.hypot(i - d, y - 14.5) < 3.2) return [1.5, RED];
      return [.55, SNOW];
    }),
    () => plate(50, 37, .18, (i, j) => { // پلنر: ۷ روز و ۴ ردیف کار
      if (j > 31) return i % 10 === 5 && j > 33 ? [1.5, RED] : [.8, LAKE];
      if (i === 0 || i === 49 || j === 0) return [.3, PALE];
      const c = Math.floor((i - 1) / 7), u = (i - 1) % 7, r = Math.floor((j - 1) / 8), v = (j - 1) % 8;
      if (c > 6 || u > 5 || v > 6 || j > 31) return [.3, PALE];
      if ((c * 3 + r * 5) % 11 === 4) return [1.3, RED];
      const done = (6 - c) + r > 4;
      if (done && ((u === 1 && v === 3) || (u === 2 && v === 2) || (u === 3 && v === 3) || (u === 4 && v === 4))) return [1.2, SNOW];
      return done ? [.8, MID] : [.55, SNOW];
    }),
    () => plate(28, 52, .145, (i, j) => { // موبایل: نمودار گزارش شب
      const cx = Math.max(0, Math.abs(i - 13.5) - 9.5), cy = Math.max(0, Math.abs(j - 25.5) - 21.5);
      if (Math.hypot(cx, cy) > 4.4) return;
      if (i < 2 || i > 25 || j < 2 || j > 49) return [1.1, SNOW];
      if (j > 45) return i > 9 && i < 18 && j === 47 ? [.9, SNOW] : [.4, LOW];
      if (j > 36 && j < 44 && i > 3 && i < 24) return (j === 41 && i > 6 && i < 21) || (j === 39 && i > 6 && i < 16) ? [1.3, LOW] : [.95, SNOW];
      const b = Math.floor((i - 4) / 4), u = (i - 4) % 4, h = [9, 14, 11, 19, 25][b];
      if (i > 3 && i < 24 && u < 3 && j > 5 && j < 6 + h) return b === 4 ? [1.7, RED] : [1.2, LAKE];
      return [.4, LOW];
    }),
    () => plate(47, 47, .165, (i, j) => {
      const x = i - 23, y = j - 23, r = Math.hypot(x, y);
      if (r > 23.4) return;
      if (r > 20.6) return [1.1, SNOW];
      const seg = (dx, dy, L) => { const k = x * dx + y * dy; return k > -2 && k < L && Math.abs(x * dy - y * dx) < 1.3; };
      if (r < 2.4 || seg(0, 1, 16) || seg(.87, -.5, 11)) return [1.3, RED];
      if (r > 16.5 && (Math.abs(x) < 1 || Math.abs(y) < 1)) return [.9, SNOW];
      return [.4, r > 19.4 ? LOW : MID];
    }),
  ].map(f => {
    const a = f().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    if (a.length > N) a.length = N;
    // بلوک‌های اضافه پشت شکل پنهان می‌شوند
    const m = a.length; for (let i = m; i < N; i++) { const s = a[(i * 7) % m]; a.push([s[0], s[1], 0, .001, .001, .001, s[6]]); }
    return a;
  });

  let renderer, scene, camera, group, mesh, dots, ro, raf = 0, stage, story, W = 1, H = 1, last = -1, born = 0;
  const m4 = () => mesh.instanceMatrix.array, mouse = { x: 0, y: 0, hx: 99, hz: 99, on: false };

  function build() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    const mobile = innerWidth < 760; renderer.shadowMap.enabled = !mobile; if (!mobile) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(36, 1, .1, 80); group = new THREE.Group(); scene.add(group);
    scene.add(new THREE.HemisphereLight("#e6fffb", "#0a5a5e", 1.9));
    const front = new THREE.DirectionalLight("#ffffff", 1.1); front.position.set(3, 3, 12); scene.add(front);
    const sun = new THREE.DirectionalLight("#fff4e6", 3.1); sun.position.set(-7, 10, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 32 }); sun.shadow.normalBias = .04; scene.add(sun);
    mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .55 }), N);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) mesh.setColorAt(i, SNOW);
    dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 12, 8), new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: .5 }), 40); dots.frustumCulled = false;
    group.add(mesh, dots);
  }

  const ray = () => new THREE.Raycaster();
  function hover() { // بلوک‌های زیر نشانگر بالا می‌آیند
    if (!mouse.on) { mouse.hx = 99; return; }
    const r = hover.r ||= ray(); r.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), camera);
    const p = r.ray.intersectPlane(hover.p ||= new THREE.Plane(new THREE.Vector3(0, 1, 0), -.6), new THREE.Vector3());
    if (p) { group.worldToLocal(p); mouse.hx = p.x; mouse.hz = p.z; } else mouse.hx = 99;
  }

  function draw(p, time) {
    const k = Math.min(shapes.length - 2, Math.floor(p)), f = sstep(.22, .78, p - k), A = shapes[k], B = shapes[k + 1], M = m4(), Q = mesh.instanceColor.array;
    const intro = still ? 9 : (time - born) / 1000, hill = 1 - sstep(.2, .6, p);
    for (let i = 0, o = 0; i < N; i++, o += 16) {
      const a = A[i], b = B[i], d = (i % 97) / 97 * .3 + i / N * .2, e = sstep(d, d + .5, f), arc = Math.sin(e * Math.PI), w = i * 2.4;
      let sy = a[4] + (b[4] - a[4]) * e, y = a[1] + (b[1] - a[1]) * e;
      if (k === 0 && hill > 0) {
        const r = Math.hypot(a[0], a[2]), g = sstep(r * .16, r * .16 + 1.1, intro), hx = a[0] - mouse.hx, hz = a[2] - mouse.hz;
        const up = ((1 - g) * -a[4] * .97 + (still ? 0 : Math.sin(r * 1.7 - time * .0016) * .05) + .7 * Math.exp(-(hx * hx + hz * hz) / .5)) * hill * (1 - e);
        sy = Math.max(.02, sy + up); y += up / 2;
      }
      M[o] = a[3] + (b[3] - a[3]) * e; M[o + 5] = sy; M[o + 10] = a[5] + (b[5] - a[5]) * e; M[o + 15] = 1;
      M[o + 12] = a[0] + (b[0] - a[0]) * e + Math.cos(w) * arc * 1.3; M[o + 13] = y + Math.sin(w * 1.3) * arc * 1.1; M[o + 14] = a[2] + (b[2] - a[2]) * e + Math.sin(w) * arc * 2;
      const c = a[6], h = b[6], q = i * 3; Q[q] = c.r + (h.r - c.r) * e; Q[q + 1] = c.g + (h.g - c.g) * e; Q[q + 2] = c.b + (h.b - c.b) * e;
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    // پیام‌ها از دامنه به سمت قله می‌روند
    const D = dots.instanceMatrix.array;
    for (let i = 0; i < 40; i++) {
      const o = i * 16, u = ((still ? 0 : time * .00009) + i * .618) % 1, r = 6.6 * (1 - u) + .3, g = i * 2.399 + u * .7, x = Math.cos(g) * r, z = Math.sin(g) * r, s = hill * Math.min(1, intro / 2) * Math.sin(u * Math.PI);
      D[o] = D[o + 5] = D[o + 10] = s; D[o + 15] = 1; D[o + 12] = x; D[o + 13] = height(x, z) - .25; D[o + 14] = z;
    }
    dots.instanceMatrix.needsUpdate = true;
    const flat = sstep(.2, .8, p), rtl = document.documentElement.dir === "rtl" ? 1 : -1, small = W < 760, sway = still ? 0 : Math.sin(time * .00025);
    group.rotation.y = (sway * .5 + mouse.x * .12) * (1 - flat) + (rtl * .38 + sway * .12 + mouse.x * .1) * flat;
    const dist = small ? Math.max(19, 9.8 / (.65 * W / H)) : Math.max(17, 23 / Math.max(.9, W / H) * 1.05);
    camera.position.set(0, (.6 - .48 * flat) * dist + 1, dist); camera.lookAt(0, 1.5 + .8 * flat, 0);
    camera.setViewOffset(W, H, small ? 0 : rtl * W * .21, small ? H * (.2 + .02 * flat) : 0, W, H);
    camera.updateMatrixWorld(); group.updateMatrixWorld();
    if (hill > 0) hover();
    renderer.render(scene, camera);
  }

  const progress = () => { const ps = story.querySelectorAll(".panel"), y = 68; let p = 0; ps.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.top <= y && i < ps.length - 1) p = i + Math.min(1, (y - r.top) / r.height); }); return p; };
  let smooth = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (story.getBoundingClientRect().bottom < 60) return;
    const p = progress(); smooth = still ? p : smooth + (p - smooth) * .14;
    if (still && p === last) return;
    last = p; draw(smooth, t);
  }
  function size() { W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 1.4 : 2)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); last = -1; }

  ARTA.scene = {
    start() {
      stage = document.getElementById("stage"); story = document.getElementById("story");
      if (!stage) return;
      try { if (!renderer) build(); } catch { return; } // بدون WebGL لوگو می‌ماند
      stage.append(renderer.domElement); stage.classList.add("on");
      ro = new ResizeObserver(size); ro.observe(stage); size();
      story.onpointermove = e => { if (e.pointerType === "touch") return; const r = stage.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = 1 - (e.clientY - r.top) / r.height * 2; mouse.on = true; };
      story.onpointerleave = () => { mouse.on = false; };
      born = performance.now(); smooth = progress(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(raf); ro?.disconnect(); },
    draw,
  };
  ARTA.scene.start();
}
