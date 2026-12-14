// Gameplay calibration. Tweak these numbers to change how the game feels.
export const GAMEPLAY_TUNING = Object.freeze({
  initialCredit: 100,
  maxCredit: 200,
  targetCredit: 20,
  targetScore: 1000,
  coinCredit: 2,
  coinScore: 100,
  wrongCredit: 10,
  wrongScore: 200,
  movingObstacleSlowSeconds: 1,
  movementSpeed: 174,
  slowedMovementSpeed: 108,
  // Pre-game 3-2-1 animation only; there is no fixed time limit.
  countdownSeconds: 2.4,
  pickupAnimationSeconds: 2.4,
  targetMinSteps: Object.freeze([10, 12, 16, 20, 24]),
  targetMinDistance: Object.freeze([900,900,900,900,450]),
  targetMaxDistance:1600,
  lastTargetExitDistance:1000,
  burnMultipliers: Object.freeze([1, 1.05, 1.1, 1.15, 1.2]),
  hazardCounts: Object.freeze([0, 0, 1, 2, 3]),
  patrolSpeedMultipliers: Object.freeze([0.65, 0.65, 0.65, 0.9, 1.15]),
});
