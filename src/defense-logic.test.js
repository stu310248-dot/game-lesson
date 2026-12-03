import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseGroundBallPlay, choosePrimaryFielder } from './defense-logic.js';

const fielders = [
  { role: 'thirdBase', x: -10.5, z: 5.2, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'firstBase', x: 10.5, z: 5.2, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'shortstop', x: -5.5, z: -1.5, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'secondBase', x: 5.5, z: -1.5, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'leftField', x: -30, z: -23, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'centerField', x: 0, z: -32, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'rightField', x: 30, z: -23, fieldingSpeed: 12.5, reactionDelay: 0.18 },
  { role: 'pitcher', x: 0, z: 0, fieldingSpeed: 13.5, reactionDelay: 0.12 },
  { role: 'catcher', x: 0, z: 25.5, fieldingSpeed: 11.5, reactionDelay: 0.16 }
];

test('ground balls are assigned to an infielder and fly balls to the matching outfielder', () => {
  assert.equal(choosePrimaryFielder(fielders, { x: 9, z: 3 }, true), 'firstBase');
  assert.equal(choosePrimaryFielder(fielders, { x: 0, z: 1 }, true), 'pitcher');
  assert.equal(choosePrimaryFielder(fielders, { x: 0, z: 17 }, true), 'catcher');
  assert.equal(choosePrimaryFielder(fielders, { x: -30, z: -40 }, false), 'leftField');
  assert.equal(choosePrimaryFielder(fielders, { x: 0, z: -45 }, false), 'centerField');
  assert.equal(choosePrimaryFielder(fielders, { x: 30, z: -40 }, false), 'rightField');
});

test('ground-ball defense chooses a double-play force at second with fewer than two outs', () => {
  assert.deepEqual(chooseGroundBallPlay([true, false, false], 0), {
    target: 'second',
    doublePlay: true
  });
  assert.deepEqual(chooseGroundBallPlay([true, true, false], 1), {
    target: 'second',
    doublePlay: true
  });
});

test('loaded bases prioritize a force at home and two outs avoid a double-play call', () => {
  assert.deepEqual(chooseGroundBallPlay([true, true, true], 0), {
    target: 'home',
    doublePlay: false
  });
  assert.deepEqual(chooseGroundBallPlay([true, false, false], 2), {
    target: 'second',
    doublePlay: false
  });
  assert.deepEqual(chooseGroundBallPlay([false, true, false], 0), {
    target: 'first',
    doublePlay: false
  });
});