export const OUTFIELD_WALL = {
  centerX: 0,
  centerZ: 22,
  radius: 80,
  height: 2.8
};
export const MAX_FLY_BALL_CATCH_HEIGHT = 3.2;
export const BALL_FLOOR_HEIGHT = 0.28;

export function resolveGroundContact(height, verticalSpeed) {
  if (height >= BALL_FLOOR_HEIGHT) {
    return { height, verticalSpeed, collided: false };
  }

  return {
    height: BALL_FLOOR_HEIGHT,
    verticalSpeed: Math.abs(verticalSpeed) > 1.8 ? Math.abs(verticalSpeed) * 0.25 : 0,
    collided: true
  };
}

export function isCatchableFlyBall(height) {
  return height > 1.25 && height < MAX_FLY_BALL_CATCH_HEIGHT;
}

export function calculateContactProfile(timingScore, aimScore, verticalAim, inZone) {
  const rawQuality = timingScore * 0.58 + aimScore * 0.42;
  const quality = rawQuality * (inZone ? 1 : 0.3);
  const maxLaunchAngle = inZone ? 48 : 16;
  const launchAngleDegrees = Math.max(4, Math.min(
    maxLaunchAngle,
    12 + verticalAim * 17 + (timingScore - 0.5) * 8
  ));

  return {
    quality,
    launchAngle: launchAngleDegrees * Math.PI / 180,
    exitSpeed: inZone ? 25 + quality * 17 : 18 + quality * 8
  };
}

export function isFairOutfieldTerritory(x, z) {
  return Math.abs(x) <= Math.max(2.5, (OUTFIELD_WALL.centerZ - z) * 1.02);
}

export function findOutfieldWallCrossing(previous, current) {
  const startX = previous.x - OUTFIELD_WALL.centerX;
  const startZ = previous.z - OUTFIELD_WALL.centerZ;
  const deltaX = current.x - previous.x;
  const deltaZ = current.z - previous.z;
  const startDistanceSquared = startX * startX + startZ * startZ;
  const radiusSquared = OUTFIELD_WALL.radius * OUTFIELD_WALL.radius;

  if (startDistanceSquared >= radiusSquared ||
      (current.x - OUTFIELD_WALL.centerX) ** 2 + (current.z - OUTFIELD_WALL.centerZ) ** 2 < radiusSquared) {
    return null;
  }

  const a = deltaX * deltaX + deltaZ * deltaZ;
  if (a === 0) return null;
  const b = 2 * (startX * deltaX + startZ * deltaZ);
  const c = startDistanceSquared - radiusSquared;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;

  const t = (-b + Math.sqrt(discriminant)) / (2 * a);
  if (t < 0 || t > 1) return null;

  return {
    t,
    x: previous.x + deltaX * t,
    y: previous.y + (current.y - previous.y) * t,
    z: previous.z + deltaZ * t
  };
}