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

const predictIntercept = new Function(
  `return (${extractFunction('predictAirInterceptPoint')});`
)();

test('守備員能預測並前往第一個可及的空中攔截點', () => {
  const point = predictIntercept(
    0, -3,
    0, 3, 0,
    0, 0, -10,
    10, 1.5
  );

  assert.ok(point);
  assert.equal(point.reachable, true);
  assert.ok(point.time > 0 && point.time < 0.5);
  assert.ok(point.y >= 0.45 && point.y <= 2.45);
  assert.ok(Math.abs(point.z + 10 * point.time) < 1e-9);
});

test('來不及接殺時會選擇最接近可攔截條件的飛行路徑位置', () => {
  const point = predictIntercept(
    0, -40,
    0, 3, 0,
    0, 0, -10,
    5, 1.25
  );

  assert.ok(point);
  assert.equal(point.reachable, false);
  assert.ok(point.reachMargin < 0);
  assert.ok(point.z < 0);
});

test('沒有進入可接球高度的預測路徑時不會產生錯誤攔截點', () => {
  const point = predictIntercept(
    0, 0,
    0, 10, 0,
    0, 20, 0,
    10, 1.5,
    0.45, 2.45, 14.5,
    0.2, 0.05
  );

  assert.equal(point, null);
});

test('移動速度提高會改善守備員對空中攔截點的可及性', () => {
  const slow = predictIntercept(
    0, -20,
    0, 3, 0,
    0, 0, -10,
    2, 1.25
  );
  const fast = predictIntercept(
    0, -20,
    0, 3, 0,
    0, 0, -10,
    12, 1.25
  );

  assert.ok(slow);
  assert.ok(fast);
  assert.ok(fast.reachable || fast.reachMargin > slow.reachMargin);
});
