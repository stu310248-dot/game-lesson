import test from 'node:test';
import assert from 'node:assert/strict';
import { MatchEngine } from './match-engine.js';

function gameWithRunners(bases, outs = 0) {
  const game = new MatchEngine(() => {});
  game.bases = [...bases];
  game.outs = outs;
  return game;
}

test('雙殺後二壘與三壘跑者留在原壘，不會被錯誤推進', () => {
  const game = gameWithRunners([true, true, true], 0);
  assert.equal(game.groundBallOut({ target: 'second', doublePlay: true }), true);
  assert.equal(game.outs, 2);
  assert.deepEqual(game.bases, [false, true, true]);
});

test('只有一壘跑者時完成雙殺後三個壘包皆空', () => {
  const game = gameWithRunners([true, false, false], 0);
  assert.equal(game.groundBallOut({ target: 'second', doublePlay: true }), true);
  assert.equal(game.outs, 2);
  assert.deepEqual(game.bases, [false, false, false]);
});

test('一出局且一、二壘有人時雙殺後保留二壘跑者', () => {
  const game = gameWithRunners([true, true, false], 1);
  assert.equal(game.groundBallOut({ target: 'second', doublePlay: true }), true);
  assert.equal(game.outs, 0);
  assert.equal(game.half, '下');
  assert.deepEqual(game.bases, [false, false, false]);
});

test('雙殺後維持打者次序與好壞球重置', () => {
  const game = gameWithRunners([true, true, false], 0);
  game.balls = 3;
  game.strikes = 2;
  const batterBefore = game.batterNumber;
  game.groundBallOut({ target: 'second', doublePlay: true });
  assert.equal(game.batterNumber, batterBefore + 1);
  assert.equal(game.balls, 0);
  assert.equal(game.strikes, 0);
});
