// GOBBLE RUSH — stages. One job: where the turkey is on the escape route,
// which stage that is, and how far freedom is. Pure functions over z.
import { CONFIG } from './config.js';

export function stageAt(z) {
  for (const s of CONFIG.track.stages) {
    if (z <= s.from && z > s.to) return s.name;
  }
  return CONFIG.track.stages[CONFIG.track.stages.length - 1].name;
}

export function progress01(z) {
  const start = 4;
  const end = CONFIG.track.finishZ;
  return Math.min(1, Math.max(0, (start - z) / (start - end)));
}

// Metres still to run, as a whole number the HUD shows.
export function metresLeft(z) {
  return Math.max(0, Math.ceil(z - CONFIG.track.finishZ));
}

export function stageIndex(z) {
  const stages = CONFIG.track.stages;
  for (let i = 0; i < stages.length; i++) {
    if (z <= stages[i].from && z > stages[i].to) return i;
  }
  return stages.length - 1;
}
