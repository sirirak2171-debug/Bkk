import * as THREE from 'three';
import {
  createCementRoadTexture,
  createContactShadowTexture,
  createFootballFieldTexture,
  createGlowPoolTexture,
  createRoadTexture,
  createSchoolSignTexture,
  createThaiFlagTexture,
} from './textures';

export interface SceneMaterials {
  windowGlow: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  lampPool: THREE.MeshBasicMaterial;
  headlight: THREE.MeshStandardMaterial;
  signSpotMat: THREE.MeshStandardMaterial;
}

export interface AnimatedObjects {
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
  carGroup: THREE.Group;
  clouds: THREE.Group[];
  stars: THREE.Points;
  starsMat: THREE.PointsMaterial;
  moonMesh: THREE.Mesh;
  sunDisc: THREE.Mesh;
}

export function createMaterials(): SceneMaterials {
  return {
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xa5d8ff,
      emissive: 0xffb703,
      emissiveIntensity: 0,
      roughness: 0.18,
      metalness: 0.35,
      flatShading: true,
    }),
    lampBulb: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xffca3a,
      emissiveIntensity: 0.1,
      roughness: 0.25,
      metalness: 0.1,
    }),
    lampPool: new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    }),
    signSpotMat: new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0,
      roughness: 0.3,
    }),
  };
}

/** Creates an authentic hipped roof BufferGeometry with flat-shaded facets */
function createHippedRoofGeometry(
  width: number,
  depth: number,
  height: number,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const ridgeHalf = Math.max(0.5, hw - hd * 0.85);

  // 4 bottom corners + 2 ridge endpoints
  const fl = [-hw, 0, hd];
  const fr = [hw, 0, hd];
  const br = [hw, 0, -hd];
  const bl = [-hw, 0, -hd];
  const rl = [-ridgeHalf, height, 0];
  const rr = [ridgeHalf, height, 0];

  const verts: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {
    verts.push(...a, ...b, ...c);
  };

  // Front slope
  pushTri(fl, fr, rr);
  pushTri(fl, rr, rl);
  // Back slope
  pushTri(br, bl, rl);
  pushTri(br, rl, rr);
  // Left hip
  pushTri(bl, fl, rl);
  // Right hip
  pushTri(fr, br, rr);
  // Bottom cap
  pushTri(fl, bl, br);
  pushTri(fl, br, fr);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Creates a gabled portico roof via ExtrudeGeometry */
function createGableRoofGeometry(
  width: number,
  depth: number,
  height: number,
): THREE.BufferGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function tagLandmark(group: THREE.Object3D, landmarkId: string) {
  group.userData.landmarkId = landmarkId;
  group.traverse((child) => {
    child.userData.landmarkId = landmarkId;
  });
}

export interface BuildingConfig {
  landmarkId: string;
  width: number;
  depth: number;
  floors: number;
  roofColor: number;
  wallColor?: number;
  accentColor?: number;
  hasPortico?: boolean;
  hasEndStairs?: boolean;
}

export function buildClassroomBuilding(
  cfg: BuildingConfig,
  mats: SceneMaterials,
): THREE.Group {
  const group = new THREE.Group();
  const floorHeight = 2.85;
  const bodyHeight = cfg.floors * floorHeight;
  const plinthHeight = 0.45;
  const corridorDepth = 1.65;
  const roomDepth = cfg.depth - corridorDepth;

  const wallMat = new THREE.MeshStandardMaterial({
    color: cfg.wallColor ?? 0xfcf6e8,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: cfg.roofColor,
    roughness: 0.52,
    metalness: 0.14,
    flatShading: true,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor ?? 0x1d4ed8,
    roughness: 0.6,
    metalness: 0.1,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.05,
    flatShading: true,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.72,
    metalness: 0.04,
    flatShading: true,
  });

  // 1. Grounded Plinth Base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.width + 0.5, plinthHeight, cfg.depth + 0.5),
    plinthMat,
  );
  plinth.position.y = plinthHeight / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Entry stairs at front center
  const stairW = cfg.hasPortico ? 4.2 : 3.0;
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stairW + (2 - s) * 0.25, 0.15, 0.4),
      plinthMat,
    );
    step.position.set(0, 0.075 + s * 0.15, cfg.depth / 2 + 0.65 - s * 0.28);
    step.receiveShadow = true;
    group.add(step);
  }

  // 2. Main Classroom Block (shifted back to leave front corridor)
  const roomZ = -corridorDepth / 2;
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.width, bodyHeight, roomDepth),
    wallMat,
  );
  mainBody.position.set(0, plinthHeight + bodyHeight / 2, roomZ);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Colored horizontal floor trim bands
  for (let f = 0; f < cfg.floors; f++) {
    const floorY = plinthHeight + f * floorHeight;

    // Front open corridor slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.width + 0.15, 0.22, corridorDepth + 0.15),
      plinthMat,
    );
    slab.position.set(0, floorY + (f === 0 ? 0.01 : 0), cfg.depth / 2 - corridorDepth / 2);
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    // Upper floor balustrade / railing
    if (f > 0) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.width, 0.72, 0.14),
        wallMat,
      );
      rail.position.set(0, floorY + 0.45, cfg.depth / 2 - 0.12);
      rail.castShadow = true;
      group.add(rail);

      const railCap = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.width + 0.06, 0.1, 0.2),
        accentMat,
      );
      railCap.position.set(0, floorY + 0.84, cfg.depth / 2 - 0.12);
      group.add(railCap);
    }

    // Corridor Pillars
    const bayCount = Math.max(3, Math.round(cfg.width / 3.8));
    for (let i = 0; i <= bayCount; i++) {
      const px = -cfg.width / 2 + 0.3 + (i * (cfg.width - 0.6)) / bayCount;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, floorHeight, 0.28),
        i === 0 || i === bayCount || (cfg.hasPortico && Math.abs(px) < 2.2)
          ? accentMat
          : trimMat,
      );
      pillar.position.set(px, floorY + floorHeight / 2, cfg.depth / 2 - 0.16);
      pillar.castShadow = true;
      group.add(pillar);
    }

    // Windows & Classroom Doors per floor
    const winCount = Math.max(4, Math.floor(cfg.width / 2.3));
    const winSpacing = (cfg.width - 2.0) / Math.max(1, winCount - 1);
    for (let w = 0; w < winCount; w++) {
      const wx = -cfg.width / 2 + 1.0 + w * winSpacing;
      const isDoor = w % 4 === 1 && f === 0;

      if (isDoor) {
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 2.0, 0.12),
          doorMat,
        );
        door.position.set(wx, floorY + 1.0, roomZ + roomDepth / 2 + 0.04);
        group.add(door);
      } else {
        // Front glowing window
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, 1.25, 0.12),
          trimMat,
        );
        frame.position.set(wx, floorY + 1.45, roomZ + roomDepth / 2 + 0.03);
        group.add(frame);

        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 1.02, 0.15),
          mats.windowGlow,
        );
        pane.position.set(wx, floorY + 1.45, roomZ + roomDepth / 2 + 0.05);
        group.add(pane);
      }

      // Back glowing window
      const backFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.25, 0.12),
        trimMat,
      );
      backFrame.position.set(wx, floorY + 1.45, roomZ - roomDepth / 2 - 0.03);
      group.add(backFrame);

      const backPane = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.02, 0.15),
        mats.windowGlow,
      );
      backPane.position.set(wx, floorY + 1.45, roomZ - roomDepth / 2 - 0.05);
      group.add(backPane);
    }
  }

  // 3. Optional End Staircases (for 2-story & 3-story buildings)
  if (cfg.hasEndStairs && cfg.floors >= 2) {
    const stairTowerW = 2.0;
    const stairTowerD = cfg.depth - 0.4;
    for (const side of [-1, 1]) {
      const sx = side * (cfg.width / 2 + stairTowerW / 2 - 0.1);
      const stairBox = new THREE.Mesh(
        new THREE.BoxGeometry(stairTowerW, bodyHeight * 0.96, stairTowerD),
        wallMat,
      );
      stairBox.position.set(sx, plinthHeight + (bodyHeight * 0.96) / 2, 0);
      stairBox.castShadow = true;
      stairBox.receiveShadow = true;
      group.add(stairBox);

      const stairRoof = new THREE.Mesh(
        createHippedRoofGeometry(stairTowerW + 0.8, stairTowerD + 0.8, 1.2),
        roofMat,
      );
      stairRoof.position.set(sx, plinthHeight + bodyHeight * 0.96, 0);
      stairRoof.castShadow = true;
      group.add(stairRoof);

      // Vertical stair window slits
      for (let f = 0; f < cfg.floors; f++) {
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 1.2, 0.14),
          mats.windowGlow,
        );
        sw.position.set(sx, plinthHeight + f * floorHeight + 1.5, stairTowerD / 2 + 0.04);
        group.add(sw);
      }
    }
  }

  // 4. Hipped Roof + White Fascia Eaves
  const roofY = plinthHeight + bodyHeight;
  const eave = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.width + 1.2, 0.24, cfg.depth + 1.2),
    trimMat,
  );
  eave.position.set(0, roofY + 0.08, 0);
  eave.castShadow = true;
  group.add(eave);

  const roofH = Math.min(3.1, Math.max(2.1, cfg.depth * 0.34));
  const roofMesh = new THREE.Mesh(
    createHippedRoofGeometry(cfg.width + 1.5, cfg.depth + 1.5, roofH),
    roofMat,
  );
  roofMesh.position.set(0, roofY + 0.18, 0);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // 5. Optional Central Portico Gable
  if (cfg.hasPortico) {
    const porticoW = 4.6;
    const porticoD = 2.6;
    const porticoH = roofY;
    for (const px of [-porticoW / 2 + 0.28, porticoW / 2 - 0.28]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, porticoH, 0.36),
        accentMat,
      );
      col.position.set(px, porticoH / 2, cfg.depth / 2 + porticoD / 2 - 0.3);
      col.castShadow = true;
      group.add(col);
    }
    const porticoRoof = new THREE.Mesh(
      createGableRoofGeometry(porticoW + 0.6, porticoD + 0.5, 1.85),
      roofMat,
    );
    porticoRoof.position.set(0, roofY + 0.15, cfg.depth / 2 + porticoD / 2 - 0.3);
    porticoRoof.castShadow = true;
    group.add(porticoRoof);

    // Pediment trim triangle
    const ped = new THREE.Mesh(
      createGableRoofGeometry(porticoW - 0.2, 0.2, 1.45),
      trimMat,
    );
    ped.position.set(0, roofY + 0.15, cfg.depth / 2 + porticoD - 0.1);
    group.add(ped);
  }

  tagLandmark(group, cfg.landmarkId);
  return group;
}

export function buildCanteen(mats: SceneMaterials): THREE.Group {
  const group = new THREE.Group();
  const w = 14;
  const d = 6.5;
  const h = 3.2;

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.9,
    flatShading: true,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.85,
    flatShading: true,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.6,
    flatShading: true,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.52,
    metalness: 0.14,
    flatShading: true,
  });
  const tableWoodMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.75,
    flatShading: true,
  });

  // Floor slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), plinthMat);
  slab.position.y = 0.2;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  // Kitchen counter room on the back-left portion
  const kitchen = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, d - 0.8), wallMat);
  kitchen.position.set(-w / 2 + 2.3, 0.4 + h / 2, 0);
  kitchen.castShadow = true;
  kitchen.receiveShadow = true;
  group.add(kitchen);

  // Kitchen glowing service window
  const kWin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 3.4), mats.windowGlow);
  kWin.position.set(-w / 2 + 4.45, 2.0, 0);
  group.add(kWin);

  // Red columns for open-air dining hall
  for (let i = 0; i < 4; i++) {
    const px = -1.2 + i * 2.6;
    for (const pz of [-d / 2 + 0.3, d / 2 - 0.3]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, h, 8), pillarMat);
      col.position.set(px, 0.4 + h / 2, pz);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Cute low-poly dining tables inside
  for (let t = 0; t < 3; t++) {
    const tx = 0.2 + t * 2.5;
    for (const tz of [-1.2, 1.2]) {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.8), tableWoodMat);
      table.position.set(tx, 1.05, tz);
      group.add(table);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.2), plinthMat);
      leg.position.set(tx, 0.72, tz);
      group.add(leg);
    }
  }

  // Glowing ceiling lamps inside canteen
  for (let l = 0; l < 3; l++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mats.lampBulb);
    lamp.position.set(-0.2 + l * 2.8, h + 0.15, 0);
    group.add(lamp);
  }

  // Blue Hipped Roof
  const roof = new THREE.Mesh(
    createHippedRoofGeometry(w + 1.2, d + 1.2, 2.3),
    roofMat,
  );
  roof.position.y = 0.4 + h;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  tagLandmark(group, 'canteen');
  return group;
}

export function buildFlagpole(
  maxAnisotropy: number,
): { group: THREE.Group; flagMesh: THREE.Mesh; basePositions: Float32Array } {
  const group = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.75,
    flatShading: true,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.6,
    flatShading: true,
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.18,
  });

  // 3-tier octagonal base plinth
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.28, 8), rimMat);
  t1.position.y = 0.14;
  t1.receiveShadow = true;
  group.add(t1);

  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.34, 8), concreteMat);
  t2.position.y = 0.45;
  t2.castShadow = true;
  t2.receiveShadow = true;
  group.add(t2);

  const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.36, 8), concreteMat);
  t3.position.y = 0.8;
  t3.castShadow = true;
  group.add(t3);

  // Tall metallic flagpole
  const poleH = 11.2;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, poleH, 10),
    poleMat,
  );
  pole.position.y = 0.95 + poleH / 2;
  pole.castShadow = true;
  group.add(pole);

  // Gold finial at top
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldMat);
  finial.position.y = 0.95 + poleH + 0.16;
  group.add(finial);

  // Thai Flag Mesh (pivoted at pole edge)
  const flagW = 3.2;
  const flagH = 2.05;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 14, 8);
  flagGeo.translate(flagW / 2, 0, 0);
  const basePositions = new Float32Array(flagGeo.attributes.position.array);

  const flagMat = new THREE.MeshStandardMaterial({
    map: createThaiFlagTexture(maxAnisotropy),
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.02,
  });

  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.1, 0.95 + poleH - 1.2, 0);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  tagLandmark(group, 'flagpole');
  return { group, flagMesh, basePositions };
}

export function buildFootballField(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  const fieldTex = createFootballFieldTexture(maxAnisotropy);
  const fieldGeo = new THREE.PlaneGeometry(38, 16);
  const fieldMat = new THREE.MeshStandardMaterial({
    map: fieldTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const field = new THREE.Mesh(fieldGeo, fieldMat);
  field.rotation.x = -Math.PI / 2;
  field.position.y = 0.03;
  field.receiveShadow = true;
  group.add(field);

  // Cute Low-Poly White Goalposts at East & West ends
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.2,
  });
  for (const side of [-1, 1]) {
    const gx = side * 17.6;
    const goalGroup = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), postMat);
    postL.position.set(0, 0.8, -1.6);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), postMat);
    postR.position.set(0, 0.8, 1.6);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3, 8), postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, 1.6, 0);
    goalGroup.add(postL, postR, crossbar);
    goalGroup.position.set(gx, 0.03, 0);
    group.add(goalGroup);
  }

  tagLandmark(group, 'flagpole');
  return group;
}

export function buildAgriculturePlot(): THREE.Group {
  const group = new THREE.Group();

  const pathMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.92,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.85,
    flatShading: true,
  });
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.8,
    flatShading: true,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.96,
    flatShading: true,
  });
  const leafyGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.82,
    flatShading: true,
  });
  const limeGreenMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16,
    roughness: 0.82,
    flatShading: true,
  });
  const darkGreenMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.84,
    flatShading: true,
  });
  const tomatoMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.6,
    flatShading: true,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.72,
    flatShading: true,
  });

  // Long horizontal agricultural strip behind Hall, Saran Suk, and Saeng Thian (41 x 5.6)
  const yardW = 41.0;
  const yardD = 5.6;
  const baseYard = new THREE.Mesh(new THREE.BoxGeometry(yardW, 0.1, yardD), pathMat);
  baseYard.position.y = 0.05;
  baseYard.receiveShadow = true;
  group.add(baseYard);

  // Low bamboo/wood perimeter fence along front/back & sides with walkway gaps
  const fenceHalfW = yardW / 2 - 0.3;
  const fenceHalfD = yardD / 2 - 0.25;
  for (let x = -19.5; x <= 19.5; x += 2.6) {
    if (Math.abs(x) < 1.6 || Math.abs(x - 13) < 1.3 || Math.abs(x + 13) < 1.3) continue;
    for (const zSign of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), woodMat);
      post.position.set(x, 0.35, zSign * fenceHalfD);
      post.castShadow = true;
      group.add(post);
    }
  }
  for (const zSign of [-1, 1]) {
    for (const segCenter of [-16.2, -6.8, 6.8, 16.2]) {
      const segLen = Math.abs(segCenter) > 10 ? 6.4 : 9.4;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.08, 0.08), bambooMat);
      rail.position.set(segCenter, 0.52, zSign * fenceHalfD);
      group.add(rail);
    }
  }
  for (let z = -2.2; z <= 2.2; z += 2.2) {
    for (const xSign of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), woodMat);
      post.position.set(xSign * fenceHalfW, 0.35, z);
      post.castShadow = true;
      group.add(post);
    }
  }
  for (const xSign of [-1, 1]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, yardD - 0.6), bambooMat);
    sideRail.position.set(xSign * fenceHalfW, 0.52, 0);
    group.add(sideRail);
  }

  // Helper to create raised soil beds
  const createRaisedBed = (bx: number, bz: number, bw: number, bd: number) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.32, bd), woodMat);
    frame.position.set(bx, 0.21, bz);
    frame.castShadow = true;
    frame.receiveShadow = true;
    group.add(frame);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.24, 0.26, bd - 0.24), soilMat);
    soil.position.set(bx, 0.27, bz);
    soil.receiveShadow = true;
    group.add(soil);
  };

  // --- LEFT SECTION (behind อาคารห้องประชุม: x = -19.2 to -7.2) ---
  createRaisedBed(-16.0, -1.15, 5.2, 1.75);
  createRaisedBed(-16.0, 1.15, 5.2, 1.75);
  createRaisedBed(-9.8, -1.15, 5.0, 1.75);
  createRaisedBed(-9.8, 1.15, 5.0, 1.75);

  // Cabbages & leafy rows on far-left beds
  const cabbageGeo = new THREE.IcosahedronGeometry(0.28, 0);
  for (let c = 0; c < 5; c++) {
    const cx = -18.0 + c * 1.0;
    for (const cz of [-1.5, -0.8]) {
      const head = new THREE.Mesh(
        cabbageGeo,
        c % 2 === 0 ? leafyGreenMat : limeGreenMat,
      );
      head.position.set(cx, 0.52, cz);
      head.scale.set(1.1, 0.85, 1.1);
      head.castShadow = true;
      group.add(head);
    }
  }

  // Long bamboo climbing trellis on front-left bed (-16.0, 1.15)
  for (const tx of [-18.0, -16.0, -14.0]) {
    const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.65, 5), bambooMat);
    legA.position.set(tx, 1.08, 0.72);
    legA.rotation.x = 0.32;
    legA.castShadow = true;
    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.65, 5), bambooMat);
    legB.position.set(tx, 1.08, 1.58);
    legB.rotation.x = -0.32;
    legB.castShadow = true;
    group.add(legA, legB);
  }
  const trellisTopL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 5), bambooMat);
  trellisTopL.rotation.z = Math.PI / 2;
  trellisTopL.position.set(-16.0, 1.82, 1.15);
  group.add(trellisTopL);
  for (let v = 0; v < 7; v++) {
    const vine = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32, 0),
      v % 2 === 0 ? darkGreenMat : leafyGreenMat,
    );
    vine.position.set(-17.8 + v * 0.6, 1.18 + (v % 2) * 0.32, 1.15);
    vine.castShadow = true;
    group.add(vine);
  }

  // Herb & greens rows (-9.8)
  for (let c = 0; c < 5; c++) {
    const hx = -11.7 + c * 0.95;
    const herb = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 5), limeGreenMat);
    herb.position.set(hx, 0.64, -1.15);
    herb.castShadow = true;
    const herb2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), darkGreenMat);
    herb2.position.set(hx, 0.56, 1.15);
    herb2.castShadow = true;
    group.add(herb, herb2);
  }

  // --- CENTER SECTION (behind อาคารสราญสุข: x = -5.6 to +5.6) ---
  createRaisedBed(-3.6, -1.15, 4.8, 1.75);
  createRaisedBed(-3.6, 1.15, 4.8, 1.75);
  createRaisedBed(3.6, -1.15, 4.8, 1.75);
  createRaisedBed(3.6, 1.15, 4.8, 1.75);

  // Tomato & chili bushes with bright red fruit
  for (const bxBase of [-5.3, 1.9]) {
    for (let c = 0; c < 4; c++) {
      const bx = bxBase + c * 1.1;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), darkGreenMat);
      bush.position.set(bx, 0.64, -1.15);
      bush.castShadow = true;
      group.add(bush);

      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), tomatoMat);
      fruit.position.set(bx + 0.12, 0.72, -1.0);
      group.add(fruit);

      const marigold = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), marigoldMat);
      marigold.position.set(bx, 0.54, 1.15);
      marigold.castShadow = true;
      group.add(marigold);
    }
  }

  // --- RIGHT SECTION (behind อาคารแสงเทียน: x = +7.2 to +19.5) ---
  createRaisedBed(9.8, -1.15, 4.8, 1.75);
  createRaisedBed(9.8, 1.15, 4.8, 1.75);
  for (let c = 0; c < 4; c++) {
    const rx = 8.1 + c * 1.1;
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), leafyGreenMat);
    leaf.position.set(rx, 0.56, -1.15);
    leaf.castShadow = true;
    const crop = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 5), limeGreenMat);
    crop.position.set(rx, 0.65, 1.15);
    crop.castShadow = true;
    group.add(leaf, crop);
  }

  // Miniature Nursery Shade House (โรงเรือนเพาะชำ) on East end of strip (x = 15.6, z = 0)
  const nurseryFrameMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.5,
    metalness: 0.3,
  });
  const shadeNetMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.8,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  });
  const nx = 15.6;
  const nz = 0;
  for (const px of [-2.1, 2.1]) {
    for (const pz of [-1.25, 1.25]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), nurseryFrameMat);
      post.position.set(nx + px, 1.0, nz + pz);
      post.castShadow = true;
      group.add(post);
    }
  }
  const shadeRoof = new THREE.Mesh(
    createGableRoofGeometry(4.6, 2.8, 0.8),
    shadeNetMat,
  );
  shadeRoof.position.set(nx, 1.92, nz);
  shadeRoof.castShadow = true;
  group.add(shadeRoof);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.4), woodMat);
  tray.position.set(nx, 0.65, nz);
  group.add(tray);
  for (let s = -1; s <= 1; s++) {
    const sprout = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), limeGreenMat);
    sprout.position.set(nx + s * 1.0, 0.85, nz);
    group.add(sprout);
  }

  // Blue water tank at far-east corner of the strip
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.45,
    flatShading: true,
  });
  const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.25, 10), tankMat);
  waterTank.position.set(19.0, 0.72, -1.2);
  waterTank.castShadow = true;
  group.add(waterTank);

  tagLandmark(group, 'garden');
  return group;
}

export function buildEntranceAndFence(
  maxAnisotropy: number,
  mats: SceneMaterials,
): THREE.Group {
  const group = new THREE.Group();

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.85,
    flatShading: true,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.88,
    flatShading: true,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.4,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.52,
    metalness: 0.12,
    flatShading: true,
  });

  // South Perimeter Fence (with openings for south-left exit at x=-25.5, centered sign at x=0, and main gate at x=25.4)
  const fenceZ = 31.6;
  const segments: [number, number][] = [
    [-41.0, -28.2],
    [-22.8, -7.6],
    [7.6, 22.0],
    [28.8, 40.5],
  ];

  for (const [startX, endX] of segments) {
    const len = endX - startX;
    const cx = (startX + endX) / 2;

    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(len, 0.65, 0.35), brickMat);
    baseWall.position.set(cx, 0.325, fenceZ);
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    group.add(baseWall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.1), railMat);
    rail.position.set(cx, 1.15, fenceZ);
    group.add(rail);

    const postCount = Math.max(2, Math.round(len / 4.2));
    for (let i = 0; i <= postCount; i++) {
      const px = startX + (i * len) / postCount;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.55, 0.45), pillarMat);
      post.position.set(px, 0.775, fenceZ);
      post.castShadow = true;
      group.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), brickMat);
      cap.position.set(px, 1.6, fenceZ);
      group.add(cap);
    }
  }

  // Grand School Sign Board ("โรงเรียนบ้านเกาะค่าง / สพป.สงขลา เขต 3") centered at x = 0, z = 32.3
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 0, 32.3);

  const signBase = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.85, 1.2), brickMat);
  signBase.position.y = 0.425;
  signBase.castShadow = true;
  signBase.receiveShadow = true;
  signGroup.add(signBase);

  for (const sx of [-7.1, 7.1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.7, 0.75), pillarMat);
    col.position.set(sx, 1.85, 0);
    col.castShadow = true;
    signGroup.add(col);
  }

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(13.6, 2.65, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45, metalness: 0.3 }),
  );
  signBoard.position.y = 2.28;
  signBoard.castShadow = true;
  signGroup.add(signBoard);

  const signFaceMat = new THREE.MeshStandardMaterial({
    map: createSchoolSignTexture(maxAnisotropy),
    roughness: 0.45,
    metalness: 0.05,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.45), signFaceMat);
  signFront.position.set(0, 2.28, 0.17);
  signGroup.add(signFront);

  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.45), signFaceMat);
  signBack.rotation.y = Math.PI;
  signBack.position.set(0, 2.28, -0.17);
  signGroup.add(signBack);

  // Night spotlights illuminating the longer school sign
  for (const lx of [-4.5, 0, 4.5]) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.25, 8), mats.signSpotMat);
    spot.position.set(lx, 0.9, 0.75);
    spot.rotation.x = -0.6;
    signGroup.add(spot);
  }

  // Pink flower bushes flanking the sign
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.8,
    flatShading: true,
  });
  for (const fx of [-8.0, -7.2, 7.2, 8.0]) {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), pinkMat);
    bush.position.set(fx, 0.45, 0.85);
    bush.castShadow = true;
    signGroup.add(bush);
  }
  group.add(signGroup);

  // Entrance Gate Arch & Guardhouse at x = 25.4, z = 31.6
  const gateGroup = new THREE.Group();
  gateGroup.position.set(25.4, 0, fenceZ);

  for (const gx of [-3.4, 3.4]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.2, 0.85), pillarMat);
    gp.position.set(gx, 2.1, 0);
    gp.castShadow = true;
    gateGroup.add(gp);

    const gCap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.8, 4), roofMat);
    gCap.rotation.y = Math.PI / 4;
    gCap.position.set(gx, 4.6, 0);
    gateGroup.add(gCap);
  }

  // Gate overhead beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 0.55), roofMat);
  beam.position.set(0, 4.0, 0);
  beam.castShadow = true;
  gateGroup.add(beam);

  // Open low-poly red-and-white gate leaves
  const gateLeafMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.5,
    metalness: 0.3,
  });
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 2.4), gateLeafMat);
    leaf.position.set(side * 2.95, 0.85, -1.2);
    gateGroup.add(leaf);
  }

  // Cute guardhouse just inside the right side of the gate (matching reference map!)
  const guardHouse = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), pillarMat);
  guardHouse.position.set(5.2, 1.1, -2.1);
  guardHouse.castShadow = true;
  guardHouse.receiveShadow = true;
  gateGroup.add(guardHouse);

  const guardWin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 2.46), mats.windowGlow);
  guardWin.position.set(5.2, 1.35, -2.1);
  gateGroup.add(guardWin);

  const guardRoof = new THREE.Mesh(createHippedRoofGeometry(3.0, 3.0, 1.2), roofMat);
  guardRoof.position.set(5.2, 2.2, -2.1);
  guardRoof.castShadow = true;
  gateGroup.add(guardRoof);

  group.add(gateGroup);
  tagLandmark(group, 'gate');
  tagLandmark(signGroup, 'sign');
  return group;
}

export function buildPlayground(): THREE.Group {
  const group = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });
  const slideMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.2, 0.1, 16), sandMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  group.add(pad);

  // Cute slide
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.9), frameMat);
  tower.position.set(-0.9, 0.8, 0);
  tower.castShadow = true;
  group.add(tower);

  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.7), slideMat);
  chute.position.set(0.3, 0.75, 0);
  chute.rotation.z = -0.55;
  chute.castShadow = true;
  group.add(chute);

  tagLandmark(group, 'anuban');
  return group;
}

export function buildChickenCoop(mats: SceneMaterials): THREE.Group {
  const group = new THREE.Group();

  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.92,
    flatShading: true,
  });
  const dirtMat = new THREE.MeshStandardMaterial({
    color: 0xd9b98b,
    roughness: 0.96,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.85,
    flatShading: true,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.86,
    flatShading: true,
  });
  const meshScreenMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.6,
    metalness: 0.45,
    wireframe: true,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.58,
    metalness: 0.1,
    flatShading: true,
  });

  // 1. Foundation slab & fenced outdoor chicken run
  const w = 7.8;
  const d = 5.4;
  const yardSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), slabMat);
  yardSlab.position.y = 0.08;
  yardSlab.receiveShadow = true;
  group.add(yardSlab);

  // Coop house sits on back half (z = -1.1), open run on front half (z = +1.35)
  const coopW = 6.2;
  const coopD = 2.6;
  const coopZ = -1.05;
  const coopH = 2.3;

  const coopFloor = new THREE.Mesh(new THREE.BoxGeometry(coopW, 0.25, coopD), slabMat);
  coopFloor.position.set(0, 0.22, coopZ);
  coopFloor.receiveShadow = true;
  coopFloor.castShadow = true;
  group.add(coopFloor);

  // Half-height brick/cream walls + wire mesh upper section
  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(coopW - 0.2, 0.95, coopD - 0.2), wallMat);
  lowerWall.position.set(0, 0.8, coopZ);
  lowerWall.castShadow = true;
  lowerWall.receiveShadow = true;
  group.add(lowerWall);

  const upperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(coopW - 0.25, 1.1, coopD - 0.25),
    meshScreenMat,
  );
  upperMesh.position.set(0, 1.8, coopZ);
  group.add(upperMesh);

  // Corner wooden posts
  for (const px of [-coopW / 2 + 0.15, 0, coopW / 2 - 0.15]) {
    for (const pz of [coopZ - coopD / 2 + 0.15, coopZ + coopD / 2 - 0.15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, coopH, 0.16), woodMat);
      post.position.set(px, 0.34 + coopH / 2, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  // Cute wooden nest boxes along back wall
  const nestBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.65), woodMat);
  nestBox.position.set(-1.3, 0.72, coopZ - coopD / 2 - 0.22);
  nestBox.castShadow = true;
  group.add(nestBox);

  // Night warm lamp inside coop
  const coopLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mats.lampBulb);
  coopLamp.position.set(0, 2.35, coopZ);
  group.add(coopLamp);

  // Terracotta-orange hipped roof
  const roof = new THREE.Mesh(
    createHippedRoofGeometry(coopW + 0.9, coopD + 0.9, 1.45),
    roofMat,
  );
  roof.position.set(0, 0.34 + coopH, coopZ);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Front outdoor run yard
  const runZ = 1.45;
  const runGround = new THREE.Mesh(new THREE.BoxGeometry(coopW, 0.08, 2.2), dirtMat);
  runGround.position.set(0, 0.18, runZ);
  runGround.receiveShadow = true;
  group.add(runGround);

  // Low wooden fence around the run yard
  for (let fx = -coopW / 2 + 0.1; fx <= coopW / 2; fx += 1.5) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.12), woodMat);
    post.position.set(fx, 0.5, runZ + 1.05);
    post.castShadow = true;
    group.add(post);
  }
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(coopW, 0.08, 0.08), woodMat);
  frontRail.position.set(0, 0.72, runZ + 1.05);
  group.add(frontRail);
  for (const sx of [-coopW / 2 + 0.08, coopW / 2 - 0.08]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), woodMat);
    sideRail.position.set(sx, 0.72, runZ);
    group.add(sideRail);
  }

  // Waterer & feeder trough in the run
  const feeder = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.35), roofMat);
  feeder.position.set(-1.6, 0.3, runZ);
  group.add(feeder);

  // Cute Low-Poly Chickens!
  const chickWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: true });
  const chickBrown = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75, flatShading: true });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });

  const chickens: [number, number, number, boolean][] = [
    [-0.3, 0.32, 1.3, false],
    [1.1, 0.32, 1.7, true],
    [2.1, 0.32, 1.15, false],
    [-2.2, 0.32, 1.65, true],
  ];
  for (const [cx, cy, cz, isBrown] of chickens) {
    const chick = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 0),
      isBrown ? chickBrown : chickWhite,
    );
    body.scale.set(1.1, 0.9, 1.25);
    body.position.y = 0.18;
    body.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.14, 0),
      isBrown ? chickBrown : chickWhite,
    );
    head.position.set(0, 0.38, 0.18);

    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.11), combMat);
    comb.position.set(0, 0.52, 0.18);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.37, 0.33);

    chick.add(body, head, comb, beak);
    chick.position.set(cx, cy, cz);
    chick.rotation.y = cx * 1.4;
    group.add(chick);
  }

  tagLandmark(group, 'chicken_coop');
  return group;
}

export function buildPrayerHall(mats: SceneMaterials): THREE.Group {
  const group = new THREE.Group();
  const w = 8.4;
  const d = 5.8;
  const h = 3.1;

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.88,
    flatShading: true,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.84,
    flatShading: true,
  });
  const redRoofMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.48,
    metalness: 0.14,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.7,
    flatShading: true,
  });

  // Grounded stone plinth & front steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.6), plinthMat);
  plinth.position.y = 0.225;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.36), plinthMat);
    step.position.set(0, 0.075 + s * 0.15, d / 2 + 0.65 - s * 0.24);
    step.receiveShadow = true;
    group.add(step);
  }

  // Main prayer hall body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d - 1.2), wallMat);
  body.position.set(0, 0.45 + h / 2, -0.5);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Front open porch pillars
  for (const px of [-w / 2 + 0.35, -1.6, 1.6, w / 2 - 0.35]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.28), trimMat);
    col.position.set(px, 0.45 + h / 2, d / 2 - 0.25);
    col.castShadow = true;
    group.add(col);
  }

  // Front double wooden door & glowing arched-style windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 0.14), doorMat);
  door.position.set(0, 1.5, d / 2 - 1.12);
  group.add(door);

  for (const wx of [-2.8, -1.7, 1.7, 2.8]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.12), trimMat);
    wf.position.set(wx, 1.9, d / 2 - 1.12);
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.32, 0.16), mats.windowGlow);
    wp.position.set(wx, 1.9, d / 2 - 1.12);
    group.add(wf, wp);

    const bf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.12), trimMat);
    bf.position.set(wx, 1.9, -d / 2 + 0.08);
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.32, 0.16), mats.windowGlow);
    bp.position.set(wx, 1.9, -d / 2 + 0.08);
    group.add(bf, bp);
  }

  // Porch warm ceiling bulb
  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mats.lampBulb);
  porchLamp.position.set(0, 0.45 + h - 0.2, d / 2 - 0.55);
  group.add(porchLamp);

  // White roof eaves
  const roofY = 0.45 + h;
  const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.2, d + 1.0), trimMat);
  eave.position.set(0, roofY + 0.08, 0);
  eave.castShadow = true;
  group.add(eave);

  // Two-tier vibrant Red Roof + gold finial spire
  const lowerRedRoof = new THREE.Mesh(
    createHippedRoofGeometry(w + 1.2, d + 1.2, 1.55),
    redRoofMat,
  );
  lowerRedRoof.position.set(0, roofY + 0.16, 0);
  lowerRedRoof.castShadow = true;
  lowerRedRoof.receiveShadow = true;
  group.add(lowerRedRoof);

  const upperRedRoof = new THREE.Mesh(
    createHippedRoofGeometry(w * 0.52, d * 0.58, 1.25),
    redRoofMat,
  );
  upperRedRoof.position.set(0, roofY + 1.35, 0);
  upperRedRoof.castShadow = true;
  group.add(upperRedRoof);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 8), goldMat);
  spire.position.set(0, roofY + 2.95, 0);
  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), goldMat);
  spireOrb.position.set(0, roofY + 3.42, 0);
  group.add(spire, spireOrb);

  tagLandmark(group, 'prayer_hall');
  return group;
}

export function buildWestExitGate(): THREE.Group {
  const group = new THREE.Group();

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.85,
    flatShading: true,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.52,
    metalness: 0.12,
    flatShading: true,
  });
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.5,
    metalness: 0.3,
  });

  // Two gate pillars flanking the left exit road (along Z at z = -2.4 and z = +2.4)
  for (const gz of [-2.4, 2.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.4, 0.75), pillarMat);
    pillar.position.set(0, 1.7, gz);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.7, 4), capMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(0, 3.75, gz);
    group.add(cap);

    // Open gate leaves swung inward
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.12), barrierMat);
    leaf.position.set(1.0, 0.75, gz > 0 ? gz - 0.15 : gz + 0.15);
    group.add(leaf);
  }

  // Overhead exit beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 5.4), capMat);
  beam.position.set(0, 3.25, 0);
  beam.castShadow = true;
  group.add(beam);

  tagLandmark(group, 'west_exit');
  return group;
}

export function buildRoadsAndCampusGround(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  // Outer lush countryside terrain
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
      color: 0x74c64b,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Main School Campus Courtyard Base (warm sandy concrete courtyard)
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(84, 0.12, 68),
    new THREE.MeshStandardMaterial({
      color: 0xe7dec8,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  campusBase.position.set(0, -0.04, -2);
  campusBase.receiveShadow = true;
  group.add(campusBase);

  // Green lawn strip surrounding the football field
  const frontLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 22),
    new THREE.MeshStandardMaterial({
      color: 0x62be40,
      roughness: 0.94,
    }),
  );
  frontLawn.rotation.x = -Math.PI / 2;
  frontLawn.position.set(0, 0.01, 20);
  frontLawn.receiveShadow = true;
  group.add(frontLawn);

  // South Front Road: "ซอยหน้าบ้านเกาะค่าง"
  const frontRoadTex = createRoadTexture(maxAnisotropy, 16);
  const frontRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 7.6),
    new THREE.MeshStandardMaterial({
      map: frontRoadTex,
      roughness: 0.85,
    }),
  );
  frontRoad.rotation.x = -Math.PI / 2;
  frontRoad.position.set(0, 0.02, 37.8);
  frontRoad.receiveShadow = true;
  group.add(frontRoad);

  // West Side Road: "ซอยข้างโรงเรียน" (straight North-South parallel to campus)
  const sideRoadTex = createRoadTexture(maxAnisotropy, 10);
  const sideRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(115, 6.4),
    new THREE.MeshStandardMaterial({
      map: sideRoadTex,
      roughness: 0.85,
    }),
  );
  sideRoad.rotation.x = -Math.PI / 2;
  sideRoad.rotation.z = Math.PI / 2;
  sideRoad.position.set(-43.5, 0.025, -14);
  sideRoad.receiveShadow = true;
  group.add(sideRoad);

  // Continuous Cement Road Loop (ถนนซีเมนต์ล้อมรอบผ่านโรงอาหาร ห้องประชุม สราญสุข แสงเทียน ร่มฤดี ไปหน้าโรงเรียน)
  const cementTexH = createCementRoadTexture(maxAnisotropy, 12, 1);
  const cementMatH = new THREE.MeshStandardMaterial({
    map: cementTexH,
    roughness: 0.86,
    metalness: 0.02,
  });
  const cementTexV = createCementRoadTexture(maxAnisotropy, 10, 1);
  const cementMatV = new THREE.MeshStandardMaterial({
    map: cementTexV,
    roughness: 0.86,
    metalness: 0.02,
  });
  const concretePadMat = new THREE.MeshStandardMaterial({
    color: 0xd5dde5,
    roughness: 0.88,
  });

  // 1. West Spine Cement Road (ผ่านหน้าอาคารละหมาด และโรงอาหาร ออกประตูทางออกทิศใต้ฝั่งซ้ายสู่ซอยหน้าบ้านเกาะค่าง)
  const westCementSpine = new THREE.Mesh(new THREE.PlaneGeometry(51.4, 3.6), cementMatV);
  westCementSpine.rotation.x = -Math.PI / 2;
  westCementSpine.rotation.z = Math.PI / 2;
  westCementSpine.position.set(-25.5, 0.03, 8.5);
  westCementSpine.receiveShadow = true;
  group.add(westCementSpine);

  // 2. Central Cement Avenue (ผ่านหน้าห้องประชุม อาคารสราญสุข และอาคารแสงเทียน)
  const centralCementAve = new THREE.Mesh(new THREE.PlaneGeometry(47.0, 3.6), cementMatH);
  centralCementAve.rotation.x = -Math.PI / 2;
  centralCementAve.position.set(-0.2, 0.03, 6.2);
  centralCementAve.receiveShadow = true;
  group.add(centralCementAve);

  // 3. East Spine Cement Road (ผ่านหน้าอาคารอนุบาล อาคารร่มฤดี ออกประตูหน้าโรงเรียนสู่ซอยหน้าบ้านเกาะค่าง)
  const eastCementSpine = new THREE.Mesh(new THREE.PlaneGeometry(56.2, 4.2), cementMatV);
  eastCementSpine.rotation.x = -Math.PI / 2;
  eastCementSpine.rotation.z = Math.PI / 2;
  eastCementSpine.position.set(25.4, 0.03, 6.1);
  eastCementSpine.receiveShadow = true;
  group.add(eastCementSpine);

  // Mid-left paved courtyard (positioned north of the agricultural strip, keeping Sara Wirot front open)
  const westPlaza = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.2), concretePadMat);
  westPlaza.rotation.x = -Math.PI / 2;
  westPlaza.position.set(-20.2, 0.02, -16.8);
  westPlaza.receiveShadow = true;
  group.add(westPlaza);

  // Inner courtyard drive in front of Sara Wirot (wide open space)
  const northDrive = new THREE.Mesh(new THREE.PlaneGeometry(54, 7.5), concretePadMat);
  northDrive.rotation.x = -Math.PI / 2;
  northDrive.position.set(0, 0.02, -19.0);
  northDrive.receiveShadow = true;
  group.add(northDrive);

  return group;
}

export function buildInstancedTrees(): THREE.Group {
  const group = new THREE.Group();

  // Tree coordinates carefully avoiding roads, buildings, and football pitch
  const treePositions: [number, number, number][] = [];

  // South sidewalk row (along fence — leave gaps for south-left exit at x=-25.5, centered sign at x=0, and main gate at x=25.4)
  for (let x = -38; x <= 38; x += 4.8) {
    if (x > -29.0 && x < -22.0) continue; // skip south-left exit gate
    if (x > -9.2 && x < 9.2) continue; // skip centered school sign & flower bushes
    if (x > 21.0 && x < 31.5) continue; // skip main gate & guardhouse
    treePositions.push([x, 0, 33.2]);
  }
  // Just inside south lawn border
  for (let x = -20; x <= 20; x += 5.0) {
    treePositions.push([x, 0, 29.8]);
  }
  // Left & right edges framing football field (as in reference map)
  for (const z of [14, 19, 24]) {
    treePositions.push([-22.0, 0, z]);
    treePositions.push([21.4, 0, z]);
  }
  // Walkway between football field and central buildings
  for (let x = -21; x <= 21; x += 4.6) {
    if (Math.abs(x) < 2.8) continue; // leave center sightline to flagpole open
    treePositions.push([x, 0, 9.2]);
  }
  // Along west side road ("ซอยข้างโรงเรียน")
  for (let z = -34; z <= 30; z += 5.4) {
    treePositions.push([-48.5, 0, z]);
    treePositions.push([-38.0, 0, z]);
  }
  // East perimeter behind Rom Ruedi & Anuban
  for (let z = -28; z <= 28; z += 5.2) {
    treePositions.push([41.0, 0, z]);
    treePositions.push([45.5, 0, z + 2.2]);
  }
  // Decorative trees along outer edges of the inner courtyard (keeping Sara Wirot & prayer hall clear)
  treePositions.push([-28.5, 0, -15.5], [-12.0, 0, -15.0], [11.5, 0, -15.0]);
  // North grove behind Sara Wirot
  for (let x = -34; x <= 36; x += 4.8) {
    treePositions.push([x, 0, -36.5]);
    treePositions.push([x + 2.1, 0, -41.5]);
  }
  // Outer forest clusters
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2;
    if (angle > 0.65 && angle < 2.55) continue; // keep south camera sightline open
    const r = 56 + ((i * 17) % 26);
    const tx = Math.cos(angle) * r * 1.15;
    const tz = Math.sin(angle) * r * 0.9 - 10;
    if (tz > 34) continue;
    treePositions.push([tx, 0, tz]);
  }

  const count = treePositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 6);
  trunkGeo.translate(0, 0.8, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a2d,
    roughness: 0.9,
    flatShading: true,
  });

  const canopyLowerGeo = new THREE.IcosahedronGeometry(1.25, 0);
  canopyLowerGeo.translate(0, 2.3, 0);
  const canopyUpperGeo = new THREE.IcosahedronGeometry(0.92, 0);
  canopyUpperGeo.translate(0.18, 3.2, -0.1);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.0,
    flatShading: true,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const lowerCanopies = new THREE.InstancedMesh(canopyLowerGeo, foliageMat, count);
  const upperCanopies = new THREE.InstancedMesh(canopyUpperGeo, foliageMat, count);

  trunks.castShadow = true;
  lowerCanopies.castShadow = true;
  lowerCanopies.receiveShadow = true;
  upperCanopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color(0x22c55e),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x4ade80),
    new THREE.Color(0x15803d),
    new THREE.Color(0x84cc16),
  ];

  for (let i = 0; i < count; i++) {
    const [x, y, z] = treePositions[i];
    const s = 0.85 + ((i * 37) % 30) / 100;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ((i * 73) % 360) * (Math.PI / 180), 0);
    dummy.scale.set(s, s * (0.92 + ((i * 19) % 20) / 100), s);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    lowerCanopies.setMatrixAt(i, dummy.matrix);
    upperCanopies.setMatrixAt(i, dummy.matrix);

    const col = palette[i % palette.length];
    lowerCanopies.setColorAt(i, col);
    upperCanopies.setColorAt(i, palette[(i + 2) % palette.length]);
  }

  trunks.instanceMatrix.needsUpdate = true;
  lowerCanopies.instanceMatrix.needsUpdate = true;
  upperCanopies.instanceMatrix.needsUpdate = true;
  if (lowerCanopies.instanceColor) lowerCanopies.instanceColor.needsUpdate = true;
  if (upperCanopies.instanceColor) upperCanopies.instanceColor.needsUpdate = true;

  trunks.computeBoundingSphere();
  lowerCanopies.computeBoundingSphere();
  upperCanopies.computeBoundingSphere();

  group.add(trunks, lowerCanopies, upperCanopies);
  return group;
}

export function buildStreetLamps(
  maxAnisotropy: number,
  mats: SceneMaterials,
): { group: THREE.Group; nightLights: THREE.PointLight[] } {
  const group = new THREE.Group();
  const nightLights: THREE.PointLight[] = [];

  mats.lampPool.map = createGlowPoolTexture(maxAnisotropy);

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.35,
  });

  const lampCoords: [number, number, number][] = [
    // South road lamps (flanking the centered sign and entrances cleanly)
    [-32, 34.0, 0],
    [-16, 34.0, 0],
    [-9.2, 34.0, 0],
    [9.2, 34.0, 0],
    [19.5, 34.0, 0],
    [34, 34.0, 0],
    // West road lamps
    [-39.8, 20.0, Math.PI / 2],
    [-39.8, 0, Math.PI / 2],
    [-39.8, -16, Math.PI / 2],
    // Internal campus cement roads
    [-27.5, 24, Math.PI / 2],
    [-27.5, 12, Math.PI / 2],
    [-27.5, -6, Math.PI / 2],
    [-12, 8.2, 0],
    [10, 8.2, 0],
    [23.2, 22, -Math.PI / 2],
    [23.2, 8, -Math.PI / 2],
    [23.2, -6, -Math.PI / 2],
    [-10, -21, 0],
    [12, -21, 0],
    [-26, -21, 0],
  ];

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8);
  const armGeo = new THREE.BoxGeometry(0.1, 0.1, 0.9);
  const headGeo = new THREE.ConeGeometry(0.28, 0.25, 6);
  const bulbGeo = new THREE.SphereGeometry(0.2, 8, 6);
  const poolGeo = new THREE.PlaneGeometry(7.5, 7.5);

  for (const [lx, lz, rotY] of lampCoords) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = rotY;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.1;
    pole.castShadow = true;
    lamp.add(pole);

    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(0, 4.15, 0.38);
    lamp.add(arm);

    const head = new THREE.Mesh(headGeo, poleMat);
    head.position.set(0, 4.18, 0.78);
    lamp.add(head);

    const bulb = new THREE.Mesh(bulbGeo, mats.lampBulb);
    bulb.position.set(0, 4.02, 0.78);
    lamp.add(bulb);

    const pool = new THREE.Mesh(poolGeo, mats.lampPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.04, 0.78);
    lamp.add(pool);

    group.add(lamp);
  }

  // Strategic Zone PointLights (capped at 7 to keep GPU/WebGL shaders super fast!)
  const zoneLightPositions: [number, number, number][] = [
    [16, 5.5, 32],   // Front Gate & Sign
    [-1, 6.5, 13],   // Flagpole & Front Lawn
    [-25, 5.5, 4],   // Canteen & Assembly Hall
    [4, 5.5, 2],     // Saran Suk & Saeng Thian
    [32, 6.5, 13],   // Rom Ruedi 2-story
    [1, 7.5, -24],   // Sara Wirot 3-story
    [-1, 4.5, -14],  // Central Flower Garden
  ];

  for (const [px, py, pz] of zoneLightPositions) {
    const pl = new THREE.PointLight(0xffb74d, 0, 34, 1.4);
    pl.position.set(px, py, pz);
    group.add(pl);
    nightLights.push(pl);
  }

  return { group, nightLights };
}

export function buildLowPolyCar(mats: SceneMaterials): THREE.Group {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.32,
    metalness: 0.25,
    flatShading: true,
  });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.15,
    metalness: 0.6,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 1.7), bodyMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 1.46), bodyMat);
  cabin.position.set(-0.1, 1.28, 0);
  cabin.castShadow = true;
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 1.38), cabinGlassMat);
  windshield.position.set(-0.1, 1.25, 0);
  car.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.05, 1.05]) {
    for (const wz of [-0.82, 0.82]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.36, wz);
      car.add(wheel);
    }
  }

  for (const hz of [-0.52, 0.52]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.28), mats.headlight);
    hl.position.set(1.71, 0.68, hz);
    car.add(hl);
  }

  return car;
}

export function buildSurroundings(
  maxAnisotropy: number,
  mats: SceneMaterials,
): {
  group: THREE.Group;
  clouds: THREE.Group[];
  stars: THREE.Points;
  starsMat: THREE.PointsMaterial;
  moonMesh: THREE.Mesh;
  sunDisc: THREE.Mesh;
} {
  const group = new THREE.Group();
  const clouds: THREE.Group[] = [];

  // Rolling Low-Poly Background Hills (North, East, West)
  const hillMat1 = new THREE.MeshStandardMaterial({
    color: 0x5bb43a,
    roughness: 0.92,
    flatShading: true,
  });
  const hillMat2 = new THREE.MeshStandardMaterial({
    color: 0x4ca330,
    roughness: 0.94,
    flatShading: true,
  });

  const hills: [number, number, number, number, number][] = [
    [-70, -78, 36, 14, 0],
    [-15, -86, 44, 18, 1],
    [45, -80, 38, 15, 0],
    [90, -55, 32, 12, 1],
    [-92, -45, 30, 12, 1],
  ];
  for (const [hx, hz, rad, h, matIdx] of hills) {
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(rad, h, 7),
      matIdx === 0 ? hillMat1 : hillMat2,
    );
    hill.position.set(hx, h / 2 - 1.2, hz);
    hill.rotation.y = hx * 0.1;
    hill.receiveShadow = true;
    group.add(hill);
  }

  // Cute distant village houses on northern foothills (like in reference map)
  const cottageWall = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
    flatShading: true,
  });
  const cottageRoof = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.7,
    flatShading: true,
  });
  const cottages: [number, number, number][] = [
    [-22, -54, 0.2],
    [-6, -58, -0.15],
    [16, -55, 0.1],
    [32, -52, -0.3],
  ];
  for (const [cx, cz, rot] of cottages) {
    const c = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.2), cottageWall);
    box.position.y = 1.2;
    const roof = new THREE.Mesh(createHippedRoofGeometry(4.8, 3.8, 1.6), cottageRoof);
    roof.position.y = 2.4;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 3.28), mats.windowGlow);
    win.position.y = 1.3;
    c.add(box, roof, win);
    c.position.set(cx, 0, cz);
    c.rotation.y = rot;
    group.add(c);
  }

  // Small utility pavilion behind Canteen (matching upper-left small grey-roof building)
  const util = new THREE.Group();
  const utilBody = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.5, 4.2), cottageWall);
  utilBody.position.y = 1.25;
  utilBody.castShadow = true;
  const utilRoof = new THREE.Mesh(createHippedRoofGeometry(7.2, 4.9, 1.5), cottageRoof);
  utilRoof.position.y = 2.5;
  utilRoof.castShadow = true;
  const utilWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 4.28), mats.windowGlow);
  utilWin.position.y = 1.35;
  util.add(utilBody, utilRoof, utilWin);
  util.position.set(-24, 0, -24);
  group.add(util);

  // Contact Shadow under Flagpole & Car
  void maxAnisotropy;
  void createContactShadowTexture;

  // Fluffy Low-Poly Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const cloudCoords: [number, number, number, number][] = [
    [-45, 36, -45, 1.2],
    [10, 40, -52, 1.4],
    [52, 34, -25, 1.0],
    [-58, 35, 5, 1.1],
    [35, 38, 18, 0.95],
  ];
  for (const [cx, cy, cz, scale] of cloudCoords) {
    const cg = new THREE.Group();
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 2.4],
      [-2.1, -0.3, 0.2, 1.7],
      [2.2, -0.25, -0.2, 1.85],
      [0.6, 0.7, 0.3, 1.6],
    ];
    for (const [px, py, pz, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.position.set(px, py, pz);
      cg.add(puff);
    }
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(scale);
    group.add(cg);
    clouds.push(cg);
  }

  // Night Starfield
  const starCount = 380;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = (((i * 53) % 72) + 8) * (Math.PI / 180);
    const rad = 145;
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = rad * Math.cos(phi) + 10;
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xfef9c3,
    size: 1.5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starsMat);
  group.add(stars);

  // Glowing Moon & Sun Discs in the sky
  const moonMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.2, 1),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0 }),
  );
  moonMesh.position.set(-45, 58, -80);
  group.add(moonMesh);

  const sunDisc = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.8, 1),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 1 }),
  );
  sunDisc.position.set(45, 65, -75);
  group.add(sunDisc);

  return { group, clouds, stars, starsMat, moonMesh, sunDisc };
}
