import * as THREE from 'three';
import { PalaceTextureBundle } from './proceduralTextures';
import { WALL_HEIGHT } from './palaceMap';

export interface SharedPalaceMaterials {
  marbleLight: THREE.MeshStandardMaterial;
  marbleWarm: THREE.MeshStandardMaterial;
  goldBrushed: THREE.MeshStandardMaterial;
  goldEmissive: THREE.MeshStandardMaterial;
  crimsonVelvet: THREE.MeshStandardMaterial;
  royalPurple: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  pastryCrust: THREE.MeshStandardMaterial;
  poppyFilling: THREE.MeshStandardMaterial;
  rubyGem: THREE.MeshStandardMaterial;
  sapphireGem: THREE.MeshStandardMaterial;
  torchBronze: THREE.MeshStandardMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  flameInner: THREE.MeshBasicMaterial;
  parchment: THREE.MeshStandardMaterial;
  gateDoor: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  haloRing: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createSharedPalaceMaterials(
  textures: PalaceTextureBundle
): SharedPalaceMaterials {
  const marbleLight = new THREE.MeshStandardMaterial({
    color: 0xf4ead8,
    roughness: 0.42,
    metalness: 0.05,
  });

  const marbleWarm = new THREE.MeshStandardMaterial({
    color: 0xe4d1b0,
    roughness: 0.58,
    metalness: 0.05,
  });

  const goldBrushed = new THREE.MeshStandardMaterial({
    color: 0xe6b843,
    roughness: 0.24,
    metalness: 0.88,
  });

  const goldEmissive = new THREE.MeshStandardMaterial({
    color: 0xffd75e,
    emissive: 0xffa61a,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.72,
  });

  const crimsonVelvet = new THREE.MeshStandardMaterial({
    color: 0x99162d,
    roughness: 0.86,
    metalness: 0.04,
  });

  const royalPurple = new THREE.MeshStandardMaterial({
    color: 0x56217a,
    roughness: 0.82,
    metalness: 0.06,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x5c361a,
    roughness: 0.72,
    metalness: 0.05,
  });

  const pastryCrust = new THREE.MeshStandardMaterial({
    color: 0xd99b43,
    roughness: 0.78,
    metalness: 0.02,
  });

  const poppyFilling = new THREE.MeshStandardMaterial({
    color: 0x2a1814,
    roughness: 0.35,
    metalness: 0.08,
  });

  const rubyGem = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.2,
  });

  const sapphireGem = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.2,
  });

  const torchBronze = new THREE.MeshStandardMaterial({
    color: 0x6b4c2a,
    roughness: 0.48,
    metalness: 0.75,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    color: 0xff8c1a,
    transparent: true,
    opacity: 0.9,
  });

  const flameInner = new THREE.MeshBasicMaterial({
    color: 0xfff099,
  });

  const parchment = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.parchmentMap,
    emissive: 0x593d12,
    emissiveIntensity: 0.25,
    roughness: 0.65,
    metalness: 0.05,
  });

  const gateDoor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.gateMap,
    roughness: 0.28,
    metalness: 0.82,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  const haloRing = new THREE.MeshBasicMaterial({
    color: 0xffdd66,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  return {
    marbleLight,
    marbleWarm,
    goldBrushed,
    goldEmissive,
    crimsonVelvet,
    royalPurple,
    woodDark,
    pastryCrust,
    poppyFilling,
    rubyGem,
    sapphireGem,
    torchBronze,
    flameOuter,
    flameInner,
    parchment,
    gateDoor,
    contactShadow,
    haloRing,
    dispose: () => {
      marbleLight.dispose();
      marbleWarm.dispose();
      goldBrushed.dispose();
      goldEmissive.dispose();
      crimsonVelvet.dispose();
      royalPurple.dispose();
      woodDark.dispose();
      pastryCrust.dispose();
      poppyFilling.dispose();
      rubyGem.dispose();
      sapphireGem.dispose();
      torchBronze.dispose();
      flameOuter.dispose();
      flameInner.dispose();
      parchment.dispose();
      gateDoor.dispose();
      contactShadow.dispose();
      haloRing.dispose();
    },
  };
}

function addContactShadow(
  parent: THREE.Group,
  mats: SharedPalaceMaterials,
  radius: number
): void {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mats.contactShadow);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.018;
  parent.add(disc);
}

/**
 * Composite 6-part Gilded Persian Column reaching the palace ceiling.
 */
export function createGildedColumn(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.9);

  // 1. Marble plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 0.95), mats.marbleWarm);
  plinth.position.y = 0.16;
  group.add(plinth);

  // 2. Gold torus molding base
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 10, 20), mats.goldBrushed);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.36;
  group.add(baseRing);

  // 3. Fluted marble shaft
  const shaftH = WALL_HEIGHT - 1.0;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, shaftH, 16),
    mats.marbleLight
  );
  shaft.position.y = 0.36 + shaftH / 2;
  group.add(shaft);

  // 4. Mid-shaft golden collar band
  const midRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.14, 16),
    mats.goldBrushed
  );
  midRing.position.y = WALL_HEIGHT * 0.5;
  group.add(midRing);

  // 5. Gilded Persian flared lotus capital
  const capital = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.33, 0.44, 16),
    mats.goldBrushed
  );
  capital.position.y = WALL_HEIGHT - 0.42;
  group.add(capital);

  // 6. Top abacus block flush with ceiling
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 1.08), mats.marbleWarm);
  abacus.position.y = WALL_HEIGHT - 0.11;
  group.add(abacus);

  return group;
}

export interface GoldenGateRig {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  lockGroup: THREE.Group;
  openProgress: number; // 0 = closed, 1 = fully slid open
  isUnlocked: boolean;
  wingTravel: number;
}

/**
 * Composite 10-part Locked Golden Palace Gate with sliding double doors and glowing padlock emblem.
 */
export function createGoldenGate(
  width: number,
  mats: SharedPalaceMaterials
): GoldenGateRig {
  const group = new THREE.Group();
  const doorH = WALL_HEIGHT - 0.9;
  const wingW = width * 0.5;

  // Top ornate lintel beam framing the golden portal
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 0.92, 0.78),
    mats.goldBrushed
  );
  lintel.position.set(0, WALL_HEIGHT - 0.46, 0);
  group.add(lintel);

  // Crimson royal inset banner across lintel
  const lintelBanner = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.4, 0.38, 0.84),
    mats.crimsonVelvet
  );
  lintelBanner.position.set(0, WALL_HEIGHT - 0.46, 0);
  group.add(lintelBanner);

  // Center golden keystone crown medallion
  const keystone = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    mats.goldEmissive
  );
  keystone.position.set(0, WALL_HEIGHT - 0.46, 0.44);
  group.add(keystone);

  // Side gilded jamb columns
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, doorH, 0.76),
      mats.goldBrushed
    );
    jamb.position.set(side * (width * 0.5 + 0.14), doorH * 0.5, 0);
    group.add(jamb);
  }

  // Sliding Left & Right Door Wings
  const buildWing = (side: -1 | 1): THREE.Group => {
    const wing = new THREE.Group();
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(wingW - 0.04, doorH, 0.28),
      mats.gateDoor
    );
    panel.position.set(side * (wingW * 0.5), doorH * 0.5, 0);
    wing.add(panel);

    // Gilded decorative vertical bars & pull ring
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.045, 8, 16),
      mats.goldEmissive
    );
    handle.position.set(side * 0.42, 1.85, 0.19);
    wing.add(handle);

    const backHandle = handle.clone();
    backHandle.position.z = -0.19;
    wing.add(backHandle);

    return wing;
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);
  group.add(leftWing);
  group.add(rightWing);

  // Glowing Golden Padlock mounted on a high-contrast royal crimson seal plate
  const lockGroup = new THREE.Group();
  lockGroup.position.set(0, 2.35, 0);

  const lockBackplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.36, 20),
    mats.crimsonVelvet
  );
  lockBackplate.rotation.x = Math.PI / 2;
  lockGroup.add(lockBackplate);

  const lockBackRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.06, 10, 24),
    mats.goldBrushed
  );
  lockBackRim.position.z = 0.19;
  lockGroup.add(lockBackRim);

  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.62, 0.48),
    mats.goldEmissive
  );
  lockBody.position.y = -0.06;
  lockGroup.add(lockBody);

  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.075, 10, 18, Math.PI),
    mats.torchBronze
  );
  shackle.position.y = 0.25;
  lockGroup.add(shackle);

  const keyhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.54, 12),
    mats.poppyFilling
  );
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.y = -0.08;
  lockGroup.add(keyhole);

  group.add(lockGroup);

  return {
    group,
    leftWing,
    rightWing,
    lockGroup,
    openProgress: 0,
    isUnlocked: false,
    wingTravel: wingW * 0.88,
  };
}

export interface FloatingScrollRig {
  id: number;
  group: THREE.Group;
  spinner: THREE.Group;
  halo: THREE.Mesh;
  hitProxy: THREE.Mesh;
  collected: boolean;
}

/**
 * Composite 9-part Floating Golden Megillah Scroll with rollers, crimson ribbon, and glowing halo.
 */
export function createFloatingScroll(
  id: number,
  mats: SharedPalaceMaterials
): FloatingScrollRig {
  const group = new THREE.Group();

  // Ground golden glow disc + contact shadow
  const groundGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 1.05, 24),
    mats.haloRing
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.025;
  group.add(groundGlow);

  // Low marble ritual pedestal underneath the floating scroll
  const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 0.24, 16),
    mats.marbleWarm
  );
  pedBase.position.y = 0.12;
  group.add(pedBase);

  const pedRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.05, 8, 20),
    mats.goldBrushed
  );
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.y = 0.24;
  group.add(pedRim);

  // Rotating & floating Megillah assembly
  const spinner = new THREE.Group();
  spinner.position.y = 1.55;

  // Parchment scroll body (unrolled slightly in center)
  const scrollBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.92, 16),
    mats.parchment
  );
  scrollBody.rotation.z = Math.PI * 0.12;
  spinner.add(scrollBody);

  // Twin golden scroll rollers (Atzei Chaim) with finial knobs
  for (const offset of [-0.19, 0.19]) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.26, 12),
      mats.goldBrushed
    );
    rod.position.set(offset, 0, 0.09);
    rod.rotation.z = Math.PI * 0.12;
    spinner.add(rod);

    for (const tipY of [-0.66, 0.66]) {
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 10),
        mats.goldEmissive
      );
      finial.position.set(offset - Math.sin(Math.PI * 0.12) * tipY, Math.cos(Math.PI * 0.12) * tipY, 0.09);
      spinner.add(finial);
    }
  }

  // Royal crimson ribbon tied around center
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.13, 16),
    mats.crimsonVelvet
  );
  ribbon.rotation.z = Math.PI * 0.12;
  spinner.add(ribbon);

  // Glowing golden halo ring orbiting the scroll
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.04, 10, 28),
    mats.goldEmissive
  );
  halo.rotation.x = Math.PI * 0.2;
  spinner.add(halo);

  group.add(spinner);

  // Invisible hit proxy sphere for easy kid-friendly mouse/touch clicking
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.55;
  hitProxy.userData.scrollId = id;
  group.add(hitProxy);

  return {
    id,
    group,
    spinner,
    halo,
    hitProxy,
    collected: false,
  };
}

/**
 * Composite 12-part Purim Royal Crown on Velvet Cushion & Marble Pedestal.
 */
export function createPurimCrownDisplay(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.78);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.95, 12), mats.marbleWarm);
  ped.position.y = 0.475;
  group.add(ped);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.95), mats.goldBrushed);
  topCap.position.y = 0.98;
  group.add(topCap);

  // Crimson velvet pillow
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.74), mats.crimsonVelvet);
  cushion.position.y = 1.11;
  group.add(cushion);

  // Crown base band
  const crownBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.27, 0.24, 16, 1, true),
    mats.goldBrushed
  );
  crownBand.material = mats.goldBrushed;
  crownBand.position.y = 1.32;
  group.add(crownBand);

  const crownVelvetCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.royalPurple
  );
  crownVelvetCap.position.y = 1.24;
  group.add(crownVelvetCap);

  // 6 gilded crown points with alternating ruby & sapphire gems
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), mats.goldBrushed);
    spike.position.set(Math.cos(angle) * 0.28, 1.52, Math.sin(angle) * 0.28);
    group.add(spike);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      i % 2 === 0 ? mats.rubyGem : mats.sapphireGem
    );
    gem.position.set(Math.cos(angle) * 0.31, 1.32, Math.sin(angle) * 0.31);
    group.add(gem);
  }

  return group;
}

/**
 * Composite 5-part Royal Golden Goblet (LatheGeometry) on a banquet stand.
 */
export function createPurimGobletDisplay(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.72);

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.9, 12), mats.marbleLight);
  stand.position.y = 0.45;
  group.add(stand);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 16), mats.goldBrushed);
  trim.position.y = 0.92;
  group.add(trim);

  // Turned royal chalice profile via LatheGeometry
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.08, 0.32),
    new THREE.Vector2(0.05, 0.44),
    new THREE.Vector2(0.27, 0.56),
    new THREE.Vector2(0.32, 0.88),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.22, 0.62),
    new THREE.Vector2(0.01, 0.54),
  ];
  const gobletGeo = new THREE.LatheGeometry(pts, 20);
  const goblet = new THREE.Mesh(gobletGeo, mats.goldBrushed);
  goblet.position.y = 0.96;
  group.add(goblet);

  // Deep crimson Purim wine surface inside the chalice
  const wine = new THREE.Mesh(new THREE.CircleGeometry(0.27, 16), mats.crimsonVelvet);
  wine.rotation.x = -Math.PI / 2;
  wine.position.y = 1.78;
  group.add(wine);

  return group;
}

/**
 * Composite 7-part Giant Festive 3D Oznei Haman (Hamantaschen) Pastry on a Golden Platter!
 */
export function createHamantaschenDisplay(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.85);

  // Pedestal table
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.82, 14), mats.marbleWarm);
  base.position.y = 0.41;
  group.add(base);

  // Golden serving platter
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.64, 0.09, 20), mats.goldBrushed);
  platter.position.y = 0.86;
  group.add(platter);

  // Giant Triangular Oznei Haman Pastry!
  const pastryGroup = new THREE.Group();
  pastryGroup.position.y = 0.94;

  // Triangular baked base
  const triShape = new THREE.Shape();
  const r = 0.56;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) triShape.moveTo(x, y);
    else triShape.lineTo(x, y);
  }
  triShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(triShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  baseGeo.rotateX(Math.PI / 2);
  const pastryBase = new THREE.Mesh(baseGeo, mats.pastryCrust);
  pastryBase.position.y = 0.16;
  pastryGroup.add(pastryBase);

  // Three folded golden-brown pastry side walls
  for (let i = 0; i < 3; i++) {
    const a1 = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((i + 1) / 3) * Math.PI * 2 - Math.PI / 2;
    const mx = (Math.cos(a1) + Math.cos(a2)) * r * 0.44;
    const mz = (Math.sin(a1) + Math.sin(a2)) * r * 0.44;
    const fold = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.58, 6, 10),
      mats.pastryCrust
    );
    fold.position.set(mx, 0.25, mz);
    fold.rotation.z = Math.PI / 2;
    fold.rotation.y = -Math.atan2(Math.sin(a2) - Math.sin(a1), Math.cos(a2) - Math.cos(a1));
    pastryGroup.add(fold);
  }

  // Glossy dark poppy-seed / chocolate center filling dome
  const filling = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 10),
    mats.poppyFilling
  );
  filling.scale.set(1, 0.55, 1);
  filling.position.y = 0.23;
  pastryGroup.add(filling);

  group.add(pastryGroup);
  return group;
}

export interface TorchRig {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  worldPos: THREE.Vector3;
  phase: number;
}

/**
 * Composite 6-part Wall-Mounted Flickering Palace Torch.
 */
export function createWallTorch(
  worldX: number,
  worldZ: number,
  facing: 'N' | 'S' | 'E' | 'W',
  mats: SharedPalaceMaterials,
  phase: number
): TorchRig {
  const group = new THREE.Group();
  group.position.set(worldX, 2.75, worldZ);

  if (facing === 'E') group.rotation.y = Math.PI / 2;
  if (facing === 'W') group.rotation.y = -Math.PI / 2;
  if (facing === 'S') group.rotation.y = 0;
  if (facing === 'N') group.rotation.y = Math.PI;

  // Wall mounting plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.08), mats.torchBronze);
  group.add(plate);

  // Angled arm & wooden handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.58, 8), mats.woodDark);
  handle.position.set(0, 0.1, 0.22);
  handle.rotation.x = 0.36;
  group.add(handle);

  // Bronze sconce cup
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.07, 0.16, 10), mats.goldBrushed);
  cup.position.set(0, 0.34, 0.32);
  group.add(cup);

  // Flickering outer & inner flames
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), mats.flameOuter);
  flameOuter.position.set(0, 0.58, 0.32);
  group.add(flameOuter);

  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 8), mats.flameInner);
  flameInner.position.set(0, 0.53, 0.32);
  group.add(flameInner);

  const flameWorld = new THREE.Vector3(worldX, 3.35, worldZ);
  if (facing === 'E') flameWorld.x += 0.36;
  if (facing === 'W') flameWorld.x -= 0.36;
  if (facing === 'S') flameWorld.z += 0.36;
  if (facing === 'N') flameWorld.z -= 0.36;

  return { group, flameOuter, flameInner, worldPos: flameWorld, phase };
}

export interface ThroneRig {
  group: THREE.Group;
  crownEmblem: THREE.Group;
}

/**
 * Composite 12+ part King Achashverosh's Grand Crimson & Gold Throne on a stepped royal dais.
 */
export function createRoyalThrone(mats: SharedPalaceMaterials): ThroneRig {
  const group = new THREE.Group();
  addContactShadow(group, mats, 3.2);

  // Step 1 wide marble & gold dais
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 4.4), mats.marbleLight);
  step1.position.y = 0.13;
  group.add(step1);

  const step1Carpet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 4.44), mats.crimsonVelvet);
  step1Carpet.position.y = 0.27;
  group.add(step1Carpet);

  // Step 2 upper dais
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 3.2), mats.marbleWarm);
  step2.position.set(0, 0.39, -0.35);
  group.add(step2);

  const step2Trim = new THREE.Mesh(new THREE.BoxGeometry(4.28, 0.06, 3.28), mats.goldBrushed);
  step2Trim.position.set(0, 0.52, -0.35);
  group.add(step2Trim);

  // Throne Seat Frame
  const throneY = 0.55;
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 1.55), mats.goldBrushed);
  seatBase.position.set(0, throneY + 0.325, -0.5);
  group.add(seatBase);

  // Plush crimson velvet cushion
  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 1.38), mats.crimsonVelvet);
  seatCushion.position.set(0, throneY + 0.72, -0.45);
  group.add(seatCushion);

  // Towering gilded backrest + crimson velvet panel
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.85, 0.32), mats.goldBrushed);
  backrest.position.set(0, throneY + 1.95, -1.16);
  group.add(backrest);

  const backVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.35, 0.36), mats.crimsonVelvet);
  backVelvet.position.set(0, throneY + 1.92, -1.14);
  group.add(backVelvet);

  // Sunburst golden arch crest above throne
  const crestArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.14, 10, 24, Math.PI),
    mats.goldEmissive
  );
  crestArch.position.set(0, throneY + 3.25, -1.14);
  group.add(crestArch);

  // Twin golden armrests with lion-orb finials
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 1.55), mats.goldBrushed);
    arm.position.set(side * 1.0, throneY + 0.92, -0.45);
    group.add(arm);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), mats.goldEmissive);
    finial.position.set(side * 1.0, throneY + 1.38, 0.25);
    group.add(finial);

    // Tall canopy side pillars flanking the throne
    const canopyPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 4.3, 12),
      mats.goldBrushed
    );
    canopyPost.position.set(side * 1.9, throneY + 2.15, -1.2);
    group.add(canopyPost);
  }

  // Royal Crimson & Gold Canopy Beam
  const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.44, 1.9), mats.crimsonVelvet);
  canopyTop.position.set(0, throneY + 4.35, -0.75);
  group.add(canopyTop);

  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.98), mats.goldBrushed);
  canopyTrim.position.set(0, throneY + 4.14, -0.75);
  group.add(canopyTrim);

  // Floating rotating golden victory crown above King Achashverosh & the throne
  const crownEmblem = new THREE.Group();
  crownEmblem.position.set(0, throneY + 3.05, -0.35);

  const emblemRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.055, 10, 22),
    mats.goldEmissive
  );
  emblemRing.rotation.x = Math.PI / 2;
  crownEmblem.add(emblemRing);

  const emblemGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.rubyGem);
  emblemGem.position.y = 0.16;
  crownEmblem.add(emblemGem);

  group.add(crownEmblem);

  return { group, crownEmblem };
}

export interface HiddenOrnamentRig {
  id: number;
  group: THREE.Group;
  spinner: THREE.Group;
  ring: THREE.Mesh;
  collected: boolean;
}

/**
 * Composite 7-part Hidden Purim Treasure Ornament tucked in maze corners.
 * Uses distinctive sapphire-turquoise & gold shimmer so players recognize it as a bonus secret!
 */
export function createHiddenOrnament(
  id: number,
  mats: SharedPalaceMaterials
): HiddenOrnamentRig {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.62);

  // Subtle marble floor ring
  const floorRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.04, 8, 20),
    mats.goldBrushed
  );
  floorRim.rotation.x = Math.PI / 2;
  floorRim.position.y = 0.05;
  group.add(floorRim);

  const spinner = new THREE.Group();
  spinner.position.y = 1.25;

  // Jeweled Purim mask / festive medallion core (dual interlocking gilded rings + sapphire gem)
  const coreGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    mats.sapphireGem
  );
  spinner.add(coreGem);

  const goldFrameA = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.055, 8, 18),
    mats.goldEmissive
  );
  spinner.add(goldFrameA);

  const goldFrameB = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.045, 8, 18),
    mats.goldBrushed
  );
  goldFrameB.rotation.y = Math.PI / 2;
  spinner.add(goldFrameB);

  // Crowned jewel tips on top and bottom
  for (const yOff of [-0.42, 0.42]) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mats.rubyGem);
    tip.position.y = yOff;
    spinner.add(tip);
  }

  // Orbiting outer ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.03, 8, 24),
    mats.goldEmissive
  );
  ring.rotation.x = Math.PI * 0.35;
  spinner.add(ring);

  group.add(spinner);

  return {
    id,
    group,
    spinner,
    ring,
    collected: false,
  };
}

