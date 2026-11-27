// GOBBLE RUSH — the farmer. One job: the pursuer — his low-poly body
// (straw hat, red plaid shirt, blue overalls, pitchfork) and the AI that
// chases, searches with a visible cone, and corners the turkey.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export const FarmerMode = { CHASE: 'chase', SEARCH: 'search', BURST: 'burst', STUMBLE: 'stumble' };

export function buildFarmerMesh() {
  const p = CONFIG.palette;
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: p.farmerShirt, roughness: 0.85 });
  const overalls = new THREE.MeshStandardMaterial({ color: p.farmerOveralls, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0a878, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: p.farmerHat, roughness: 0.95 });
  const wood = new THREE.MeshStandardMaterial({ color: p.wood, roughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.35, metalness: 0.6 });

  // Legs (overalls) + torso (plaid shirt) + arms.
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.85, 0.3), overalls);
    leg.position.set(side * 0.18, 0.42, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.5), shirt);
  torso.position.y = 1.28;
  torso.castShadow = true;
  g.add(torso);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.24), shirt);
  armR.position.set(0.55, 1.3, -0.15);
  armR.rotation.x = -0.7;
  g.add(armR);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.24), shirt);
  armL.position.set(-0.55, 1.3, -0.1);
  armL.rotation.x = -0.4;
  g.add(armL);

  // Head + nose + straw hat (brim disc + cone crown).
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), skin);
  head.position.y = 1.95;
  head.castShadow = true;
  g.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skin);
  nose.position.set(0, 1.92, -0.3);
  g.add(nose);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 16), hatMat);
  brim.position.y = 2.16;
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.35, 12), hatMat);
  crown.position.y = 2.32;
  g.add(crown);

  // Pitchfork held in the right hand, tines forward.
  const fork = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), wood);
  handle.position.y = 0.95;
  fork.add(handle);
  for (let i = -1; i <= 1; i++) {
    const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.4, 6), steel);
    tine.position.set(i * 0.09, 2.05, 0);
    fork.add(tine);
  }
  fork.position.set(0.55, 0.6, -0.35);
  fork.rotation.x = -0.5;
  g.add(fork);

  // Search cone: a translucent yellow wedge the farmer sweeps while searching.
  // Built as a flattened cone, apex at the farmer, opening forward (-Z).
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffd94a, transparent: true, opacity: 0.32,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, CONFIG.farmer.searchRange, 24, 1, true), coneMat);
  cone.rotation.x = -Math.PI / 2; // lay it flat, pointing -Z
  cone.position.set(0, 0.12, -CONFIG.farmer.searchRange / 2);
  cone.visible = false;
  g.add(cone);

  g.userData = { cone, armR, armL };
  return g;
}

export class Farmer {
  constructor(scene) {
    this.mesh = buildFarmerMesh();
    scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.x = 0;
    this.z = 16; // starts behind the turkey, farmyard
    this.mode = FarmerMode.CHASE;
    this.stumbleUntil = 0;
    this.patrolDir = 1;
    this.sweepPhase = 0;
    this.spotted = false;
    this.stepPhase = 0;
  }

  // Returns true while the turkey is inside the search cone and visible.
  canSee(turkey, inCornRows) {
    const dx = turkey.x - this.x;
    const dz = turkey.z - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist > CONFIG.farmer.searchRange) return false;
    // The cone points down -Z (the farmer faces the way the turkey runs).
    const forward = { x: 0, z: -1 };
    const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
    if (Math.acos(THREE.MathUtils.clamp(dot, -1, 1)) > CONFIG.farmer.searchHalfAngle) return false;
    if (inCornRows) return false; // corn rows block the line of sight
    if (turkey.crouched) return dist < CONFIG.farmer.searchRange * 0.45;
    return true;
  }

  stumble(now) {
    this.mode = FarmerMode.STUMBLE;
    this.stumbleUntil = now + 1.4;
    this.z += CONFIG.farmer.stumbleBack; // knocked backwards, comic fall
  }

  update(dt, turkey, stageName, inCornRows, now) {
    const f = CONFIG.farmer;
    if (this.mode === FarmerMode.STUMBLE) {
      if (now >= this.stumbleUntil) {
        this.mode = stageName === 'CORNFIELD HIDE' ? FarmerMode.SEARCH : FarmerMode.CHASE;
      }
    } else if (stageName === 'CORNFIELD HIDE') {
      this.spotted = this.canSee(turkey, inCornRows);
      if (this.spotted) this.mode = FarmerMode.BURST;
      else if (this.mode === FarmerMode.BURST) this.mode = FarmerMode.SEARCH;
      else if (this.mode !== FarmerMode.SEARCH) this.mode = FarmerMode.SEARCH;
    } else {
      this.mode = FarmerMode.CHASE;
      this.spotted = true;
    }

    // Movement per mode.
    if (this.mode === FarmerMode.CHASE) {
      this.z -= f.chaseSpeed * dt;
      this.x += THREE.MathUtils.clamp(turkey.x - this.x, -1, 1) * 2.2 * dt;
    } else if (this.mode === FarmerMode.BURST) {
      this.z -= f.burstSpeed * dt;
      this.x += THREE.MathUtils.clamp(turkey.x - this.x, -1, 1) * 4 * dt;
    } else if (this.mode === FarmerMode.SEARCH) {
      // Patrol across the field, sweeping the cone.
      this.x += this.patrolDir * f.patrolSpeed * dt;
      if (this.x > 6) this.patrolDir = -1;
      if (this.x < -6) this.patrolDir = 1;
      this.z -= 0.6 * dt; // slow drift forward, always pressing
      this.sweepPhase += dt * 0.9;
    } else {
      // STUMBLE: lying flat, then getting up.
      this.z += 0.4 * dt;
    }

    // Pose: run cycle, cone visibility, stumble flop.
    const m = this.mesh;
    m.position.set(this.x, 0, this.z);
    this.stepPhase += dt * (this.mode === FarmerMode.BURST ? 14 : 9);
    const running = this.mode === FarmerMode.CHASE || this.mode === FarmerMode.BURST;
    m.rotation.x = this.mode === FarmerMode.STUMBLE ? -Math.PI / 2 + 0.15 : (running ? 0.12 : 0);
    m.position.y = this.mode === FarmerMode.STUMBLE ? 0.35 : Math.abs(Math.sin(this.stepPhase)) * 0.05;
    m.userData.armR.rotation.x = running ? -0.7 + Math.sin(this.stepPhase) * 0.5 : -0.7;
    m.userData.armL.rotation.x = running ? -0.4 - Math.sin(this.stepPhase) * 0.5 : -0.4;
    m.userData.cone.visible = this.mode === FarmerMode.SEARCH || this.mode === FarmerMode.BURST;
    // The cone sweeps side to side while searching.
    m.userData.cone.rotation.y = this.mode === FarmerMode.SEARCH ? Math.sin(this.sweepPhase) * 0.55 : 0;
    return this.mode;
  }
}
