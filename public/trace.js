// Route tracing: open /?trace=<scene id>, click along the picture, copy the points into scenes.js.
import { picture, smooth } from './art.js';

export function trace(scene) {
  let points = [];
  document.body.innerHTML = `<div id="tracer"><svg viewBox="0 0 1600 900">${picture(scene, 'trace')}
    <rect x="200" y="110" width="1200" height="680" fill="none" stroke="#fff" stroke-dasharray="8 8" opacity=".6"/>
    <path class="trail" stroke-width="4"/></svg>
    <div><button class="pill">Undo</button><textarea readonly aria-label="Route points"></textarea><span>Stay inside the dashed box, start to finish.</span></div></div>`;
  const svg = document.querySelector('#tracer svg');
  const show = () => {
    svg.querySelector('.trail').setAttribute('d', points.length ? smooth(points) : '');
    document.querySelector('textarea').value = `route: ${JSON.stringify(points)}`;
  };
  svg.addEventListener('click', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    points.push([Math.round(p.x), Math.round(p.y)]);
    show();
  });
  document.querySelector('#tracer button').addEventListener('click', () => { points.pop(); show(); });
  show();
}
