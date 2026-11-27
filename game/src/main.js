// GOBBLE RUSH — the game itself. One job: the state machine (title -> play
// -> caught / escaped), the frame loop, collisions, scoring and the farmer
// encounters. Everything else is a system this file drives.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer, FarmerMode } from './farmer.js';
import { World } from './world.js';
import { Hud } from './hud.js';
import { AudioSys } from './audio.js';
import { createRenderer, createScene, ChaseCamera, fitRenderer } from './render.js';
import { stageAt, stageIndex, progress01, metresLeft } from './stages.js';
import { setupShots } from './shots.js';

export const Phases = { TITLE: 'title', PLAY: 'play', CAUGHT: 'caught', ESCAPED: 'escaped' };

export class Game {
  constructor() {
    const params = new URLSearchParams(window.location.search);
    this.seed = parseInt(params.get('seed') || '', 10) || CONFIG.seedDefault;
    this.shotName = params.get('shot') || null;

    this.canvas = document.getElementById('game');
    this.renderer = createRenderer(this.canvas);
    const { scene, sun } = createScene();
    this.scene = scene;
    this.sun = sun;
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
    this.chaseCam = new ChaseCamera(this.camera);
    fitRenderer(this.renderer, this.camera);

    this.world = new World(scene, this.seed);
    this.turkey = new Turkey(scene);
    this.farmer = new Farmer(scene);
    this.phase = Phases.TITLE;
    this.score = 0;
    this.cornCollected = 0;
    this.startTime = 0;
    this.elapsed = 0;
    this.lastStage = -1;
    this._stepTimer = 0;
    this._knifeTimer = 0;
    this._hissOn = false;
    this._clock = new THREE.Clock();
    this.frozen = false;   // staged screenshots: render one frozen moment
    this.frozenNow = 0;

    Input.init();
    AudioSys.init();
    Hud.init();
    Hud.onStart = () => this.startRun();
    Hud.onRestart = () => this.startRun();
    Hud.onMuteToggle = () => {
      AudioSys.muted = !AudioSys.muted;
      Hud.setMute(AudioSys.muted);
      if (AudioSys.muted) AudioSys.stopHiss();
    };
    Hud.setMute(false);
    Hud.showTitle();
    Hud.update({
      stage: 'FARMYARD DASH', score: 0, hearts: 3, metresLeft: 266,
      progress: 0, stamina: 100, spotted: true, inKitchen: false,
    });

    // Staged screenshot states (?shot=chase|cornfield|kitchen|end).
    this.shots = setupShots(this);
    if (this.shotName) this.shots.apply(this.shotName);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' && this.phase !== Phases.PLAY) this.startRun();
      if (e.code === 'KeyM') Hud.onMuteToggle();
    });

    this.renderer.setAnimationLoop(() => this.frame());
  }

  startRun() {
    AudioSys.click();
    this.turkey.reset();
    this.farmer.reset();
    for (const c of this.world.corns) { c.taken = false; c.mesh.visible = true; }
    this.score = 0;
    this.cornCollected = 0;
    this.elapsed = 0;
    this.startTime = performance.now();
    this.lastStage = -1;
    this.phase = Phases.PLAY;
    Hud.showPlay();
    Hud.flash('RUN, GUS, RUN!  The farmer is behind you!');
    AudioSys.gobble();
  }

  endRun(escaped) {
    this.phase = escaped ? Phases.ESCAPED : Phases.CAUGHT;
    AudioSys.stopHiss();
    this._hissOn = false;
    const seconds = Math.max(0, (performance.now() - this.startTime) / 1000);
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(Math.floor(seconds % 60)).padStart(2, '0');
    const stats = escaped
      ? `SCORE ${this.score}  ·  TIME ${mm}:${ss}  ·  CORN ${this.cornCollected}  ·  HEARTS ${this.turkey.hearts} LEFT`
      : `SCORE ${this.score}  ·  TIME ${mm}:${ss}  ·  CORN ${this.cornCollected}  ·  DINNER IS SERVED`;
    Hud.showEnd(escaped, stats);
    if (escaped) AudioSys.escapeFanfare(); else AudioSys.caughtSting();
  }

  hitTurkey(now, reason) {
    const t = this.turkey;
    if (now < t.invulnerableUntil || this.phase !== Phases.PLAY) return;
    t.hearts -= 1;
    t.invulnerableUntil = now + CONFIG.turkey.invulnerableSeconds;
    this.chaseCam.addShake(0.4);
    AudioSys.thud();
    if (reason === 'farmer') {
      this.farmer.stumble(now);
      Hud.flash('THE FARMER TRIPPED!  HA!');
      AudioSys.shout();
    } else if (reason === 'knife') {
      Hud.flash('THE KNIFE NICKED YOU!');
    } else if (reason === 'oven') {
      Hud.flash('TOO HOT!  STAY OFF THE OVEN!');
    }
    if (t.hearts <= 0) this.endRun(false);
  }

  stumbleTurkey() {
    // Hitting a fence, bale or crate at ground level: a comic trip, no heart.
    const t = this.turkey;
    const now = this._clock.elapsedTime;
    if (t._stumbleUntil && now < t._stumbleUntil) return;
    t._stumbleUntil = now + 0.9;
    t.z += 1.2; // knocked a step backwards
    this.chaseCam.addShake(0.25);
    AudioSys.thud();
    Hud.flash('TRIPPED!  Keep running!');
  }

  frame() {
    const dt = Math.min(this._clock.getDelta(), 0.25);
    const now = this.frozen ? this.frozenNow : this._clock.elapsedTime;
    if (!this.frozen) {
      if (this.phase === Phases.PLAY) {
        // Fixed-timestep physics: slow frames (software rendering) advance
        // the game in 1/60 s steps instead of letting one long frame either
        // teleport the turkey through a fence or slow the run to a crawl.
        this._acc = (this._acc || 0) + dt;
        const STEP = 1 / 60;
        let n = 0;
        while (this._acc >= STEP && n < 8 && this.phase === Phases.PLAY) {
          this.updatePlay(STEP, now);
          this._acc -= STEP;
          n++;
        }
        if (n === 8) this._acc = 0; // never spiral: drop time, never tunnel
      } else if (this.phase === Phases.TITLE) this.updateTitle(dt, now);
    }
    // CAUGHT / ESCAPED: the world keeps breathing behind the end screen.
    // Frozen shots render one fixed moment instead.
    this.world.update(this.frozen ? 0 : dt, now, this.turkey.z);
    this.chaseCam.update(this.frozen ? 0 : dt, this.turkey, Input, now);
    this.renderer.render(this.scene, this.camera);
  }

  updateTitle(dt, now) {
    // The title screen idles on the farmyard: the turkey paces, the farmer
    // waits by the barn, leaves drift. Press Enter or click Start to run.
    this.turkey.mesh.position.set(Math.sin(now * 0.5) * 0.6, 0, 4);
    this.turkey.mesh.rotation.y = Math.sin(now * 0.5) * 0.4;
    this.farmer.mesh.position.set(-3, 0, 12);
    this.farmer.mesh.rotation.y = 0.3;
  }

  updatePlay(dt, now) {
    const t = this.turkey;
    const prevZ = t.z;
    const move = t.update(dt, Input, now);
    this.elapsed = (performance.now() - this.startTime) / 1000;
    this.score += Math.max(0, Math.round((prevZ - t.z) * CONFIG.scoring.perMetre));

    const stage = stageAt(t.z);
    const idx = stageIndex(t.z);
    if (idx !== this.lastStage) {
      this.lastStage = idx;
      Hud.flash(stage);
      if (stage === 'CORNFIELD HIDE') Hud.flash('STAY IN THE CORN — the farmer is searching!');
      if (stage === 'KITCHEN GAUNTLET') {
        // The farmer bursts in through the kitchen door right behind the
        // turkey: the cornfield search left him far behind, and the kitchen
        // must open with the chase back on.
        Hud.flash('THE FARMER BURST IN BEHIND YOU!');
        this.farmer.z = t.z + 12;
        this.farmer.x = t.x;
        this.farmer.mode = FarmerMode.CHASE;
        AudioSys.shout();
      }
      if (stage === 'FOREST GATE') Hud.flash('ALMOST THERE!  Through the gate!');
    }

    // Footsteps while running on the ground.
    this._stepTimer -= dt;
    if (t.onGround && move.speed > 4 && this._stepTimer <= 0) {
      AudioSys.step();
      this._stepTimer = 0.34;
    }

    // Corn pickups.
    for (const c of this.world.corns) {
      if (c.taken) continue;
      const dx = t.x - c.x, dz = t.z - c.z;
      if (dx * dx + dz * dz < 1.44 && t.y < 1.6) {
        c.taken = true;
        c.mesh.visible = false;
        this.cornCollected += 1;
        this.score += CONFIG.scoring.cornPoints;
        t.stamina = Math.min(CONFIG.stamina.max, t.stamina + CONFIG.scoring.staminaPerCorn);
        AudioSys.corn();
      }
    }

    // Hurdles: fences, bales, crates — jump them or trip over them.
    for (const o of this.world.obstacles) {
      if (Math.abs(t.z - o.z) < o.hd + 0.5 && Math.abs(t.x - o.x) < o.hw) {
        if (t.y < o.height - 0.15) this.stumbleTurkey();
      }
    }

    // The farmer.
    const inRows = this.world.inCornRows(t.x, t.z);
    const mode = this.farmer.update(dt, t, stage, inRows, now);
    if (mode === FarmerMode.BURST && !this._wasBurst) AudioSys.shout();
    this._wasBurst = mode === FarmerMode.BURST;
    const fdx = t.x - this.farmer.x, fdz = t.z - this.farmer.z;
    if (fdx * fdx + fdz * fdz < CONFIG.farmer.catchDistance ** 2) {
      this.hitTurkey(now, 'farmer');
    }

    // Kitchen hazards: swinging knives and the hot oven.
    const inKitchen = stage === 'KITCHEN GAUNTLET';
    if (inKitchen && !this._hissOn) { AudioSys.startHiss(); this._hissOn = true; }
    if (!inKitchen && this._hissOn) { AudioSys.stopHiss(); this._hissOn = false; }
    if (inKitchen) {
      for (const k of this.world.knives) {
        const angle = Math.sin((now / k.period) * Math.PI * 2 + k.phase);
        // The blade is low (dangerous) near the bottom of its swing.
        const low = Math.abs(angle) < 0.45;
        if (low && Math.abs(t.z - k.z) < 1.1 && Math.abs(t.x) < 2.6 && t.y < 2.2) {
          this.hitTurkey(now, 'knife');
        }
      }
      // Knife whoosh as a blade passes overhead.
      this._knifeTimer -= dt;
      if (this._knifeTimer <= 0) {
        this._knifeTimer = 1.1;
        for (const k of this.world.knives) {
          if (Math.abs(t.z - k.z) < 6) AudioSys.knifeWhoosh();
        }
      }
      const oven = CONFIG.oven;
      if (Math.abs(t.z - oven.z) < oven.halfDepth && t.x < oven.x + 2.2) {
        this.hitTurkey(now, 'oven');
      }
    }

    // Dusk settles in past the kitchen door.
    if (t.z < -240) {
      const k = Math.min(1, (-240 - t.z) / 14);
      const p = CONFIG.palette;
      this.scene.fog.color.lerpColors(new THREE.Color(p.fog), new THREE.Color(p.forestDusk), k);
      this.scene.background.lerpColors(new THREE.Color(p.skyTop), new THREE.Color(p.forestDusk), k);
      this.sun.intensity = CONFIG.palette.sunIntensity * (1 - k * 0.7);
    }

    // Escaped!
    if (t.z <= CONFIG.track.finishZ) {
      this.score += CONFIG.scoring.escapeBonus;
      this.endRun(true);
    }

    Hud.update({
      stage,
      score: this.score,
      hearts: t.hearts,
      metresLeft: metresLeft(t.z),
      progress: progress01(t.z),
      stamina: t.stamina,
      spotted: this.farmer.mode !== FarmerMode.SEARCH || this.farmer.spotted,
      inKitchen,
    });
  }
}

// Boot the game: one Game owns the loop from the title screen to the end.
const __game = new Game();
// Debug handle for automated playtests (state reads only; the game itself
// never reads it).
window.__gobble = { game: __game };
