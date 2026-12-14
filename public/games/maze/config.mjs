// Gameplay timing and speeds.
export const GAME_CONFIG = Object.freeze({
  overviewSeconds:5, hintSeconds:3, boostSeconds:5,
  walkSpeed:216, boostSpeed:324, cameraTransitionMs:1000,
  swipeThresholdPx:22, tapThresholdPx:12,
  // Turn assist: a late perpendicular swipe within this time after leaving a junction still turns there.
  lateTurnGraceSeconds:0.16, lateTurnMaxCells:0.4,
  // Camera zoom while running, in screen px per world px. Level 6 has the tightest view; earlier levels see more of the maze.
  cameraZoomByDay:[0.95,1.06,1.18,1.29,1.41,1.52],
  // On a narrow (portrait) screen each level guarantees at least this many corridor spacings (132 world px) across
  // the usable width; the camera zooms out until they fit. 0 = no floor.
  cameraMinCorridorsAcrossByDay:[12,9,7,5.4,4.2,3.2]
});
