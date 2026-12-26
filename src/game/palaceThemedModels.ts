import * as THREE from 'three';
import { SharedPalaceMaterials } from './palaceModels';
import { PalaceNpcDef } from './palaceNpcs';
import { ClimbPlatform } from './palaceMap';

export interface NpcCharacterRig {
  id: number;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  propGroup: THREE.Group | null;
  speechMarker: THREE.Group;
  nameplateSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
  baseYaw: number;
  phaseOffset: number;
  waveBlend: number;
  nameplateOpacity: number;
  talked: boolean;
}

export interface KingAchashveroshRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  scepterGroup: THREE.Group;
  nameplateSprite: THREE.Sprite;
  greetBlend: number;
  nameplateOpacity: number;
}

export interface FountainRig {
  group: THREE.Group;
  waterRing: THREE.Mesh;
}

/**
 * Generates a crisp, high-contrast procedural RTL Hebrew nameplate sprite
 * that floats above 3D palace characters and respects wall depth occlusion.
 */
export function createHebrewNameplateSprite(
  name: string,
  subtitle?: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = subtitle ? 148 : 112;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pad = 10;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    const radius = 26;

    // Rounded royal midnight-umber plaque background
    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, radius);
    const bgGrad = ctx.createLinearGradient(0, pad, 0, pad + h);
    bgGrad.addColorStop(0, 'rgba(38, 20, 12, 0.94)');
    bgGrad.addColorStop(1, 'rgba(20, 10, 6, 0.94)');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Outer antique gold rim + subtle inner border
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f4c95d';
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(pad + 8, pad + 8, w - 16, h - 16, radius - 8);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.35)';
    ctx.stroke();

    // Hebrew RTL text rendering
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 44px "Heebo", "Frank Ruhl Libre", system-ui, sans-serif';
    ctx.fillStyle = '#ffeb99';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 6;
    ctx.fillText(name, canvas.width / 2, subtitle ? 56 : canvas.height / 2 + 2);

    if (subtitle) {
      ctx.shadowBlur = 3;
      ctx.font = '700 26px "Heebo", system-ui, sans-serif';
      ctx.fillStyle = '#e5cfa3';
      ctx.fillText(subtitle, canvas.width / 2, 104);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
  });

  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  const spriteH = subtitle ? 0.38 : 0.31;
  sprite.scale.set(spriteH * aspect, spriteH, 1);
  sprite.visible = false;
  return sprite;
}

/**
 * Creates a stylized, friendly, storybook-quality 3D Purim Character NPC
 * (Mordechai, Hatach, Hegai, Charvona, Queen Esther) with shoulder-pivoted
 * waving animations, animated held props, and a floating Hebrew nameplate.
 */
export function createPalaceNpcCharacter(
  def: PalaceNpcDef,
  mats: SharedPalaceMaterials
): NpcCharacterRig {
  const group = new THREE.Group();
  group.rotation.y = def.facingYaw;

  // Ground contact shadow & subtle golden greeting ring
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 18), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.7, 22),
    mats.haloRing
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.026;
  group.add(floorRing);

  // Per-character robe & sash materials (lightweight, disposed by scene.traverse)
  const robeMat = new THREE.MeshStandardMaterial({
    color: def.robeHex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentHex,
    roughness: 0.35,
    metalness: 0.55,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xeec49c,
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: def.characterId === 'mordechai' ? 0xcfd4dc : 0x3b2314,
    roughness: 0.82,
    metalness: 0.02,
  });

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Flowing Persian robe skirt / tunic
  const robeLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 1.02, 14),
    robeMat
  );
  robeLower.position.y = 0.51;
  bodyGroup.add(robeLower);

  // Golden sash belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14),
    accentMat
  );
  belt.position.y = 0.98;
  bodyGroup.add(belt);

  // Upper torso & royal mantle cape
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.28, 0.56, 14),
    robeMat
  );
  torso.position.y = 1.28;
  bodyGroup.add(torso);

  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.95, 0.1),
    accentMat
  );
  cape.position.set(0, 1.05, -0.25);
  cape.rotation.x = 0.14;
  bodyGroup.add(cape);

  // Left Shoulder Pivot (raises and waves hello smoothly when player approaches!)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.27, 1.44, 0.02);
  bodyGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.082, 0.36, 6, 10),
    robeMat
  );
  leftSleeve.position.set(-0.04, -0.2, 0.02);
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  leftHand.position.set(-0.04, -0.42, 0.04);
  leftArmPivot.add(leftHand);

  // Right Shoulder Pivot (holds animated Megillah scroll or Queen Esther's scepter)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.27, 1.44, 0.02);
  bodyGroup.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.082, 0.36, 6, 10),
    robeMat
  );
  rightSleeve.position.set(0.04, -0.21, 0.05);
  rightSleeve.rotation.x = -0.32;
  rightArmPivot.add(rightSleeve);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  rightHand.position.set(0.04, -0.4, 0.16);
  rightArmPivot.add(rightHand);

  let propGroup: THREE.Group | null = null;
  if (def.hasScrollProp || def.hasScepter) {
    propGroup = new THREE.Group();
    propGroup.position.set(0.05, -0.4, 0.22);
    rightArmPivot.add(propGroup);

    if (def.hasScrollProp) {
      const miniScroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.36, 10),
        mats.parchment
      );
      miniScroll.rotation.z = Math.PI * 0.38;
      propGroup.add(miniScroll);

      const scrollTrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.06, 10),
        mats.crimsonVelvet
      );
      scrollTrim.rotation.z = Math.PI * 0.38;
      propGroup.add(scrollTrim);
    }

    if (def.hasScepter) {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.12, 8),
        mats.goldBrushed
      );
      rod.position.set(0.02, 0.14, 0.04);
      rod.rotation.x = 0.22;
      propGroup.add(rod);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        mats.goldEmissive
      );
      orb.position.set(0.02, 0.7, 0.16);
      propGroup.add(orb);
    }
  }

  // Head & facial features
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.74, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat);
  headGroup.add(head);

  // Expressive friendly dark eyes
  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  for (const sx of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(eyeGeo, mats.poppyFilling);
    eye.position.set(sx, 0.03, 0.195);
    headGroup.add(eye);
  }

  if (def.hasBeard) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 10), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.15, 0.11);
    headGroup.add(beard);
  }

  if (def.hasCrown) {
    // Queen Esther's hair veil & golden royal tiara crown
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat
    );
    hairBack.position.set(0, 0.02, -0.04);
    headGroup.add(hairBack);

    const tiara = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.17, 0.14, 12, 1, true),
      mats.goldEmissive
    );
    tiara.position.y = 0.22;
    headGroup.add(tiara);

    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), mats.rubyGem);
    ruby.position.set(0, 0.26, 0.18);
    headGroup.add(ruby);
  } else {
    // Persian royal turban / headpiece
    const turban = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.085, 8, 16),
      accentMat
    );
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 0.16;
    headGroup.add(turban);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), robeMat);
    cap.position.y = 0.2;
    headGroup.add(cap);
  }

  // Floating interactive speech-bubble gem above NPC's head
  const speechMarker = new THREE.Group();
  speechMarker.position.set(0, 2.38, 0);

  const bubbleDisc = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    mats.goldEmissive
  );
  speechMarker.add(bubbleDisc);

  const bubbleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.028, 8, 18),
    accentMat
  );
  speechMarker.add(bubbleRing);
  group.add(speechMarker);

  // Proximity-fading Hebrew Nameplate hovering cleanly above the character
  const nameplateSprite = createHebrewNameplateSprite(def.name, def.role);
  nameplateSprite.position.set(0, 2.92, 0);
  group.add(nameplateSprite);

  // Generous invisible hit proxy for easy click-to-talk
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 2.6, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.3;
  hitProxy.userData.npcId = def.id;
  group.add(hitProxy);

  return {
    id: def.id,
    group,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    propGroup,
    speechMarker,
    nameplateSprite,
    hitProxy,
    baseYaw: def.facingYaw,
    phaseOffset: def.id * 1.35,
    waveBlend: 0,
    nameplateOpacity: 0,
    talked: false,
  };
}

/**
 * Animated 3D King Achashverosh seated regally on the Shushan Royal Throne,
 * waving in warm welcome and extending his Golden Royal Scepter (שרביט הזהב).
 */
export function createKingAchashveroshRig(
  mats: SharedPalaceMaterials
): KingAchashveroshRig {
  const group = new THREE.Group();
  // Positioned directly on top of the crimson velvet throne cushion (local to ThroneRig)
  group.position.set(0, 1.38, -0.44);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xeac096,
    roughness: 0.64,
    metalness: 0.02,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x2c1b12,
    roughness: 0.84,
    metalness: 0.04,
  });

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Seated royal purple & crimson lap robe draping down over the throne front
  const lapRobe = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.28, 0.72),
    mats.royalPurple
  );
  lapRobe.position.set(0, 0.14, 0.16);
  bodyGroup.add(lapRobe);

  const frontDrape = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.68, 0.24),
    mats.royalPurple
  );
  frontDrape.position.set(0, -0.22, 0.44);
  bodyGroup.add(frontDrape);

  const goldDrapeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.7, 0.26),
    mats.goldBrushed
  );
  goldDrapeTrim.position.set(0, -0.22, 0.45);
  bodyGroup.add(goldDrapeTrim);

  // Royal golden slippers peeking out below the robe
  for (const sx of [-0.19, 0.19]) {
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.28),
      mats.goldBrushed
    );
    shoe.position.set(sx, -0.58, 0.56);
    bodyGroup.add(shoe);
  }

  // Regal broad torso & golden sash
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.74, 14),
    mats.royalPurple
  );
  torso.position.set(0, 0.58, -0.02);
  bodyGroup.add(torso);

  const royalSash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.37, 0.14, 14),
    mats.goldBrushed
  );
  royalSash.position.set(0, 0.32, -0.02);
  bodyGroup.add(royalSash);

  // Crimson velvet imperial shoulder mantle
  const mantle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.46, 0.24, 14),
    mats.crimsonVelvet
  );
  mantle.position.set(0, 0.88, -0.04);
  bodyGroup.add(mantle);

  const collarJewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    mats.rubyGem
  );
  collarJewel.position.set(0, 0.86, 0.34);
  bodyGroup.add(collarJewel);

  // Left Shoulder Pivot — waves warmly in royal welcome
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.38, 0.88, 0.0);
  bodyGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.4, 6, 10),
    mats.crimsonVelvet
  );
  leftSleeve.position.set(-0.05, -0.22, 0.04);
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinMat);
  leftHand.position.set(-0.05, -0.46, 0.06);
  leftArmPivot.add(leftHand);

  // Right Shoulder Pivot — extends the iconic Golden Royal Scepter!
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.38, 0.88, 0.02);
  bodyGroup.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.4, 6, 10),
    mats.crimsonVelvet
  );
  rightSleeve.position.set(0.05, -0.22, 0.08);
  rightSleeve.rotation.x = -0.45;
  rightArmPivot.add(rightSleeve);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinMat);
  rightHand.position.set(0.05, -0.4, 0.24);
  rightArmPivot.add(rightHand);

  // Iconic Golden Scepter of King Achashverosh (שרביט הזהב)
  const scepterGroup = new THREE.Group();
  scepterGroup.position.set(0.05, -0.4, 0.28);
  rightArmPivot.add(scepterGroup);

  const scepterShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.028, 1.38, 10),
    mats.goldBrushed
  );
  scepterShaft.position.set(0, 0.24, 0.14);
  scepterShaft.rotation.x = 0.48;
  scepterGroup.add(scepterShaft);

  const scepterOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    mats.goldEmissive
  );
  scepterOrb.position.set(0, 0.82, 0.46);
  scepterGroup.add(scepterOrb);

  const scepterRuby = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    mats.rubyGem
  );
  scepterRuby.position.set(0, 0.98, 0.54);
  scepterGroup.add(scepterRuby);

  // Head, Royal Beard & Imperial Persian Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, 0.02);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
  headGroup.add(head);

  // Warm royal eyes
  const eyeGeo = new THREE.SphereGeometry(0.03, 8, 8);
  for (const sx of [-0.085, 0.085]) {
    const eye = new THREE.Mesh(eyeGeo, mats.poppyFilling);
    eye.position.set(sx, 0.035, 0.22);
    headGroup.add(eye);
  }

  // Majestic full Persian royal beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 12), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.18, 0.12);
  headGroup.add(beard);

  // Grand Imperial Golden Crown with alternating ruby & sapphire gems
  const crownBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.22, 0.18, 14),
    mats.goldEmissive
  );
  crownBand.position.y = 0.22;
  headGroup.add(crownBand);

  const crownVelvet = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.crimsonVelvet
  );
  crownVelvet.position.y = 0.24;
  headGroup.add(crownVelvet);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), mats.goldBrushed);
    spike.position.set(Math.cos(angle) * 0.21, 0.36, Math.sin(angle) * 0.21);
    headGroup.add(spike);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.042, 0),
      i % 2 === 0 ? mats.rubyGem : mats.sapphireGem
    );
    gem.position.set(Math.cos(angle) * 0.25, 0.22, Math.sin(angle) * 0.25);
    headGroup.add(gem);
  }

  // Floating Hebrew Nameplate above King Achashverosh's crown
  const nameplateSprite = createHebrewNameplateSprite(
    'המלך אחשוורוש',
    'מלך פרס ומדי'
  );
  nameplateSprite.position.set(0, 2.04, 0.15);
  group.add(nameplateSprite);

  return {
    group,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    scepterGroup,
    nameplateSprite,
    greetBlend: 0,
    nameplateOpacity: 0,
  };
}

/**
 * Zone 1 Theme Prop: Royal Potted Myrtle / Cypress Garden Tree (הדסים בגינת ביתן המלך).
 */
export function createGardenMyrtleTree(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const leafDark = new THREE.MeshStandardMaterial({
    color: 0x1e6b3a,
    roughness: 0.82,
    metalness: 0.02,
  });
  const leafLight = new THREE.MeshStandardMaterial({
    color: 0x359652,
    roughness: 0.76,
    metalness: 0.02,
  });
  const terracotta = new THREE.MeshStandardMaterial({
    color: 0xb55a30,
    roughness: 0.72,
    metalness: 0.05,
  });

  // Ornate terracotta & gold planter pot
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.72, 12), terracotta);
  pot.position.y = 0.36;
  group.add(pot);

  const potRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.05, 8, 16),
    mats.goldBrushed
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.72;
  group.add(potRim);

  // Wood trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 8), mats.woodDark);
  trunk.position.y = 1.2;
  group.add(trunk);

  // Layered lush Persian cypress/myrtle foliage
  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.15, 10), leafDark);
  tier1.position.y = 1.95;
  group.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.0, 10), leafLight);
  tier2.position.y = 2.65;
  group.add(tier2);

  const topCrown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.72, 10), leafDark);
  topCrown.position.y = 3.22;
  group.add(topCrown);

  return group;
}

/**
 * Zone 1 Theme Prop: Tiered Turquoise-Water Royal Courtyard Fountain.
 */
export function createGardenFountain(mats: SharedPalaceMaterials): FountainRig {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.45, 20), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.25,
  });

  // Outer octagonal marble basin
  const basinWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.28, 0.56, 12),
    mats.marbleLight
  );
  basinWall.position.y = 0.28;
  group.add(basinWall);

  const basinRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.075, 8, 20),
    mats.goldBrushed
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.56;
  group.add(basinRim);

  // Sparkling turquoise water pool
  const waterPool = new THREE.Mesh(new THREE.CircleGeometry(1.12, 18), waterMat);
  waterPool.rotation.x = -Math.PI / 2;
  waterPool.position.y = 0.57;
  group.add(waterPool);

  // Center pedestal & upper bowl
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.25, 12), mats.marbleWarm);
  stem.position.y = 1.05;
  group.add(stem);

  const upperBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.24, 0.26, 14),
    mats.goldBrushed
  );
  upperBowl.position.y = 1.66;
  group.add(upperBowl);

  // Animated water jet ring on top
  const waterRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 16), waterMat);
  waterRing.rotation.x = Math.PI / 2;
  waterRing.position.y = 1.98;
  group.add(waterRing);

  return { group, waterRing };
}

/**
 * Zone 2 & Palace Wall Theme Prop: Hanging Woven Persian Tapestry (שטיח קיר תכלת וארגמן).
 */
export function createWallTapestry(
  facing: 'N' | 'S' | 'E' | 'W',
  mats: SharedPalaceMaterials,
  isBlueTheme: boolean
): THREE.Group {
  const group = new THREE.Group();
  if (facing === 'E') group.rotation.y = Math.PI / 2;
  if (facing === 'W') group.rotation.y = -Math.PI / 2;
  if (facing === 'S') group.rotation.y = 0;
  if (facing === 'N') group.rotation.y = Math.PI;

  const clothMat = isBlueTheme
    ? new THREE.MeshStandardMaterial({
        color: 0x1e40af,
        roughness: 0.85,
        metalness: 0.08,
      })
    : mats.crimsonVelvet;

  // Top golden curtain rod
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.75, 10),
    mats.goldBrushed
  );
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 3.85, 0.06);
  group.add(rod);

  // Main hanging fabric banner
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.35, 0.05), clothMat);
  cloth.position.set(0, 2.65, 0.04);
  group.add(cloth);

  // Golden embroidered center diamond emblem
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.goldEmissive);
  emblem.scale.set(0.8, 1.25, 0.16);
  emblem.position.set(0, 2.75, 0.09);
  group.add(emblem);

  // Bottom gold fringe trim bar
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.12, 0.07), mats.goldBrushed);
  fringe.position.set(0, 1.46, 0.05);
  group.add(fringe);

  return group;
}

/**
 * Zone 3 Theme Prop: Royal Banquet Table laden with golden goblets & festive platter.
 */
export function createBanquetTable(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.4), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Carved wooden table legs
  for (const lx of [-0.92, 0.92]) {
    for (const lz of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), mats.woodDark);
      leg.position.set(lx, 0.44, lz);
      group.add(leg);
    }
  }

  // Table top + draped crimson royal tablecloth runner
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.12), mats.woodDark);
  tableTop.position.y = 0.92;
  group.add(tableTop);

  const runner = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.22), mats.crimsonVelvet);
  runner.position.y = 0.99;
  group.add(runner);

  // Golden banquet centerpiece platter & goblets
  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.28, 0.06, 14),
    mats.goldBrushed
  );
  platter.position.set(0, 1.04, 0);
  group.add(platter);

  const cakeDome = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 3), mats.pastryCrust);
  cakeDome.position.set(0, 1.18, 0);
  group.add(cakeDome);

  for (const gx of [-0.66, 0.66]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.06, 0.28, 10),
      mats.goldEmissive
    );
    cup.position.set(gx, 1.15, 0.16);
    group.add(cup);

    const decanter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.12, 0.34, 10),
      mats.rubyGem
    );
    decanter.position.set(gx * 0.85, 1.18, -0.2);
    group.add(decanter);
  }

  return group;
}

/**
 * Zone 4 Theme Prop: Overflowing Golden Royal Treasury Chest.
 */
export function createTreasureChest(mats: SharedPalaceMaterials): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Wooden reinforced chest base
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.64, 0.78), mats.woodDark);
  box.position.y = 0.32;
  group.add(box);

  // Gilded metal trim bands
  for (const bx of [-0.46, 0, 0.46]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.82), mats.goldBrushed);
    band.position.set(bx, 0.34, 0);
    group.add(band);
  }

  // Open tilted treasure lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.78), mats.woodDark);
  lid.position.set(0, 0.84, -0.34);
  lid.rotation.x = -0.78;
  group.add(lid);

  // Mound of shining gold coins & rubies overflowing
  const goldPile = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.goldEmissive
  );
  goldPile.scale.set(1.2, 0.55, 0.78);
  goldPile.position.set(0, 0.62, 0.02);
  group.add(goldPile);

  for (const [jx, jz, isRuby] of [
    [-0.22, 0.12, true],
    [0.24, -0.05, false],
    [0.02, 0.18, true],
  ] as const) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      isRuby ? mats.rubyGem : mats.sapphireGem
    );
    gem.position.set(jx, 0.82, jz);
    group.add(gem);
  }

  return group;
}

/**
 * Procedural 3D climbable platform builder (Reinforced Wooden Crates, Marble Plinths,
 * and Ornate Golden Balconies) used in Zones 1 and 4 to jump up to elevated Megillah scrolls.
 */
export function createClimbPlatformMesh(
  platform: ClimbPlatform,
  mats: SharedPalaceMaterials
): THREE.Group {
  const group = new THREE.Group();
  const w = platform.maxX - platform.minX;
  const d = platform.maxZ - platform.minZ;
  const h = platform.topY;
  const cx = (platform.minX + platform.maxX) * 0.5;
  const cz = (platform.minZ + platform.maxZ) * 0.5;

  group.position.set(cx, 0, cz);

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.35, d + 0.35),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  if (platform.style === 'crate') {
    // Reinforced Royal Cedar Supply Crate with bronze/gold corner bands
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.woodDark);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Top & bottom wooden framing ledges
    for (const fy of [0.06, h - 0.05]) {
      const frameX = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.06, 0.1, d + 0.06),
        mats.torchBronze
      );
      frameX.position.y = fy;
      group.add(frameX);
    }

    // Corner bronze vertical posts & golden top rivets (clear visual jump cue)
    const hx = w * 0.5 - 0.04;
    const hz = d * 0.5 - 0.04;
    for (const [sx, sz] of [
      [-hx, -hz],
      [hx, -hz],
      [-hx, hz],
      [hx, hz],
    ] as const) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, h + 0.02, 0.14),
        mats.torchBronze
      );
      post.position.set(sx, h * 0.5, sz);
      group.add(post);

      const rivet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8),
        mats.goldBrushed
      );
      rivet.position.set(sx, h + 0.01, sz);
      group.add(rivet);
    }

    // Warm golden stepping medallion on crate top so players spot the climbable path immediately
    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.24, 0.025, d - 0.24),
      mats.marbleWarm
    );
    topCap.position.y = h + 0.005;
    group.add(topCap);
  } else if (platform.style === 'marblePlinth') {
    // Carved Shushan Marble Stepped Plinth with golden top trim
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.1, 0.22, d + 0.1),
      mats.marbleWarm
    );
    base.position.y = 0.11;
    group.add(base);

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.06, Math.max(0.2, h - 0.34), d - 0.06),
      mats.marbleLight
    );
    shaft.position.y = 0.22 + (h - 0.34) * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, 0.12, d + 0.04),
      mats.marbleWarm
    );
    cap.position.y = h - 0.06;
    group.add(cap);

    const goldRim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.07, 0.045, d + 0.07),
      mats.goldBrushed
    );
    goldRim.position.y = h - 0.13;
    group.add(goldRim);

    // Subtle crimson velvet stepping runner on top
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.36, 0.02, d - 0.36),
      mats.crimsonVelvet
    );
    rug.position.y = h + 0.01;
    group.add(rug);
  } else {
    // Ornate Elevated Golden Balcony holding the high Megillah scroll!
    const deckH = 0.24;
    const colH = h - deckH;

    // Central carved pedestal + 4 supporting corner columns
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.56, colH, d * 0.56),
      mats.marbleWarm
    );
    core.position.y = colH * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    const cxOff = w * 0.5 - 0.26;
    const czOff = d * 0.5 - 0.26;
    for (const [px, pz] of [
      [-cxOff, -czOff],
      [cxOff, -czOff],
      [-cxOff, czOff],
      [cxOff, czOff],
    ] as const) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.17, colH, 10),
        mats.marbleLight
      );
      col.position.set(px, colH * 0.5, pz);
      group.add(col);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.16, 0.14, 10),
        mats.goldBrushed
      );
      collar.position.set(px, colH - 0.07, pz);
      group.add(collar);
    }

    // Elevated marble balcony deck + radiant golden border
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, deckH, d),
      mats.marbleLight
    );
    deck.position.y = h - deckH * 0.5;
    deck.receiveShadow = true;
    group.add(deck);

    const goldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 0.07, d + 0.08),
      mats.goldBrushed
    );
    goldTrim.position.y = h - deckH + 0.035;
    group.add(goldTrim);

    // Royal crimson carpet top inlaid in gold
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.34, 0.025, d - 0.34),
      mats.crimsonVelvet
    );
    carpet.position.y = h + 0.012;
    group.add(carpet);

    // Decorative corner golden finials (low enough never to block jumping onto the deck)
    for (const [fx, fz] of [
      [-w * 0.5 + 0.14, -d * 0.5 + 0.14],
      [w * 0.5 - 0.14, -d * 0.5 + 0.14],
      [-w * 0.5 + 0.14, d * 0.5 - 0.14],
      [w * 0.5 - 0.14, d * 0.5 - 0.14],
    ] as const) {
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        mats.goldEmissive
      );
      finial.position.set(fx, h + 0.11, fz);
      group.add(finial);
    }
  }

  return group;
}

export interface SecretWallButtonRig {
  group: THREE.Group;
  buttonCore: THREE.Mesh;
  glowRing: THREE.Mesh;
  hitProxy: THREE.Mesh;
  pressed: boolean;
}

export interface SecretTreasureRig {
  group: THREE.Group;
  spinner: THREE.Group;
  halo: THREE.Mesh;
  collected: boolean;
}

/**
 * Recessed golden wall medallion button in Zone 4 (ספריית המגילות) that slides open
 * the hidden stone door into the Secret Room!
 */
export function createSecretWallButtonRig(
  mats: SharedPalaceMaterials
): SecretWallButtonRig {
  const group = new THREE.Group();

  // Ornate octagonal bronze-and-gold wall frame mounted flush on East wall face (+X)
  const frame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.1, 8),
    mats.torchBronze
  );
  frame.rotation.z = -Math.PI / 2;
  frame.position.set(0.02, 1.55, 0);
  group.add(frame);

  // Gleaming golden push-button core (retracts inward when pressed)
  const buttonCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.16, 14),
    mats.goldEmissive
  );
  buttonCore.rotation.z = -Math.PI / 2;
  buttonCore.position.set(0.1, 1.55, 0);
  group.add(buttonCore);

  // Ruby jewel emblem centered on the secret button
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mats.rubyGem);
  ruby.position.set(0.19, 1.55, 0);
  group.add(ruby);

  // Subtle pulsing golden halo ring so attentive explorers spot it
  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.032, 8, 20),
    mats.goldEmissive
  );
  glowRing.rotation.y = Math.PI / 2;
  glowRing.position.set(0.08, 1.55, 0);
  group.add(glowRing);

  // Generous invisible click raycast proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.3, 1.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0.15, 1.55, 0);
  hitProxy.userData.secretButton = true;
  group.add(hitProxy);

  return {
    group,
    buttonCore,
    glowRing,
    hitProxy,
    pressed: false,
  };
}

/**
 * Radiant floating Rare Shushan Crown Treasure inside the hidden Secret Room (+200 pts).
 */
export function createSecretTreasureRig(
  mats: SharedPalaceMaterials
): SecretTreasureRig {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Velvet & marble royal treasury pedestal
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 0.72, 12),
    mats.marbleLight
  );
  pedestal.position.y = 0.36;
  group.add(pedestal);

  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.52, 0.16, 14),
    mats.crimsonVelvet
  );
  cushion.position.y = 0.78;
  group.add(cushion);

  // Floating spinning golden crown + sapphire/ruby gems
  const spinner = new THREE.Group();
  spinner.position.y = 1.35;
  group.add(spinner);

  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.36, 0.28, 14),
    mats.goldEmissive
  );
  spinner.add(crownBase);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 6), mats.goldBrushed);
    spike.position.set(Math.cos(a) * 0.36, 0.24, Math.sin(a) * 0.36);
    spinner.add(spike);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      i % 2 === 0 ? mats.sapphireGem : mats.rubyGem
    );
    gem.position.set(Math.cos(a) * 0.43, 0.02, Math.sin(a) * 0.43);
    spinner.add(gem);
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.04, 8, 24),
    mats.haloRing
  );
  halo.position.y = 1.35;
  group.add(halo);

  return {
    group,
    spinner,
    halo,
    collected: false,
  };
}

