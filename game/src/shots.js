// GOBBLE RUSH — staged screenshots. One job: deterministic, frozen states
// for the four screenshots (?shot=chase|cornfield|kitchen|end&seed=1). The
// game is posed, the HUD is set, and the loop renders one frozen moment —
// the same pixels every time. These are the game's own renders, never edits.
import { Hud } from './hud.js';
import { FarmerMode } from './farmer.js';
import { CONFIG } from './config.js';

function poseTurkey(game, x, z, y = 0, crouched = false) {
  const t = game.turkey;
  t.x = x; t.z = z; t.y = y;
  t.crouched = crouched;
  t.mesh.position.set(x, y, z);
  t.mesh.rotation.set(crouched ? 0.35 : 0.08, 0, 0);
  t.mesh.scale.set(1, 1, 1);
  // Mid-stride pose so the still reads as running.
  t.mesh.userData.legs[0].rotation.x = 0.7;
  t.mesh.userData.legs[1].rotation.x = -0.7;
  t.mesh.userData.wings[0].rotation.z = 0.25;
  t.mesh.userData.wings[1].rotation.z = -0.25;
  t.mesh.visible = true;
}

function poseFarmer(game, x, z, mode) {
  const f = game.farmer;
  f.x = x; f.z = z;
  f.mode = mode;
  f.mesh.position.set(x, 0, z);
  f.mesh.rotation.set(0, 0, 0);
  f.mesh.position.y = 0;
  f.mesh.userData.cone.visible = mode === FarmerMode.SEARCH || mode === FarmerMode.BURST;
  f.mesh.userData.cone.rotation.y = mode === FarmerMode.SEARCH ? 0.4 : 0;
  f.spotted = mode !== FarmerMode.SEARCH;
}

export function setupShots(game) {
  function freeze(hudValues, frozenNow = 3.7) {
    game.frozen = true;
    game.frozenNow = frozenNow; // a fixed moment: knives mid-swing, corn mid-bob
    game.phase = 'play';
    Hud.showPlay();
    Hud.update(hudValues);
  }

  return {
    apply(name) {
      const g = game;
      if (name === 'chase') {
        // Cover: mid-farmyard, the farmer six metres back with the pitchfork,
        // the red barn ahead, HUD complete, SPOTTED.
        poseTurkey(g, 0.5, -30);
        poseFarmer(g, -0.6, -27.5, FarmerMode.CHASE);
        g.score = 1240;
        freeze({
          stage: 'FARMYARD DASH', score: 1240, hearts: 3, metresLeft: 232,
          progress: 0.11, stamina: 82, spotted: true, inKitchen: false,
        });
      } else if (name === 'cornfield') {
        // Hiding: crouched in the corn rows while the search cone sweeps past.
        poseTurkey(g, 3.4, -120, 0, true);
        poseFarmer(g, 2.0, -110, FarmerMode.SEARCH);
        g.score = 2810;
        freeze({
          stage: 'CORNFIELD HIDE', score: 2810, hearts: 3, metresLeft: 142,
          progress: 0.46, stamina: 64, spotted: false, inKitchen: false,
        });
      } else if (name === 'kitchen') {
        // Gauntlet: mid-jump over a crate, oven glowing at the left edge,
        // knives swinging ahead, the back door's light in the distance.
        // Frozen at t=0.85 so the nearest knife hangs vertical at rest:
        // rod, grip and blade all fit inside the frame with margin, the
        // blade tip stays well clear of the oven, and the knife spans
        // ~half the frame height. The turkey is posed 4 m back (z=-184)
        // so the camera sits 9.5 m from that knife instead of 5.5 m.
        // The farmer is right behind the camera here — in the kitchen
        // you hear him, you do not see him.
        poseTurkey(g, 2.2, -184, 1.4);
        g.turkey.mesh.userData.wings[0].rotation.z = 1.0;
        g.turkey.mesh.userData.wings[1].rotation.z = -1.0;
        g.score = 5170;
        freeze({
          stage: 'KITCHEN GAUNTLET', score: 5170, hearts: 2, metresLeft: 58,
          progress: 0.78, stamina: 41, spotted: true, inKitchen: true,
        }, 0.85);
      } else if (name === 'end') {
        // The escape: at the forest gate at dusk, ESCAPED! screen up.
        poseTurkey(g, 3.5, -258);
        poseFarmer(g, -2.5, -246, FarmerMode.STUMBLE);
        g.farmer.mesh.rotation.x = -Math.PI / 2 + 0.15;
        g.farmer.mesh.position.y = 0.35;
        g.score = 7640;
        g.frozen = true;
        g.frozenNow = 3.7;
        g.phase = 'escaped';
        Hud.showEnd(true, 'SCORE 7640  ·  TIME 01:24  ·  CORN 9  ·  HEARTS 2 LEFT');
        Hud.update({
          stage: 'FOREST GATE', score: 7640, hearts: 2, metresLeft: 0,
          progress: 1, stamina: 55, spotted: false, inKitchen: false,
        });
      }
    },
  };
}
