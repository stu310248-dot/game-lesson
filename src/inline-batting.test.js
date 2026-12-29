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


const getChasePopupTrajectory = new Function(
  `return (${extractFunction('getChasePopupTrajectory')});`
)();
const getAirCatchRadius = new Function(
  `return (${extractFunction('getAirCatchRadius')});`
)();

test('追打壞球形成的高飛球會落在較短的內野範圍', () => {
  const cases = [
    getChasePopupTrajectory(0, 0),
    getChasePopupTrajectory(0, 1),
    getChasePopupTrajectory(1, 0),
    getChasePopupTrajectory(1, 1)
  ];

  for (const trajectory of cases) {
    assert.ok(trajectory.speed >= 16 && trajectory.speed <= 19);
    assert.ok(trajectory.launchDeg >= 52 && trajectory.launchDeg <= 62);
    const radians = trajectory.launchDeg * Math.PI / 180;
    const verticalSpeed = trajectory.speed * Math.sin(radians);
    const horizontalSpeed = trajectory.speed * Math.cos(radians);
    const gravity = 14.5;
    const contactHeight = 1.0;
    const flightTime = (
      verticalSpeed +
      Math.sqrt(verticalSpeed ** 2 + 2 * gravity * (contactHeight - 0.14))
    ) / gravity;
    const landingDistance = horizontalSpeed * flightTime;
    assert.ok(landingDistance >= 14 && landingDistance <= 26);
  }
});

test('追打壞球形成的內野高飛球比一般高飛球更容易被接殺', () => {
  assert.equal(getAirCatchRadius(true, true, true), 2.8);
  assert.equal(getAirCatchRadius(true, true, false), 3.1);
  assert.equal(getAirCatchRadius(true, false, true), 1.95);
  assert.equal(getAirCatchRadius(true, false, false), 2.25);
  assert.equal(getAirCatchRadius(false, true, true), 1.25);
});


const isFairTerritory = new Function(
  `return (${extractFunction('isFairTerritory')});`
)();
const calculateSprayAngle = new Function(
  `return (${extractFunction('calculateSprayAngle')});`
)();

test('界內線本身算界內，超過左右界線才判定界外', () => {
  assert.equal(isFairTerritory(0, -12), true);
  assert.equal(isFairTerritory(12, -12), true);
  assert.equal(isFairTerritory(-12, -12), true);
  assert.equal(isFairTerritory(12.5, -12), false);
  assert.equal(isFairTerritory(-12.5, -12), false);
});

test('擊球方向可依揮棒早晚形成左右界外球', () => {
  assert.equal(calculateSprayAngle(0, 0.5), 0);
  assert.ok(calculateSprayAngle(0.2, 0.5) < -Math.PI / 4);
  assert.ok(calculateSprayAngle(-0.2, 0.5) > Math.PI / 4);
  assert.ok(Math.abs(calculateSprayAngle(-1, 1)) <= 0.94);
});

test('首次落地在界外側或界外側越牆會計好球，不執行安打推進', () => {
  assert.match(html, /!h\.bounced && !isFairTerritory\(ballMesh\.position\.x, ballMesh\.position\.z\)/);
  assert.match(html, /球第一次落地在界外區，計入好球/);
  assert.match(html, /飛球越過界外側的外野牆，計入好球/);
  assert.match(html, /clearActivePlayState\(false\);\s*recordStrike\('⚾ 界外球！'/);
});


const getStrikeCountAfterFoul = new Function(
  `return (${extractFunction('getStrikeCountAfterFoul')});`
)();

test('一般界外球在兩好球後不會形成第三好球，短打界外除外', () => {
  assert.equal(getStrikeCountAfterFoul(0), 1);
  assert.equal(getStrikeCountAfterFoul(1), 2);
  assert.equal(getStrikeCountAfterFoul(2), 2);
  assert.equal(getStrikeCountAfterFoul(2, true), 3);
});
