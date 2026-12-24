import { at, advance, totalMs, validSession, validSettings, LIMITS, COUNTDOWN, MIN } from './timer.js';
import { scenes } from './scenes.js';
import { picture, smooth, mount, ambient } from './art.js';
import { dial } from './dial.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const home = $('home'), trip = $('trip'), view = $('session');

const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked: runs without memory */ } };

const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const duration = (ms) => {
  const m = Math.round(ms / MIN), h = Math.floor(m / 60);
  return [h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ');
};

const timeOf = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const icon = (button, name, label) => {
  button.querySelector('use').setAttribute('href', `#i-${name}`);
  if (label) button.ariaLabel = button.title = label;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Swaps views, letting the preview grow into the trip where the browser can.
const swap = (change) => (document.startViewTransition && !calm.matches ? document.startViewTransition(change) : change());

let session = null; // { scene, focus, rest, rounds, elapsed, seen, paused }
let timer, stopAmbient, draw, lastPhase, lastSecond;

// ---- Home ----

$('gallery').insertAdjacentHTML('beforeend', scenes.map((s) => `<label class="card">
  <input type="radio" name="scene" value="${s.id}" required>
  <span class="well"><svg viewBox="0 0 1600 900" aria-hidden="true">${picture(s, 'thumb')}<path class="route" d="${smooth(s.route)}"/><path class="trail" pathLength="1" stroke-width="7" d="${smooth(s.route)}"/></svg>
  <span class="tick"><svg aria-hidden="true"><use href="#i-check"/></svg></span></span>
  <b>${s.name}</b><small>${s.from} to ${s.to.toLowerCase()}</small></label>`).join(''));

const settings = () => Object.fromEntries(Object.keys(LIMITS).map((k) => [k, trip[k].valueAsNumber]));
const NAMES = { focus: 'Focus', rest: 'Break', rounds: 'Rounds' };

function showTrip() {
  const s = settings(), total = $('total');
  for (const chip of document.querySelectorAll('.chip')) chip.ariaPressed = chip.dataset.preset === `${s.focus},${s.rest}`;
  if (!validSettings(s)) {
    const [key, [min, max]] = Object.entries(LIMITS).find(([k, [lo, hi]]) => !(Number.isInteger(s[k]) && s[k] >= lo && s[k] <= hi));
    total.textContent = `${NAMES[key]} must be a whole number from ${min} to ${max}`;
    return;
  }
  const now = Date.now(), all = totalMs(s);
  total.innerHTML = `<b>${duration(all)}</b> Arrive at ${timeOf(now + all)}`;
  $('close-line').textContent = `Start now and you arrive at ${timeOf(now + all)}.`;
  showProfile(s, now, all);
}

// Distance over time: climbs during focus, flat during breaks.
function showProfile(s, now, all) {
  let moving = '', resting = '', labels = '';
  const point = (ms) => `${(ms / all) * 1000},${300 - at(s, ms).progress * 300}`;
  for (let i = 0; i < s.rounds; i++) {
    const leave = i * (s.focus + s.rest) * MIN, stop = leave + s.focus * MIN;
    moving += `M${point(leave)}L${point(stop)}`;
    if (i === s.rounds - 1) break;
    resting += `M${point(stop)}L${point(stop + s.rest * MIN)}`;
    if (s.rounds <= 4) labels += `<p class="stop" style="left:${(stop / all) * 100}%;top:${100 - at(s, stop).progress * 100}%"><b>${timeOf(now + stop)}</b>Rest ${s.rest} min</p>`;
  }
  $('profile').innerHTML = `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path class="rest" d="${resting}"/><path d="${moving}"/></svg>
    <p class="start"><b>${timeOf(now)}</b>Leave</p>${labels}<p class="end"><b>${timeOf(now + all)}</b>Arrive</p>`;
}

// The preview runs the trip on the dials, squeezed into PREVIEW ms.
const PREVIEW = 40_000;
let previewFrame, stopPreviewAir = () => {};
function preview() {
  const scene = scenes.find((x) => x.id === trip.scene.value);
  $('place-name').textContent = scene.name;
  $('place-route').textContent = `${scene.from} to ${scene.to.toLowerCase()}`;
  stopPreview();
  const drawPreview = mount($('preview'), scene, 'preview');
  if (calm.matches) return drawPreview(0.6);
  stopPreviewAir = ambient($('preview-air'), scene.effect);
  const began = performance.now() - PREVIEW * 0.12; // open with some trail already behind
  let last = 0;
  const step = (now) => {
    previewFrame = requestAnimationFrame(step);
    if (now - last < 32) return;
    last = now;
    const s = settings();
    if (validSettings(s)) drawPreview(at(s, (((now - began) % PREVIEW) / PREVIEW) * totalMs(s)).progress);
  };
  previewFrame = requestAnimationFrame(step);
}
function stopPreview() {
  cancelAnimationFrame(previewFrame);
  stopPreviewAir();
  stopPreviewAir = () => {};
}

function showHome() {
  view.hidden = true;
  home.hidden = false;
  document.title = 'Freya';
  showTrip();
  preview();
}

function flip(by) {
  const i = scenes.findIndex((s) => s.id === trip.scene.value);
  trip.scene.value = scenes[(i + by + scenes.length) % scenes.length].id;
  preview();
}

for (const [key, [min, max]] of Object.entries(LIMITS)) Object.assign(trip[key], { min, max });
{
  const saved = load('settings');
  const start = validSettings(saved) ? saved : { focus: 50, rest: 10, rounds: 3 };
  for (const key of Object.keys(LIMITS)) trip[key].value = start[key];
  trip.scene.value = scenes.some((s) => s.id === saved?.scene) ? saved.scene : scenes[0].id;
}
const paintTimes = [dial(trip.focus, 5), dial(trip.rest), dial(trip.rounds)];

trip.addEventListener('input', (e) => (e.target.name === 'scene' ? preview() : showTrip()));
setInterval(() => { if (!home.hidden) showTrip(); }, 30_000); // keep the arrival time current
$('prev').addEventListener('click', () => flip(-1));
$('next').addEventListener('click', () => flip(1));
// Choosing a card by pointer brings the preview back into view; arrow keys must not scroll away.
$('gallery').addEventListener('click', (e) => { if (e.detail && e.target.closest('.card')) $('top').scrollIntoView(); });
trip.addEventListener('click', (e) => {
  const preset = e.target.dataset.preset?.split(',');
  if (!preset) return;
  [trip.focus.value, trip.rest.value] = preset;
  paintTimes.forEach((paint) => paint());
  showTrip();
});
trip.addEventListener('submit', (e) => {
  e.preventDefault();
  const chosen = { scene: trip.scene.value, ...settings() };
  save('settings', chosen);
  hearing(false);
  audio.play();
  scrollTo({ top: 0, behavior: 'instant' });
  swap(() => open({ ...chosen, elapsed: -COUNTDOWN, seen: Date.now(), paused: false }));
});

// ---- Session ----

function open(s) {
  clearInterval(timer); // a double click on Start opens twice
  stopAmbient?.();
  session = s;
  const scene = scenes.find((x) => x.id === s.scene);
  stopPreview();
  home.hidden = true;
  view.hidden = false;
  draw = mount($('stage'), scene, 'stage');
  $('bar').innerHTML = '<i></i>'.repeat(s.rounds);
  $('arrival').hidden = true;
  $('controls').hidden = false;
  lastPhase = at(s).phase;
  lastSecond = null;
  stopAmbient = ambient($('ambient'), scene.effect);
  timer = setInterval(tick, 250);
  tick();
  wake();
  if (session) keepAwake(!session.paused);
}

function close() {
  clearInterval(timer);
  stopAmbient();
  audio.stop();
  session = null;
  save('session', null);
  keepAwake(false);
}

function tick() {
  const wasPaused = session.paused;
  advance(session, Date.now());
  if (session.paused && !wasPaused) { audio.stop(); keepAwake(false); }
  const now = at(session);
  const second = Math.ceil(now.left / 1000);
  if (second !== lastSecond) save('session', session);
  lastSecond = second;
  if (now.phase !== lastPhase) audio.chime(now.phase);
  lastPhase = now.phase;
  render(now);
  if (now.phase === 'done') {
    $('summary').textContent = `${duration(session.focus * session.rounds * MIN)} of focus`;
    close();
    $('arrival').hidden = false;
    $('controls').hidden = true;
    $('hint').hidden = true;
    if ($('leave').open) $('leave').close();
    $('again').focus({ focusVisible: false });
  }
}

function render(now) {
  const { phase, round, left, progress } = now;
  const label = session.paused ? 'Paused' : { ready: 'Setting off', focus: 'Focus', rest: 'Break', done: 'Arrived' }[phase];
  const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  set('phase', label);
  set('clock', clock(left));
  set('where', `${Math.floor(progress * 100)}% there · Round ${round} of ${session.rounds}`);
  icon($('pause'), session.paused ? 'play' : 'pause', session.paused ? 'Resume' : 'Pause');
  $('skip').hidden = phase !== 'rest';
  document.title = `${clock(left)} ${label} · Freya`;
  [...$('bar').children].forEach((seg, i) => seg.style.setProperty('--fill', `${Math.min(1, Math.max(0, progress * session.rounds - i)) * 100}%`));
  draw(progress);
}

// ---- Controls ----

function setPaused(paused) {
  tick();
  if (!session) return; // that tick was the arrival
  session.paused = paused;
  session.seen = Date.now();
  if (paused) audio.stop(); else audio.play();
  keepAwake(!paused);
  save('session', session);
  render(at(session));
}

$('pause').addEventListener('click', () => setPaused(!session.paused));
$('skip').addEventListener('click', () => {
  const now = at(session);
  if (now.phase !== 'rest') return;
  session.elapsed += now.left;
  tick();
});
$('end').addEventListener('click', () => { $('leave').returnValue = ''; $('leave').showModal(); });
$('leave').addEventListener('close', () => {
  if ($('leave').returnValue !== 'end' || !session) return;
  close();
  swap(showHome);
});
$('again').addEventListener('click', () => swap(showHome));
$('full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
const showFull = () => (document.fullscreenElement ? icon($('full'), 'shrink', 'Exit fullscreen') : icon($('full'), 'expand', 'Fullscreen'));
document.addEventListener('fullscreenchange', showFull);
showFull();

const storedLevels = load('levels') ?? {};
const level = (v, fallback) => (Number.isFinite(v) && v >= 0 && v <= 1 ? v : fallback);
const levels = { noise: level(storedLevels.noise, 0.5), music: level(storedLevels.music, 0.4), muted: storedLevels.muted === true };
const knobs = [...document.querySelectorAll('[data-level]')];
for (const k of knobs) k.value = levels[k.dataset.level];
const paintLevels = knobs.map((k) => dial(k, 0.02));
function showLevels() {
  for (const k of knobs) k.value = levels[k.dataset.level];
  paintLevels.forEach((paint) => paint());
  icon($('mute'), levels.muted ? 'muted' : 'sound', levels.muted ? 'Unmute' : 'Mute');
  audio.setLevels(levels);
  save('levels', levels);
}
for (const k of knobs) k.addEventListener('input', () => { levels[k.dataset.level] = k.valueAsNumber; showLevels(); });
$('mute').addEventListener('click', () => { levels.muted = !levels.muted; showLevels(); });
showLevels();

// Hear the mix from the home page.
let listening = false;
function hearing(on) {
  listening = on;
  icon($('listen'), on ? 'pause' : 'play');
  $('listen').querySelector('span').textContent = on ? 'Stop' : 'Listen';
}
$('listen').addEventListener('click', () => {
  hearing(!listening);
  if (!listening) return audio.stop();
  if (levels.muted) { levels.muted = false; showLevels(); }
  audio.play();
});

// Fade the controls when the pointer rests.
let idle;
function wake() {
  view.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => { if (session && !session.paused) view.classList.add('idle'); }, 3000);
}
for (const type of ['pointermove', 'pointerdown', 'keydown']) document.addEventListener(type, wake);

// Keep the screen on while travelling. The browser drops the lock whenever the tab is hidden.
let lock;
async function keepAwake(on) {
  try {
    if (!on) { await lock?.release(); lock = null; }
    else if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen');
  } catch { /* refused, e.g. on low battery */ }
}
document.addEventListener('visibilitychange', () => {
  if (!session) return;
  tick();
  if (session && !document.hidden) keepAwake(!session.paused);
});
addEventListener('pagehide', () => { if (session) { tick(); if (session) save('session', session); } });

// ---- Start up ----

const params = new URLSearchParams(location.search);
const saved = load('session');
if (params.has('trace')) {
  import('./trace.js').then((m) => m.trace(scenes.find((s) => s.id === params.get('trace')) ?? scenes[0]));
} else if (validSession(saved) && scenes.some((s) => s.id === saved.scene)) {
  open(saved);
  if (session && !session.paused) {
    $('hint').hidden = false;
    const resume = () => {
      $('hint').hidden = true;
      if (session && !session.paused) audio.play();
      for (const type of ['click', 'keydown']) document.removeEventListener(type, resume);
    };
    for (const type of ['click', 'keydown']) document.addEventListener(type, resume);
  }
} else showHome();
