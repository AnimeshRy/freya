// Everything drawn: stand-in landscapes, movers, and the ambient particle layer.

// Smooth curve through the route points (Catmull-Rom as cubic Beziers).
export function smooth(points) {
  let d = `M${points[0]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
}

const mix = (a, b, t) => `color-mix(in oklab, ${b} ${Math.round(t * 100)}%, ${a})`;
const wave = (x, seed) => Math.sin(x / 210 + seed) * 0.5 + Math.sin(x / 83 + seed * 2.3) * 0.3 + Math.sin(x / 31 + seed * 5.1) * 0.2;
// Repeatable pseudo-random jitter, so a scene looks the same on every visit.
const jitter = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

function ridge(left, right, rough, seed, fill) {
  let d = 'M0,900';
  for (let x = 0; x <= 1600; x += 20) d += `L${x},${(left + ((right - left) * x) / 1600 + wave(x, seed) * rough).toFixed(1)}`;
  return `<path d="${d}L1600,900Z" style="fill:${fill}"/>`;
}

function peak([px, py], far, near, snow) {
  const side = (dir, reach, steps) => Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    return [px + dir * reach * t + (jitter(i + dir * 9) - 0.5) * 34, py + (900 - py) * t ** 0.82 + (jitter(i * 3 + dir) - 0.5) * 34];
  });
  const left = side(-1, 760, 16), right = side(1, 520, 14);
  const spine = Array.from({ length: 12 }, (_, i) => [px + (jitter(i * 7) - 0.35) * 90 * (1 + i / 5), py + ((900 - py) * (i + 1)) / 12]);
  const cap = [[px, py], left[0], left[1], [px - 70, py + 105], [px - 38, py + 165], [px - 12, py + 95], [px + 24, py + 180], [px + 50, py + 110], right[1], right[0]];
  return `<polygon points="${[...left].reverse().join(' ')} ${px},${py} ${right.join(' ')}" style="fill:${far}"/>
    <polygon points="${px},${py} ${right.join(' ')} ${[...spine].reverse().join(' ')}" style="fill:${near}" opacity=".55"/>
    <polygon points="${cap.join(' ')}" style="fill:${snow}" opacity=".85"/>`;
}

function landscape({ id, colors: [top, low, far, near], land, route }, place) {
  const key = `${id}-${place}`; // gradient ids must differ per copy, or a hidden copy's win
  const [ex, ey] = route.at(-1);
  const seed = id.length * 1.7 + id.charCodeAt(0);
  let out = `<defs>
    <linearGradient id="sky-${key}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".62" stop-color="${low}"/></linearGradient>
    <radialGradient id="sun-${key}"><stop stop-color="#fff1d0" stop-opacity=".7"/><stop offset=".45" stop-color="#fff1d0" stop-opacity=".2"/><stop offset="1" stop-color="#fff1d0" stop-opacity="0"/></radialGradient>
  </defs><rect width="1600" height="900" fill="url(#sky-${key})"/>`;

  if (land === 'space') {
    for (let i = 0; i < 160; i++) out += `<circle cx="${jitter(i) * 1600}" cy="${jitter(i + 500) * 900}" r="${0.6 + jitter(i + 900) * 1.5}" fill="#fff" opacity="${0.25 + jitter(i + 70) * 0.6}"/>`;
    return out + `<circle cx="170" cy="800" r="120" fill="#8d8aa3"/><circle cx="205" cy="825" r="112" fill="#4c4a66"/>
      <g transform="translate(${ex + 60},${ey - 40}) rotate(-18)"><ellipse rx="225" ry="48" fill="none" stroke="#e6c79c" stroke-width="16" opacity=".45"/>
      <circle r="112" fill="#d08a6a"/><path d="M-110,-18Q0,16 110,-18M-104,38Q0,70 104,38" stroke="#f0bd92" stroke-width="13" fill="none" opacity=".5"/>
      <path d="M-225,0A225,48 0 0 0 225,0" fill="none" stroke="#e6c79c" stroke-width="16" opacity=".8"/></g>`;
  }

  if (id !== 'deep-sea') out += `<circle cx="${ex - 120}" cy="${Math.min(ey, 330)}" r="420" fill="url(#sun-${key})"/>`;

  if (land === 'sea') {
    const horizon = id === 'deep-sea' ? 90 : 340;
    if (id !== 'deep-sea') out += ridge(horizon - 18, horizon - 40, 26, seed, mix(low, far, 0.45));
    for (let i = 0; i < 8; i++) {
      const y = horizon + ((900 - horizon) * i) / 8;
      out += ridge(y, y, 5 + i * 2.5, seed + i * 3, mix(far, id === 'shoreline' ? '#174a63' : near, i / 8));
    }
    if (id === 'shoreline') out += `<path d="M0,560C180,600 330,690 520,730S760,860 800,900H0Z" fill="#f4e6cb" opacity=".55"/><path d="M0,585C170,622 310,708 495,748S715,865 750,900H0Z" fill="${near}"/>`;
    if (id === 'lighthouse') out += `<path d="M1300,${ey + 8}q40,-52 110,-50t150,58z" fill="#1a2b38"/><path d="M1424,${ey - 40}l7,-112h22l7,112z" fill="#efe4d6"/><path d="M1427,${ey - 88}h30l2,20h-34z" fill="#c25a4c"/><rect x="1431" y="${ey - 170}" width="22" height="18" fill="#ffe39a"/><path d="M1427,${ey - 170}l15,-14 15,14z" fill="#c25a4c"/><circle cx="1442" cy="${ey - 161}" r="190" fill="url(#sun-${key})"/>`;
    if (id === 'deep-sea') {
      for (let i = 0; i < 5; i++) out += `<polygon points="${420 + i * 190},0 ${500 + i * 190},0 ${380 + i * 230},900 ${180 + i * 230},900" fill="#bff" opacity=".045"/>`;
      out += ridge(850, 790, 34, 4, '#050f1d');
      for (let i = 0; i < 26; i++) out += `<circle cx="${1080 + jitter(i) * 420}" cy="${795 + jitter(i + 40) * 60}" r="${7 + jitter(i + 80) * 17}" fill="${['#ff8f7a', '#ffc46b', '#7be0c8', '#c98bff'][i % 4]}" opacity=".7"/>`;
      out += `<circle cx="${ex}" cy="${ey}" r="300" fill="url(#sun-${key})" opacity=".5"/>`;
    }
    return out;
  }

  const mountain = land === 'mountain';
  for (let i = 0; i < 3; i++) out += ridge(400 + i * 60, 330 + i * 55, mountain ? 80 : 46, seed + i * 4, mix(low, far, 0.3 + i * 0.25));
  if (mountain) out += peak([ex, ey - 6], mix(far, near, 0.25), near, '#eef0f5');
  for (let i = 0; i < 6; i++) out += ridge(570 + i * 55, (mountain ? 640 : ey + 10) + i * (mountain ? 50 : 72), 34 - i * 2, seed + i * 2.6, mix(far, near, 0.2 + i * 0.16));
  return out;
}

// The picture for a scene, as SVG contents on a 1600x900 canvas. `place` names where this copy is shown.
export const picture = (scene, place) => scene.image
  ? `<image href="${place === 'thumb' ? scene.image.replace('.webp', '-thumb.webp') : scene.image}" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/>`
  : landscape(scene, place);

// Dusk to night to dawn, as a colour multiplied over the picture.
const LIGHT = [[255, 236, 226], [104, 118, 178], [255, 240, 222]];
function lightAt(p) {
  const [a, b, t] = p < 0.5 ? [LIGHT[0], LIGHT[1], p * 2] : [LIGHT[1], LIGHT[2], p * 2 - 1];
  const eased = t * t * (3 - 2 * t);
  return `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * eased))})`;
}

// Puts a scene into an <svg> and returns draw(progress), which moves everything along the route.
export function mount(svg, scene, place) {
  const [ex, ey] = scene.route.at(-1), d = smooth(scene.route);
  svg.innerHTML = `${picture(scene, place)}
    <rect class="light" width="1600" height="900"/>
    <path class="route" d="${d}"/>
    <circle class="halo" cx="${ex}" cy="${ey}" r="13" fill="none" stroke="#ffe6b0" stroke-width="3"/>
    <path class="trail" d="${d}" stroke-width="16" opacity=".2"/><path class="trail" d="${d}" stroke-width="4"/>
    <defs><radialGradient id="glow-${place}"><stop stop-color="#ffdf9a" stop-opacity=".75"/><stop offset="1" stop-color="#ffdf9a" stop-opacity="0"/></radialGradient></defs>
    <g class="mover"><circle class="halo" r="75" fill="url(#glow-${place})"/><g class="bob">${movers[scene.mover]}</g></g>`;
  const trails = svg.querySelectorAll('.trail'), mover = svg.querySelector('.mover'), light = svg.querySelector('.light');
  const path = trails[0], length = path.getTotalLength();
  return (progress) => {
    const done = length * progress, p = path.getPointAtLength(done);
    for (const t of trails) t.style.strokeDasharray = `${done} ${length + 50}`;
    // Look a little way ahead so small wiggles in the route do not flip the mover.
    const dx = path.getPointAtLength(Math.min(length, done + 40)).x - path.getPointAtLength(Math.max(0, done - 40)).x;
    mover.setAttribute('transform', `translate(${p.x},${p.y}) scale(${dx < 0 ? -1 : 1},1)`);
    light.style.fill = lightAt(progress);
  };
}

// Drawn facing right, centred on 0,0, about 60 units wide.
export const movers = {
  light: '<circle r="9" fill="#fff6d8"/><circle r="15" fill="none" stroke="#ffd98a" stroke-width="2" opacity=".7"/>',
  turtle: '<path d="M14,-14Q24,-34 34,-27Q30,-12 18,-8M14,14Q24,34 34,27Q30,12 18,8M-18,-12Q-30,-24 -33,-15L-22,-6M-18,12Q-30,24 -33,15L-22,6" fill="#7fa35f"/><ellipse cx="33" rx="10" ry="7.5" fill="#8fb36b"/><ellipse rx="26" ry="20" fill="#4d6b3c"/><path d="M-12,-9L0,-14 12,-9 12,9 0,14 -12,9ZM-26,0H-12M12,0H26M0,-20V-14M0,20V14" fill="none" stroke="#a9c47f" stroke-width="2.5"/>',
  boat: '<path d="M-30,8H32Q24,24 14,24H-18Q-27,20 -30,8Z" fill="#7a4a36"/><path d="M0,8V-46" stroke="#e9d9c0" stroke-width="3"/><path d="M4,-44Q34,-18 31,3H4Z" fill="#fff3df"/><path d="M-4,-36Q-22,-14 -21,3H-4Z" fill="#f0c998"/>',
  car: '<path d="M30,-2L120,-20V24L30,8Z" fill="#ffe9a8" opacity=".22"/><path d="M-32,8V-2Q-30,-7 -20,-8L-11,-20H10L21,-8Q32,-6 33,2V8Z" fill="#d8574a"/><path d="M-14,-8L-8,-16H0V-8ZM4,-8V-16H8L15,-8Z" fill="#bfe0ee"/><circle cx="-17" cy="9" r="7" fill="#1b1b22"/><circle cx="18" cy="9" r="7" fill="#1b1b22"/><circle cx="31" cy="0" r="3" fill="#fff3c4"/>',
  train: '<rect x="-74" y="-16" width="46" height="24" rx="4" fill="#a83e3a"/><rect x="-25" y="-16" width="60" height="24" rx="4" fill="#c4504a"/><path d="M35,-16Q50,-8 50,8H30V-16Z" fill="#c4504a"/><path d="M-68,-10h10v8h-10zM-52,-10h10v8h-10zM-18,-10h10v8h-10zM-2,-10h10v8h-10zM14,-10h10v8h-10z" fill="#ffe7a6"/><path d="M-74,4H49" stroke="#f3e2c7" stroke-width="2"/><g fill="#23222b"><circle cx="-64" cy="10" r="4"/><circle cx="-38" cy="10" r="4"/><circle cx="-14" cy="10" r="4"/><circle cx="26" cy="10" r="4"/></g>',
  balloon: '<path d="M0,-58C-34,-58 -40,-20 -9,8H9C40,-20 34,-58 0,-58Z" fill="#e0664f"/><path d="M0,-58C-15,-56 -17,-16 -4,8H4C17,-16 15,-56 0,-58Z" fill="#ffd9a0"/><path d="M-8,8L-6,20M8,8L6,20" stroke="#4a342b" stroke-width="1.5"/><rect x="-8" y="19" width="16" height="12" rx="2" fill="#8a5a3b"/>',
  canoe: '<path d="M-38,-2Q0,10 38,-2Q30,16 0,16T-38,-2Z" fill="#a9622f"/><path d="M-3,4V-10" stroke="#35506b" stroke-width="12" stroke-linecap="round"/><circle cx="-3" cy="-24" r="7" fill="#e8b88f"/><path d="M-12,-26H6L-3,-34Z" fill="#e2c26b"/><path d="M10,-22L-12,22" stroke="#e8d3ae" stroke-width="3" stroke-linecap="round"/>',
  camel: '<path d="M-24,4Q-24,-10 -14,-11Q-10,-25 -3,-12Q3,-27 11,-12Q19,-8 21,-14Q23,-28 30,-31L40,-28V-23H32Q31,-2 19,6Z" fill="#d7a566"/><path d="M-19,2V26M-12,4V26M11,4V26M18,2V26" stroke="#b98549" stroke-width="4"/><path d="M-13,-12Q0,-6 12,-12L11,0H-12Z" fill="#a93f45"/>',
  lantern: '<path d="M0,-30V-22" stroke="#e8d3ae" stroke-width="2"/><rect x="-9" y="-23" width="18" height="4" fill="#5a2b24"/><path d="M-11,-19H11Q19,-4 11,11H-11Q-19,-4 -11,-19Z" fill="#ff9d52"/><path d="M-4,-19Q-8,-4 -4,11M4,-19Q8,-4 4,11" stroke="#c9552f" fill="none" stroke-width="1.5"/><ellipse cy="-4" rx="6" ry="10" fill="#fff0b5"/><rect x="-9" y="11" width="18" height="4" fill="#5a2b24"/>',
  submarine: '<path d="M36,-6L130,-36V40L36,8Z" fill="#fff2b0" opacity=".16"/><path d="M-6,-14V-28H12V-14M5,-28V-36H13" fill="#e2a92f" stroke="#e2a92f" stroke-width="3"/><rect x="-36" y="-15" width="74" height="31" rx="15.5" fill="#f5c243"/><path d="M-36,0L-48,-12V12Z" fill="#c98d1e"/><g fill="#d5f4ff" stroke="#a87414" stroke-width="2"><circle cx="-14" r="5.5"/><circle cx="4" r="5.5"/><circle cx="22" r="5.5"/></g>',
  probe: '<path d="M-40,-6H-14V6H-40ZM14,-6H40V6H14Z" fill="#4f7fd0"/><path d="M-31,-6V6M-23,-6V6M23,-6V6M31,-6V6" stroke="#a9c8ff"/><path d="M-14,0H14" stroke="#ddd" stroke-width="3"/><rect x="-9" y="-9" width="18" height="18" rx="2" fill="#d9b45c"/><path d="M-13,-18Q0,-6 13,-18Z" fill="#f1f1f5"/><path d="M0,-14V-26" stroke="#f1f1f5" stroke-width="2"/><circle cy="-27" r="2.5" fill="#ff7466"/>',
  cyclist: '<g fill="none" stroke="#20202a" stroke-width="3"><circle cx="-18" cy="12" r="12"/><circle cx="19" cy="12" r="12"/></g><path d="M-18,12L-8,-6H13L1,12ZM13,-6L19,12M-8,-6L1,12M13,-6L11,-13H18" fill="none" stroke="#e9e0d0" stroke-width="2.5"/><path d="M-8,-11L2,-28L14,-14" fill="none" stroke="#d8574a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8,-9L4,-1L1,12" fill="none" stroke="#2e3f5c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="-38" r="7" fill="#e8b88f"/><path d="M-1,-39Q6,-51 15,-40Z" fill="#f3d36b"/>',
};

// n: count, r: radius range, v: drift in px/s, a: opacity, twinkle: fades in and out, blob/streak/leaf: shape
export const effects = {
  snow: { n: 90, r: [0.8, 2.6], v: [-14, 22], color: '255,255,255', a: 0.7 },
  glints: { n: 80, r: [6, 22], v: [5, 0], color: '255,240,210', a: 0.35, twinkle: 1, streak: 1, from: 0.45 },
  stars: { n: 110, r: [0.6, 1.7], v: [0, 0], color: '255,255,255', a: 0.9, twinkle: 1, to: 0.42 },
  mist: { n: 9, r: [170, 340], v: [7, 0], color: '225,232,240', a: 0.1, blob: 1, from: 0.35 },
  clouds: { n: 10, r: [140, 300], v: [10, 0], color: '255,244,234', a: 0.13, blob: 1, to: 0.65 },
  sand: { n: 100, r: [4, 16], v: [70, -4], color: '255,214,160', a: 0.28, streak: 1, from: 0.4 },
  fireflies: { n: 45, r: [1.3, 2.8], v: [6, -5], color: '255,226,120', a: 0.95, twinkle: 1, from: 0.4 },
  bubbles: { n: 55, r: [1.5, 5], v: [2, -26], color: '200,240,255', a: 0.4 },
  leaves: { n: 34, r: [3, 6], v: [-24, 24], color: '232,140,70', a: 0.8, leaf: 1 },
};

// Runs a scene's particles on a canvas. Returns a function that stops it.
export function ambient(canvas, name) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const { n, r, v, color, a, twinkle, streak, blob, leaf, from = 0, to = 1 } = effects[name];
  const g = canvas.getContext('2d');
  const bits = Array.from({ length: n }, () => ({
    x: Math.random(), y: Math.random(), r: r[0] + Math.random() * (r[1] - r[0]), p: Math.random() * 6.28, s: 0.6 + Math.random() * 0.8,
  }));
  let frame, last = 0;
  const wrap = (x) => ((x % 1) + 1) % 1;
  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return; // about 30 fps: it runs for hours
    last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight, t = now / 1000;
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    g.clearRect(0, 0, w, h);
    for (const b of bits) {
      const pad = b.r * 2;
      const x = wrap(b.x + (v[0] * b.s * t) / w) * (w + 2 * pad) - pad + (leaf ? Math.sin(t * b.s + b.p) * 18 : 0);
      const y = (from + wrap(b.y + (v[1] * b.s * t) / h) * (to - from)) * (h + 2 * pad) - pad;
      const alpha = a * (twinkle ? 0.5 + 0.5 * Math.sin(t * b.s * 1.4 + b.p) : 1);
      g.fillStyle = `rgba(${color},${alpha})`;
      g.beginPath();
      if (blob) {
        const fade = g.createRadialGradient(x, y, 0, x, y, b.r);
        fade.addColorStop(0, `rgba(${color},${alpha})`);
        fade.addColorStop(1, `rgba(${color},0)`);
        g.fillStyle = fade;
        g.arc(x, y, b.r, 0, 6.29);
      } else if (streak) g.ellipse(x, y, b.r, 0.9, 0, 0, 6.29);
      else if (leaf) g.ellipse(x, y, b.r, b.r * 0.45, t * b.s + b.p, 0, 6.29);
      else g.arc(x, y, b.r, 0, 6.29);
      g.fill();
    }
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); g.clearRect(0, 0, canvas.width, canvas.height); };
}
