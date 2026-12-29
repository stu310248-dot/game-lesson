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

const calculateProfile = new Function(
  `return (${extractFunction('calculateChaseContactProfile')});`
)();
const shouldCreatePopup = new Function(
  `return (${extractFunction('shouldCreateChasePopup')});`
)();

test('好球帶內的揮棒保留正常擊球品質', () => {
  assert.deepEqual(calculateProfile(0.82, 0.1, -0.2, true), {
    quality: 0.82,
    powerMultiplier: 1,
    popupChance: 0
  });
});

test('追打壞球會降低擊球品質與力量，並增加容易被接殺的高飛球機率', () => {
  const profile = calculateProfile(1, 1.05, 0.2, false);
  assert.ok(profile.quality <= 0.48);
  assert.equal(profile.powerMultiplier, 0.84);
  assert.equal(profile.popupChance, 0.48);
});

test('偏離好球帶越遠，追打壞球的擊球品質越差', () => {
  const near = calculateProfile(0.72, 1.02, 0.2, false);
  const far = calculateProfile(0.72, 1.35, 0.2, false);
  assert.ok(far.quality < near.quality);
});

test('只有追打壞球且非短打時才可能產生容易接殺的高飛球', () => {
  assert.equal(shouldCreatePopup(true, 'contact', 0.2, 0.48), true);
  assert.equal(shouldCreatePopup(true, 'power', 0.49, 0.48), false);
  assert.equal(shouldCreatePopup(false, 'contact', 0.2, 0.48), false);
  assert.equal(shouldCreatePopup(true, 'bunt', 0.2, 0.48), false);
});

test('打擊準心不再依好壞球位置改變顏色，但投球瞄準提示保留', () => {
  const getColor = new Function(
    `return (${extractFunction('getAimReticleColor')});`
  )();
  assert.equal(getColor('batting', 0, 0), getColor('batting', 1.2, -1.2));
  assert.equal(getColor('pitching', 0, 0), '#38bdf8');
  assert.equal(getColor('pitching', 1.2, 0), '#fb923c');
});

test('進壘縮圈不再直接依好球或壞球切換顏色', () => {
  const start = html.indexOf('const inSweetWindow = u >= 0.80');
  assert.notEqual(start, -1);
  const end = html.indexOf('const aiIsBatting', start);
  assert.notEqual(end, -1);
  const markerLogic = html.slice(start, end);
  assert.doesNotMatch(markerLogic, /p\.isStrikeZone/);
});
