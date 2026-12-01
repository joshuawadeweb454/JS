import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AvatarConfig,
  EmoteId,
  FurnitureKind,
  HouseItem,
  MiniGameHudState,
  NearbyPrompt,
  PetType,
  PlazaProfileData,
  ZoneId,
} from '../types/game';
import { swisAudio } from './audio';
import {
  buildAvatar,
  buildBench,
  buildCrazyRunCourse,
  buildFurnitureMesh,
  buildPet,
  buildPetSanctuary,
  buildPizzaParlor,
  buildPlazaFountain,
  buildPodHouse,
  buildStreetLamp,
  buildStyleBoutique,
  buildTree,
  type AvatarRig,
  type ColliderBox,
  type ColliderCylinder,
  type ObbyCourseHandles,
  type PetRig,
} from './models';
import {
  createGrassTexture,
  createPlazaTileTexture,
  createRadialShadowTexture,
  createSandTexture,
} from './textures';

export interface SwisCallbacks {
  onReward: (coins: number, gems: number, xp: number, reason: string) => void;
  onPizzaDelivered: (streak: number) => void;
  onObbyComplete: (elapsedSec: number) => void;
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onMiniGameChange: (state: MiniGameHudState) => void;
  onOpenZone: (zone: ZoneId) => void;
  onPlaceHouseItem: (kind: FurnitureKind, x: number, z: number, color: string) => void;
}

interface CollectibleNode {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  kind: 'coin' | 'gem';
  active: boolean;
  respawnTimer: number;
  phase: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface NpcActor {
  name: string;
  rig: AvatarRig;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  rotY: number;
  phase: number;
  radius: number;
}

interface RemoteVisitor {
  uid: string;
  rig: AvatarRig;
  petRig: PetRig | null;
  petType: PetType;
  anchorX: number;
  anchorZ: number;
  phase: number;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class SwisWorld {
  private container: HTMLElement;
  private callbacks: SwisCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Player & Pet
  private playerRig: AvatarRig;
  private petRig: PetRig | null = null;
  private currentPetType: PetType = 'none';
  private shadowTex: THREE.Texture;
  private playerPos = new THREE.Vector3(0, 0, 9);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerYaw = Math.PI;
  private onGround = true;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private squashScale = 1;
  private activeEmote: EmoteId | null = null;
  private emoteTimer = 0;
  private petHappyTimer = 0;
  private petPos = new THREE.Vector3(1.6, 0, 9.8);

  // Camera
  private isPlaying = false;
  private camYaw = 0;
  private camPitch = 0.42;
  private camDist = 11.5;
  private camCurrentPos = new THREE.Vector3(0, 8, 22);
  private camLookAt = new THREE.Vector3(0, 1.5, 0);
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private titleOrbitAngle = 0;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input
  private keys: Record<string, boolean> = {};
  private joystickVec = new THREE.Vector2(0, 0);

  // World Objects & Colliders
  private boxColliders: ColliderBox[] = [];
  private cylColliders: ColliderCylinder[] = [];
  private obby: ObbyCourseHandles;
  private fountainJets: THREE.Mesh[] = [];
  private pizzaSpinner: THREE.Group;
  private crownSpinner: THREE.Group;
  private oceanUniforms = { uTime: { value: 0 } };
  private collectibles: CollectibleNode[] = [];
  private particles: BurstParticle[] = [];
  private houseGroup = new THREE.Group();
  private npcs: NpcActor[] = [];
  private visitors: Map<string, RemoteVisitor> = new Map();
  private visitorsGroup = new THREE.Group();

  // Zone & Mini-Game State
  private zonePads: Array<{ zone: ZoneId; x: number; z: number; radius: number; label: string; actionText: string }> = [];
  private lastNearbyZone: ZoneId | null = null;
  private miniGame: MiniGameHudState = {
    activeGame: 'none',
    obbyRunning: false,
    obbyElapsed: 0,
    obbyCheckpoints: 0,
    pizzaTimer: 0,
    pizzaTargetName: '',
    pizzaHasBox: false,
    pizzaStreak: 0,
  };
  private pizzaBeacon: THREE.Group;
  private activePizzaNpcIdx = 0;
  private obbyCooldown = 0;

  // Decorator placement mode
  private decoratePlacement: { active: boolean; kind: FurnitureKind; color: string } = {
    active: false,
    kind: 'beanbag',
    color: '#a855f7',
  };
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private houseFloorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.35);

  constructor(
    container: HTMLElement,
    initialAvatar: AvatarConfig,
    initialPet: PetType,
    initialHouseItems: HouseItem[],
    callbacks: SwisCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#88d4ff');
    this.scene.fog = new THREE.FogExp2(0x88d4ff, 0.0045);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 320);

    // 3-Point Warm/Cool Studio Outdoor Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x4ade80, 0.78);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(34, 48, 28);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 140;
    const d = 48;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-30, 18, -32);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createRadialShadowTexture();

    // Build Terrain & Ocean
    this.buildTerrain(maxAniso);

    // Build Buildings & Plaza
    const fountain = buildPlazaFountain(this.isSoftwareGl);
    this.scene.add(fountain.group);
    this.fountainJets = fountain.jets;
    this.cylColliders.push(fountain.collider);

    const pod = buildPodHouse(0, -25, maxAniso, this.isSoftwareGl);
    this.scene.add(pod.group);
    this.cylColliders.push(...pod.colliders);

    const pizza = buildPizzaParlor(-21, 13, maxAniso, this.isSoftwareGl);
    this.scene.add(pizza.group);
    this.pizzaSpinner = pizza.pizzaSpinner;
    this.boxColliders.push(pizza.collider);

    const style = buildStyleBoutique(21, -13, maxAniso, this.isSoftwareGl);
    this.scene.add(style.group);
    this.crownSpinner = style.crownSpinner;
    this.boxColliders.push(style.collider);

    const petPod = buildPetSanctuary(-22, -10, maxAniso, this.isSoftwareGl);
    this.scene.add(petPod.group);
    this.boxColliders.push(petPod.collider);

    this.obby = buildCrazyRunCourse(16, 12, maxAniso, this.isSoftwareGl);
    this.scene.add(this.obby.group);

    // Street Lamps, Benches, Trees & Instanced Flowers
    this.buildSceneryProps(maxAniso);

    // Interactive Zone Pads
    this.buildZonePads();

    // Collectibles & Particle Pool
    this.buildCollectibles();
    this.initParticlePool();

    // Pizza Delivery Beacon
    this.pizzaBeacon = this.buildPizzaBeacon();
    this.pizzaBeacon.visible = false;
    this.scene.add(this.pizzaBeacon);

    // Player Avatar & Companion Pet
    this.playerRig = buildAvatar(initialAvatar, this.shadowTex, this.isSoftwareGl);
    this.playerRig.group.position.copy(this.playerPos);
    this.scene.add(this.playerRig.group);
    this.setPetType(initialPet);

    // House Furniture
    this.scene.add(this.houseGroup);
    this.updateHouseItems(initialHouseItems);

    // NPC Villagers & Remote Plaza Visitors
    this.buildNpcs();
    this.scene.add(this.visitorsGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private buildTerrain(maxAnisotropy: number): void {
    // Ocean plane extending to horizon with custom GLSL wave motion on MeshStandardMaterial
    const oceanGeo = new THREE.PlaneGeometry(520, 520, 48, 48);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      roughness: 0.18,
      metalness: 0.25,
    });
    oceanMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.oceanUniforms.uTime;
      shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(transformed.x * 0.14 + uTime * 1.4) * 0.22 + cos(transformed.z * 0.16 + uTime * 1.1) * 0.18;`,
      );
    };
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -0.85;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // Sandy Beach Skirt
    const beach = new THREE.Mesh(
      new THREE.CylinderGeometry(52, 62, 1.35, 48),
      new THREE.MeshStandardMaterial({
        map: createSandTexture(maxAnisotropy),
        roughness: 0.9,
      }),
    );
    beach.position.y = -0.72;
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Lush Grass Island Base
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(49, 51, 0.4, 48),
      new THREE.MeshStandardMaterial({
        map: createGrassTexture(maxAnisotropy),
        roughness: 0.85,
      }),
    );
    grass.position.y = -0.2;
    grass.receiveShadow = true;
    this.scene.add(grass);

    // Central Paved SWIS Plaza (offset +0.025m above grass so zero Z-fighting)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(23, 23.4, 0.08, 48),
      new THREE.MeshStandardMaterial({
        map: createPlazaTileTexture(maxAnisotropy),
        roughness: 0.55,
        metalness: 0.05,
      }),
    );
    plaza.position.y = 0.025;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Walkways radiating to buildings (offset +0.03m)
    const pathMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
    const paths = [
      { x: 0, z: -13.5, w: 4.2, d: 18, rot: 0 },
      { x: 11, z: -6.5, w: 3.6, d: 18, rot: -Math.PI / 3 },
      { x: -11, z: -5, w: 3.6, d: 18, rot: Math.PI / 2.6 },
      { x: -10.5, z: 6.5, w: 3.6, d: 18, rot: -Math.PI / 3.2 },
      { x: 10, z: 7, w: 3.6, d: 14, rot: Math.PI / 3 },
    ];
    paths.forEach((p) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.06, p.d), pathMat);
      strip.position.set(p.x, 0.03, p.z);
      strip.rotation.y = p.rot;
      strip.receiveShadow = true;
      this.scene.add(strip);
    });

    // Distant scenic perimeter islets so the ocean horizon looks rich & natural
    const isletPositions = [
      [-92, -68, 12],
      [96, -54, 14],
      [-85, 84, 11],
      [104, 72, 15],
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 });
    const islSandMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.9 });
    isletPositions.forEach(([ix, iz, r]) => {
      const mound = new THREE.Mesh(new THREE.ConeGeometry(r, 8, 9), rockMat);
      mound.position.set(ix, 1.8, iz);
      const sandRim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.35, 1.4, 12), islSandMat);
      sandRim.position.set(ix, -0.4, iz);
      this.scene.add(mound, sandRim);
      this.scene.add(buildTree(ix, iz, 'palm', 1.3, this.isSoftwareGl));
    });
  }

  private buildSceneryProps(maxAnisotropy: number): void {
    // Palms & Lollipop trees around island perimeter
    const treeSpecs: Array<[number, number, 'palm' | 'lollipop', number]> = [
      [-34, -22, 'palm', 1.1],
      [-38, 4, 'lollipop', 1.05],
      [-32, 28, 'palm', 1.2],
      [-12, 36, 'lollipop', 1.1],
      [14, -36, 'palm', 1.15],
      [-15, -36, 'lollipop', 1.0],
      [35, -24, 'palm', 1.05],
      [38, -2, 'lollipop', 1.15],
      [8, 34, 'palm', 1.1],
      [32, 32, 'palm', 1.2],
      [-40, -14, 'palm', 0.95],
      [40, -16, 'palm', 1.0],
    ];
    treeSpecs.forEach(([tx, tz, variant, scale]) => {
      this.scene.add(buildTree(tx, tz, variant, scale, this.isSoftwareGl));
      this.cylColliders.push({ x: tx, z: tz, radius: 0.65, height: 4 });
    });

    // Plaza Lamps & Benches
    const lampAngles = [0.4, 1.9, 3.5, 5.1];
    lampAngles.forEach((a) => {
      const lx = Math.cos(a) * 14.5;
      const lz = Math.sin(a) * 14.5;
      this.scene.add(buildStreetLamp(lx, lz, -a));
      this.cylColliders.push({ x: lx, z: lz, radius: 0.35, height: 4 });
    });

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = Math.cos(a) * 8.2;
      const bz = Math.sin(a) * 8.2;
      this.scene.add(buildBench(bx, bz, -a + Math.PI / 2, maxAnisotropy));
    }

    // Instanced Flowers (> 20 items -> InstancedMesh with computeBoundingSphere)
    const flowerCount = 120;
    const flowerGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
    const flowerInstanced = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const flowerColors = [0xf43f5e, 0xfacc15, 0xa855f7, 0x38bdf8, 0xfb923c];

    for (let i = 0; i < flowerCount; i++) {
      const angle = (i / flowerCount) * Math.PI * 2 * 3.7;
      const dist = 25 + ((i * 19) % 21);
      _dummy.position.set(Math.cos(angle) * dist, 0.14, Math.sin(angle) * dist);
      _dummy.scale.setScalar(0.85 + ((i * 7) % 5) * 0.08);
      _dummy.rotation.y = i * 0.7;
      _dummy.updateMatrix();
      flowerInstanced.setMatrixAt(i, _dummy.matrix);
      _color.setHex(flowerColors[i % flowerColors.length]);
      flowerInstanced.setColorAt(i, _color);
    }
    flowerInstanced.instanceMatrix.needsUpdate = true;
    if (flowerInstanced.instanceColor) flowerInstanced.instanceColor.needsUpdate = true;
    flowerInstanced.computeBoundingSphere();
    this.scene.add(flowerInstanced);

    // Instanced Coastal Rocks (> 20 items -> InstancedMesh)
    const rockCount = 36;
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
    const rockInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2;
      const dist = 48.5 + (i % 3) * 1.4;
      _dummy.position.set(Math.cos(a) * dist, -0.35, Math.sin(a) * dist);
      _dummy.scale.set(1.1 + (i % 4) * 0.25, 0.75 + (i % 3) * 0.2, 1.0 + (i % 2) * 0.3);
      _dummy.rotation.set(i * 0.3, i * 0.9, 0);
      _dummy.updateMatrix();
      rockInstanced.setMatrixAt(i, _dummy.matrix);
    }
    rockInstanced.instanceMatrix.needsUpdate = true;
    rockInstanced.computeBoundingSphere();
    this.scene.add(rockInstanced);
  }

  private buildZonePads(): void {
    const pads: Array<{ zone: ZoneId; x: number; z: number; radius: number; color: string; label: string; actionText: string }> = [
      { zone: 'mypod', x: 0, z: -18.5, radius: 2.3, color: '#38bdf8', label: 'My Pod House', actionText: 'Decorate Pod' },
      { zone: 'style', x: 17, z: -9.5, radius: 2.2, color: '#ec4899', label: 'Style Lab', actionText: 'Customize Avatar' },
      { zone: 'petpod', x: -17.5, z: -10, radius: 2.2, color: '#14b8a6', label: 'Pet Pod', actionText: 'Manage Pets' },
      { zone: 'pizza', x: -16.5, z: 9.5, radius: 2.2, color: '#ef4444', label: 'Pizza Parlor', actionText: 'Start Pizza Dash' },
      { zone: 'crazyrun', x: 16, z: 12, radius: 2.3, color: '#8b5cf6', label: 'Crazy Run Obby', actionText: 'Start Crazy Run' },
    ];

    pads.forEach((p) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(p.radius - 0.35, p.radius, 28),
        new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, 0.06, p.z);
      this.scene.add(ring);
      this.zonePads.push(p);
    });
  }

  private buildCollectibles(): void {
    const coinMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#ca8a04',
      emissiveIntensity: 0.28,
      metalness: 0.85,
      roughness: 0.2,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#0891b2',
      emissiveIntensity: 0.4,
      metalness: 0.45,
      roughness: 0.15,
    });

    const spots: Array<[number, number, number, 'coin' | 'gem']> = [];
    // Ring of coins around the central fountain
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      spots.push([Math.cos(a) * 6.5, 0.9, Math.sin(a) * 6.5, i % 4 === 0 ? 'gem' : 'coin']);
    }
    // Coins along pathways and park
    spots.push(
      [0, 0.9, -12, 'coin'],
      [11, 0.9, -6, 'coin'],
      [-11, 0.9, -6, 'coin'],
      [-11, 0.9, 6, 'coin'],
      [11, 0.9, 6, 'coin'],
      [-28, 0.9, 2, 'gem'],
      [28, 0.9, -20, 'gem'],
      [0, 0.9, 28, 'gem'],
    );
    // Coins on Crazy Run platforms
    this.obby.platforms.forEach((plat, idx) => {
      if (!plat.isFinish) {
        spots.push([plat.x, plat.topY + 1.0, plat.z, idx % 3 === 1 ? 'gem' : 'coin']);
      }
    });

    spots.forEach(([x, y, z, kind], idx) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (kind === 'coin') {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16), coinMat);
        disc.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 8, 16), coinMat);
        g.add(disc, rim);
      } else {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gemMat);
        gem.scale.set(0.85, 1.25, 0.85);
        g.add(gem);
      }
      this.scene.add(g);
      this.collectibles.push({
        mesh: g,
        x,
        y,
        z,
        kind,
        active: true,
        respawnTimer: 0,
        phase: idx * 0.6,
      });
    });
  }

  private initParticlePool(): void {
    const geo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        active: false,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count = 12): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.55 + Math.random() * 0.25;
        p.mesh.position.set(x, y, z);
        p.mesh.visible = true;
        p.mesh.scale.setScalar(1);
        (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 4.5;
        p.vel.set(Math.cos(angle) * speed, 3.5 + Math.random() * 4.0, Math.sin(angle) * speed);
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private buildPizzaBeacon(): THREE.Group {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.3, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 7;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(beam, ring);
    return g;
  }

  private buildNpcs(): void {
    const npcConfigs: Array<{ name: string; homeX: number; homeZ: number; radius: number; avatar: AvatarConfig }> = [
      {
        name: 'Chef Leo',
        homeX: 12,
        homeZ: 20,
        radius: 3.5,
        avatar: {
          skinColor: '#fde2c8',
          hairStyle: 'cap',
          hairColor: '#ef4444',
          shirtColor: '#ffffff',
          pantsColor: '#1e293b',
          shoeColor: '#ef4444',
          accessory: 'none',
        },
      },
      {
        name: 'DJ Maya',
        homeX: -8,
        homeZ: 22,
        radius: 4.0,
        avatar: {
          skinColor: '#9a613a',
          hairStyle: 'buns',
          hairColor: '#ec4899',
          shirtColor: '#8b5cf6',
          pantsColor: '#0f172a',
          shoeColor: '#22d3ee',
          accessory: 'visor',
        },
      },
      {
        name: 'Skate Sam',
        homeX: 25,
        homeZ: -2,
        radius: 4.5,
        avatar: {
          skinColor: '#d99b66',
          hairStyle: 'spiky',
          hairColor: '#22c55e',
          shirtColor: '#facc15',
          pantsColor: '#2563eb',
          shoeColor: '#ffffff',
          accessory: 'backpack',
        },
      },
      {
        name: 'Botanist Pip',
        homeX: -25,
        homeZ: -22,
        radius: 3.2,
        avatar: {
          skinColor: '#f5c6a5',
          hairStyle: 'bob',
          hairColor: '#f97316',
          shirtColor: '#22c55e',
          pantsColor: '#334155',
          shoeColor: '#fbbf24',
          accessory: 'wings',
        },
      },
    ];

    npcConfigs.forEach((cfg, idx) => {
      const rig = buildAvatar(cfg.avatar, this.shadowTex, this.isSoftwareGl);
      rig.group.position.set(cfg.homeX, 0, cfg.homeZ);
      this.scene.add(rig.group);
      this.npcs.push({
        name: cfg.name,
        rig,
        homeX: cfg.homeX,
        homeZ: cfg.homeZ,
        x: cfg.homeX,
        z: cfg.homeZ,
        rotY: 0,
        phase: idx * 1.7,
        radius: cfg.radius,
      });
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = (): void => {
    this.keys = {};
    this.isDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      return;
    }
    this.keys[e.code] = true;
    if (e.code === 'Space' && this.isPlaying) {
      this.jumpBuffer = 0.14;
    }
    if (e.code === 'KeyE' && this.isPlaying) {
      this.triggerInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.decoratePlacement.active && this.isPlaying) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      if (this.raycaster.ray.intersectPlane(this.houseFloorPlane, _vec3A)) {
        const dx = _vec3A.x - 0;
        const dz = _vec3A.z - -25;
        if (Math.hypot(dx, dz) <= 6.2) {
          this.callbacks.onPlaceHouseItem(
            this.decoratePlacement.kind,
            _vec3A.x,
            _vec3A.z,
            this.decoratePlacement.color,
          );
          this.spawnBurst(_vec3A.x, 0.8, _vec3A.z, '#38bdf8', 10);
          swisAudio.playPlaceItem();
          return;
        }
      }
    }

    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || !this.isPlaying) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.14, 1.15);
  };

  private onPointerUp = (): void => {
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (!this.isPlaying) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 6.5, 22);
  };

  // Public API for React UI
  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    if (!playing) {
      this.keys = {};
      this.joystickVec.set(0, 0);
    }
  }

  public setJoystick(x: number, y: number): void {
    this.joystickVec.set(x, y);
  }

  public triggerJump(): void {
    if (this.isPlaying) {
      this.jumpBuffer = 0.15;
    }
  }

  public triggerInteract(): void {
    if (!this.isPlaying || !this.lastNearbyZone) return;
    if (this.lastNearbyZone === 'pizza') {
      this.startPizzaDash();
    } else if (this.lastNearbyZone === 'crazyrun') {
      this.teleportToZone('crazyrun');
    } else {
      this.callbacks.onOpenZone(this.lastNearbyZone);
    }
  }

  public triggerEmote(emote: EmoteId): void {
    this.activeEmote = emote;
    this.emoteTimer = 2.0;
    swisAudio.playEmote();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z, '#f472b6', 10);
  }

  public triggerPetHappy(): void {
    this.petHappyTimer = 1.6;
    swisAudio.playPetChirp();
    this.spawnBurst(this.petPos.x, this.petPos.y + 0.8, this.petPos.z, '#fde047', 10);
  }

  public updateAvatar(config: AvatarConfig): void {
    this.playerRig.updateAppearance(config);
  }

  public setPetType(type: PetType): void {
    if (this.currentPetType === type) return;
    this.currentPetType = type;
    if (this.petRig) {
      this.scene.remove(this.petRig.group);
      this.petRig = null;
    }
    const built = buildPet(type, this.shadowTex, this.isSoftwareGl);
    if (built) {
      this.petRig = built;
      this.petPos.set(this.playerPos.x + 1.5, this.playerPos.y, this.playerPos.z + 1.2);
      this.petRig.group.position.copy(this.petPos);
      this.scene.add(this.petRig.group);
    }
  }

  public updateHouseItems(items: HouseItem[]): void {
    this.houseGroup.clear();
    items.forEach((item) => {
      const mesh = buildFurnitureMesh(item.kind, item.color, this.isSoftwareGl);
      mesh.position.set(item.x, 0, item.z);
      mesh.rotation.y = item.rotY;
      this.houseGroup.add(mesh);
    });
  }

  public setDecoratePlacement(active: boolean, kind: FurnitureKind, color: string): void {
    this.decoratePlacement = { active, kind, color };
  }

  public syncRemoteVisitors(profiles: PlazaProfileData[], selfUid?: string): void {
    const activeIds = new Set<string>();
    const filtered = profiles.filter((p) => p.uid !== selfUid).slice(0, 6);

    filtered.forEach((prof, idx) => {
      activeIds.add(prof.uid);
      let existing = this.visitors.get(prof.uid);
      if (!existing) {
        const angle = (idx / Math.max(1, filtered.length)) * Math.PI * 2 + 0.5;
        const ax = Math.cos(angle) * 11;
        const az = Math.sin(angle) * 11;
        const rig = buildAvatar(prof.avatar, this.shadowTex, this.isSoftwareGl);
        rig.group.position.set(ax, 0, az);
        this.visitorsGroup.add(rig.group);
        const petRig = buildPet(prof.petType, this.shadowTex, this.isSoftwareGl);
        if (petRig) {
          petRig.group.position.set(ax + 1.2, 0, az + 1.0);
          this.visitorsGroup.add(petRig.group);
        }
        existing = {
          uid: prof.uid,
          rig,
          petRig,
          petType: prof.petType,
          anchorX: ax,
          anchorZ: az,
          phase: idx * 2.1,
        };
        this.visitors.set(prof.uid, existing);
      } else {
        existing.rig.updateAppearance(prof.avatar);
        if (existing.petType !== prof.petType) {
          if (existing.petRig) this.visitorsGroup.remove(existing.petRig.group);
          existing.petRig = buildPet(prof.petType, this.shadowTex, this.isSoftwareGl);
          if (existing.petRig) this.visitorsGroup.add(existing.petRig.group);
          existing.petType = prof.petType;
        }
      }
    });

    for (const [uid, v] of this.visitors.entries()) {
      if (!activeIds.has(uid)) {
        this.visitorsGroup.remove(v.rig.group);
        if (v.petRig) this.visitorsGroup.remove(v.petRig.group);
        this.visitors.delete(uid);
      }
    }
  }

  public teleportToZone(zone: ZoneId): void {
    this.playerVel.set(0, 0, 0);
    if (zone === 'plaza') {
      this.playerPos.set(0, 0.2, 9);
      this.playerYaw = Math.PI;
    } else if (zone === 'mypod') {
      this.playerPos.set(0, 0.4, -18.5);
      this.playerYaw = Math.PI;
    } else if (zone === 'style') {
      this.playerPos.set(16.5, 0.2, -9);
      this.playerYaw = 0.7;
    } else if (zone === 'petpod') {
      this.playerPos.set(-16.5, 0.2, -10);
      this.playerYaw = -1.5;
    } else if (zone === 'pizza') {
      this.playerPos.set(-15.5, 0.2, 9.5);
      this.playerYaw = -0.8;
    } else if (zone === 'crazyrun') {
      this.playerPos.set(16.2, 0.2, 12);
      this.playerYaw = Math.PI / 2;
      this.startObbyRun();
    }
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1, this.playerPos.z, '#38bdf8', 12);
    swisAudio.playClick();
  }

  public startPizzaDash(): void {
    this.activePizzaNpcIdx = Math.floor(Math.random() * this.npcs.length);
    const targetNpc = this.npcs[this.activePizzaNpcIdx];
    this.miniGame = {
      ...this.miniGame,
      activeGame: 'pizza',
      pizzaHasBox: true,
      pizzaTimer: 35,
      pizzaTargetName: targetNpc.name,
    };
    this.playerRig.pizzaBoxMesh.visible = true;
    this.pizzaBeacon.visible = true;
    swisAudio.playPizzaPickup();
    this.callbacks.onMiniGameChange({ ...this.miniGame });
  }

  private startObbyRun(): void {
    this.miniGame = {
      ...this.miniGame,
      activeGame: 'obby',
      obbyRunning: true,
      obbyElapsed: 0,
      obbyCheckpoints: 0,
    };
    this.callbacks.onMiniGameChange({ ...this.miniGame });
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    this.oceanUniforms.uTime.value = elapsed;
    this.pizzaSpinner.rotation.y += dt * 1.1;
    this.crownSpinner.rotation.y -= dt * 0.9;

    this.fountainJets.forEach((jet, i) => {
      const s = 0.8 + Math.sin(elapsed * 5 + i) * 0.25;
      jet.scale.y = s;
      jet.position.y = 0.7 + s * 0.55;
    });

    // Update Obby Sweeper Bars
    this.obby.sweepers.forEach((sw) => {
      sw.pivot.rotation.y = elapsed * sw.speed + sw.phase;
    });

    // Animate NPCs & Remote Visitors
    this.updateNpcs(dt, elapsed);
    this.updateVisitors(dt, elapsed);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (this.isPlaying) {
      this.updatePlayer(dt, elapsed);
      this.updatePet(dt, elapsed);
      this.updateCollectibles(dt, elapsed);
      this.updateMiniGames(dt);
    } else {
      // Title Screen live orbiting showcase
      this.titleOrbitAngle += dt * 0.16;
      this.camCurrentPos.set(
        Math.cos(this.titleOrbitAngle) * 30,
        13.5 + Math.sin(this.titleOrbitAngle * 0.7) * 2.0,
        Math.sin(this.titleOrbitAngle) * 30,
      );
      this.camLookAt.set(0, 2.2, 0);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camLookAt);
      this.updateCollectibles(dt, elapsed);
    }

    this.updateParticles(dt);

    if (this.isPlaying) {
      this.updateFollowCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePlayer(dt: number, elapsed: number): void {
    // Movement input relative to camera yaw
    let moveX = this.joystickVec.x;
    let moveZ = this.joystickVec.y;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const worldDirX = moveX * cosY + moveZ * sinY;
    const worldDirZ = -moveX * sinY + moveZ * cosY;

    const moveSpeed = 9.2;
    const accel = this.onGround ? 14 : 7;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, worldDirX * moveSpeed, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, worldDirZ * moveSpeed, accel, dt);

    if (len > 0.12) {
      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-14 * dt));
    }

    // Coyote time & jump buffer
    if (this.onGround) this.coyoteTimer = 0.12;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      if (this.coyoteTimer > 0) {
        this.playerVel.y = 10.6;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.squashScale = 1.18;
        swisAudio.playJump();
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.15, this.playerPos.z, '#e2e8f0', 6);
      }
    }

    // Gravity
    this.playerVel.y -= 26 * dt;

    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;
    this.playerPos.y += this.playerVel.y * dt;

    // Resolve horizontal collisions against buildings/props
    this.resolveCollisions();

    // Ground & Platform height resolution
    const distCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    let supportY = distCenter <= 49.5 ? 0.05 : -1.2;

    // My Pod raised floor deck
    if (Math.hypot(this.playerPos.x, this.playerPos.z + 25) < 6.0 && prevY >= 0.2) {
      supportY = Math.max(supportY, 0.34);
    }

    // Crazy Run Obby platforms
    let landedPlatform: ObbyCourseHandles['platforms'][number] | null = null;
    for (const plat of this.obby.platforms) {
      if (
        Math.abs(this.playerPos.x - plat.x) <= plat.radiusX + 0.32 &&
        Math.abs(this.playerPos.z - plat.z) <= plat.radiusZ + 0.32 &&
        prevY >= plat.topY - 0.35 &&
        this.playerPos.y <= plat.topY + 0.15 &&
        this.playerVel.y <= 0
      ) {
        if (plat.topY > supportY) {
          supportY = plat.topY;
          landedPlatform = plat;
        }
      }
    }

    if (this.playerPos.y <= supportY) {
      if (!this.onGround && this.playerVel.y < -5) {
        this.squashScale = 0.82;
      }
      this.playerPos.y = supportY;
      this.playerVel.y = 0;
      this.onGround = true;

      if (landedPlatform?.isBounce) {
        this.playerVel.y = 14.5;
        this.onGround = false;
        this.squashScale = 1.25;
        swisAudio.playBounce();
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.2, this.playerPos.z, '#f97316', 10);
      }

      if (landedPlatform?.checkpointIndex && landedPlatform.checkpointIndex > this.miniGame.obbyCheckpoints) {
        this.miniGame.obbyCheckpoints = landedPlatform.checkpointIndex;
        if (!this.miniGame.obbyRunning) {
          this.startObbyRun();
        }
        swisAudio.playCoin();
        this.callbacks.onMiniGameChange({ ...this.miniGame });
      }

      if (landedPlatform?.isFinish && this.miniGame.obbyRunning && this.obbyCooldown <= 0) {
        this.obbyCooldown = 3.0;
        const finalTime = Number(this.miniGame.obbyElapsed.toFixed(2));
        this.miniGame.obbyRunning = false;
        this.miniGame.activeGame = 'none';
        swisAudio.playWinFanfare();
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z, '#fbbf24', 24);
        this.callbacks.onObbyComplete(finalTime);
        this.callbacks.onMiniGameChange({ ...this.miniGame });
      }
    } else {
      this.onGround = false;
    }

    // Sweeper hazard collision check
    for (const sw of this.obby.sweepers) {
      const sy = sw.y;
      if (Math.abs(this.playerPos.y + 0.7 - sy) < 0.8) {
        const angle = sw.pivot.rotation.y;
        const dx = this.playerPos.x - sw.pivot.position.x;
        const dz = this.playerPos.z - sw.pivot.position.z;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const along = dx * cosA - dz * sinA;
        const perp = Math.abs(dx * sinA + dz * cosA);
        if (Math.abs(along) < sw.length && perp < 0.55) {
          // Knockback + hitstop + camera shake!
          const pushSign = perp >= 0 ? 1 : -1;
          this.playerVel.x = sinA * 8.5 * pushSign;
          this.playerVel.z = cosA * 8.5 * pushSign;
          this.playerVel.y = 5.5;
          this.onGround = false;
          this.hitstopTimer = 0.055;
          this.shakeIntensity = 0.35;
          swisAudio.playHit();
          this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, '#ef4444', 10);
        }
      }
    }

    // Water splash boundary rescue
    if (this.playerPos.y < -0.7 || distCenter > 54) {
      this.playerPos.set(0, 0.5, 9);
      this.playerVel.set(0, 0, 0);
      swisAudio.playBounce();
      this.spawnBurst(this.playerPos.x, 1.0, this.playerPos.z, '#38bdf8', 12);
    }

    // Apply transform & squash/stretch + procedural limb animation
    this.squashScale = THREE.MathUtils.damp(this.squashScale, 1, 14, dt);
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.y = this.playerYaw;
    const invXZ = 1 / Math.sqrt(this.squashScale);
    this.playerRig.bodyPivot.scale.set(invXZ, this.squashScale, invXZ);
    this.playerRig.shadowMesh.position.y = Math.max(0.025, 0.025 - (this.playerPos.y - supportY));
    const shadowFade = THREE.MathUtils.clamp(1 - (this.playerPos.y - supportY) * 0.2, 0.15, 0.45);
    (this.playerRig.shadowMesh.material as THREE.MeshBasicMaterial).opacity = shadowFade;

    this.animateAvatarRig(this.playerRig, Math.hypot(this.playerVel.x, this.playerVel.z), dt, elapsed);

    // Nearby zone check
    let foundPrompt: NearbyPrompt | null = null;
    for (const pad of this.zonePads) {
      if (Math.hypot(this.playerPos.x - pad.x, this.playerPos.z - pad.z) <= pad.radius + 0.4) {
        foundPrompt = { zone: pad.zone, label: pad.label, actionText: pad.actionText };
        break;
      }
    }
    const nextZone = foundPrompt?.zone ?? null;
    if (nextZone !== this.lastNearbyZone) {
      this.lastNearbyZone = nextZone;
      this.callbacks.onNearbyChange(foundPrompt);
    }
  }

  private resolveCollisions(): void {
    const playerRadius = 0.42;
    const maxDist = 52;
    const curR = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (curR > maxDist) {
      const s = maxDist / curR;
      this.playerPos.x *= s;
      this.playerPos.z *= s;
    }

    for (const c of this.cylColliders) {
      if (this.playerPos.y > c.height) continue;
      const dx = this.playerPos.x - c.x;
      const dz = this.playerPos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.radius + playerRadius;
      if (d < minD && d > 0.0001) {
        const push = (minD - d) / d;
        this.playerPos.x += dx * push;
        this.playerPos.z += dz * push;
      }
    }

    for (const b of this.boxColliders) {
      if (this.playerPos.y > b.height) continue;
      const dx = this.playerPos.x - b.x;
      const dz = this.playerPos.z - b.z;
      const cx = THREE.MathUtils.clamp(dx, -b.halfW, b.halfW);
      const cz = THREE.MathUtils.clamp(dz, -b.halfD, b.halfD);
      const distX = dx - cx;
      const distZ = dz - cz;
      const dSq = distX * distX + distZ * distZ;
      if (dSq < playerRadius * playerRadius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = playerRadius - d;
          this.playerPos.x += (distX / d) * push;
          this.playerPos.z += (distZ / d) * push;
        } else {
          this.playerPos.z += playerRadius;
        }
      }
    }
  }

  private animateAvatarRig(rig: AvatarRig, speed: number, dt: number, elapsed: number): void {
    if (this.emoteTimer > 0 && rig === this.playerRig) {
      this.emoteTimer = Math.max(0, this.emoteTimer - dt);
      if (this.activeEmote === 'wave') {
        rig.rightArm.rotation.z = -2.4 + Math.sin(elapsed * 14) * 0.45;
        rig.leftArm.rotation.x = 0;
      } else if (this.activeEmote === 'dance') {
        rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.22;
        rig.leftArm.rotation.z = 1.2 + Math.sin(elapsed * 10) * 0.7;
        rig.rightArm.rotation.z = -1.2 - Math.sin(elapsed * 10) * 0.7;
      } else if (this.activeEmote === 'flip') {
        rig.bodyPivot.rotation.x = (1 - this.emoteTimer / 2.0) * Math.PI * 2;
        rig.bodyPivot.position.y = Math.sin((this.emoteTimer / 2.0) * Math.PI) * 1.4;
      } else if (this.activeEmote === 'cheer') {
        rig.leftArm.rotation.z = 2.6;
        rig.rightArm.rotation.z = -2.6;
        rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.28;
      }
      if (this.emoteTimer === 0) {
        this.activeEmote = null;
        rig.bodyPivot.rotation.x = 0;
        rig.bodyPivot.position.y = 0;
        rig.leftArm.rotation.z = 0;
        rig.rightArm.rotation.z = 0;
      }
      return;
    }

    rig.bodyPivot.rotation.x = 0;
    rig.leftArm.rotation.z = 0.1;
    rig.rightArm.rotation.z = -0.1;

    if (speed > 0.5) {
      const swing = Math.sin(elapsed * 12) * Math.min(0.85, speed * 0.1);
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      if (rig.pizzaBoxMesh.visible) {
        rig.leftArm.rotation.x = -0.9;
        rig.rightArm.rotation.x = -0.9;
      } else {
        rig.leftArm.rotation.x = -swing * 0.85;
        rig.rightArm.rotation.x = swing * 0.85;
      }
      rig.bodyPivot.position.y = Math.abs(Math.cos(elapsed * 12)) * 0.08;
    } else {
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 12, dt);
      if (rig.pizzaBoxMesh.visible) {
        rig.leftArm.rotation.x = -0.9;
        rig.rightArm.rotation.x = -0.9;
      } else {
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 12, dt);
        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0, 12, dt);
      }
      rig.bodyPivot.position.y = Math.sin(elapsed * 3) * 0.025;
    }
  }

  private updatePet(dt: number, elapsed: number): void {
    if (!this.petRig) return;

    const targetX = this.playerPos.x - Math.sin(this.playerYaw) * 1.4 + Math.cos(this.playerYaw) * 1.1;
    const targetZ = this.playerPos.z - Math.cos(this.playerYaw) * 1.4 - Math.sin(this.playerYaw) * 1.1;
    const targetY = this.playerPos.y;

    this.petPos.x = THREE.MathUtils.damp(this.petPos.x, targetX, 4.5, dt);
    this.petPos.z = THREE.MathUtils.damp(this.petPos.z, targetZ, 4.5, dt);
    this.petPos.y = THREE.MathUtils.damp(this.petPos.y, targetY, 6, dt);

    this.petRig.group.position.copy(this.petPos);
    const dx = targetX - this.petPos.x;
    const dz = targetZ - this.petPos.z;
    if (Math.hypot(dx, dz) > 0.1) {
      this.petRig.group.rotation.y = Math.atan2(dx, dz);
    } else {
      this.petRig.group.rotation.y = this.playerYaw;
    }

    if (this.petHappyTimer > 0) {
      this.petHappyTimer = Math.max(0, this.petHappyTimer - dt);
      this.petRig.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 14)) * 0.45;
    } else {
      this.petRig.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 6)) * 0.08;
    }

    this.petRig.tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.45;
    if (this.petRig.wingLeft && this.petRig.wingRight) {
      const flap = Math.sin(elapsed * 14) * 0.45;
      this.petRig.wingLeft.rotation.z = flap;
      this.petRig.wingRight.rotation.z = -flap;
    }
  }

  private updateCollectibles(dt: number, elapsed: number): void {
    for (const c of this.collectibles) {
      if (!c.active) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.active = true;
          c.mesh.visible = true;
        }
        continue;
      }
      c.mesh.rotation.y = elapsed * 2.2 + c.phase;
      c.mesh.position.y = c.y + Math.sin(elapsed * 3.2 + c.phase) * 0.16;

      if (this.isPlaying) {
        const dx = this.playerPos.x - c.x;
        const dy = this.playerPos.y + 0.9 - c.y;
        const dz = this.playerPos.z - c.z;
        if (dx * dx + dy * dy + dz * dz < 1.55) {
          c.active = false;
          c.respawnTimer = 18;
          c.mesh.visible = false;
          if (c.kind === 'coin') {
            swisAudio.playCoin();
            this.spawnBurst(c.x, c.y, c.z, '#facc15', 10);
            this.callbacks.onReward(15, 0, 8, '+15 Coins');
          } else {
            swisAudio.playGem();
            this.spawnBurst(c.x, c.y, c.z, '#22d3ee', 14);
            this.callbacks.onReward(10, 2, 18, '+2 Gems & +10 Coins');
          }
        }
      }
    }
  }

  private updateMiniGames(dt: number): void {
    if (this.obbyCooldown > 0) {
      this.obbyCooldown = Math.max(0, this.obbyCooldown - dt);
    }

    let changed = false;

    // Trigger Obby run automatically if stepping onto platform 1
    if (
      !this.miniGame.obbyRunning &&
      this.obbyCooldown <= 0 &&
      Math.hypot(this.playerPos.x - 16, this.playerPos.z - 12) < 2.2
    ) {
      this.startObbyRun();
    }

    if (this.miniGame.obbyRunning) {
      this.miniGame.obbyElapsed += dt;
      changed = true;
    }

    if (this.miniGame.activeGame === 'pizza' && this.miniGame.pizzaHasBox) {
      this.miniGame.pizzaTimer = Math.max(0, this.miniGame.pizzaTimer - dt);
      const targetNpc = this.npcs[this.activePizzaNpcIdx];
      this.pizzaBeacon.position.set(targetNpc.x, 0, targetNpc.z);

      if (Math.hypot(this.playerPos.x - targetNpc.x, this.playerPos.z - targetNpc.z) < 2.2) {
        this.miniGame.pizzaStreak += 1;
        this.miniGame.pizzaHasBox = false;
        this.miniGame.activeGame = 'none';
        this.playerRig.pizzaBoxMesh.visible = false;
        this.pizzaBeacon.visible = false;
        swisAudio.playWinFanfare();
        this.spawnBurst(targetNpc.x, 1.8, targetNpc.z, '#facc15', 20);
        this.callbacks.onPizzaDelivered(this.miniGame.pizzaStreak);
        changed = true;
      } else if (this.miniGame.pizzaTimer <= 0) {
        this.miniGame.pizzaHasBox = false;
        this.miniGame.activeGame = 'none';
        this.miniGame.pizzaStreak = 0;
        this.playerRig.pizzaBoxMesh.visible = false;
        this.pizzaBeacon.visible = false;
        swisAudio.playHit();
        changed = true;
      } else {
        changed = true;
      }
    }

    if (changed) {
      this.callbacks.onMiniGameChange({ ...this.miniGame });
    }
  }

  private updateNpcs(dt: number, elapsed: number): void {
    this.npcs.forEach((npc) => {
      const targetAngle = elapsed * 0.45 + npc.phase;
      const nx = npc.homeX + Math.cos(targetAngle) * npc.radius;
      const nz = npc.homeZ + Math.sin(targetAngle) * npc.radius;
      const dx = nx - npc.x;
      const dz = nz - npc.z;
      npc.x = nx;
      npc.z = nz;
      npc.rotY = Math.atan2(dx, dz);
      npc.rig.group.position.set(npc.x, 0, npc.z);
      npc.rig.group.rotation.y = npc.rotY;
      this.animateAvatarRig(npc.rig, 2.2, dt, elapsed + npc.phase);
    });
  }

  private updateVisitors(dt: number, elapsed: number): void {
    this.visitors.forEach((v) => {
      const a = elapsed * 0.32 + v.phase;
      const vx = v.anchorX + Math.cos(a) * 2.5;
      const vz = v.anchorZ + Math.sin(a) * 2.5;
      const dx = vx - v.rig.group.position.x;
      const dz = vz - v.rig.group.position.z;
      v.rig.group.position.set(vx, 0, vz);
      v.rig.group.rotation.y = Math.atan2(dx, dz);
      this.animateAvatarRig(v.rig, 1.8, dt, elapsed + v.phase);
      if (v.petRig) {
        v.petRig.group.position.set(vx + 1.1, Math.abs(Math.sin(elapsed * 5 + v.phase)) * 0.1, vz + 0.9);
        v.petRig.group.rotation.y = v.rig.group.rotation.y;
        v.petRig.tailPivot.rotation.y = Math.sin(elapsed * 9) * 0.4;
      }
    });
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 12 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }

  private updateFollowCamera(dt: number): void {
    const targetLookX = this.playerPos.x;
    const targetLookY = this.playerPos.y + 1.55;
    const targetLookZ = this.playerPos.z;

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;
    const desiredX = targetLookX + Math.sin(this.camYaw) * horizDist;
    const desiredY = Math.max(0.8, targetLookY + vertDist);
    const desiredZ = targetLookZ + Math.cos(this.camYaw) * horizDist;

    const k = 1 - Math.exp(-10 * dt);
    this.camCurrentPos.x += (desiredX - this.camCurrentPos.x) * k;
    this.camCurrentPos.y += (desiredY - this.camCurrentPos.y) * k;
    this.camCurrentPos.z += (desiredZ - this.camCurrentPos.z) * k;

    this.camLookAt.x += (targetLookX - this.camLookAt.x) * k;
    this.camLookAt.y += (targetLookY - this.camLookAt.y) * k;
    this.camLookAt.z += (targetLookZ - this.camLookAt.z) * k;

    _vec3B.copy(this.camCurrentPos);
    if (this.shakeIntensity > 0.001) {
      _vec3B.x += (Math.random() - 0.5) * this.shakeIntensity;
      _vec3B.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-12 * dt);
    }

    this.camera.position.copy(_vec3B);
    this.camera.lookAt(this.camLookAt);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

// Keep unused matrix helper lint-clean if needed later
void _mat4;
