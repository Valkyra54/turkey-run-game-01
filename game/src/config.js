// GOBBLE RUSH — tuning, palette and track layout. One job: every number the
// game balances on lives here, so tuning never hides inside the systems.
export const CONFIG = {
  seedDefault: 20261127,

  // The escape route runs down -Z: farmyard -> cornfield -> kitchen -> forest gate.
  track: {
    halfWidth: 8,
    finishZ: -262,
    stages: [
      { name: 'FARMYARD DASH', from: 6, to: -80 },
      { name: 'CORNFIELD HIDE', from: -80, to: -170 },
      { name: 'KITCHEN GAUNTLET', from: -170, to: -240 },
      { name: 'FOREST GATE', from: -240, to: -262 },
    ],
  },

  turkey: {
    baseSpeed: 7.5,      // m/s auto-run
    boostSpeed: 9.8,     // holding W / Up
    sprintSpeed: 11.5,   // Shift, drains stamina
    crouchSpeed: 3.2,    // S / Down: slow, hard to spot
    steerSpeed: 9,       // m/s sideways
    jumpVelocity: 8.6,
    gravity: -24,
    radius: 0.6,
    hearts: 3,
    invulnerableSeconds: 1.6,
  },

  farmer: {
    chaseSpeed: 7.35,    // a hair slower than the turkey's base run
    burstSpeed: 9.6,     // when the turkey is SPOTTED in the cornfield
    patrolSpeed: 3.4,
    searchRange: 16,     // metres the search cone reaches
    searchHalfAngle: 0.5, // radians off the cone axis
    catchDistance: 1.6,
    stumbleBack: 12,     // metres the farmer is knocked back on a catch
  },

  knives: [
    // kitchen swinging carving knives: z, swing period, phase
    { z: -186, period: 1.7, phase: 0.0 },
    { z: -198, period: 1.5, phase: 0.9 },
    { z: -210, period: 1.9, phase: 0.4 },
    { z: -224, period: 1.4, phase: 1.6 },
  ],
  oven: { z: -192, x: -6.4, halfDepth: 4.5 }, // burn zone on the kitchen's left
  crates: [
    { x: -2.5, z: -180 }, { x: 2.2, z: -190 }, { x: -1.0, z: -204 },
    { x: 3.0, z: -216 }, { x: -3.2, z: -228 }, { x: 0.5, z: -234 },
  ],

  scoring: { cornPoints: 50, perMetre: 10, escapeBonus: 500, staminaPerCorn: 18 },
  stamina: { max: 100, sprintDrain: 34, regen: 16, minToSprint: 12 },

  palette: {
    skyTop: 0xffb347, skyBottom: 0xff7e3d, // golden hour
    fog: 0xf2a65a, fogNear: 55, fogFar: 150,
    sun: 0xffc46b, sunIntensity: 2.6,
    hemiSky: 0xffd9a0, hemiGround: 0x7a5a34, hemiIntensity: 0.85,
    grass: 0x8a9a4b, dirt: 0xb98a4e, barnRed: 0xa63a26, barnTrim: 0xf2e3c6,
    wood: 0x7a5230, hay: 0xd9a441, cornGreen: 0x5d8a2f, cornYellow: 0xe8c33a,
    turkeyBrown: 0x8a5a2b, turkeyDark: 0x5e3a1a, wattle: 0xc22f2f,
    farmerShirt: 0xb03a2e, farmerOveralls: 0x2e4a7a, farmerHat: 0xd9b84a,
    kitchenFloor: 0x9a8a72, kitchenWall: 0x6b4a35, ovenGlow: 0xff6a00,
    forestDusk: 0x2e3a5c,
  },
};
