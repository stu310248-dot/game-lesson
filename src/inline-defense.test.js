import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function extractFunction(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `missing inline function: ${name}`);
  const open = html.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < html.length; i++) {
    if (html[i] === '{') depth++;
    if (html[i] === '}') {
      depth--;
      if (depth === 0) return html.slice(start, i + 1);
    }
  }
  throw new Error(`unclosed inline function: ${name}`);
}

function bindState(name, state) {
  const source = extractFunction(name);
  return new Function('state', `return (${source});`)(state);
}

test('AI chooses home only when bases are loaded and otherwise takes a legal lead force', () => {
  const choose = bindState('chooseSmartAITarget', {});
  const base = { outfieldReached: false };
  assert.equal(choose.call(null, base), '1B');
  assert.equal(choose(base), '1B');

  const first = { outs: 0, bases: [true, false, false] };
  assert.equal(bindState('chooseSmartAITarget', first)(base), '2B');

  const secondOnly = { outs: 0, bases: [false, true, false] };
  assert.equal(bindState('chooseSmartAITarget', secondOnly)(base), '1B');

  const loaded = { outs: 0, bases: [true, true, true] };
  assert.equal(bindState('chooseSmartAITarget', loaded)(base), 'HB');

  const twoOutsLoaded = { outs: 2, bases: [true, true, true] };
  assert.equal(bindState('chooseSmartAITarget', twoOutsLoaded)(base), '1B');
});

test('double play remains available with a runner on third and preserves safe runners', () => {
  const canTurn = bindState('canTurnDoublePlay', {
    outs: 1, bases: [true, false, true], batterRunnerProgress: 0.4
  });
  assert.equal(canTurn(), true);

  const blockedAtTwoOuts = bindState('canTurnDoublePlay', {
    outs: 2, bases: [true, false, true], batterRunnerProgress: 0.4
  });
  assert.equal(blockedAtTwoOuts(), false);

  const blockedWithoutFirst = bindState('canTurnDoublePlay', {
    outs: 0, bases: [false, true, false], batterRunnerProgress: 0.4
  });
  assert.equal(blockedWithoutFirst(), false);

  const blockedWhenBatterSafe = bindState('canTurnDoublePlay', {
    outs: 0, bases: [true, false, false], batterRunnerProgress: 0.9
  });
  assert.equal(blockedWhenBatterSafe(), false);
});
