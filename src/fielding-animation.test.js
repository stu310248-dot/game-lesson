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

const getPose = new Function(`return (${extractFunction('getFielderGlovePose')});`)();

test('守備手套動畫會依追球、接球與傳球狀態切換姿勢', () => {
  assert.equal(getPose('hit', true, false, true), -0.48);
  assert.equal(getPose('hit', true, true, true), -0.78);
  assert.equal(getPose('throw', true, true, true), -0.18);
  assert.equal(getPose('idle', true, false, false), 0);
  assert.equal(getPose('hit', false, false, true), 0);
});
