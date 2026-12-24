import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { at, advance, totalMs, validSession, validSettings, MIN } from '../public/timer.js';
import { scenes } from '../public/scenes.js';
import { movers, effects } from '../public/art.js';
import { tracks } from '../public/audio.js';

const s = { focus: 50, rest: 10, rounds: 3 };

test('phases, rest stops and arrival', () => {
  assert.equal(totalMs(s), 170 * MIN);
  assert.deepEqual(at(s, -5000), { phase: 'ready', round: 1, left: 5000, progress: 0 });
  assert.deepEqual(at(s, 0), { phase: 'focus', round: 1, left: 50 * MIN, progress: 0 });
  assert.equal(at(s, 25 * MIN).progress, 1 / 6);
  assert.deepEqual(at(s, 50 * MIN), { phase: 'rest', round: 1, left: 10 * MIN, progress: 1 / 3 });
  assert.equal(at(s, 59 * MIN).progress, 1 / 3);
  assert.deepEqual(at(s, 60 * MIN), { phase: 'focus', round: 2, left: 50 * MIN, progress: 1 / 3 });
  assert.equal(at(s, 110 * MIN).progress, 2 / 3);
  assert.equal(at(s, 170 * MIN - 1).phase, 'focus');
  assert.deepEqual(at(s, 170 * MIN), { phase: 'done', round: 3, left: 0, progress: 1 });
});

test('a single round has no break', () => {
  const one = { focus: 25, rest: 5, rounds: 1 };
  assert.equal(totalMs(one), 25 * MIN);
  assert.equal(at(one, 25 * MIN).phase, 'done');
});

test('advance follows the clock, and pauses after a long gap', () => {
  const run = { ...s, elapsed: 0, seen: 0, paused: false };
  advance(run, 60_000); // a throttled background tick
  assert.equal(run.elapsed, 60_000);
  advance(run, 50_000); // clock moved backwards
  assert.equal(run.elapsed, 60_000);
  advance(run, 50_000 + 10 * MIN);
  assert.equal(run.paused, true);
  assert.equal(run.elapsed, 60_000);
  advance(run, 50_000 + 11 * MIN); // paused time never counts
  assert.equal(run.elapsed, 60_000);
});

test('bad settings and saved sessions are rejected', () => {
  assert.ok(validSettings(s));
  for (const bad of [null, {}, { ...s, focus: 0 }, { ...s, focus: 1.5 }, { ...s, rounds: 9 }, { ...s, rest: '10' }])
    assert.equal(validSettings(bad), false);
  assert.ok(validSession({ ...s, elapsed: 1, seen: 1, paused: false }));
  assert.equal(validSession({ ...s, elapsed: null, seen: 1, paused: false }), false);
});

test('every scene is complete and its route survives cropping', () => {
  assert.equal(new Set(scenes.map((x) => x.id)).size, 12);
  for (const x of scenes) {
    assert.ok(movers[x.mover], `${x.id}: mover`);
    assert.ok(effects[x.effect], `${x.id}: effect`);
    if (x.image) assert.ok(existsSync(new URL(`../public/${x.image}`, import.meta.url)), `${x.id}: image file`);
    for (const [px, py] of x.route) assert.ok(px >= 200 && px <= 1400 && py >= 110 && py <= 790, `${x.id}: ${px},${py}`);
  }
});

test('every listed track exists', () => {
  assert.ok(tracks.length);
  for (const t of tracks) assert.ok(existsSync(new URL(`../public/${t}`, import.meta.url)), t);
});
