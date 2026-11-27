// GOBBLE RUSH — the world. One job: Maple Farm itself — farmyard, cornfield,
// kitchen and forest gate — plus every obstacle, corn pickup and hazard the
// run collides with. All geometry is primitives; all placement is seeded.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { createNoise2D } from '../vendor/simplex-noise.min.js';

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function checkerTexture(c1, c2, cells = 8) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const s = 256 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class World {
  constructor(scene, seed) {
    this.scene = scene;
    this.rand = mulberry32(seed);
    this.noise = createNoise2D(mulberry32(seed + 7));
    this.obstacles = [];   // { x, z, hw, hd, height, kind, mesh }
    this.corns = [];       // { x, z, taken, mesh }
    this.knives = [];      // { pivot, z, period, phase }
    this.leaves = [];
    this.ovenLight = null;
    this.doorLight = null;
    this.buildGround();
    this.buildSky();
    this.buildFarmyard();
    this.buildCornfield();
    this.buildKitchen();
    this.buildForestGate();
    this.buildLeaves();
  }

  buildGround() {
    const p = CONFIG.palette;
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 300),
      new THREE.MeshStandardMaterial({ color: p.grass, roughness: 1 }),
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.05, -130);
    grass.receiveShadow = true;
    this.scene.add(grass);
    // Dirt track the turkey runs down.
    const dirt = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 300),
      new THREE.MeshStandardMaterial({ color: p.dirt, roughness: 1 }),
    );
    dirt.rotation.x = -Math.PI / 2;
    dirt.position.set(0, 0, -130);
    dirt.receiveShadow = true;
    this.scene.add(dirt);
    // Scattered pumpkins along the track edges.
    const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xd96a1e, roughness: 0.8 });
    for (let i = 0; i < 14; i++) {
      const z = -this.rand() * 160 - 4;
      const side = this.rand() > 0.5 ? 1 : -1;
      const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.5 + this.rand() * 0.25, 10, 8), pumpkinMat);
      pumpkin.scale.y = 0.8;
      pumpkin.position.set(side * (9.5 + this.rand() * 3), 0.35, z);
      pumpkin.castShadow = true;
      this.scene.add(pumpkin);
    }
  }

  buildSky() {
    const p = CONFIG.palette;
    // Low golden sun ahead, on the horizon the turkey runs toward.
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(9, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false }),
    );
    sun.position.set(6, 14, -280);
    sun.lookAt(0, 4, 0);
    this.scene.add(sun);
    // A few flat autumn clouds.
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffd9b0, transparent: true, opacity: 0.75, fog: false });
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(4 + this.rand() * 4, 10, 8), cloudMat);
      cloud.scale.set(2.2, 0.5, 1);
      cloud.position.set(-50 + this.rand() * 100, 26 + this.rand() * 14, -120 - this.rand() * 120);
      this.scene.add(cloud);
    }
  }

  buildFarmyard() {
    const p = CONFIG.palette;
    const barnMat = new THREE.MeshStandardMaterial({ color: p.barnRed, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: p.barnTrim, roughness: 0.8 });
    const woodMat = new THREE.MeshStandardMaterial({ color: p.wood, roughness: 0.95 });
    const hayMat = new THREE.MeshStandardMaterial({ color: p.hay, roughness: 1 });

    // Big red barn ahead-left, the cover's landmark.
    const barn = new THREE.Group();
    barn.add(box(16, 9, 12, barnMat, 0, 4.5, 0));
    const roofL = box(9.5, 0.4, 12.6, woodMat, -4, 10.2, 0);
    roofL.rotation.z = 0.55;
    barn.add(roofL);
    const roofR = box(9.5, 0.4, 12.6, woodMat, 4, 10.2, 0);
    roofR.rotation.z = -0.55;
    barn.add(roofR);
    barn.add(box(4.5, 5.5, 0.3, trimMat, 0, 2.75, -6.1)); // door
    barn.add(box(16.4, 0.5, 12.4, trimMat, 0, 9, 0));     // trim band
    barn.position.set(-16, 0, -64);
    this.scene.add(barn);

    // Silo beside the barn.
    const silo = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.5, metalness: 0.4 }),
    );
    silo.position.set(-28, 7, -58);
    silo.castShadow = true;
    this.scene.add(silo);
    const siloTop = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 2.5, 14),
      new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.6 }),
    );
    siloTop.position.set(-28, 15.2, -58);
    this.scene.add(siloTop);

    // Fence hurdles across the track (jump them) + side fences.
    const fenceZ = [-22, -44, -66];
    for (const z of fenceZ) {
      const fence = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const rail = box(15, 0.18, 0.12, woodMat, 0, 0.45 + i * 0.3, 0);
        rail.castShadow = false;
        fence.add(rail);
      }
      for (const x of [-7, 0, 7]) fence.add(box(0.18, 1.1, 0.18, woodMat, x, 0.55, 0));
      fence.position.set(0, 0, z);
      this.scene.add(fence);
      this.obstacles.push({ x: 0, z, hw: 7.5, hd: 0.2, height: 1.0, kind: 'fence' });
    }

    // Hay bales to dodge (or jump) around.
    const baleSpots = [
      { x: -4.5, z: -14 }, { x: 3.5, z: -30 }, { x: -2.5, z: -52 }, { x: 5, z: -72 },
    ];
    for (const s of baleSpots) {
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.6, 12), hayMat);
      bale.rotation.z = Math.PI / 2;
      bale.rotation.y = this.rand() * Math.PI;
      bale.position.set(s.x, 1.05, s.z);
      bale.castShadow = true;
      this.scene.add(bale);
      this.obstacles.push({ x: s.x, z: s.z, hw: 1.1, hd: 0.9, height: 1.05, kind: 'bale' });
    }

    // Corn pickups scattered down the farmyard.
    this.addCornRow([-3, 1.5, 4], [-10, -26, -38, -58, -74]);
  }

  addCornRow(xs, zs) {
    const cobMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.cornYellow, roughness: 0.6 });
    const huskMat = new THREE.MeshStandardMaterial({ color: 0x7a9a3a, roughness: 0.9 });
    for (const z of zs) {
      for (const x of xs) {
        const cob = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), cobMat);
        cob.add(body);
        const husk = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 6), huskMat);
        husk.position.y = -0.35;
        husk.rotation.x = Math.PI;
        cob.add(husk);
        cob.position.set(x + (this.rand() - 0.5), 1.1, z + (this.rand() - 0.5) * 2);
        this.scene.add(cob);
        this.corns.push({ x: cob.position.x, z: cob.position.z, taken: false, mesh: cob });
      }
    }
  }

  buildCornfield() {
    const p = CONFIG.palette;
    const stemMat = new THREE.MeshStandardMaterial({ color: p.cornGreen, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a7a26, roughness: 1, side: THREE.DoubleSide });
    const cobMat = new THREE.MeshStandardMaterial({ color: p.cornYellow, roughness: 0.7 });

    // Rows of corn at x = ±1.9, ±3.8, ±5.7, ±7.6; the open lane is |x| < 1.6.
    // In the rows the turkey is hidden from the farmer's search cone.
    const rows = [-7.6, -5.7, -3.8, -1.9, 1.9, 3.8, 5.7, 7.6];
    const perRow = 46;
    const stemGeo = new THREE.CylinderGeometry(0.05, 0.08, 2.6, 5);
    const leafGeo = new THREE.ConeGeometry(0.5, 1.1, 4);
    leafGeo.scale(1, 1, 0.18);
    const cobGeo = new THREE.SphereGeometry(0.16, 6, 6);
    cobGeo.scale(1, 1.8, 1);
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, rows.length * perRow);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, rows.length * perRow);
    const cobs = new THREE.InstancedMesh(cobGeo, cobMat, rows.length * perRow);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3(1, 1, 1);
    let i = 0;
    for (const rx of rows) {
      for (let k = 0; k < perRow; k++) {
        const z = -82 - (k / perRow) * 86 + this.noise(rx * 0.5, k * 0.3) * 0.8;
        const x = rx + this.noise(k * 0.7, rx) * 0.5;
        const h = 2.4 + this.noise(k, rx * 2) * 0.7;
        e.set(0, this.rand() * Math.PI, (this.rand() - 0.5) * 0.12);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(1, h / 2.6, 1));
        stems.setMatrixAt(i, m4);
        e.set(0.4, this.rand() * Math.PI, 0);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(x, h * 0.72, z), q, s);
        leaves.setMatrixAt(i, m4);
        m4.compose(new THREE.Vector3(x + 0.12, h * 0.55, z), q, s);
        cobs.setMatrixAt(i, m4);
        i++;
      }
    }
    stems.castShadow = true;
    this.scene.add(stems, leaves, cobs);

    // A few corn pickups in the open lane, to tempt the turkey out of cover.
    this.addCornRow([-0.5, 0.8], [-96, -118, -142, -160]);
  }

  buildKitchen() {
    const p = CONFIG.palette;
    // Floor: warm checker tiles (canvas texture, no file).
    const floorTex = checkerTexture('#b98a5e', '#8a6a48', 10);
    floorTex.repeat.set(2, 9);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 72),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.02, -205);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: p.kitchenWall, roughness: 0.95 });
    for (const side of [-1, 1]) {
      const wall = box(0.5, 6.5, 72, wallMat, side * 9, 3.25, -205);
      this.scene.add(wall);
    }
    const roof = box(18.5, 0.4, 72, new THREE.MeshStandardMaterial({ color: 0x4a3428, roughness: 1 }), 0, 6.6, -205);
    this.scene.add(roof);
    // Front wall (the turkey bursts in through a wide doorway) and back wall
    // with the glowing back door.
    const frontWall = new THREE.Group();
    frontWall.add(box(5.5, 6.5, 0.5, wallMat, -6.2, 3.25, 0));
    frontWall.add(box(5.5, 6.5, 0.5, wallMat, 6.2, 3.25, 0));
    frontWall.add(box(7, 1.6, 0.5, wallMat, 0, 5.7, 0));
    frontWall.position.z = -170;
    this.scene.add(frontWall);

    // The oven: big black box on the left, door glowing orange, hiss light.
    const oven = new THREE.Group();
    oven.add(box(3.4, 3.2, 2.4, new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.5 }), 0, 1.6, 0));
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff5500, emissiveIntensity: 2.2 }),
    );
    door.position.set(0, 1.5, 1.21);
    oven.add(door);
    oven.add(box(3.6, 0.3, 2.6, new THREE.MeshStandardMaterial({ color: 0x444448, roughness: 0.4, metalness: 0.6 }), 0, 3.3, 0));
    oven.position.set(-6.6, 0, CONFIG.oven.z);
    this.scene.add(oven);
    this.ovenLight = new THREE.PointLight(0xff6a00, 30, 18, 1.8);
    this.ovenLight.position.set(-4.5, 2, CONFIG.oven.z);
    this.scene.add(this.ovenLight);

    // Table + shelves on the right for kitchen dressing.
    const table = new THREE.Group();
    table.add(box(4.5, 0.25, 2, new THREE.MeshStandardMaterial({ color: p.wood, roughness: 0.9 }), 0, 1.0, 0));
    for (const [lx, lz] of [[-2, -0.8], [2, -0.8], [-2, 0.8], [2, 0.8]]) {
      table.add(box(0.2, 1, 0.2, new THREE.MeshStandardMaterial({ color: p.wood, roughness: 0.9 }), lx, 0.5, lz));
    }
    table.position.set(6.2, 0, -200);
    this.scene.add(table);

    // Swinging carving knives: a pivot high up, blade sweeping the track.
    // The blade is a tapered carving-knife profile (straight spine, edge
    // curving to a point) with a bright honed edge and a clear wooden grip,
    // so it reads as a knife even when it swings close to the camera —
    // never a grey slab. Swing timing, pivot and reach are untouched.
    const steel = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.3, metalness: 0.35 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.8 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.8 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.35, metalness: 0.8 });
    const knifeShape = new THREE.Shape();
    knifeShape.moveTo(0.17, 0);
    knifeShape.lineTo(0.17, -1.9);
    knifeShape.quadraticCurveTo(0.16, -2.35, 0, -2.6); // spine sweeps to the point
    knifeShape.quadraticCurveTo(-0.15, -2.1, -0.17, -1.5); // cutting edge back up
    knifeShape.lineTo(-0.17, 0);
    knifeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(knifeShape, { depth: 0.06, bevelEnabled: false });
    bladeGeo.translate(0, 0, -0.03);
    for (const k of CONFIG.knives) {
      const pivot = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), handleMat);
      rod.position.y = -1.3;
      pivot.add(rod);
      const blade = new THREE.Mesh(bladeGeo, steel);
      blade.position.y = -2.3;
      blade.castShadow = true;
      pivot.add(blade);
      // Honed edge: a thin bright strip along the cutting edge.
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.5, 0.075), edgeMat);
      edge.position.set(-0.085, -3.6, 0);
      edge.rotation.z = 0.065;
      pivot.add(edge);
      const grip = box(0.34, 0.9, 0.2, handleMat, 0, -2.15, 0);
      pivot.add(grip);
      const bolster = box(0.36, 0.12, 0.21, brassMat, 0, -2.62, 0);
      pivot.add(bolster);
      pivot.position.set(0, 6.4, k.z);
      this.scene.add(pivot);
      this.knives.push({ pivot, z: k.z, period: k.period, phase: k.phase });
    }

    // Crates to jump over.
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xa8763e, roughness: 0.95 });
    for (const c of CONFIG.crates) {
      const crate = box(1.3, 1.25, 1.3, crateMat, c.x, 0.62, c.z);
      crate.rotation.y = this.rand() * 0.6;
      this.scene.add(crate);
      this.obstacles.push({ x: c.x, z: c.z, hw: 0.85, hd: 0.85, height: 1.25, kind: 'crate' });
    }

    // Back door: bright doorway + warm light spilling in — the way out.
    const doorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 5.5),
      new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffd98a, emissiveIntensity: 1.6 }),
    );
    doorGlow.position.set(0, 2.75, -239.7);
    this.scene.add(doorGlow);
    this.doorLight = new THREE.PointLight(0xffd98a, 26, 16, 1.8);
    this.doorLight.position.set(0, 3, -237);
    this.scene.add(this.doorLight);
    // Corn pickups in the kitchen too — reward the bold.
    this.addCornRow([-4, 3], [-178, -206, -232]);
  }

  buildForestGate() {
    // Dusk trees beyond the kitchen door.
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 1 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 1 });
    for (let i = 0; i < 22; i++) {
      const z = -242 - this.rand() * 26;
      const side = this.rand() > 0.5 ? 1 : -1;
      const x = side * (7 + this.rand() * 14);
      const h = 5 + this.rand() * 5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), trunkMat);
      trunk.position.set(x, 1, z);
      this.scene.add(trunk);
      const pine = new THREE.Mesh(new THREE.ConeGeometry(2 + this.rand(), h, 8), pineMat);
      pine.position.set(x, 2 + h / 2, z);
      pine.castShadow = true;
      this.scene.add(pine);
    }
    // The gate itself: two posts + crossbeam + a "FREEDOM" feel, no text mesh.
    const postMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.wood, roughness: 0.95 });
    for (const side of [-1, 1]) {
      const post = box(0.6, 5, 0.6, postMat, side * 4.5, 2.5, -256);
      this.scene.add(post);
    }
    const beam = box(10.4, 0.6, 0.6, postMat, 0, 5.1, -256);
    this.scene.add(beam);
    // String of warm lanterns across the gate.
    for (let i = 0; i < 5; i++) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff9a2a, emissiveIntensity: 2 }),
      );
      lamp.position.set(-4 + i * 2, 4.75 - Math.sin((i / 4) * Math.PI) * 0.35, -256);
      this.scene.add(lamp);
    }
    const gateLight = new THREE.PointLight(0xffc46b, 20, 14, 1.8);
    gateLight.position.set(0, 4, -254);
    this.scene.add(gateLight);
  }

  buildLeaves() {
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xd96a1e, roughness: 0.9, side: THREE.DoubleSide });
    const leafGeo = new THREE.PlaneGeometry(0.35, 0.28);
    for (let i = 0; i < 36; i++) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set((this.rand() - 0.5) * 40, 1 + this.rand() * 8, -this.rand() * 240);
      leaf.rotation.set(this.rand() * Math.PI, this.rand() * Math.PI, 0);
      this.scene.add(leaf);
      this.leaves.push({ mesh: leaf, fall: 0.4 + this.rand() * 0.5, sway: this.rand() * Math.PI * 2 });
    }
  }

  inCornRows(x, z) {
    return z < -80 && z > -170 && Math.abs(x) > 1.6;
  }

  update(dt, now, turkeyZ) {
    // Knives swing; oven light flickers; corn bobs and spins; leaves drift.
    for (const k of this.knives) {
      k.pivot.rotation.z = Math.sin((now / k.period) * Math.PI * 2 + k.phase) * 0.85;
    }
    if (this.ovenLight) this.ovenLight.intensity = 28 + Math.sin(now * 9) * 4 + Math.sin(now * 23) * 2;
    for (const c of this.corns) {
      if (c.taken) continue;
      c.mesh.position.y = 1.1 + Math.sin(now * 2 + c.z) * 0.12;
      c.mesh.rotation.y = now * 1.5;
    }
    for (const leaf of this.leaves) {
      leaf.mesh.position.y -= leaf.fall * dt;
      leaf.mesh.position.x += Math.sin(now + leaf.sway) * 0.4 * dt;
      leaf.mesh.rotation.x += dt * 1.2;
      leaf.mesh.rotation.y += dt * 0.8;
      if (leaf.mesh.position.y < 0.1) {
        leaf.mesh.position.y = 8 + this.rand() * 3;
        leaf.mesh.position.z = turkeyZ - 10 - this.rand() * 60;
      }
    }
  }
}
