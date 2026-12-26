import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CLIMB_PLATFORMS,
  GATES,
  GRID_COLS,
  GRID_ROWS,
  HIDDEN_ORNAMENTS,
  PALACE_GRID_ROWS,
  PALACE_PROPS,
  PLAYER_EYE_HEIGHT,
  PLAYER_SPAWN,
  PlayerVerticalState,
  SCROLLS,
  SECRET_ROOM,
  THRONE_POS,
  THRONE_TRIGGER_RADIUS,
  TILE_SIZE,
  WALL_HEIGHT,
  createInitialVerticalState,
  getGateIndexFromChar,
  getZoneIndexForZ,
  isWorldPosOnCarpet,
  resolveMovementCollision3D,
  stepVerticalPhysics,
} from './palaceMap';
import { createPalaceTextures, PalaceTextureBundle } from './proceduralTextures';
import {
  FloatingScrollRig,
  GoldenGateRig,
  HiddenOrnamentRig,
  SharedPalaceMaterials,
  ThroneRig,
  TorchRig,
  createFloatingScroll,
  createGildedColumn,
  createGoldenGate,
  createHamantaschenDisplay,
  createHiddenOrnament,
  createPurimCrownDisplay,
  createPurimGobletDisplay,
  createRoyalThrone,
  createSharedPalaceMaterials,
  createWallTorch,
} from './palaceModels';
import {
  NPC_INTERACT_RADIUS,
  PALACE_NPCS,
  ZONE_ROW_BOUNDS,
  ZONE_THEMES,
  getZoneFloorRectWorld,
  getZoneTheme,
} from './palaceNpcs';
import {
  FountainRig,
  KingAchashveroshRig,
  NpcCharacterRig,
  SecretTreasureRig,
  SecretWallButtonRig,
  createBanquetTable,
  createClimbPlatformMesh,
  createGardenFountain,
  createGardenMyrtleTree,
  createKingAchashveroshRig,
  createPalaceNpcCharacter,
  createSecretTreasureRig,
  createSecretWallButtonRig,
  createTreasureChest,
  createWallTapestry,
} from './palaceThemedModels';
import { palaceAudio } from './audio';

export interface PlayerHudTelemetry {
  x: number;
  z: number;
  yaw: number;
  zoneIndex: number;
  nearbyScrollId: number | null;
  nearbyNpcId: number | null;
  nearLockedGateId: number | null;
  secretDoorOpen: boolean;
  secretTreasureCollected: boolean;
}

export interface TouchControlsState {
  forward: boolean;
  backward: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  jump: boolean;
}

export interface PalaceSceneCallbacks {
  onNearbyScrollChange: (scrollId: number | null) => void;
  onElevatedScrollHintChange: (scrollId: number | null) => void;
  onNearbyNpcChange: (npcId: number | null) => void;
  onNearLockedGateChange: (gateId: number | null) => void;
  onNearbySecretButtonChange: (near: boolean) => void;
  onSecretDoorOpened: () => void;
  onCollectSecretTreasure: () => void;
  onZoneChange: (zoneIndex: number) => void;
  onRequestOpenScroll: (scrollId: number) => void;
  onRequestTalkNpc: (npcId: number) => void;
  onCollectOrnament: (ornamentId: number) => void;
  onReachThrone: () => void;
  onTelemetry: (telemetry: PlayerHudTelemetry) => void;
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _rayMouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _confettiColors = [
  new THREE.Color(0xf59e0b), // Royal gold
  new THREE.Color(0xe11d48), // Purim crimson
  new THREE.Color(0x9333ea), // Royal purple
  new THREE.Color(0x06b6d4), // Turquoise
  new THREE.Color(0x10b981), // Emerald
  new THREE.Color(0xfde047), // Bright sun
];

interface ConfettiPiece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  active: boolean;
}

interface SparklePiece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class PalaceScene {
  private container: HTMLElement;
  private callbacks: PalaceSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;
  private textures: PalaceTextureBundle;
  private materials: SharedPalaceMaterials;

  private gates: GoldenGateRig[] = [];
  private scrolls: FloatingScrollRig[] = [];
  private ornaments: HiddenOrnamentRig[] = [];
  private npcs: NpcCharacterRig[] = [];
  private fountains: FountainRig[] = [];
  private scrollHitProxies: THREE.Mesh[] = [];
  private npcHitProxies: THREE.Mesh[] = [];
  private torches: TorchRig[] = [];
  private torchLights: THREE.PointLight[] = [];
  private scrollHighlightLight: THREE.PointLight;
  private throneRig: ThroneRig;
  private kingRig: KingAchashveroshRig;
  private secretDoorMesh!: THREE.Mesh;
  private secretButtonRig!: SecretWallButtonRig;
  private secretTreasureRig!: SecretTreasureRig;

  // Instanced pooled particles (zero GC)
  private confettiMesh: THREE.InstancedMesh;
  private confettiPieces: ConfettiPiece[] = [];
  private confettiActive = false;

  private sparkleMesh: THREE.InstancedMesh;
  private sparklePieces: SparklePiece[] = [];
  private sparkleActive = false;

  // Player & simulation state
  private mode: 'title' | 'playing' | 'frozen' | 'victory' = 'title';
  private playerX = PLAYER_SPAWN.x;
  private playerZ = PLAYER_SPAWN.z;
  private playerYaw = PLAYER_SPAWN.yaw;
  private targetYaw = PLAYER_SPAWN.yaw;
  private playerPitch = 0;
  private targetPitch = 0;
  private walkDistance = 0;
  private cameraShake = 0;
  private unlockedGates: boolean[] = GATES.map(() => false);
  private secretDoorOpen = false;
  private secretDoorProgress = 0;
  private throneReached = false;
  private verticalState: PlayerVerticalState = createInitialVerticalState();
  private pendingJumpPress = false;

  private lastNearbyScrollId: number | null = null;
  private lastElevatedScrollHintId: number | null = null;
  private lastNearbyNpcId: number | null = null;
  private lastNearLockedGateId: number | null = null;
  private lastNearSecretButton = false;
  private lastZoneIndex = 0;

  // Input state
  private keysHeld = new Set<string>();
  private touchState: TouchControlsState = {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
    jump: false,
  };
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Frame loop management
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private elapsedTime = 0;
  private telemetryTimer = 0;

  // Bound event listeners for clean removal
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibility: () => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;

  constructor(container: HTMLElement, callbacks: PalaceSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // 1. Renderer setup with Software-WebGL guard & ACES Filmic color pipeline
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'grab';
    canvas.setAttribute('data-testid', 'palace-canvas');
    container.appendChild(canvas);

    // 2. Scene, Fog & Studio RoomEnvironment IBL
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x3a281d);
    this.scene.fog = new THREE.Fog(0x3a281d, 28, 66);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.52;
    pmrem.dispose();

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(66, width / height, 0.15, 90);
    this.camera.rotation.order = 'YXZ';

    // 4. Warm, bright, rich-contrast Shushan Palace lighting rig
    // Balanced cool/warm Hemisphere fill keeps halls bright while preserving stone relief
    const hemiLight = new THREE.HemisphereLight(0xfff1dc, 0x8c6844, 0.64);
    hemiLight.position.set(0, 20, 0);
    this.scene.add(hemiLight);

    // Warm sunlit skylight directional key light covering the 11-zone palace
    const keyLight = new THREE.DirectionalLight(0xffe1b0, 0.78);
    keyLight.position.set(28, 38, 104);
    keyLight.target.position.set(25, 0, 102);
    this.scene.add(keyLight.target);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      keyLight.shadow.camera.near = 5;
      keyLight.shadow.camera.far = 160;
      keyLight.shadow.camera.left = -35;
      keyLight.shadow.camera.right = 35;
      keyLight.shadow.camera.top = 112;
      keyLight.shadow.camera.bottom = -112;
    }
    this.scene.add(keyLight);

    // Subtle cool palace rim fill for warm/cool depth contrast
    const rimLight = new THREE.DirectionalLight(0xb8d4f8, 0.24);
    rimLight.position.set(-22, 18, -30);
    this.scene.add(rimLight);

    // 4 pooled flickering warm PointLights that track the nearest torches to the player
    for (let i = 0; i < 4; i++) {
      const pLight = new THREE.PointLight(0xff8e24, 5.4, 13, 1.8);
      pLight.position.set(PLAYER_SPAWN.x, 3.3, PLAYER_SPAWN.z);
      this.scene.add(pLight);
      this.torchLights.push(pLight);
    }

    // 1 golden highlight PointLight following the active zone's nearest uncollected scroll
    this.scrollHighlightLight = new THREE.PointLight(0xffcc33, 5.2, 10, 1.8);
    this.scene.add(this.scrollHighlightLight);

    // 5. Textures & shared materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createPalaceTextures(maxAniso);
    this.materials = createSharedPalaceMaterials(this.textures);

    // 6. Build palace architecture, gates, scrolls, props & King's Throne
    this.buildArchitecture();
    this.buildGatesAndScrolls();
    this.buildProps();
    this.throneRig = createRoyalThrone(this.materials);
    this.throneRig.group.position.set(THRONE_POS.x, 0, THRONE_POS.z);
    this.kingRig = createKingAchashveroshRig(this.materials);
    this.throneRig.group.add(this.kingRig.group);
    this.scene.add(this.throneRig.group);

    // 7. Build pooled 3D Confetti & Golden Sparkles (InstancedMesh)
    this.confettiMesh = this.buildConfettiPool(220);
    this.scene.add(this.confettiMesh);

    this.sparkleMesh = this.buildSparklePool(42);
    this.scene.add(this.sparkleMesh);

    // Pre-warm shaders on GPU (skip on software WebGL)
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Bind events
    this.boundResize = this.handleResize.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.clearHeldInputs.bind(this);
    this.boundVisibility = this.clearHeldInputs.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibility);
    canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);

    // Start animation loop
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame(true);
  }

  private buildArchitecture(): void {
    const worldW = GRID_COLS * TILE_SIZE;

    // 6 Distinct Zone Floor & Ceiling Slabs (each room has its own Shushan visual theme!)
    for (const bounds of ZONE_ROW_BOUNDS) {
      const theme = ZONE_THEMES[bounds.zoneIndex];
      const { centerZ, depth } = getZoneFloorRectWorld(bounds.zoneIndex);
      const vMin = bounds.minRow / GRID_ROWS;
      const vMax = bounds.maxRow / GRID_ROWS;

      const floorGeo = new THREE.PlaneGeometry(worldW, depth);
      const fUv = floorGeo.attributes.uv;
      for (let i = 0; i < fUv.count; i++) {
        const origV = fUv.getY(i);
        fUv.setY(i, origV > 0.5 ? 1 - vMin : 1 - vMax);
      }
      fUv.needsUpdate = true;

      const floorMat = new THREE.MeshStandardMaterial({
        color: theme.floorTintHex,
        map: this.textures.floorMap,
        bumpMap: this.textures.floorBump,
        bumpScale: 0.04,
        roughness: 0.34,
        metalness: 0.06,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(worldW / 2, 0, centerZ);
      floor.receiveShadow = true;
      this.scene.add(floor);

      const ceilGeo = new THREE.PlaneGeometry(worldW, depth);
      const cUv = ceilGeo.attributes.uv;
      for (let i = 0; i < cUv.count; i++) {
        const origV = cUv.getY(i);
        cUv.setY(i, origV > 0.5 ? vMax : vMin);
      }
      cUv.needsUpdate = true;

      const ceilMat = new THREE.MeshStandardMaterial({
        color: theme.ceilingTintHex,
        map: this.textures.ceilingMap,
        roughness: 0.68,
        metalness: 0.08,
      });
      const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(worldW / 2, WALL_HEIGHT, centerZ);
      this.scene.add(ceiling);
    }

    // Count walls & carpet cells for InstancedMesh batching
    const wallCoords: Array<{ x: number; z: number; zoneIdx: number }> = [];
    const carpetCoords: Array<{ x: number; z: number }> = [];

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const ch = PALACE_GRID_ROWS[r][c];
        const wx = (c + 0.5) * TILE_SIZE;
        const wz = (r + 0.5) * TILE_SIZE;
        if (ch === '#') {
          wallCoords.push({ x: wx, z: wz, zoneIdx: getZoneIndexForZ(wz) });
        } else if (ch === 'C' || getGateIndexFromChar(ch) >= 0) {
          carpetCoords.push({ x: wx, z: wz });
        }
      }
    }

    // Instanced Jerusalem Stone Walls with per-zone visual tinting (1 draw call!)
    const wallGeo = new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT, TILE_SIZE);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.wallMap,
      bumpMap: this.textures.wallBump,
      bumpScale: 0.06,
      roughness: 0.72,
      metalness: 0.04,
    });
    const wallInstanced = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
    wallInstanced.castShadow = !this.isSoftwareGl;
    wallInstanced.receiveShadow = true;

    const tintColor = new THREE.Color();
    wallCoords.forEach((pos, idx) => {
      _dummy.position.set(pos.x, WALL_HEIGHT / 2, pos.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      wallInstanced.setMatrixAt(idx, _dummy.matrix);
      tintColor.setHex(getZoneTheme(pos.zoneIdx).wallTintHex);
      wallInstanced.setColorAt(idx, tintColor);
    });
    wallInstanced.instanceMatrix.needsUpdate = true;
    if (wallInstanced.instanceColor) wallInstanced.instanceColor.needsUpdate = true;
    wallInstanced.computeBoundingSphere();
    this.scene.add(wallInstanced);

    // Hidden Secret Room sliding stone wall door (disguised identically to Zone 4 stone wall!)
    const secretWallMat = new THREE.MeshStandardMaterial({
      color: getZoneTheme(SECRET_ROOM.zoneIndex).wallTintHex,
      map: this.textures.wallMap,
      bumpMap: this.textures.wallBump,
      bumpScale: 0.06,
      roughness: 0.72,
      metalness: 0.04,
    });
    this.secretDoorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT, TILE_SIZE),
      secretWallMat
    );
    this.secretDoorMesh.position.set(
      SECRET_ROOM.doorWorldX,
      WALL_HEIGHT / 2,
      SECRET_ROOM.doorWorldZ
    );
    this.secretDoorMesh.castShadow = !this.isSoftwareGl;
    this.secretDoorMesh.receiveShadow = true;
    this.scene.add(this.secretDoorMesh);

    // Instanced Royal Crimson Carpet Runner (elevated y = 0.025, seamless tile join)
    const carpetGeo = new THREE.PlaneGeometry(TILE_SIZE * 1.02, TILE_SIZE * 1.02);
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.carpetMap,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const carpetInstanced = new THREE.InstancedMesh(carpetGeo, carpetMat, carpetCoords.length);
    carpetInstanced.receiveShadow = true;

    carpetCoords.forEach((pos, idx) => {
      _dummy.position.set(pos.x, 0.025, pos.z);
      _dummy.rotation.set(-Math.PI / 2, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      carpetInstanced.setMatrixAt(idx, _dummy.matrix);
    });
    carpetInstanced.instanceMatrix.needsUpdate = true;
    carpetInstanced.computeBoundingSphere();
    this.scene.add(carpetInstanced);
  }

  private buildGatesAndScrolls(): void {
    for (const gateDef of GATES) {
      const rig = createGoldenGate(gateDef.width, this.materials);
      rig.group.position.set(gateDef.worldX, 0, gateDef.worldZ);
      this.scene.add(rig.group);
      this.gates.push(rig);
    }

    for (const scrollDef of SCROLLS) {
      const rig = createFloatingScroll(scrollDef.id, this.materials);
      rig.group.position.set(scrollDef.worldX, scrollDef.elevationY, scrollDef.worldZ);
      this.scene.add(rig.group);
      this.scrolls.push(rig);
      this.scrollHitProxies.push(rig.hitProxy);
    }

    for (const ornDef of HIDDEN_ORNAMENTS) {
      const rig = createHiddenOrnament(ornDef.id, this.materials);
      rig.group.position.set(ornDef.worldX, 0, ornDef.worldZ);
      this.scene.add(rig.group);
      this.ornaments.push(rig);
    }

    // Spawn 5 iconic Purim Character NPCs across the 10-room palace
    for (const npcDef of PALACE_NPCS) {
      const rig = createPalaceNpcCharacter(npcDef, this.materials);
      rig.group.position.set(npcDef.worldX, 0, npcDef.worldZ);
      this.scene.add(rig.group);
      this.npcs.push(rig);
      this.npcHitProxies.push(rig.hitProxy);
    }

    // Spawn Secret Golden Wall Button & Hidden Room Rare Shushan Crown Treasure (Zone 4)
    this.secretButtonRig = createSecretWallButtonRig(this.materials);
    this.secretButtonRig.group.position.set(
      SECRET_ROOM.buttonWorldX,
      0,
      SECRET_ROOM.buttonWorldZ
    );
    this.scene.add(this.secretButtonRig.group);

    this.secretTreasureRig = createSecretTreasureRig(this.materials);
    this.secretTreasureRig.group.position.set(
      SECRET_ROOM.treasureWorldX,
      0,
      SECRET_ROOM.treasureWorldZ
    );
    this.scene.add(this.secretTreasureRig.group);
  }

  private buildProps(): void {
    let torchIdx = 0;
    for (const prop of PALACE_PROPS) {
      if (prop.type === 'pillar') {
        const col = createGildedColumn(this.materials);
        col.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(col);
      } else if (prop.type === 'crown') {
        const crown = createPurimCrownDisplay(this.materials);
        crown.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(crown);
      } else if (prop.type === 'goblet') {
        const goblet = createPurimGobletDisplay(this.materials);
        goblet.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(goblet);
      } else if (prop.type === 'hamantaschen') {
        const pastry = createHamantaschenDisplay(this.materials);
        pastry.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(pastry);
      } else if (prop.type === 'gardenTree') {
        const tree = createGardenMyrtleTree(this.materials);
        tree.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(tree);
      } else if (prop.type === 'fountain') {
        const fountain = createGardenFountain(this.materials);
        fountain.group.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(fountain.group);
        this.fountains.push(fountain);
      } else if (prop.type === 'tapestry' && prop.facing) {
        const zIdx = getZoneIndexForZ(prop.worldZ);
        const isBlueTheme = zIdx === 3 || zIdx === 7;
        const tap = createWallTapestry(prop.facing, this.materials, isBlueTheme);
        tap.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(tap);
      } else if (prop.type === 'banquetTable') {
        const table = createBanquetTable(this.materials);
        table.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(table);
      } else if (prop.type === 'treasureChest') {
        const chest = createTreasureChest(this.materials);
        chest.position.set(prop.worldX, 0, prop.worldZ);
        this.scene.add(chest);
      } else if (prop.type === 'torch' && prop.facing) {
        const torch = createWallTorch(
          prop.worldX,
          prop.worldZ,
          prop.facing,
          this.materials,
          torchIdx++ * 1.37
        );
        this.scene.add(torch.group);
        this.torches.push(torch);
      }
    }

    // Build climbable wooden crates, marble plinths, and golden balconies in Zones 1 & 4
    for (const plat of CLIMB_PLATFORMS) {
      const mesh = createClimbPlatformMesh(plat, this.materials);
      this.scene.add(mesh);
    }
  }

  private buildConfettiPool(count: number): THREE.InstancedMesh {
    const geo = new THREE.BoxGeometry(0.18, 0.02, 0.11);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.25,
      emissive: 0x221808,
      emissiveIntensity: 0.3,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    mesh.visible = false;

    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, _confettiColors[i % _confettiColors.length]);
      _dummy.position.set(0, -20, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      this.confettiPieces.push({
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        active: false,
      });
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }

  private buildSparklePool(count: number): THREE.InstancedMesh {
    const geo = new THREE.OctahedronGeometry(0.12, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    mesh.visible = false;

    for (let i = 0; i < count; i++) {
      _dummy.position.set(0, -20, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      this.sparklePieces.push({
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
      });
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  public startNewRun(): void {
    this.mode = 'playing';
    this.playerX = PLAYER_SPAWN.x;
    this.playerZ = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.yaw;
    this.targetYaw = PLAYER_SPAWN.yaw;
    this.playerPitch = 0;
    this.targetPitch = 0;
    this.walkDistance = 0;
    this.cameraShake = 0;
    this.throneReached = false;
    this.unlockedGates = GATES.map(() => false);
    this.secretDoorOpen = false;
    this.secretDoorProgress = 0;
    this.secretDoorMesh.position.set(
      SECRET_ROOM.doorWorldX,
      WALL_HEIGHT / 2,
      SECRET_ROOM.doorWorldZ
    );
    this.secretButtonRig.pressed = false;
    this.secretButtonRig.buttonCore.position.x = 0.1;
    this.secretButtonRig.glowRing.visible = true;
    this.secretTreasureRig.collected = false;
    this.secretTreasureRig.group.visible = true;

    this.verticalState = createInitialVerticalState();
    this.pendingJumpPress = false;
    this.clearHeldInputs();

    // Reset gates & scrolls visually
    for (const gate of this.gates) {
      gate.isUnlocked = false;
      gate.openProgress = 0;
      gate.leftWing.position.x = 0;
      gate.rightWing.position.x = 0;
      gate.lockGroup.visible = true;
      gate.lockGroup.scale.set(1, 1, 1);
    }

    for (const scroll of this.scrolls) {
      scroll.collected = false;
      scroll.group.visible = true;
      scroll.spinner.scale.set(1, 1, 1);
    }

    for (const orn of this.ornaments) {
      orn.collected = false;
      orn.group.visible = true;
    }

    for (const npc of this.npcs) {
      npc.talked = false;
      npc.speechMarker.scale.set(1, 1, 1);
    }

    this.confettiActive = false;
    this.confettiMesh.visible = false;
    this.sparkleActive = false;
    this.sparkleMesh.visible = false;

    this.lastNearbyScrollId = null;
    this.lastElevatedScrollHintId = null;
    this.lastNearbyNpcId = null;
    this.lastNearLockedGateId = null;
    this.lastNearSecretButton = false;
    this.lastZoneIndex = 0;
    this.callbacks.onNearbyScrollChange(null);
    this.callbacks.onElevatedScrollHintChange(null);
    this.callbacks.onNearbyNpcChange(null);
    this.callbacks.onNearLockedGateChange(null);
    this.callbacks.onNearbySecretButtonChange(false);
    this.callbacks.onZoneChange(0);
    this.emitTelemetry();
  }

  public activateSecretButton(): void {
    if (this.secretDoorOpen) return;
    this.secretDoorOpen = true;
    this.secretButtonRig.pressed = true;
    this.secretButtonRig.buttonCore.position.x = 0.03;
    this.secretButtonRig.glowRing.visible = false;
    this.cameraShake = 0.42;
    this.triggerGateSparkles(SECRET_ROOM.doorWorldX + 1.1, 2.2, SECRET_ROOM.doorWorldZ);
    palaceAudio.playSecretDoorOpen();

    if (this.lastNearSecretButton) {
      this.lastNearSecretButton = false;
      this.callbacks.onNearbySecretButtonChange(false);
    }
    this.callbacks.onSecretDoorOpened();
    this.emitTelemetry();
  }

  public markNpcTalked(npcId: number): void {
    const npc = this.npcs[npcId];
    if (npc) {
      npc.talked = true;
      npc.speechMarker.scale.set(0.68, 0.68, 0.68);
    }
  }

  public setMode(mode: 'title' | 'playing' | 'frozen' | 'victory'): void {
    this.mode = mode;
    if (mode !== 'playing') {
      this.clearHeldInputs();
    }
  }

  public collectScrollOnly(scrollId: number): void {
    if (scrollId < 0 || scrollId >= this.scrolls.length) return;
    this.scrolls[scrollId].collected = true;
    this.scrolls[scrollId].group.visible = false;

    if (this.lastNearbyScrollId === scrollId) {
      this.lastNearbyScrollId = null;
      this.callbacks.onNearbyScrollChange(null);
    }
  }

  public unlockGateOnly(gateId: number): void {
    const gate = this.gates[gateId];
    if (gate && !gate.isUnlocked) {
      gate.isUnlocked = true;
      this.unlockedGates[gateId] = true;
      this.cameraShake = 0.35;
      this.triggerGateSparkles(GATES[gateId].worldX, 2.4, GATES[gateId].worldZ);
      palaceAudio.playGateOpen();
    }

    if (this.lastNearLockedGateId === gateId) {
      this.lastNearLockedGateId = null;
      this.callbacks.onNearLockedGateChange(null);
    }
  }

  public unlockScrollAndGate(scrollId: number): void {
    this.collectScrollOnly(scrollId);
    this.unlockGateOnly(scrollId);
  }

  public setTouchControl(key: keyof TouchControlsState, pressed: boolean): void {
    if (key === 'jump' && pressed && !this.touchState.jump && this.mode === 'playing') {
      this.pendingJumpPress = true;
    }
    this.touchState[key] = pressed;
  }

  public triggerVictoryConfetti(): void {
    this.confettiActive = true;
    this.confettiMesh.visible = true;
    const cx = THRONE_POS.x;
    const cz = THRONE_POS.z + 1.4;

    for (let i = 0; i < this.confettiPieces.length; i++) {
      const p = this.confettiPieces[i];
      p.x = cx + (Math.random() - 0.5) * 9.5;
      p.y = 3.6 + Math.random() * 2.2;
      p.z = cz + (Math.random() - 0.5) * 8.0;
      p.vx = (Math.random() - 0.5) * 2.8;
      p.vy = 1.4 + Math.random() * 2.6;
      p.vz = (Math.random() - 0.5) * 2.8;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.vrx = (Math.random() - 0.5) * 7;
      p.vry = (Math.random() - 0.5) * 7;
      p.vrz = (Math.random() - 0.5) * 7;
      p.active = true;
    }
  }

  private triggerGateSparkles(x: number, y: number, z: number): void {
    this.sparkleActive = true;
    this.sparkleMesh.visible = true;
    for (let i = 0; i < this.sparklePieces.length; i++) {
      const s = this.sparklePieces[i];
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 3.2;
      s.x = x + (Math.random() - 0.5) * 1.4;
      s.y = y + (Math.random() - 0.5) * 1.2;
      s.z = z + (Math.random() - 0.5) * 0.6;
      s.vx = Math.cos(angle) * speed;
      s.vy = 0.8 + Math.random() * 2.8;
      s.vz = Math.sin(angle) * speed;
      s.life = 0;
      s.maxLife = 0.65 + Math.random() * 0.55;
    }
  }

  public clearHeldInputs(): void {
    this.keysHeld.clear();
    this.touchState.forward = false;
    this.touchState.backward = false;
    this.touchState.turnLeft = false;
    this.touchState.turnRight = false;
    this.touchState.jump = false;
    this.pendingJumpPress = false;
    this.isDragging = false;
    if (this.renderer?.domElement) {
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.mode !== 'playing') return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keysHeld.add(e.code);

    // Space = Jump (edge-triggered with jump buffer in physics loop)
    if (e.code === 'Space' && !e.repeat) {
      this.pendingJumpPress = true;
    }

    // E = Open nearby Scroll, press Golden Secret Button, or talk to nearby NPC
    if (e.code === 'KeyE' && !e.repeat) {
      if (this.lastNearbyScrollId !== null) {
        this.callbacks.onRequestOpenScroll(this.lastNearbyScrollId);
      } else if (this.lastNearSecretButton && !this.secretDoorOpen) {
        this.activateSecretButton();
      } else if (this.lastNearbyNpcId !== null) {
        this.callbacks.onRequestTalkNpc(this.lastNearbyNpcId);
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.mode !== 'playing') return;
    this.isDragging = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.style.cursor = 'grabbing';
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.isDragging || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.dragMoved = true;
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    // Natural drag-to-look without forced Pointer Lock
    this.targetYaw -= dx * 0.0052;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - dy * 0.0036,
      -0.36,
      0.36
    );
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.renderer.domElement.style.cursor = 'grab';

    // If user clicked/tapped without dragging, raycast against scrolls & Purim NPCs
    if (!this.dragMoved && this.mode === 'playing') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_rayMouse, this.camera);
      _raycaster.far = 16.0;

      const scrollHits = _raycaster.intersectObjects(this.scrollHitProxies, false);
      if (scrollHits.length > 0) {
        const scrollId = scrollHits[0].object.userData.scrollId as number;
        const rig = this.scrolls[scrollId];
        const sDef = SCROLLS[scrollId];
        if (rig && !rig.collected && sDef) {
          // Elevated scrolls require climbing onto the platform/balcony first!
          if (Math.abs(this.verticalState.feetY - sDef.elevationY) <= 1.25) {
            this.callbacks.onRequestOpenScroll(scrollId);
          } else {
            this.lastElevatedScrollHintId = scrollId;
            this.callbacks.onElevatedScrollHintChange(scrollId);
          }
          return;
        }
      }

      // Check clicking the recessed Golden Secret Wall Button (Zone 4)
      if (!this.secretDoorOpen) {
        const btnHits = _raycaster.intersectObject(this.secretButtonRig.hitProxy, false);
        if (btnHits.length > 0 && btnHits[0].distance <= 6.8) {
          this.activateSecretButton();
          return;
        }
      }

      const npcHits = _raycaster.intersectObjects(this.npcHitProxies, false);
      if (npcHits.length > 0) {
        const npcId = npcHits[0].object.userData.npcId as number;
        if (this.npcs[npcId]) {
          this.callbacks.onRequestTalkNpc(npcId);
        }
      }
    }
  }

  private emitTelemetry(): void {
    this.callbacks.onTelemetry({
      x: this.playerX,
      z: this.playerZ,
      yaw: this.playerYaw,
      zoneIndex: this.lastZoneIndex,
      nearbyScrollId: this.lastNearbyScrollId,
      nearbyNpcId: this.lastNearbyNpcId,
      nearLockedGateId: this.lastNearLockedGateId,
      secretDoorOpen: this.secretDoorOpen,
      secretTreasureCollected: this.secretTreasureRig?.collected ?? false,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(immediate = false): void {
    if (this.disposed) return;
    if (immediate) {
      this.frameId = requestAnimationFrame(() => this.tick());
    } else if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastTimeMs) / 1000);
    this.lastTimeMs = nowMs;

    // Sub-step clamped to <= 0.05s per physics step so collision never tunnels
    // while real-time movement speed stays consistent even on software WebGL
    const totalStep = Math.min(rawDt, 0.25);
    let remaining = totalStep;
    while (remaining > 0.0001) {
      const dt = Math.min(remaining, 0.05);
      remaining -= dt;
      this.elapsedTime += dt;

      this.updateAmbientWorld(dt);

      if (this.mode === 'title') {
        this.updateTitleCamera();
      } else if (this.mode === 'playing') {
        this.updatePlayerMovement(dt);
      } else if (this.mode === 'victory') {
        this.updateVictoryCamera(dt);
      }
    }

    this.updateDynamicLights();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame(false);
  }

  private updateTitleCamera(): void {
    // Atmospheric live palace camera tour sweeping gently down the sunlit Entrance Hall
    const t = this.elapsedTime * 0.24;
    const camX = PLAYER_SPAWN.x + Math.sin(t) * 2.2;
    const camZ = 66.0 * TILE_SIZE - (Math.sin(t * 0.7) * 0.5 + 0.5) * 4.5;
    const camY = 2.55 + Math.sin(t * 1.4) * 0.18;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(
      PLAYER_SPAWN.x + Math.sin(t * 0.5) * 1.6,
      1.95,
      61.5 * TILE_SIZE
    );
  }

  private updateVictoryCamera(dt: number): void {
    // Gentle celebratory orbit admiring King Achashverosh's Throne & falling 3D confetti
    const angle = this.elapsedTime * 0.35;
    const targetX = THRONE_POS.x + Math.sin(angle) * 4.2;
    const targetZ = THRONE_POS.z + 4.4 + Math.cos(angle) * 0.8;
    const alpha = 1 - Math.exp(-3.2 * dt);
    this.camera.position.x += (targetX - this.camera.position.x) * alpha;
    this.camera.position.y += (2.35 - this.camera.position.y) * alpha;
    this.camera.position.z += (targetZ - this.camera.position.z) * alpha;
    this.camera.lookAt(THRONE_POS.x, 1.85, THRONE_POS.z - 0.5);
  }

  private updatePlayerMovement(dt: number): void {
    const moveForward =
      this.keysHeld.has('ArrowUp') ||
      this.keysHeld.has('KeyW') ||
      this.touchState.forward;
    const moveBackward =
      this.keysHeld.has('ArrowDown') ||
      this.keysHeld.has('KeyS') ||
      this.touchState.backward;
    const turnLeft =
      this.keysHeld.has('ArrowLeft') ||
      this.keysHeld.has('KeyA') ||
      this.touchState.turnLeft;
    const turnRight =
      this.keysHeld.has('ArrowRight') ||
      this.keysHeld.has('KeyD') ||
      this.touchState.turnRight;

    const turnSpeed = 2.05;
    if (turnLeft) this.targetYaw += turnSpeed * dt;
    if (turnRight) this.targetYaw -= turnSpeed * dt;

    // Smooth exponential camera rotation damping
    const rotAlpha = 1 - Math.exp(-14 * dt);
    this.playerYaw += (this.targetYaw - this.playerYaw) * rotAlpha;
    this.playerPitch += (this.targetPitch - this.playerPitch) * rotAlpha;

    const moveInput = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
    const moveSpeed = 6.2;

    if (moveInput !== 0) {
      const forwardX = -Math.sin(this.playerYaw);
      const forwardZ = -Math.cos(this.playerYaw);
      const nextX = this.playerX + forwardX * moveInput * moveSpeed * dt;
      const nextZ = this.playerZ + forwardZ * moveInput * moveSpeed * dt;
      const resolved = resolveMovementCollision3D(
        nextX,
        nextZ,
        this.verticalState.feetY,
        this.unlockedGates,
        undefined,
        this.secretDoorOpen
      );

      const movedDist = Math.hypot(resolved.x - this.playerX, resolved.z - this.playerZ);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      if (movedDist > 0.005 && this.verticalState.grounded) {
        this.walkDistance += movedDist;
        palaceAudio.playFootstep(
          this.verticalState.feetY < 0.05 &&
            isWorldPosOnCarpet(this.playerX, this.playerZ)
        );
      }
    }

    // Step 3D vertical jump, gravity, and platform landing physics
    const jumpEdge = this.pendingJumpPress;
    this.pendingJumpPress = false;
    const vertResult = stepVerticalPhysics(
      this.verticalState,
      this.playerX,
      this.playerZ,
      jumpEdge,
      dt
    );
    this.verticalState = vertResult.state;
    if (vertResult.jumped) {
      palaceAudio.playJump();
    }
    if (vertResult.landed) {
      palaceAudio.playLand(vertResult.landedSurface === 'crate');
    }

    // Distance-synced gentle walk bob (paused while airborne)
    const bobOffset = this.verticalState.grounded
      ? Math.sin(this.walkDistance * 2.4) * 0.045
      : 0;

    // Decaying trauma^2 camera shake on gate unlock
    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0.001) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.1);
      const s = this.cameraShake * this.cameraShake * 0.14;
      shakeX = (Math.random() - 0.5) * s;
      shakeY = (Math.random() - 0.5) * s;
    }

    this.camera.position.set(
      this.playerX + shakeX,
      this.verticalState.feetY + PLAYER_EYE_HEIGHT + bobOffset + shakeY,
      this.playerZ
    );
    this.camera.rotation.set(this.playerPitch, this.playerYaw, 0);

    // Check zone change
    const zoneIdx = getZoneIndexForZ(this.playerZ);
    if (zoneIdx !== this.lastZoneIndex) {
      this.lastZoneIndex = zoneIdx;
      this.callbacks.onZoneChange(zoneIdx);
    }

    // Check proximity to nearest uncollected scroll (with vertical elevation check for high scrolls!)
    let closestScroll: number | null = null;
    let closestScrollDist = 5.8;
    let elevatedHintId: number | null = null;

    for (const sDef of SCROLLS) {
      if (this.scrolls[sDef.id].collected) continue;
      const d = Math.hypot(this.playerX - sDef.worldX, this.playerZ - sDef.worldZ);
      const heightDiff = Math.abs(this.verticalState.feetY - sDef.elevationY);
      if (d < closestScrollDist && heightDiff <= 1.25) {
        closestScrollDist = d;
        closestScroll = sDef.id;
      } else if (d < 7.2 && sDef.elevationY > 0.5 && heightDiff > 1.25) {
        elevatedHintId = sDef.id;
      }
    }
    if (closestScroll !== null) {
      elevatedHintId = null;
    }
    if (closestScroll !== this.lastNearbyScrollId) {
      this.lastNearbyScrollId = closestScroll;
      this.callbacks.onNearbyScrollChange(closestScroll);
    }
    if (elevatedHintId !== this.lastElevatedScrollHintId) {
      this.lastElevatedScrollHintId = elevatedHintId;
      this.callbacks.onElevatedScrollHintChange(elevatedHintId);
    }

    // Check proximity to nearest Purim Character NPC (within NPC_INTERACT_RADIUS)
    let closestNpc: number | null = null;
    let closestNpcDist = NPC_INTERACT_RADIUS;
    for (const nDef of PALACE_NPCS) {
      const d = Math.hypot(this.playerX - nDef.worldX, this.playerZ - nDef.worldZ);
      if (d < closestNpcDist) {
        closestNpcDist = d;
        closestNpc = nDef.id;
      }
    }
    if (closestNpc !== this.lastNearbyNpcId) {
      this.lastNearbyNpcId = closestNpc;
      this.callbacks.onNearbyNpcChange(closestNpc);
    }

    // Check proximity to a locked golden gate (to show a helpful hint to find the scroll!)
    let nearGate: number | null = null;
    for (const gDef of GATES) {
      if (this.unlockedGates[gDef.id]) continue;
      const d = Math.hypot(this.playerX - gDef.worldX, this.playerZ - gDef.worldZ);
      if (d < 3.4) {
        nearGate = gDef.id;
        break;
      }
    }
    if (nearGate !== this.lastNearLockedGateId) {
      this.lastNearLockedGateId = nearGate;
      this.callbacks.onNearLockedGateChange(nearGate);
    }

    // Check auto-collection of hidden Purim ornaments in maze corners (within 2.7m)
    for (const ornDef of HIDDEN_ORNAMENTS) {
      const rig = this.ornaments[ornDef.id];
      if (!rig || rig.collected) continue;
      const d = Math.hypot(this.playerX - ornDef.worldX, this.playerZ - ornDef.worldZ);
      if (d < 2.7) {
        rig.collected = true;
        rig.group.visible = false;
        this.triggerGateSparkles(ornDef.worldX, 1.35, ornDef.worldZ);
        palaceAudio.playOrnamentCollect();
        this.callbacks.onCollectOrnament(ornDef.id);
      }
    }

    // Check proximity to Secret Golden Wall Button (Zone 4)
    const distSecretBtn = Math.hypot(
      this.playerX - SECRET_ROOM.buttonWorldX,
      this.playerZ - SECRET_ROOM.buttonWorldZ
    );
    const nearSecretBtn = !this.secretDoorOpen && distSecretBtn < SECRET_ROOM.buttonInteractRadius;
    if (nearSecretBtn !== this.lastNearSecretButton) {
      this.lastNearSecretButton = nearSecretBtn;
      this.callbacks.onNearbySecretButtonChange(nearSecretBtn);
    }

    // Check auto-collection of Rare Shushan Crown Treasure inside the Secret Room
    if (this.secretDoorOpen && !this.secretTreasureRig.collected) {
      const dTreasure = Math.hypot(
        this.playerX - SECRET_ROOM.treasureWorldX,
        this.playerZ - SECRET_ROOM.treasureWorldZ
      );
      if (dTreasure < 2.7) {
        this.secretTreasureRig.collected = true;
        this.secretTreasureRig.group.visible = false;
        this.triggerGateSparkles(
          SECRET_ROOM.treasureWorldX,
          1.45,
          SECRET_ROOM.treasureWorldZ
        );
        palaceAudio.playOrnamentCollect();
        this.callbacks.onCollectSecretTreasure();
        this.emitTelemetry();
      }
    }

    // Check reaching King Achashverosh's Throne!
    if (!this.throneReached) {
      const distToThrone = Math.hypot(
        this.playerX - THRONE_POS.x,
        this.playerZ - THRONE_POS.z
      );
      if (distToThrone < THRONE_TRIGGER_RADIUS) {
        this.throneReached = true;
        this.mode = 'victory';
        this.clearHeldInputs();
        this.triggerVictoryConfetti();
        this.callbacks.onReachThrone();
      }
    }

    // Push smooth telemetry (~15Hz) for 2D MiniMap canvas
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.065) {
      this.telemetryTimer = 0;
      this.emitTelemetry();
    }
  }

  private updateAmbientWorld(dt: number): void {
    const t = this.elapsedTime;

    // Animate floating golden scrolls (bob, rotate, pulse halo)
    for (const scroll of this.scrolls) {
      if (scroll.collected) continue;
      scroll.spinner.rotation.y = t * 1.4 + scroll.id * 0.9;
      scroll.spinner.position.y = 1.55 + Math.sin(t * 2.5 + scroll.id) * 0.18;
      scroll.halo.rotation.z = t * 1.9;
      scroll.halo.rotation.x = Math.PI * 0.25 + Math.sin(t * 1.8) * 0.22;
    }

    // Animate hidden collectible Purim ornaments
    for (const orn of this.ornaments) {
      if (orn.collected) continue;
      orn.spinner.rotation.y = t * 1.9 + orn.id * 1.2;
      orn.spinner.position.y = 1.25 + Math.sin(t * 3.1 + orn.id) * 0.14;
      orn.ring.rotation.z = -t * 2.2;
    }

    // Animate Purim Character NPCs: soft breathing, weight sway, proximity hand-waving,
    // animated held props (scroll/scepter), and proximity-fading Hebrew nameplates
    const dampBlend = 1 - Math.exp(-5.5 * dt);
    const dampPlate = 1 - Math.exp(-6.5 * dt);
    const refX = this.mode === 'title' ? this.camera.position.x : this.playerX;
    const refZ = this.mode === 'title' ? this.camera.position.z : this.playerZ;

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const def = PALACE_NPCS[i];
      const ph = npc.phaseOffset;

      const dist = Math.hypot(refX - def.worldX, refZ - def.worldZ);
      const isNearWave = dist < 8.5;
      const isNearPlate = dist < 9.5;

      // Smooth exponential blending for wave greeting & nameplate fade (zero popping)
      npc.waveBlend += ((isNearWave ? 1 : 0) - npc.waveBlend) * dampBlend;
      npc.nameplateOpacity += ((isNearPlate ? 1 : 0) - npc.nameplateOpacity) * dampPlate;

      // Soft torso breathing & natural idle weight sway
      const breath = Math.sin(t * 2.1 + ph);
      npc.bodyGroup.position.y = breath * 0.024;
      npc.bodyGroup.scale.y = 1 + breath * 0.012;
      npc.bodyGroup.rotation.z = Math.sin(t * 1.25 + ph) * 0.026;

      // Friendly head nod & subtle gaze movement
      npc.headGroup.rotation.y = Math.sin(t * 1.15 + ph) * 0.14 * (1 - npc.waveBlend * 0.45);
      npc.headGroup.rotation.x =
        Math.sin(t * 2.4 + ph) * 0.045 + npc.waveBlend * Math.sin(t * 3.6 + ph) * 0.055;
      npc.headGroup.rotation.z = npc.waveBlend * Math.sin(t * 2.2 + ph) * 0.05;

      // Left arm shoulder-pivoted wave greeting when approaching, gentle idle swing otherwise
      const idleLeftZ = -0.14 + Math.sin(t * 1.6 + ph) * 0.05;
      const idleLeftX = -0.1 + Math.cos(t * 1.3 + ph) * 0.05;
      const waveLeftZ = -2.25 + Math.sin(t * 6.8 + ph) * 0.34;
      const waveLeftX = -0.35 + Math.cos(t * 6.8 + ph) * 0.12;
      npc.leftArmPivot.rotation.z = idleLeftZ + (waveLeftZ - idleLeftZ) * npc.waveBlend;
      npc.leftArmPivot.rotation.x = idleLeftX + (waveLeftX - idleLeftX) * npc.waveBlend;

      // Right arm & held prop (Mordechai/Hatach scroll or Queen Esther's scepter)
      npc.rightArmPivot.rotation.z = 0.14 + Math.sin(t * 1.5 + ph + 1) * 0.04;
      npc.rightArmPivot.rotation.x =
        -0.32 - npc.waveBlend * 0.24 + Math.sin(t * 2.0 + ph) * 0.07;
      if (npc.propGroup) {
        npc.propGroup.rotation.z = Math.sin(t * 2.4 + ph) * 0.09;
        npc.propGroup.rotation.x = Math.cos(t * 1.9 + ph) * 0.07;
      }

      // Speech gem hover
      npc.speechMarker.position.y = 2.38 + Math.sin(t * 2.8 + i) * 0.08;
      npc.speechMarker.rotation.y = t * 1.6 + i;

      // Floating Hebrew nameplate opacity & gentle float
      const plateMat = npc.nameplateSprite.material as THREE.SpriteMaterial;
      plateMat.opacity = npc.nameplateOpacity;
      npc.nameplateSprite.visible = npc.nameplateOpacity > 0.02;
      npc.nameplateSprite.position.y = 2.92 + Math.sin(t * 2.1 + ph) * 0.035;

      // Turn warmly toward the player when within 9 meters
      const desiredYaw =
        dist < 9.0
          ? Math.atan2(refX - def.worldX, refZ - def.worldZ)
          : npc.baseYaw;
      let diff = desiredYaw - npc.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.group.rotation.y += diff * Math.min(1, dt * 4.5);
    }

    // Animate seated King Achashverosh welcoming the player on the Throne!
    const distToKing = Math.hypot(refX - THRONE_POS.x, refZ - THRONE_POS.z);
    const kingGreeting = this.mode === 'victory' || distToKing < 13.5;
    this.kingRig.greetBlend += ((kingGreeting ? 1 : 0) - this.kingRig.greetBlend) * dampBlend;
    this.kingRig.nameplateOpacity +=
      ((kingGreeting ? 1 : 0) - this.kingRig.nameplateOpacity) * dampPlate;

    const kBreath = Math.sin(t * 1.85);
    this.kingRig.bodyGroup.position.y = kBreath * 0.02;
    this.kingRig.bodyGroup.scale.y = 1 + kBreath * 0.01;
    this.kingRig.headGroup.rotation.y = Math.sin(t * 1.05) * 0.14;
    this.kingRig.headGroup.rotation.x =
      Math.sin(t * 2.2) * 0.04 + this.kingRig.greetBlend * 0.06;

    // King's left arm waves warmly, right arm extends the Golden Royal Scepter in welcome!
    const kingWaveSpeed = this.mode === 'victory' ? 7.4 : 5.4;
    const kIdleL = -0.18 + Math.sin(t * 1.4) * 0.04;
    const kWaveL = -2.2 + Math.sin(t * kingWaveSpeed) * 0.36;
    this.kingRig.leftArmPivot.rotation.z =
      kIdleL + (kWaveL - kIdleL) * this.kingRig.greetBlend;
    this.kingRig.leftArmPivot.rotation.x = -0.25 - this.kingRig.greetBlend * 0.25;

    this.kingRig.rightArmPivot.rotation.x =
      -0.18 - this.kingRig.greetBlend * 0.52 + Math.sin(t * 2.1) * 0.06;
    this.kingRig.rightArmPivot.rotation.z = 0.12 + Math.sin(t * 1.7) * 0.05;
    this.kingRig.scepterGroup.rotation.z = Math.sin(t * 2.3) * 0.08;

    const kingPlateMat = this.kingRig.nameplateSprite.material as THREE.SpriteMaterial;
    kingPlateMat.opacity = this.kingRig.nameplateOpacity;
    this.kingRig.nameplateSprite.visible = this.kingRig.nameplateOpacity > 0.02;
    this.kingRig.nameplateSprite.position.y = 2.04 + Math.sin(t * 1.9) * 0.035;

    // Animate Zone 1 garden fountain sparkling water ring
    for (const f of this.fountains) {
      const pulse = 0.92 + Math.sin(t * 4.2) * 0.12;
      f.waterRing.scale.set(pulse, pulse, 1);
      f.waterRing.position.y = 1.96 + Math.sin(t * 5.0) * 0.06;
    }

    // Animate sliding golden gates smoothly
    for (const gate of this.gates) {
      if (gate.isUnlocked && gate.openProgress < 1) {
        gate.openProgress = Math.min(1, gate.openProgress + dt * 0.85);
        // Smooth ease-out cubic
        const ease = 1 - Math.pow(1 - gate.openProgress, 3);
        const shift = ease * gate.wingTravel;
        gate.leftWing.position.x = -shift;
        gate.rightWing.position.x = shift;

        const lockScale = Math.max(0.001, 1 - ease * 1.8);
        gate.lockGroup.scale.set(lockScale, lockScale, lockScale);
        if (ease > 0.55) {
          gate.lockGroup.visible = false;
        }
      } else if (!gate.isUnlocked) {
        // Gentle shimmer on locked padlock
        gate.lockGroup.position.y = 2.35 + Math.sin(t * 2.2) * 0.05;
      }
    }

    // Animate Secret Room stone door sliding seamlessly into adjacent wall, plus button & treasure shimmer
    if (this.secretDoorOpen && this.secretDoorProgress < 1) {
      this.secretDoorProgress = Math.min(1, this.secretDoorProgress + dt * 0.75);
      const ease = 1 - Math.pow(1 - this.secretDoorProgress, 3);
      this.secretDoorMesh.position.z =
        SECRET_ROOM.doorWorldZ - ease * (TILE_SIZE * 0.96);
    }
    if (!this.secretButtonRig.pressed) {
      const s = 0.94 + Math.sin(t * 3.4) * 0.09;
      this.secretButtonRig.glowRing.scale.set(s, s, 1);
    }
    if (!this.secretTreasureRig.collected) {
      this.secretTreasureRig.spinner.rotation.y = t * 1.8;
      this.secretTreasureRig.spinner.position.y = 1.35 + Math.sin(t * 2.8) * 0.14;
      this.secretTreasureRig.halo.rotation.z = -t * 1.9;
      this.secretTreasureRig.halo.rotation.x = Math.PI * 0.2 + Math.sin(t * 1.6) * 0.2;
    }

    // Flicker wall torches organically
    for (const torch of this.torches) {
      const f =
        0.88 +
        Math.sin(t * 9.5 + torch.phase) * 0.1 +
        Math.sin(t * 15.2 + torch.phase * 1.7) * 0.06;
      torch.flameOuter.scale.set(1, f, 1);
      torch.flameInner.scale.set(1, 0.9 + (f - 0.88) * 1.2, 1);
    }

    // Rotate floating royal crown emblem above seated King Achashverosh
    this.throneRig.crownEmblem.rotation.y = t * 1.1;
    this.throneRig.crownEmblem.position.y = 3.58 + Math.sin(t * 2.1) * 0.12;

    // Update pooled gate sparkles
    if (this.sparkleActive) {
      let anyAlive = false;
      for (let i = 0; i < this.sparklePieces.length; i++) {
        const s = this.sparklePieces[i];
        s.life += dt;
        if (s.life < s.maxLife) {
          anyAlive = true;
          s.vy -= 4.2 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;
          const sc = 1 - s.life / s.maxLife;
          _dummy.position.set(s.x, s.y, s.z);
          _dummy.rotation.set(s.life * 6, s.life * 5, 0);
          _dummy.scale.set(sc, sc, sc);
        } else {
          _dummy.position.set(0, -20, 0);
          _dummy.scale.set(0.001, 0.001, 0.001);
        }
        _dummy.updateMatrix();
        this.sparkleMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.sparkleMesh.instanceMatrix.needsUpdate = true;
      if (!anyAlive) {
        this.sparkleActive = false;
        this.sparkleMesh.visible = false;
      }
    }

    // Update pooled 3D Victory Confetti
    if (this.confettiActive) {
      for (let i = 0; i < this.confettiPieces.length; i++) {
        const p = this.confettiPieces[i];
        if (!p.active) continue;
        p.vy -= 2.4 * dt;
        if (p.vy < -1.8) p.vy = -1.8; // Gentle papery flutter terminal velocity
        p.x += (p.vx + Math.sin(t * 3 + i) * 0.55) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(t * 2.7 + i) * 0.55) * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;

        // Continuously recycle confetti overhead during victory celebration!
        if (p.y < 0.1) {
          p.x = THRONE_POS.x + (Math.random() - 0.5) * 9.5;
          p.y = 4.6 + Math.random() * 1.4;
          p.z = THRONE_POS.z + 1.2 + (Math.random() - 0.5) * 8.0;
          p.vy = -0.3 - Math.random() * 0.6;
        }

        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.rx, p.ry, p.rz);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.confettiMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateDynamicLights(): void {
    // Assign the 4 flickering PointLights to the 4 torches closest to the active camera
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;

    // Lightweight selection of top 4 closest torches without allocating new arrays
    const bestIdx = [-1, -1, -1, -1];
    const bestDist = [Infinity, Infinity, Infinity, Infinity];

    for (let i = 0; i < this.torches.length; i++) {
      const pos = this.torches[i].worldPos;
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dSq = dx * dx + dz * dz;

      for (let slot = 0; slot < 4; slot++) {
        if (dSq < bestDist[slot]) {
          for (let shift = 3; shift > slot; shift--) {
            bestDist[shift] = bestDist[shift - 1];
            bestIdx[shift] = bestIdx[shift - 1];
          }
          bestDist[slot] = dSq;
          bestIdx[slot] = i;
          break;
        }
      }
    }

    const t = this.elapsedTime;
    for (let slot = 0; slot < 4; slot++) {
      const idx = bestIdx[slot];
      if (idx >= 0) {
        const torch = this.torches[idx];
        const light = this.torchLights[slot];
        light.position.copy(torch.worldPos);
        light.intensity =
          4.8 +
          Math.sin(t * 10.5 + torch.phase) * 0.9 +
          Math.sin(t * 17.3 + torch.phase) * 0.45;
      }
    }

    // Highlight nearest uncollected scroll with warm golden radiance
    let nextScrollIdx = -1;
    for (let i = 0; i < this.scrolls.length; i++) {
      if (!this.scrolls[i].collected) {
        nextScrollIdx = i;
        break;
      }
    }
    if (nextScrollIdx >= 0) {
      const sDef = SCROLLS[nextScrollIdx];
      this.scrollHighlightLight.visible = true;
      this.scrollHighlightLight.position.set(
        sDef.worldX,
        sDef.elevationY + 2.2,
        sDef.worldZ
      );
      this.scrollHighlightLight.intensity = 4.6 + Math.sin(t * 3.5) * 1.1;
    } else {
      // All scrolls collected — shine warmly on King Achashverosh's Throne!
      this.scrollHighlightLight.visible = true;
      this.scrollHighlightLight.position.set(THRONE_POS.x, 3.6, THRONE_POS.z + 0.5);
      this.scrollHighlightLight.intensity = 7.2 + Math.sin(t * 3.0) * 1.2;
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    this.renderer.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        const mat = obj.material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
    });

    this.envRT.dispose();
    this.textures.dispose();
    this.materials.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
