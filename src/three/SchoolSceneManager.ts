import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LANDMARKS, OVERVIEW_CAMERA } from '../data/schoolData';
import {
  buildAgriculturePlot,
  buildCanteen,
  buildChickenCoop,
  buildClassroomBuilding,
  buildEntranceAndFence,
  buildFlagpole,
  buildFootballField,
  buildInstancedTrees,
  buildLowPolyCar,
  buildPlayground,
  buildPrayerHall,
  buildRoadsAndCampusGround,
  buildStreetLamps,
  buildSurroundings,
  buildWestExitGate,
  createMaterials,
  type AnimatedObjects,
  type SceneMaterials,
} from './builders';

// Pre-allocated math helpers outside render loop (zero GC)
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _dayColor = new THREE.Color(0x74c7ff);
const _morningColor = new THREE.Color(0xbae6fd);
const _sunsetColor = new THREE.Color(0xfb9263);
const _twilightColor = new THREE.Color(0x273568);
const _nightColor = new THREE.Color(0x0b132b);
const _skyColor = new THREE.Color();

const _sunDayColor = new THREE.Color(0xfff7ed);
const _sunSunsetColor = new THREE.Color(0xff8c42);
const _moonLightColor = new THREE.Color(0x93c5fd);

export interface SceneCallbacks {
  onSelectLandmark: (landmarkId: string | null) => void;
  onContextLost: (lost: boolean) => void;
}

export class SchoolSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private pmremEnv: THREE.Texture;

  private mats: SceneMaterials;
  private nightLights: THREE.PointLight[] = [];
  private animObjs!: AnimatedObjects;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private labelElements = new Map<string, HTMLElement>();
  private labelWorldAnchors = new Map<string, THREE.Vector3>();
  private clickableObjects: THREE.Object3D[] = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private isFlying = false;
  private currentHour = 11.5;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // 1. Software WebGL detection
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Fog & RoomEnvironment
    this.scene = new THREE.Scene();
    this.scene.background = _dayColor.clone();
    this.fog = new THREE.FogExp2(0x74c7ff, 0.0042);
    this.scene.fog = this.fog;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnv;
    this.scene.environmentIntensity = 0.55;
    pmremGenerator.dispose();

    // 4. Camera & OrbitControls
    const aspect = Math.max(0.1, container.clientWidth / Math.max(1, container.clientHeight));
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.5, 380);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.85;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 135;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.screenSpacePanning = false;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Yield immediately to user drag/zoom
      this.isFlying = false;
    });

    // 5. Three-Point Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
    this.sunLight.position.set(42, 62, 36);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 180;
    const d = 56;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.rimLight.position.set(-40, 28, -45);
    this.scene.add(this.rimLight);

    // 6. Build Campus World
    this.mats = createMaterials();
    this.buildCampus();

    // Register landmark anchors for 3D->2D floating labels
    for (const lm of LANDMARKS) {
      this.labelWorldAnchors.set(lm.id, new THREE.Vector3(...lm.labelPosition));
    }

    // Apply initial daytime
    this.setTimeOfDay(this.currentHour);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind DOM events
    this.bindEvents();

    // Start render loop
    this.tick();
  }

  private buildCampus() {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Roads & Ground
    this.scene.add(buildRoadsAndCampusGround(maxAnisotropy));

    // Football Field & Flagpole (center axis x = 0)
    const field = buildFootballField(maxAnisotropy);
    field.position.set(0, 0, 20);
    this.scene.add(field);
    this.clickableObjects.push(field);

    const { group: poleGroup, flagMesh, basePositions } = buildFlagpole(maxAnisotropy);
    poleGroup.position.set(0, 0, 11.2);
    this.scene.add(poleGroup);
    this.clickableObjects.push(poleGroup);

    // Front Gate, Fence, School Sign & Left Exit Gate
    const entrance = buildEntranceAndFence(maxAnisotropy, this.mats);
    this.scene.add(entrance);
    this.clickableObjects.push(entrance);

    const westExit = buildWestExitGate();
    westExit.position.set(-25.5, 0, 31.6);
    westExit.rotation.y = Math.PI / 2;
    this.scene.add(westExit);
    this.clickableObjects.push(westExit);

    // Left Zone: อาคารโรงอาหาร (วางตรงแนวเหนือ-ใต้ ขนานห้องประชุมและสนาม)
    const canteen = buildCanteen(this.mats);
    canteen.position.set(-30.5, 0, 6.5);
    canteen.rotation.y = Math.PI / 2;
    this.scene.add(canteen);
    this.clickableObjects.push(canteen);

    // North of Canteen: อาคารละหมาด (หลังคาสีแดง)
    const prayerHall = buildPrayerHall(this.mats);
    prayerHall.position.set(-30.5, 0, -7.5);
    prayerHall.rotation.y = Math.PI / 2;
    this.scene.add(prayerHall);
    this.clickableObjects.push(prayerHall);

    // Center-Left: อาคารห้องประชุม (หลังคาสีน้ำเงิน)
    const hall = buildClassroomBuilding(
      {
        landmarkId: 'hall',
        width: 13.5,
        depth: 7.5,
        floors: 1,
        roofColor: 0x2563eb,
        accentColor: 0x1e40af,
        hasPortico: true,
      },
      this.mats,
    );
    hall.position.set(-17, 0, 0.5);
    this.scene.add(hall);
    this.clickableObjects.push(hall);

    // Center: อาคารเรียนสราญสุข (หลังคาสีเทา)
    const saransuk = buildClassroomBuilding(
      {
        landmarkId: 'saransuk',
        width: 16,
        depth: 7.0,
        floors: 1,
        roofColor: 0x7b8494,
        accentColor: 0x64748b,
      },
      this.mats,
    );
    saransuk.position.set(0, 0, 0.5);
    this.scene.add(saransuk);
    this.clickableObjects.push(saransuk);

    // Center-Right: อาคารเรียนแสงเทียน (หลังคาสีน้ำเงิน)
    const saengthian = buildClassroomBuilding(
      {
        landmarkId: 'saengthian',
        width: 12.5,
        depth: 7.0,
        floors: 1,
        roofColor: 0x2563eb,
        accentColor: 0x1d4ed8,
      },
      this.mats,
    );
    saengthian.position.set(16.5, 0, 0.5);
    this.scene.add(saengthian);
    this.clickableObjects.push(saengthian);

    // Right Zone: อาคารเรียนร่มฤดี (2 ชั้น หลังคาสีน้ำเงิน)
    const romruedi = buildClassroomBuilding(
      {
        landmarkId: 'romruedi',
        width: 20,
        depth: 7.2,
        floors: 2,
        roofColor: 0x2563eb,
        accentColor: 0x1d4ed8,
        hasEndStairs: true,
      },
      this.mats,
    );
    romruedi.position.set(34, 0, 16);
    romruedi.rotation.y = -Math.PI / 2;
    this.scene.add(romruedi);
    this.clickableObjects.push(romruedi);

    // Upper-Right Zone: อาคารอนุบาล (วางตรงแนวเดียวกับอาคารร่มฤดี) + Playground
    const anuban = buildClassroomBuilding(
      {
        landmarkId: 'anuban',
        width: 14,
        depth: 6.5,
        floors: 1,
        roofColor: 0x3b82f6,
        wallColor: 0xfef9c3,
        accentColor: 0xec4899,
      },
      this.mats,
    );
    anuban.position.set(31.5, 0, -13.5);
    anuban.rotation.y = -Math.PI / 2;
    this.scene.add(anuban);
    this.clickableObjects.push(anuban);

    const playground = buildPlayground();
    playground.position.set(19.5, 0, -15.0);
    this.scene.add(playground);
    this.clickableObjects.push(playground);

    // North of Kindergarten: อาคารเลี้ยงไก่
    const chickenCoop = buildChickenCoop(this.mats);
    chickenCoop.position.set(31.5, 0, -26.5);
    chickenCoop.rotation.y = -Math.PI / 2;
    this.scene.add(chickenCoop);
    this.clickableObjects.push(chickenCoop);

    // Inner Courtyard: แปลงเกษตรแนวยาวด้านหลังอาคารห้องประชุม สราญสุข และแสงเทียน
    const garden = buildAgriculturePlot();
    garden.position.set(0, 0, -8.5);
    this.scene.add(garden);
    this.clickableObjects.push(garden);

    // Back Zone (North): อาคารเรียนสาระวิโรจน์ (3 ชั้น หลังคาสีน้ำเงิน)
    const sarawirot = buildClassroomBuilding(
      {
        landmarkId: 'sarawirot',
        width: 34,
        depth: 8.6,
        floors: 3,
        roofColor: 0x1d4ed8,
        accentColor: 0x1e3a8a,
        hasPortico: true,
        hasEndStairs: true,
      },
      this.mats,
    );
    sarawirot.position.set(0, 0, -27.5);
    this.scene.add(sarawirot);
    this.clickableObjects.push(sarawirot);

    // Instanced Trees & StreetLamps
    this.scene.add(buildInstancedTrees());

    const { group: lampsGroup, nightLights } = buildStreetLamps(maxAnisotropy, this.mats);
    this.scene.add(lampsGroup);
    this.nightLights = nightLights;

    // Low-poly Car on Front Road
    const carGroup = buildLowPolyCar(this.mats);
    carGroup.position.set(0, 0.02, 37.8);
    this.scene.add(carGroup);

    // Surroundings: Hills, Distant Houses, Clouds, Stars, Moon, Sun
    const surroundings = buildSurroundings(maxAnisotropy, this.mats);
    this.scene.add(surroundings.group);

    this.animObjs = {
      flagMesh,
      flagBasePositions: basePositions,
      carGroup,
      clouds: surroundings.clouds,
      stars: surroundings.stars,
      starsMat: surroundings.starsMat,
      moonMesh: surroundings.moonMesh,
      sunDisc: surroundings.sunDisc,
    };
  }

  public registerLabelElement(id: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(id, el);
    } else {
      this.labelElements.delete(id);
    }
  }

  public focusLandmark(landmarkId: string | null) {
    if (!landmarkId) {
      _camGoalPos.set(...OVERVIEW_CAMERA.position);
      _camGoalTarget.set(...OVERVIEW_CAMERA.target);
      this.isFlying = true;
      return;
    }
    const lm = LANDMARKS.find((item) => item.id === landmarkId);
    if (!lm) return;

    _camGoalPos.set(...lm.cameraPosition);
    _camGoalTarget.set(...lm.targetPosition);
    this.isFlying = true;
  }

  public setTimeOfDay(hour: number) {
    this.currentHour = ((hour % 24) + 24) % 24;
    const h = this.currentHour;

    // Sun angle: 6:00 (sunrise East +X) -> 12:00 (overhead) -> 18:00 (sunset West -X)
    const dayProgress = (h - 6) / 12; // 0 at 6am, 0.5 at noon, 1 at 6pm
    const sunAngle = dayProgress * Math.PI;

    // Calculate night factor: 0 = full day, 1 = deep night
    let nightFactor = 0;
    if (h < 6) {
      nightFactor = 1;
    } else if (h < 7.5) {
      nightFactor = 1 - (h - 6) / 1.5;
    } else if (h <= 16.5) {
      nightFactor = 0;
    } else if (h <= 19.2) {
      nightFactor = (h - 16.5) / 2.7;
    } else {
      nightFactor = 1;
    }

    // Sunset warmth factor peaks around 17:45 and 06:30
    const sunsetPeak =
      Math.exp(-Math.pow((h - 17.75) / 0.9, 2)) +
      Math.exp(-Math.pow((h - 6.5) / 0.75, 2));
    const warmFactor = Math.min(1, sunsetPeak);

    // Sky color interpolation
    if (h >= 6 && h < 8.5) {
      _skyColor.copy(_nightColor).lerp(_morningColor, Math.min(1, (h - 5.8) / 2.2));
      _skyColor.lerp(_sunsetColor, warmFactor * 0.45);
    } else if (h >= 8.5 && h <= 16.5) {
      _skyColor.copy(_morningColor).lerp(_dayColor, Math.sin(((h - 8.5) / 8) * Math.PI));
    } else if (h > 16.5 && h <= 18.4) {
      const t = (h - 16.5) / 1.9;
      _skyColor.copy(_dayColor).lerp(_sunsetColor, Math.sin(t * Math.PI * 0.5));
    } else if (h > 18.4 && h <= 19.8) {
      const t = (h - 18.4) / 1.4;
      _skyColor.copy(_sunsetColor).lerp(_twilightColor, Math.min(1, t * 1.2));
      _skyColor.lerp(_nightColor, Math.max(0, t - 0.35) * 1.5);
    } else {
      _skyColor.copy(_nightColor);
    }

    (this.scene.background as THREE.Color).copy(_skyColor);
    this.fog.color.copy(_skyColor);
    this.fog.density = THREE.MathUtils.lerp(0.0036, 0.0062, nightFactor);

    // Directional Sun/Moon Position & Intensity
    if (nightFactor < 0.85) {
      const sx = Math.cos(sunAngle) * 75;
      const sy = Math.max(12, Math.sin(sunAngle) * 75);
      const sz = 28;
      this.sunLight.position.set(sx, sy, sz);
      this.sunLight.color
        .copy(_sunDayColor)
        .lerp(_sunSunsetColor, warmFactor * 0.85);
      this.sunLight.intensity = THREE.MathUtils.lerp(2.1, 0.25, nightFactor);

      this.animObjs.sunDisc.position.set(sx * 1.4, Math.sin(sunAngle) * 85, -78);
      (this.animObjs.sunDisc.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0,
        1 - nightFactor * 1.4,
      );
    } else {
      // Moonlight
      this.sunLight.position.set(-40, 55, -35);
      this.sunLight.color.copy(_moonLightColor);
      this.sunLight.intensity = 0.45;
      (this.animObjs.sunDisc.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Hemisphere & Rim & Environment reflection scaling
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.32, nightFactor);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.22, nightFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.16, nightFactor);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.98, nightFactor);

    // Night illumination! Windows, Streetlamps, PointLights, Headlights, Stars, Moon
    const lampActivation = THREE.MathUtils.smoothstep(nightFactor, 0.3, 0.9);
    this.mats.windowGlow.emissiveIntensity = lampActivation * 1.75;
    this.mats.lampBulb.emissiveIntensity = 0.1 + lampActivation * 3.2;
    this.mats.lampPool.opacity = lampActivation * 0.78;
    this.mats.headlight.emissiveIntensity = 0.1 + lampActivation * 2.5;
    this.mats.signSpotMat.emissiveIntensity = lampActivation * 2.2;

    for (const pl of this.nightLights) {
      pl.intensity = lampActivation * 11.5;
    }

    this.animObjs.starsMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.55, 1.0);
    (this.animObjs.moonMesh.material as THREE.MeshBasicMaterial).opacity =
      THREE.MathUtils.smoothstep(nightFactor, 0.45, 0.95);
    this.animObjs.moonMesh.position.y = THREE.MathUtils.lerp(28, 62, nightFactor);

    for (const cloud of this.animObjs.clouds) {
      cloud.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.opacity = THREE.MathUtils.lerp(0.92, 0.28, nightFactor);
        }
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Ignore camera drag

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableObjects, true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.landmarkId as string | undefined;
      if (id) {
        this.callbacks.onSelectLandmark(id);
        this.focusLandmark(id);
      }
    }
  };

  private updateLabels() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    this.labelElements.forEach((el, id) => {
      const anchor = this.labelWorldAnchors.get(id);
      if (!anchor) return;

      _projVec.copy(anchor).project(this.camera);

      // Hide if behind camera
      if (_projVec.z > 1 || _projVec.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const sx = ((_projVec.x + 1) * 0.5) * w;
      const sy = ((-_projVec.y + 1) * 0.5) * h;

      // Hide if well outside viewport bounds
      if (sx < -80 || sx > w + 80 || sy < -60 || sy > h + 60) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    });
  }

  private animateWorld(elapsed: number, delta: number) {
    // 1. Gentle waving Thai Flag
    const flagGeo = this.animObjs.flagMesh.geometry;
    const pos = flagGeo.attributes.position as THREE.BufferAttribute;
    const base = this.animObjs.flagBasePositions;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const distRatio = bx / 3.2; // 0 at pole, 1 at trailing edge
      const wave =
        Math.sin(bx * 2.2 - elapsed * 4.4) * 0.24 * distRatio +
        Math.cos(by * 2.0 - elapsed * 3.1) * 0.05 * distRatio;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    // 2. White Car cruising gently along "ซอยหน้าบ้านเกาะค่าง"
    const car = this.animObjs.carGroup;
    car.position.x += delta * 6.5;
    if (car.position.x > 75) {
      car.position.x = -75;
    }

    // 3. Clouds drifting lazily across sky
    for (let i = 0; i < this.animObjs.clouds.length; i++) {
      const c = this.animObjs.clouds[i];
      c.position.x += delta * (0.7 + (i % 3) * 0.25);
      if (c.position.x > 95) c.position.x = -95;
    }

    // 4. Smooth exponential damping for camera fly-to transitions
    if (this.isFlying) {
      const lambda = 4.8;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _camGoalPos.x,
        lambda,
        delta,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _camGoalPos.y,
        lambda,
        delta,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _camGoalPos.z,
        lambda,
        delta,
      );

      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        _camGoalTarget.x,
        lambda,
        delta,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        _camGoalTarget.y,
        lambda,
        delta,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        _camGoalTarget.z,
        lambda,
        delta,
      );

      if (
        this.camera.position.distanceToSquared(_camGoalPos) < 0.04 &&
        this.controls.target.distanceToSquared(_camGoalTarget) < 0.04
      ) {
        this.isFlying = false;
      }
    }
  }

  private afterDraw(cb: () => void) {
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

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    this.animateWorld(elapsed, delta);
    this.controls.update();
    this.updateLabels();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.dispose();
    this.pmremEnv.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
