const OUTFIELD_ROLES = new Set(['leftField', 'centerField', 'rightField']);

export function choosePrimaryFielder(fielders, target, isGroundBall) {
  const isOutfieldTarget = target.z < 8 || Math.abs(target.x) > 18;
  let candidates = fielders;

  if (isGroundBall && target.z > -22) {
    candidates = fielders.filter(player => !OUTFIELD_ROLES.has(player.role));
  } else if (!isGroundBall && isOutfieldTarget) {
    candidates = fielders.filter(player => OUTFIELD_ROLES.has(player.role));
  }

  if (!candidates.length) candidates = fielders;

  const preferredInfielders = target.x < -5
    ? ['shortstop', 'thirdBase']
    : target.x > 5
      ? ['secondBase', 'firstBase']
      : target.z > 15
        ? ['catcher', 'firstBase', 'thirdBase']
        : Math.hypot(target.x, target.z) < 7
          ? ['pitcher', 'shortstop', 'secondBase']
          : ['shortstop', 'secondBase'];
  const preferredOutfielder = target.x < -12
    ? 'leftField'
    : target.x > 12
      ? 'rightField'
      : 'centerField';

  return candidates.reduce((best, player) => {
    const distance = Math.hypot(target.x - player.x, target.z - player.z);
    const isOutfielder = OUTFIELD_ROLES.has(player.role);
    const rolePenalty = isOutfielder
      ? (player.role === preferredOutfielder ? 0 : 0.45)
      : (preferredInfielders.includes(player.role) ? 0 : 0.35);
    const arrivalTime = distance / player.fieldingSpeed + player.reactionDelay + rolePenalty;
    return !best || arrivalTime < best.arrivalTime
      ? { role: player.role, arrivalTime }
      : best;
  }, null)?.role || null;
}

export function chooseGroundBallPlay(bases, outs) {
  const [runnerOnFirst, runnerOnSecond, runnerOnThird] = bases;

  if (runnerOnFirst && runnerOnSecond && runnerOnThird) {
    return { target: 'home', doublePlay: false };
  }
  if (runnerOnFirst) {
    return { target: 'second', doublePlay: outs < 2 };
  }
  return { target: 'first', doublePlay: false };
}