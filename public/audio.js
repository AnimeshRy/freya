// Brown noise and chimes are generated here; music is a shuffled playlist of files.
export const tracks = ['assets/music/meditation-1.mp3', 'assets/music/meditation-2.mp3', 'assets/music/dreamscape.mp3'];

const RAMP = 0.4; // seconds; avoids clicks when a level changes
let ctx, noise, out, player, queue = [];
let levels = { noise: 0.5, music: 0.4, muted: false };
let playing = false;

// 20 s of brown noise whose tail is blended into its head, so the loop has no seam.
function brownNoise() {
  const rate = ctx.sampleRate, n = rate * 20, fade = rate;
  const buffer = ctx.createBuffer(2, n, rate);
  for (let c = 0; c < 2; c++) {
    const raw = new Float32Array(n + fade);
    for (let i = 0, last = 0; i < raw.length; i++) raw[i] = 3.5 * (last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02);
    const data = buffer.getChannelData(c);
    data.set(raw.subarray(0, n));
    for (let i = 0; i < fade; i++) {
      const t = ((i / fade) * Math.PI) / 2;
      data[i] = raw[i] * Math.sin(t) + raw[n + i] * Math.cos(t);
    }
  }
  return buffer;
}

function next() {
  if (!queue.length) queue = tracks.map((t) => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  player.src = queue.pop();
  if (playing) player.play().catch(() => {});
}

function setup() {
  ctx = new AudioContext();
  out = ctx.createGain();
  out.connect(ctx.destination);
  noise = ctx.createGain();
  noise.gain.value = 0;
  noise.connect(out);
  const source = ctx.createBufferSource();
  source.buffer = brownNoise();
  source.loop = true;
  source.connect(noise);
  source.start();
  player = new Audio();
  player.addEventListener('ended', next);
  let failures = 0;
  player.addEventListener('playing', () => { failures = 0; });
  player.addEventListener('error', () => { if (++failures < tracks.length) next(); });
  next();
}

function apply() {
  if (!ctx) return;
  out.gain.setTargetAtTime(levels.muted ? 0 : 1, ctx.currentTime, RAMP / 3);
  noise.gain.setTargetAtTime(playing ? levels.noise ** 2 : 0, ctx.currentTime, RAMP / 3);
  player.volume = levels.music ** 2;
  player.muted = levels.muted;
  if (playing && levels.music > 0) player.play().catch(() => {});
  else player.pause();
}

export function setLevels(next) { levels = next; apply(); }

// Call from a click or key press: browsers refuse to start sound otherwise.
export function play() {
  if (!ctx) setup();
  ctx.resume();
  playing = true;
  apply();
}

export function stop() { playing = false; apply(); }

export function chime(phase) {
  if (!ctx) return;
  const notes = { focus: [392, 493.9, 587.3], rest: [329.6, 392, 493.9], done: [392, 493.9, 587.3, 784] }[phase];
  notes.forEach((hz, i) => {
    const start = ctx.currentTime + 0.05 + i * 0.16;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.2);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + 3.3);
  });
}
