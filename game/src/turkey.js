// GOBBLE RUSH — the turkey. One job: Gus, the player — his low-poly body
// (built from primitives, no model files) and his run/jump/flap movement.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export function buildTurkeyMesh() {
  const p = CONFIG.palette;
  const g = new THREE.Group();
  const brown = new THREE.MeshStandardMaterial({ color: p.turkeyBrown, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: p.turkeyDark, roughness: 0.95 });
  const red = new THREE.MeshStandardMaterial({ color: p.wattle, roughness: 0.6 });
  const headBlue = new THREE.MeshStandardMaterial({ color: 0x5a7fb5, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe8a33a, roughness: 0.5 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd97a2b, roughness: 0.7 });

  // Body: a plump egg, tilted forward as if mid-waddle.
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), brown);
  body.scale.set(1, 0.92, 1.25);
  body.position.y = 0.72;
  body.rotation.x = 0.25;
  body.castShadow = true;
  g.add(body);

  // Tail fan: five flattened feathers fanned behind, autumn colours.
  const fanColours = [0xc25a1e, 0xd97a2b, 0x8a5a2b, 0xc25a1e, 0xa63a26];
  for (let i = 0; i < 5; i++) {
    const feather = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.85, 4),
      new THREE.MeshStandardMaterial({ color: fanColours[i], roughness: 0.9 }),
    );
    feather.scale.set(1, 1, 0.22);
    const spread = (i - 2) * 0.34;
    feather.position.set(Math.sin(spread) * 0.42, 1.05, 0.62);
    feather.rotation.set(-0.9, 0, -spread);
    feather.castShadow = true;
    g.add(feather);
  }

  // Neck + head + beak + wattle + eyes.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 10), dark);
  neck.position.set(0, 1.28, -0.5);
  neck.rotation.x = 0.5;
  g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), headBlue);
  head.position.set(0, 1.56, -0.68);
  head.castShadow = true;
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 8), beakMat);
  beak.position.set(0, 1.52, -0.95);
  beak.rotation.x = -Math.PI / 2 + 0.25;
  g.add(beak);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), red);
  wattle.position.set(0, 1.38, -0.88);
  wattle.scale.set(1, 1.5, 0.7);
  g.add(wattle);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.3 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    eye.position.set(side * 0.16, 1.62, -0.85);
    g.add(eye);
  }

  // Wings: flattened slabs that flap when jumping.
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.62), dark);
    wing.position.set(side * 0.56, 0.85, 0.05);
    wing.castShadow = true;
    g.add(wing);
    wings.push(wing);
  }

  // Legs: two orange sticks with feet.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), legMat);
    leg.position.set(side * 0.2, 0.2, 0);
    g.add(leg);
    legs.push(leg);
  }

  g.userData = { wings, legs, body };
  return g;
}

export class Turkey {
  constructor(scene) {
    this.mesh = buildTurkeyMesh();
    scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.x = 0;
    this.z = 4;          // start line, farmyard
    this.y = 0;          // height above ground
    this.vy = 0;
    this.onGround = true;
    this.crouched = false;
    this.stamina = CONFIG.stamina.max;
    this.hearts = CONFIG.turkey.hearts;
    this.invulnerableUntil = 0;
    this.squash = 0;     // landing squash timer
    this.stepPhase = 0;
    this.dead = false;
  }

  get speed() { return this._speed || CONFIG.turkey.baseSpeed; }

  // Returns { speed, sprinting, crouched } for the HUD.
  update(dt, input, now) {
    const t = CONFIG.turkey;
    const crouched = input.back;
    this.crouched = crouched;

    let speed = t.baseSpeed;
    let sprinting = false;
    if (input.forward) speed = t.boostSpeed;
    if (input.sprint && this.stamina > CONFIG.stamina.minToSprint && !crouched) {
      speed = t.sprintSpeed;
      sprinting = true;
      this.stamina = Math.max(0, this.stamina - CONFIG.stamina.sprintDrain * dt);
    } else {
      this.stamina = Math.min(CONFIG.stamina.max, this.stamina + CONFIG.stamina.regen * dt);
    }
    if (crouched) speed = t.crouchSpeed;
    // Tripping over a fence, bale or crate: half speed while recovering.
    if (this._stumbleUntil && now < this._stumbleUntil) speed *= 0.45;
    this._speed = speed;

    // Steering, clamped to the track.
    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.x = THREE.MathUtils.clamp(
      this.x + steer * t.steerSpeed * dt,
      -CONFIG.track.halfWidth + 0.7, CONFIG.track.halfWidth - 0.7,
    );

    // Jump / flap.
    if (input.consumeJump() && this.onGround) {
      this.vy = t.jumpVelocity;
      this.onGround = false;
    }
    this.vy += t.gravity * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) {
      if (!this.onGround && this.vy < -4) this.squash = 0.18; // hard landing
      this.y = 0; this.vy = 0; this.onGround = true;
    }

    this.z -= speed * dt;
    this.stepPhase += speed * dt * 1.6;
    this.squash = Math.max(0, this.squash - dt);

    // Pose the mesh: bob, waddle, flap, squash, crouch.
    const m = this.mesh;
    m.position.set(this.x, this.y, this.z);
    m.rotation.y = -steer * 0.25;
    const bob = this.onGround ? Math.abs(Math.sin(this.stepPhase)) * 0.06 : 0;
    const squashY = this.squash > 0 ? 1 - this.squash * 1.6 : 1;
    m.scale.set(2 - squashY, squashY, 2 - squashY);
    m.position.y = this.y + bob + (crouched ? -0.18 : 0);
    m.rotation.x = crouched ? 0.35 : 0.08;
    const flap = this.onGround ? 0 : Math.sin(now * 22) * 0.7;
    m.userData.wings[0].rotation.z = 0.25 + flap;
    m.userData.wings[1].rotation.z = -0.25 - flap;
    m.userData.legs[0].rotation.x = this.onGround ? Math.sin(this.stepPhase) * 0.7 : 0.4;
    m.userData.legs[1].rotation.x = this.onGround ? -Math.sin(this.stepPhase) * 0.7 : -0.3;
    // Blink while invulnerable after a hit.
    m.visible = !(now < this.invulnerableUntil && Math.floor(now * 12) % 2 === 0);
    return { speed, sprinting, crouched };
  }
}
