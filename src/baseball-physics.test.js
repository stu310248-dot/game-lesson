import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateContactProfile,
  findOutfieldWallCrossing,
  isCatchableFlyBall,
  isFairOutfieldTerritory,
  OUTFIELD_WALL,
  resolveGroundContact
} from './baseball-physics.js';

test('fair balls crossing above the outfield wall have a precise crossing point', () => {
  const crossing = findOutfieldWallCrossing(
    { x: 0, y: 8, z: -57 },
    { x: 0, y: 6, z: -61 }
  );

  assert.ok(crossing);
  assert.equal(crossing.y, 7.5);
  assert.equal(crossing.z, -58);
  assert.equal(isFairOutfieldTerritory(crossing.x, crossing.z), true);
  assert.ok(crossing.y > OUTFIELD_WALL.height);
});

test('wall crossing detects low balls for a wall rebound instead of a home run', () => {
  const crossing = findOutfieldWallCrossing(
    { x: 0, y: 1, z: -57 },
    { x: 0, y: 1, z: -61 }
  );

  assert.ok(crossing);
  assert.ok(crossing.y < OUTFIELD_WALL.height);
});

test('fly-ball catches require a reachable height', () => {
  assert.equal(isCatchableFlyBall(2), true);
  assert.equal(isCatchableFlyBall(4), false);
});

test('pitch ground contact clamps the ball and only allows a soft rebound', () => {
  const rebound = resolveGroundContact(0.1, -6);
  const roller = resolveGroundContact(0.1, -1);
  const airborne = resolveGroundContact(1, -1);

  assert.deepEqual(rebound, { height: 0.28, verticalSpeed: 1.5, collided: true });
  assert.deepEqual(roller, { height: 0.28, verticalSpeed: 0, collided: true });
  assert.deepEqual(airborne, { height: 1, verticalSpeed: -1, collided: false });
});

test('out-of-zone contact is weak even with perfect timing and aim', () => {
  const strikeContact = calculateContactProfile(1, 1, 2, true);
  const chaseContact = calculateContactProfile(1, 1, 2, false);

  assert.ok(chaseContact.quality < strikeContact.quality);
  assert.ok(chaseContact.exitSpeed < strikeContact.exitSpeed);
  assert.ok(chaseContact.launchAngle < strikeContact.launchAngle);
  assert.ok(chaseContact.launchAngle <= 16 * Math.PI / 180);
});

test('in-zone contact quality still rewards timing and bat alignment', () => {
  const solidContact = calculateContactProfile(1, 1, 0, true);
  const mishit = calculateContactProfile(0.2, 0.2, 0, true);

  assert.ok(solidContact.quality > mishit.quality);
  assert.ok(solidContact.exitSpeed > mishit.exitSpeed);
});