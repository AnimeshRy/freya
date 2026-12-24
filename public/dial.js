// Turns an <input> inside a .dial into a rotary knob. The input stays the real control:
// typing, arrow keys and form validation all still work; the knob adds dragging.
const SWEEP = 270; // degrees of travel, with the gap at the bottom

export function dial(input, snap = 1) {
  const box = input.closest('.dial');
  const min = Number(input.min), max = Number(input.max);
  const count = Math.min(Math.round((max - min) / snap), 36);
  const share = () => Math.min(1, Math.max(0, ((input.valueAsNumber || min) - min) / (max - min)));

  box.insertAdjacentHTML('afterbegin', `<svg class="knob" viewBox="-50 -50 100 100" aria-hidden="true">
    ${Array.from({ length: count + 1 }, (_, i) => `<line y1="-48" y2="-42.5" transform="rotate(${-SWEEP / 2 + (SWEEP * i) / count})"/>`).join('')}
    <circle class="face" r="36"/><g class="hand"><circle cy="-29" r="2.6"/></g></svg>`);
  const knob = box.querySelector('.knob'), hand = box.querySelector('.hand'), ticks = box.querySelectorAll('line');

  const paint = () => {
    const at = share();
    hand.style.transform = `rotate(${-SWEEP / 2 + SWEEP * at}deg)`;
    ticks.forEach((t, i) => t.classList.toggle('on', i / count <= at + 1e-6));
  };

  const turn = (e, first) => {
    const r = knob.getBoundingClientRect();
    const angle = (Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY) * 180) / Math.PI;
    const to = Math.min(1, Math.max(0, (angle + SWEEP / 2) / SWEEP));
    if (!first && Math.abs(to - share()) > 0.5) return; // crossed the gap: stay at the end stop
    const value = Math.min(max, Math.max(min, Math.round((min + to * (max - min)) / snap) * snap));
    if (value === input.valueAsNumber) return;
    input.value = Number(value.toFixed(2));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  knob.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    input.focus({ preventScroll: true, focusVisible: false });
    knob.setPointerCapture(e.pointerId);
    turn(e, true);
  });
  knob.addEventListener('pointermove', (e) => { if (knob.hasPointerCapture(e.pointerId)) turn(e); });
  input.addEventListener('input', paint);
  paint();
  return paint;
}
