// GOBBLE RUSH — renderer and camera. One job: the WebGL renderer, the
// golden-hour lights, the fog, and the third-person chase camera rig.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // SwiftShader budget
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

export function createScene() {
  const p = CONFIG.palette;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(p.skyTop);
  scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);

  const hemi = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
  scene.add(hemi);

  // Low golden-hour sun from ahead-left: long shadows down the track.
  const sun = new THREE.DirectionalLight(p.sun, p.sunIntensity);
  sun.position.set(28, 26, -40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -60;
  sun.shadow.camera.far = 160;
  sun.shadow.bias = -0.002;
  scene.add(sun);
  scene.add(sun.target);

  return { scene, sun };
}

export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.min(0.5, this.shake + amount);
  }

  // Follows behind and above the turkey; mouse nudges the framing a little.
  // Kept tight on purpose: the turkey stays big in frame and the farmer
  // chasing behind stays visible.
  update(dt, turkey, input, now) {
    const cam = this.camera;
    const lookX = turkey.x * 0.55 + input.mouseX * 1.6;
    const lookZ = turkey.z - 7;
    const eyeX = turkey.x * 0.7 + input.mouseX * 2.2;
    const eyeY = 4.0 + input.mouseY * -0.8 + turkey.y * 0.35;
    const eyeZ = turkey.z + 7.5;
    this.shake = Math.max(0, this.shake - dt * 1.4);
    const shX = this.shake > 0 ? (Math.sin(now * 47) * this.shake * 0.35) : 0;
    const shY = this.shake > 0 ? (Math.cos(now * 39) * this.shake * 0.3) : 0;
    cam.position.set(eyeX + shX, eyeY + shY, eyeZ);
    cam.lookAt(lookX, 1.3, lookZ);
  }
}

export function fitRenderer(renderer, camera) {
  const onResize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize);
  onResize();
}
