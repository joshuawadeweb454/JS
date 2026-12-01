import * as THREE from 'three';
import type { AvatarConfig, FurnitureKind, PetType } from '../types/game';
import {
  createSignLabelTexture,
  createStripeAwningTexture,
  createWoodPlankTexture,
} from './textures';

export interface AvatarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairGroup: THREE.Group;
  accessoryGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  pizzaBoxMesh: THREE.Group;
  updateAppearance: (config: AvatarConfig) => void;
}

export interface PetRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  tailPivot: THREE.Group;
  wingLeft?: THREE.Mesh;
  wingRight?: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

export interface ObbyCourseHandles {
  group: THREE.Group;
  platforms: Array<{
    x: number;
    y: number;
    z: number;
    radiusX: number;
    radiusZ: number;
    topY: number;
    isBounce?: boolean;
    isFinish?: boolean;
    checkpointIndex?: number;
  }>;
  sweepers: Array<{
    pivot: THREE.Group;
    length: number;
    y: number;
    speed: number;
    phase: number;
  }>;
  finishPos: THREE.Vector3;
  startPos: THREE.Vector3;
}

export interface ColliderBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface ColliderCylinder {
  x: number;
  z: number;
  radius: number;
  height: number;
}

function makeRoundedBoxGeometry(w: number, h: number, d: number, r = 0.08): THREE.ExtrudeGeometry {
  const hw = Math.max(0.02, w / 2 - r);
  const hh = Math.max(0.02, h / 2 - r);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, d - r * 2),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
  });
  geo.center();
  return geo;
}

export function buildAvatar(
  initialConfig: AvatarConfig,
  shadowTex: THREE.Texture,
  isSoftwareGl: boolean,
): AvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  group.add(shadowMesh);

  // Materials (varied roughness/metalness for PBR contrast)
  const skinMat = new THREE.MeshStandardMaterial({
    color: initialConfig.skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: initialConfig.shirtColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: initialConfig.pantsColor,
    roughness: 0.85,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: initialConfig.shoeColor,
    roughness: 0.3,
    metalness: 0.15,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: initialConfig.hairColor,
    roughness: 0.48,
    metalness: 0.08,
  });
  const trimWhiteMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.12,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.22,
    metalness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.9,
  });

  // Legs (bottom-center grounded at y=0)
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.18, 0.54, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = !isSoftwareGl;
    legPivot.add(thigh);

    const shoe = new THREE.Mesh(makeRoundedBoxGeometry(0.24, 0.16, 0.34, 0.05), shoeMat);
    shoe.position.set(0, -0.45, 0.05);
    shoe.castShadow = !isSoftwareGl;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.045, 0.35), trimWhiteMat);
    sole.position.set(0, -0.515, 0.05);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso (rounded PK XD stylized jacket)
  const torso = new THREE.Mesh(makeRoundedBoxGeometry(0.58, 0.62, 0.36, 0.1), shirtMat);
  torso.position.y = 0.86;
  torso.castShadow = !isSoftwareGl;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 20), trimWhiteMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.15;
  bodyPivot.add(collar);

  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldMat);
  chestBadge.position.set(0.14, 0.94, 0.19);
  chestBadge.scale.set(1, 1, 0.45);
  bodyPivot.add(chestBadge);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.38, 1.07, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 12), shirtMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = !isSoftwareGl;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), skinMat);
    hand.position.y = -0.37;
    hand.castShadow = !isSoftwareGl;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Head Group (signature playful oversized PK XD proportions)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), skinMat);
  head.scale.set(1.04, 0.98, 1.0);
  head.castShadow = !isSoftwareGl;
  headGroup.add(head);

  // Eyes + sparkle highlights + ears + cheerful smile
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), eyeMat);
    eye.position.set(side * 0.13, 0.03, 0.32);
    eye.scale.set(0.9, 1.2, 0.6);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), trimWhiteMat);
    glint.position.set(side * 0.145, 0.055, 0.348);
    headGroup.add(glint);

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.7 }),
    );
    cheek.position.set(side * 0.21, -0.05, 0.28);
    cheek.scale.set(1, 0.65, 0.4);
    headGroup.add(cheek);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), skinMat);
    ear.position.set(side * 0.36, -0.01, 0);
    ear.scale.set(0.5, 0.85, 0.65);
    headGroup.add(ear);
  }

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.018, 8, 16, Math.PI),
    eyeMat,
  );
  smile.position.set(0, -0.08, 0.325);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const accessoryGroup = new THREE.Group();
  bodyPivot.add(accessoryGroup);

  // Held Pizza Box (shown only during Pizza Dash delivery)
  const pizzaBoxMesh = new THREE.Group();
  const boxBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.46),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7 }),
  );
  const boxTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.02, 0.42),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }),
  );
  boxTop.position.y = 0.045;
  pizzaBoxMesh.add(boxBody, boxTop);
  pizzaBoxMesh.position.set(0, 0.92, 0.42);
  pizzaBoxMesh.visible = false;
  bodyPivot.add(pizzaBoxMesh);

  const buildHair = (style: AvatarConfig['hairStyle']) => {
    hairGroup.clear();
    if (style === 'spiky') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.375, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat,
      );
      cap.position.y = 0.04;
      hairGroup.add(cap);
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 8), hairMat);
        const angle = (i / 6) * Math.PI * 2;
        spike.position.set(Math.cos(angle) * 0.17, 0.36, Math.sin(angle) * 0.17);
        spike.rotation.z = -Math.cos(angle) * 0.45;
        spike.rotation.x = Math.sin(angle) * 0.45;
        spike.castShadow = !isSoftwareGl;
        hairGroup.add(spike);
      }
    } else if (style === 'bob') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.385, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.65),
        hairMat,
      );
      dome.position.set(0, 0.03, -0.02);
      hairGroup.add(dome);
      const backBob = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.41, 0.32, 20), hairMat);
      backBob.position.set(0, -0.08, -0.08);
      hairGroup.add(backBob);
    } else if (style === 'buns') {
      const base = new THREE.Mesh(
        new THREE.SphereGeometry(0.375, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat,
      );
      base.position.y = 0.03;
      hairGroup.add(base);
      for (const side of [-1, 1] as const) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), hairMat);
        bun.position.set(side * 0.31, 0.33, -0.02);
        hairGroup.add(bun);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), goldMat);
        band.position.set(side * 0.25, 0.26, -0.02);
        band.rotation.z = side * -0.7;
        band.rotation.x = Math.PI / 2;
        hairGroup.add(band);
      }
    } else if (style === 'cap') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        hairMat,
      );
      dome.position.y = 0.06;
      hairGroup.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 18, 1, false, -0.9, 1.8), trimWhiteMat);
      brim.position.set(0, 0.12, 0.2);
      brim.rotation.x = 0.14;
      hairGroup.add(brim);
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), goldMat);
      button.position.set(0, 0.44, 0);
      hairGroup.add(button);
    } else if (style === 'crown') {
      const hairBase = new THREE.Mesh(
        new THREE.SphereGeometry(0.37, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        hairMat,
      );
      hairBase.position.y = 0.03;
      hairGroup.add(hairBase);
      const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.12, 16), goldMat);
      crownRing.position.y = 0.4;
      hairGroup.add(crownRing);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const point = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), goldMat);
        point.position.set(Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2);
        hairGroup.add(point);
      }
    }
  };

  const buildAccessory = (acc: AvatarConfig['accessory']) => {
    accessoryGroup.clear();
    if (acc === 'backpack') {
      const pack = new THREE.Mesh(makeRoundedBoxGeometry(0.38, 0.44, 0.22, 0.06), trimWhiteMat);
      pack.position.set(0, 0.88, -0.24);
      accessoryGroup.add(pack);
      const flap = new THREE.Mesh(makeRoundedBoxGeometry(0.34, 0.16, 0.24, 0.05), shirtMat);
      flap.position.set(0, 1.0, -0.25);
      accessoryGroup.add(flap);
    } else if (acc === 'jetpack') {
      for (const side of [-1, 1] as const) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 14), chromeMat);
        tank.position.set(side * 0.14, 0.9, -0.26);
        accessoryGroup.add(tank);
        const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 12), goldMat);
        nozzle.position.set(side * 0.14, 0.66, -0.26);
        accessoryGroup.add(nozzle);
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.05, 0.14, 10),
          new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
        );
        flame.rotation.x = Math.PI;
        flame.position.set(side * 0.14, 0.56, -0.26);
        accessoryGroup.add(flame);
      }
    } else if (acc === 'wings') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#38bdf8',
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.4,
      });
      for (const side of [-1, 1] as const) {
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.quadraticCurveTo(side * 0.45, 0.35, side * 0.72, 0.2);
        wingShape.quadraticCurveTo(side * 0.52, -0.15, side * 0.12, -0.28);
        wingShape.closePath();
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.04,
          bevelEnabled: true,
          bevelSize: 0.015,
          bevelThickness: 0.015,
        });
        const wing = new THREE.Mesh(wingGeo, wingMat);
        wing.position.set(side * 0.08, 0.98, -0.2);
        wing.rotation.y = side * -0.35;
        accessoryGroup.add(wing);
      }
    } else if (acc === 'visor') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.14, 0.18),
        new THREE.MeshPhysicalMaterial({
          color: '#22d3ee',
          emissive: '#06b6d4',
          emissiveIntensity: 0.35,
          roughness: 0.1,
          metalness: 0.2,
          transparent: true,
          opacity: 0.85,
        }),
      );
      visor.position.set(0, 1.52, 0.3);
      accessoryGroup.add(visor);
    }
  };

  const updateAppearance = (config: AvatarConfig) => {
    skinMat.color.set(config.skinColor);
    shirtMat.color.set(config.shirtColor);
    pantsMat.color.set(config.pantsColor);
    shoeMat.color.set(config.shoeColor);
    hairMat.color.set(config.hairColor);
    buildHair(config.hairStyle);
    buildAccessory(config.accessory);
  };

  updateAppearance(initialConfig);

  return {
    group,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairGroup,
    accessoryGroup,
    shadowMesh,
    pizzaBoxMesh,
    updateAppearance,
  };
}

export function buildPet(
  type: PetType,
  shadowTex: THREE.Texture,
  isSoftwareGl: boolean,
): PetRig | null {
  if (type === 'none') return null;

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  const tailPivot = new THREE.Group();
  let wingLeft: THREE.Mesh | undefined;
  let wingRight: THREE.Mesh | undefined;

  if (type === 'robopup') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25, metalness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.1 });
    const visorMat = new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#22d3ee', emissiveIntensity: 0.55, roughness: 0.1 });

    const chassis = new THREE.Mesh(makeRoundedBoxGeometry(0.42, 0.32, 0.56, 0.08), whiteMat);
    chassis.position.y = 0.34;
    chassis.castShadow = !isSoftwareGl;
    bodyGroup.add(chassis);

    const head = new THREE.Mesh(makeRoundedBoxGeometry(0.38, 0.34, 0.34, 0.08), bodyMat);
    head.position.set(0, 0.56, 0.24);
    head.castShadow = !isSoftwareGl;
    bodyGroup.add(head);

    const visor = new THREE.Mesh(makeRoundedBoxGeometry(0.32, 0.13, 0.1, 0.03), visorMat);
    visor.position.set(0, 0.58, 0.39);
    bodyGroup.add(visor);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), bodyMat);
      ear.position.set(sx * 0.14, 0.78, 0.22);
      ear.rotation.z = sx * -0.25;
      bodyGroup.add(ear);
      for (const sz of [-1, 1]) {
        const paw = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), bodyMat);
        paw.position.set(sx * 0.14, 0.11, sz * 0.18);
        bodyGroup.add(paw);
      }
    }

    tailPivot.position.set(0, 0.42, -0.28);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 8), bodyMat);
    tail.position.set(0, 0.1, -0.06);
    tail.rotation.x = -0.6;
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
  } else if (type === 'bubblecat') {
    const furMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.72, metalness: 0.04 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: '#fdf2f8', roughness: 0.8 });
    const bellMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.85 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.15 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), furMat);
    body.scale.set(0.95, 0.9, 1.2);
    body.position.y = 0.28;
    body.castShadow = !isSoftwareGl;
    bodyGroup.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), furMat);
    head.position.set(0, 0.56, 0.18);
    head.castShadow = !isSoftwareGl;
    bodyGroup.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), bellyMat);
    muzzle.position.set(0, 0.51, 0.37);
    muzzle.scale.set(1.2, 0.8, 0.6);
    bodyGroup.add(muzzle);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), bellMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.42, 0.15);
    bodyGroup.add(collar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), bellMat);
    bell.position.set(0, 0.39, 0.31);
    bodyGroup.add(bell);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), furMat);
      ear.position.set(sx * 0.14, 0.78, 0.16);
      ear.rotation.z = sx * -0.25;
      bodyGroup.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), eyeMat);
      eye.position.set(sx * 0.09, 0.59, 0.39);
      bodyGroup.add(eye);
    }

    tailPivot.position.set(0, 0.3, -0.28);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 14, Math.PI * 1.2), furMat);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.12, -0.06);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
  } else {
    // Star-Dragon
    const scaleMat = new THREE.MeshStandardMaterial({ color: '#9333ea', roughness: 0.35, metalness: 0.25 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.3,
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.5 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), scaleMat);
    body.scale.set(0.9, 0.95, 1.3);
    body.position.y = 0.58;
    body.castShadow = !isSoftwareGl;
    bodyGroup.add(body);

    const head = new THREE.Mesh(makeRoundedBoxGeometry(0.3, 0.26, 0.34, 0.08), scaleMat);
    head.position.set(0, 0.78, 0.28);
    head.castShadow = !isSoftwareGl;
    bodyGroup.add(head);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), wingMat);
      horn.position.set(sx * 0.1, 0.96, 0.22);
      horn.rotation.x = -0.35;
      bodyGroup.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), eyeMat);
      eye.position.set(sx * 0.11, 0.81, 0.42);
      bodyGroup.add(eye);
    }

    const wingGeo = new THREE.BoxGeometry(0.38, 0.03, 0.24);
    wingLeft = new THREE.Mesh(wingGeo, wingMat);
    wingLeft.position.set(-0.28, 0.68, 0);
    wingRight = new THREE.Mesh(wingGeo, wingMat);
    wingRight.position.set(0.28, 0.68, 0);
    bodyGroup.add(wingLeft, wingRight);

    tailPivot.position.set(0, 0.52, -0.3);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 10), scaleMat);
    tail.rotation.x = -Math.PI * 0.6;
    tail.position.set(0, -0.05, -0.15);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
  }

  return { group, bodyGroup, tailPivot, wingLeft, wingRight, shadowMesh };
}

export function buildPodHouse(
  x: number,
  z: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): { group: THREE.Group; colliders: ColliderCylinder[] } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const plasterMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, metalness: 0.05 });
  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#0891b2',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.4,
  });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.4, metalness: 0.1 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.9,
    depthWrite: false,
  });

  // Stepped circular porch deck
  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.9, 0.22, 32), plasterMat);
  baseStep.position.y = 0.11;
  baseStep.receiveShadow = true;
  group.add(baseStep);

  const floorDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(6.0, 6.1, 0.16, 32),
    new THREE.MeshStandardMaterial({ map: createWoodPlankTexture(maxAnisotropy), roughness: 0.7 }),
  );
  floorDeck.position.y = 0.26;
  floorDeck.receiveShadow = true;
  group.add(floorDeck);

  // Open front dome shell (back & side curved wall so player can walk right inside & decorate!)
  const wallShell = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.8, 3.3, 28, 1, true, Math.PI * 0.28, Math.PI * 1.44),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.5, side: THREE.DoubleSide }),
  );
  wallShell.position.y = 1.9;
  wallShell.castShadow = !isSoftwareGl;
  wallShell.receiveShadow = true;
  group.add(wallShell);

  // Neon trim ring
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(5.65, 0.14, 12, 36), cyanNeonMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 3.55;
  group.add(trimRing);

  // Translucent skylight dome roof
  const roofDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    glassMat,
  );
  roofDome.position.y = 3.45;
  roofDome.renderOrder = 4;
  group.add(roofDome);

  // Entrance arch pillars & My Pod sign
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.6, 14), coralMat);
    pillar.position.set(sx * 4.3, 2.0, 3.5);
    pillar.castShadow = !isSoftwareGl;
    group.add(pillar);
  }

  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.22, 12, 28, Math.PI), cyanNeonMat);
  arch.position.set(0, 3.6, 3.5);
  group.add(arch);

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.25, 0.22),
    new THREE.MeshStandardMaterial({
      map: createSignLabelTexture('MY POD', 'PRESS E TO DECORATE', '#0f172a', '#38bdf8', maxAnisotropy),
      roughness: 0.35,
    }),
  );
  signBoard.position.set(0, 4.9, 3.6);
  group.add(signBoard);

  // Star antenna on top
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 10), cyanNeonMat);
  mast.position.y = 8.9;
  group.add(mast);
  const starTop = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 }),
  );
  starTop.position.y = 9.8;
  group.add(starTop);

  // Two side pillar colliders (doorway open so player walks inside smoothly!)
  const colliders: ColliderCylinder[] = [
    { x: x - 4.3, z: z + 3.5, radius: 0.55, height: 4 },
    { x: x + 4.3, z: z + 3.5, radius: 0.55, height: 4 },
    { x: x - 5.4, z: z - 0.8, radius: 0.75, height: 4 },
    { x: x + 5.4, z: z - 0.8, radius: 0.75, height: 4 },
    { x: x, z: z - 5.6, radius: 1.2, height: 4 },
  ];

  return { group, colliders };
}

export function buildPizzaParlor(
  x: number,
  z: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): { group: THREE.Group; pizzaSpinner: THREE.Group; collider: ColliderBox } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = Math.PI * 0.25;

  const wallMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.65 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
  const counterMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.6 });

  const body = new THREE.Mesh(makeRoundedBoxGeometry(6.2, 3.8, 5.2, 0.15), wallMat);
  body.position.y = 1.9;
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = true;
  group.add(body);

  // Striped Awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.28, 1.9),
    new THREE.MeshStandardMaterial({
      map: createStripeAwningTexture('#ef4444', '#ffffff', maxAnisotropy),
      roughness: 0.55,
    }),
  );
  awning.position.set(0, 2.7, 3.2);
  awning.rotation.x = 0.26;
  awning.castShadow = !isSoftwareGl;
  group.add(awning);

  // Service counter
  const counter = new THREE.Mesh(makeRoundedBoxGeometry(4.4, 1.1, 0.9, 0.08), counterMat);
  counter.position.set(0, 0.55, 2.95);
  group.add(counter);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.2, 12), redMat);
  chimney.position.set(-1.9, 4.7, -1.2);
  group.add(chimney);

  // Giant rotating rooftop Pizza Sign
  const pizzaSpinner = new THREE.Group();
  pizzaSpinner.position.set(0, 5.3, 0.3);
  const crust = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.18, 12, 24),
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.7 }),
  );
  const cheese = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 }),
  );
  cheese.rotation.x = Math.PI / 2;
  pizzaSpinner.add(crust, cheese);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.18, 12),
      redMat,
    );
    pep.rotation.x = Math.PI / 2;
    pep.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.02);
    pizzaSpinner.add(pep);
  }
  group.add(pizzaSpinner);

  // Signboard
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 0.18),
    new THREE.MeshStandardMaterial({
      map: createSignLabelTexture('PIZZA DASH', 'PRESS E FOR JOB', '#991b1b', '#fde047', maxAnisotropy),
      roughness: 0.35,
    }),
  );
  sign.position.set(0, 3.65, 2.65);
  group.add(sign);

  return {
    group,
    pizzaSpinner,
    collider: { x, z, halfW: 3.4, halfD: 3.4, height: 4 },
  };
}

export function buildStyleBoutique(
  x: number,
  z: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): { group: THREE.Group; crownSpinner: THREE.Group; collider: ColliderBox } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = -Math.PI * 0.25;

  const baseMat = new THREE.MeshStandardMaterial({ color: '#fdf4ff', roughness: 0.4 });
  const magentaMat = new THREE.MeshStandardMaterial({ color: '#db2777', roughness: 0.35, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.88 });

  const body = new THREE.Mesh(makeRoundedBoxGeometry(6.0, 4.0, 5.0, 0.18), baseMat);
  body.position.y = 2.0;
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = true;
  group.add(body);

  const roofTrim = new THREE.Mesh(makeRoundedBoxGeometry(6.4, 0.45, 5.4, 0.12), magentaMat);
  roofTrim.position.y = 4.1;
  group.add(roofTrim);

  const windowPane = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.0, 0.16),
    new THREE.MeshStandardMaterial({
      color: '#a5f3fc',
      emissive: '#0891b2',
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.3,
    }),
  );
  windowPane.position.set(0, 1.5, 2.52);
  group.add(windowPane);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.1, 0.18),
    new THREE.MeshStandardMaterial({
      map: createSignLabelTexture('STYLE LAB', 'PRESS E TO CUSTOMIZE', '#701a75', '#f472b6', maxAnisotropy),
      roughness: 0.3,
    }),
  );
  sign.position.set(0, 3.35, 2.6);
  group.add(sign);

  const crownSpinner = new THREE.Group();
  crownSpinner.position.set(0, 5.1, 0);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.55, 16), goldMat);
  crownSpinner.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), goldMat);
    spike.position.set(Math.cos(a) * 0.9, 0.55, Math.sin(a) * 0.9);
    crownSpinner.add(spike);
  }
  group.add(crownSpinner);

  return {
    group,
    crownSpinner,
    collider: { x, z, halfW: 3.4, halfD: 3.4, height: 4.5 },
  };
}

export function buildPetSanctuary(
  x: number,
  z: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): { group: THREE.Group; collider: ColliderBox } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = Math.PI * 0.5;

  const tealMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.45 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.65 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.9, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    creamMat,
  );
  dome.position.y = 0.2;
  dome.castShadow = !isSoftwareGl;
  dome.receiveShadow = true;
  group.add(dome);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.4, 24), tealMat);
  base.position.y = 0.2;
  group.add(base);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 10, 20, Math.PI), coralMat);
  arch.position.set(0, 1.3, 2.75);
  group.add(arch);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 1.05, 0.18),
    new THREE.MeshStandardMaterial({
      map: createSignLabelTexture('PET POD', 'PRESS E FOR PETS', '#115e59', '#fde047', maxAnisotropy),
      roughness: 0.35,
    }),
  );
  sign.position.set(0, 3.5, 2.2);
  group.add(sign);

  // Decorative Giant Paw / Toy Ball outside
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 14),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 }),
  );
  ball.position.set(3.4, 0.55, 1.8);
  ball.castShadow = !isSoftwareGl;
  group.add(ball);

  return {
    group,
    collider: { x, z, halfW: 3.2, halfD: 3.2, height: 3.5 },
  };
}

export function buildPlazaFountain(isSoftwareGl: boolean): {
  group: THREE.Group;
  jets: THREE.Mesh[];
  collider: ColliderCylinder;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#22d3ee',
    emissive: '#0891b2',
    emissiveIntensity: 0.25,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });

  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 0.65, 28), stoneMat);
  basinOuter.position.y = 0.32;
  basinOuter.castShadow = !isSoftwareGl;
  basinOuter.receiveShadow = true;
  group.add(basinOuter);

  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.24, 12, 32), rimMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.66;
  group.add(basinRim);

  const waterSurface = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.05, 0.12, 28), waterMat);
  waterSurface.position.y = 0.56;
  group.add(waterSurface);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 2.2, 16), stoneMat);
  pedestal.position.y = 1.4;
  pedestal.castShadow = !isSoftwareGl;
  group.add(pedestal);

  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 0.75, 0.45, 20), stoneMat);
  topBowl.position.y = 2.55;
  group.add(topBowl);

  const jewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.7,
    }),
  );
  jewel.position.y = 3.5;
  group.add(jewel);

  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 1.4, 8),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.72 }),
    );
    jet.position.set(Math.cos(a) * 2.1, 1.2, Math.sin(a) * 2.1);
    group.add(jet);
    jets.push(jet);
  }

  return {
    group,
    jets,
    collider: { x: 0, z: 0, radius: 4.5, height: 3 },
  };
}

export function buildTree(
  x: number,
  z: number,
  variant: 'palm' | 'lollipop',
  scale: number,
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 });

  if (variant === 'palm') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.25, 1.8, 0.1),
      new THREE.Vector3(0.45, 3.6, -0.1),
      new THREE.Vector3(0.3, 5.0, 0),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.24, 8, false), trunkMat);
    trunk.castShadow = !isSoftwareGl;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.65 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.3, 6), leafMat);
      frond.position.set(0.3 + Math.cos(a) * 0.95, 4.9, Math.sin(a) * 0.95);
      frond.rotation.z = -Math.cos(a) * 1.15;
      frond.rotation.x = Math.sin(a) * 1.15;
      frond.castShadow = !isSoftwareGl;
      group.add(frond);
    }
    const cocoMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), cocoMat);
      coco.position.set(0.3 + Math.cos(a) * 0.25, 4.7, Math.sin(a) * 0.25);
      group.add(coco);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 10), trunkMat);
    trunk.position.y = 1.4;
    trunk.castShadow = !isSoftwareGl;
    group.add(trunk);

    const puffColors = ['#4ade80', '#22c55e', '#86efac'];
    const offsets = [
      [0, 3.5, 0, 1.35],
      [-0.7, 3.0, 0.4, 0.95],
      [0.75, 3.1, -0.35, 0.95],
    ];
    offsets.forEach(([ox, oy, oz, r], idx) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        new THREE.MeshStandardMaterial({ color: puffColors[idx % puffColors.length], roughness: 0.72 }),
      );
      puff.position.set(ox, oy, oz);
      puff.castShadow = !isSoftwareGl;
      group.add(puff);
    });
  }

  return group;
}

export function buildStreetLamp(x: number, z: number, rotY = 0): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.4, 10), poleMat);
  base.position.y = 0.2;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 10), poleMat);
  pole.position.y = 2.0;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.1), poleMat);
  arm.position.set(0.35, 3.75, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), glowMat);
  bulb.position.set(0.72, 3.58, 0);

  group.add(base, pole, arm, bulb);
  return group;
}

export function buildBench(x: number, z: number, rotY: number, maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodPlankTexture(maxAnisotropy), roughness: 0.7 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.85 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.7), woodMat);
  seat.position.y = 0.52;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.12), woodMat);
  back.position.set(0, 0.9, -0.3);
  back.rotation.x = -0.15;
  group.add(seat, back);

  for (const sx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.68), ironMat);
    leg.position.set(sx, 0.26, 0);
    group.add(leg);
  }
  return group;
}

export function buildCrazyRunCourse(
  originX: number,
  originZ: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ObbyCourseHandles {
  const group = new THREE.Group();
  const platforms: ObbyCourseHandles['platforms'] = [];
  const sweepers: ObbyCourseHandles['sweepers'] = [];

  // Start Gate
  const gateMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.35, metalness: 0.2 });
  const neonGoldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.75,
  });

  const startGate = new THREE.Group();
  startGate.position.set(originX, 0, originZ);
  for (const sx of [-2.2, 2.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.2, 12), gateMat);
    post.position.set(sx, 2.1, 0);
    startGate.add(post);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.2, 0.24),
    new THREE.MeshStandardMaterial({
      map: createSignLabelTexture('CRAZY RUN', 'CLIMB TO THE TROPHY!', '#4c1d95', '#facc15', maxAnisotropy),
      roughness: 0.3,
    }),
  );
  banner.position.set(0, 4.3, 0);
  startGate.add(banner);
  group.add(startGate);

  // Course platform steps leading east (+X) and up (+Y)
  const layout: Array<{
    dx: number;
    y: number;
    dz: number;
    rx: number;
    rz: number;
    color: string;
    bounce?: boolean;
    sweeper?: boolean;
    checkpoint?: number;
    finish?: boolean;
  }> = [
    { dx: 4.5, y: 0.9, dz: 0, rx: 2.1, rz: 2.1, color: '#38bdf8', checkpoint: 1 },
    { dx: 9.2, y: 1.8, dz: 2.2, rx: 1.9, rz: 1.9, color: '#f472b6' },
    { dx: 13.8, y: 2.7, dz: -1.6, rx: 2.2, rz: 2.2, color: '#a855f7', sweeper: true },
    { dx: 18.8, y: 3.4, dz: 0.5, rx: 1.8, rz: 1.8, color: '#facc15', bounce: true, checkpoint: 2 },
    { dx: 24.4, y: 6.2, dz: 0.5, rx: 2.3, rz: 2.3, color: '#22c55e' },
    { dx: 29.5, y: 7.1, dz: -2.4, rx: 1.9, rz: 1.9, color: '#fb7185' },
    { dx: 34.5, y: 8.1, dz: 0.4, rx: 2.5, rz: 2.5, color: '#06b6d4', sweeper: true, checkpoint: 3 },
    { dx: 39.8, y: 9.1, dz: 2.2, rx: 1.9, rz: 1.9, color: '#f97316' },
    { dx: 45.2, y: 10.2, dz: 0, rx: 3.2, rz: 3.2, color: '#fbbf24', finish: true },
  ];

  layout.forEach((step) => {
    const px = originX + step.dx;
    const pz = originZ + step.dz;
    const h = 0.65;
    const platMat = new THREE.MeshStandardMaterial({
      color: step.color,
      roughness: 0.35,
      metalness: 0.15,
    });

    const platGroup = new THREE.Group();
    platGroup.position.set(px, step.y - h / 2, pz);

    const pad = new THREE.Mesh(makeRoundedBoxGeometry(step.rx * 2, h, step.rz * 2, 0.14), platMat);
    pad.castShadow = !isSoftwareGl;
    pad.receiveShadow = true;
    platGroup.add(pad);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(step.rx * 2 + 0.12, 0.14, step.rz * 2 + 0.12),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }),
    );
    trim.position.y = h / 2 - 0.09;
    platGroup.add(trim);

    if (step.bounce) {
      const springPad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.3, 0.25, 20),
        new THREE.MeshStandardMaterial({
          color: '#ef4444',
          emissive: '#f97316',
          emissiveIntensity: 0.4,
          roughness: 0.25,
        }),
      );
      springPad.position.y = h / 2 + 0.12;
      platGroup.add(springPad);
    }

    if (step.sweeper) {
      const pivot = new THREE.Group();
      pivot.position.set(px, step.y + 0.65, pz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.9, 12), gateMat);
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, step.rx * 2.1, 10),
        new THREE.MeshStandardMaterial({
          color: '#ef4444',
          emissive: '#dc2626',
          emissiveIntensity: 0.35,
          roughness: 0.25,
        }),
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 0.1;
      pivot.add(hub, bar);
      group.add(pivot);
      sweepers.push({
        pivot,
        length: step.rx * 1.05,
        y: step.y + 0.65,
        speed: step.dx > 20 ? -2.2 : 1.8,
        phase: step.dx * 0.3,
      });
    }

    if (step.finish) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 12, 24, Math.PI), neonGoldMat);
      arch.position.set(0, h / 2 + 1.8, 0);
      arch.rotation.y = Math.PI / 2;
      platGroup.add(arch);

      const trophyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.4, 14), gateMat);
      trophyBase.position.set(0, h / 2 + 0.2, 0);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.22, 0.85, 16), neonGoldMat);
      cup.position.set(0, h / 2 + 0.85, 0);
      platGroup.add(trophyBase, cup);
    }

    group.add(platGroup);
    platforms.push({
      x: px,
      y: step.y,
      z: pz,
      radiusX: step.rx,
      radiusZ: step.rz,
      topY: step.y,
      isBounce: step.bounce,
      isFinish: step.finish,
      checkpointIndex: step.checkpoint,
    });
  });

  return {
    group,
    platforms,
    sweepers,
    startPos: new THREE.Vector3(originX, 0, originZ),
    finishPos: new THREE.Vector3(originX + 45.2, 10.2, originZ),
  };
}

export function buildFurnitureMesh(
  kind: FurnitureKind,
  colorHex: string,
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.6 });

  if (kind === 'rug') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.15, 0.06, 28), mainMat);
    disc.position.y = 0.38;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.07, 20), whiteMat);
    inner.position.y = 0.385;
    group.add(disc, inner);
  } else if (kind === 'bed') {
    const frame = new THREE.Mesh(makeRoundedBoxGeometry(1.7, 0.34, 2.2, 0.08), whiteMat);
    frame.position.y = 0.52;
    frame.castShadow = !isSoftwareGl;
    const blanket = new THREE.Mesh(makeRoundedBoxGeometry(1.62, 0.24, 1.5, 0.08), mainMat);
    blanket.position.set(0, 0.72, 0.26);
    const pillow = new THREE.Mesh(makeRoundedBoxGeometry(1.1, 0.2, 0.45, 0.08), whiteMat);
    pillow.position.set(0, 0.76, -0.72);
    const headboard = new THREE.Mesh(makeRoundedBoxGeometry(1.7, 0.9, 0.18, 0.06), mainMat);
    headboard.position.set(0, 0.85, -1.04);
    group.add(frame, blanket, pillow, headboard);
  } else if (kind === 'beanbag') {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 14), mainMat);
    bag.scale.set(1.15, 0.78, 1.15);
    bag.position.y = 0.74;
    bag.castShadow = !isSoftwareGl;
    const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), whiteMat);
    topBtn.position.y = 1.22;
    group.add(bag, topBtn);
  } else if (kind === 'lamp') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.26, 1.45, 12), darkMat);
    stand.position.y = 1.08;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 14),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        roughness: 0.15,
      }),
    );
    orb.position.y = 1.95;
    group.add(stand, orb);
  } else if (kind === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.58, 14), whiteMat);
    pot.position.y = 0.65;
    group.add(pot);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mainMat);
      leaf.scale.set(1.2, 0.45, 0.8);
      leaf.position.set(Math.cos(a) * 0.28, 1.12 + (i % 2) * 0.18, Math.sin(a) * 0.28);
      leaf.rotation.y = -a;
      group.add(leaf);
    }
  } else if (kind === 'arcade') {
    const cabinet = new THREE.Mesh(makeRoundedBoxGeometry(0.95, 1.85, 0.85, 0.06), mainMat);
    cabinet.position.y = 1.28;
    cabinet.castShadow = !isSoftwareGl;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.58, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.65,
        roughness: 0.1,
      }),
    );
    screen.position.set(0, 1.55, 0.42);
    const stick = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), darkMat);
    stick.position.set(-0.18, 1.18, 0.52);
    group.add(cabinet, screen, stick);
  }

  return group;
}
