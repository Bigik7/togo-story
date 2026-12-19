import * as THREE from 'three';
import { CODE_QUIZ, FOODS, MARKET_ITEMS, NPCS, QUESTS, greetIndex, hearts, type Line, type NpcDef } from '../play/content';
import { patchHud, type HudSnapshot } from '../play/hud';
import { QUEST_ORDER, createSave, loadSave, reduce, refreshQuests, skillLevel, writeSave, type Save } from '../play/state';
import { connectCity, saveProfile, type NetPlayer } from '../net/client';
import { CELL, isWater, loadCity, type Building, type City, type Site } from '../world/geo';

type Mount = 'foot' | 'zem' | 'moto' | 'car';

interface Actor {
  def: NpcDef;
  x: number;
  z: number;
  mesh: THREE.Group;
}

interface Stall {
  id: string;
  x: number;
  z: number;
  foods: string[];
}

interface Car {
  route: number;
  dist: number;
  speed: number;
}

const SHIRTS = [0xe07a2f, 0x1f7a4d, 0x24315e, 0xc43b6e];
const DISHES = ['Brochettes', 'Alloco', 'Bière', 'Jus'];

export class Session {
  private canvas: HTMLCanvasElement;
  private save: Save;
  private city: City | null = null;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sun!: THREE.DirectionalLight;
  private ambient!: THREE.AmbientLight;
  private lampMat!: THREE.MeshStandardMaterial;
  private player = new THREE.Group();
  private shirtMat = new THREE.MeshStandardMaterial({ color: SHIRTS[0], roughness: 0.8 });
  private bike = new THREE.Group();
  private x = 0;
  private z = 0;
  private yaw = 0;
  private camYaw = 0;
  private speed = 0;
  private mount: Mount = 'foot';
  private rentalSeconds = 0;
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private tap: { x: number; z: number } | null = null;
  private running = false;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private chunkAcc = 0;
  private alive = true;
  private chunks = new Map<string, THREE.Object3D | null>();
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private bldMat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02, vertexColors: false });
  private actors: Actor[] = [];
  private cars: Car[] = [];
  private carMesh!: THREE.InstancedMesh;
  private routeLen: number[][] = [];
  private stalls: Stall[] = [];
  private prompt: string | null = null;
  private toast: string | null = null;
  private toastUntil = 0;
  private dialogue: { npc: NpcDef; reply: string | null } | null = null;
  private offer: HudSnapshot['offer'] = null;
  private paused = false;
  private interior: HudSnapshot['interior'] = null;
  private returnPos = { x: 0, z: 0, yaw: 0 };
  private cityRoot = new THREE.Group();
  private roomRoot = new THREE.Group();
  private help = true;
  private helpUntil = 0;
  private marker = new THREE.Mesh();
  private crashes = 0;
  private zem: { time: number; leg: number; total: number; target: [number, number]; carrying: boolean } | null = null;
  private market: { time: number; served: number; customer: { x: number; z: number; want: string } | null } | null = null;
  private service: { time: number; score: number; tables: { order: string | null }[]; selected: number | null } | null = null;
  private quiz: { time: number; index: number; score: number } | null = null;
  private mapCtx: CanvasRenderingContext2D | null = null;
  private mapBake: HTMLCanvasElement | null = null;
  private mapBounds = { X0: 0, Z0: 0, X1: 1, Z1: 1 };
  private dummy = new THREE.Object3D();
  private sky = new THREE.Color();
  private fog = new THREE.Color();
  private listeners: (() => void)[] = [];
  private tab: 'rue' | 'maison' | 'carte' | 'phone' = 'rue';
  private mapX = 0;
  private mapZ = 0;
  private mapZoom = 1;
  private gpsName: string | null = null;
  private gpsLine: THREE.Line | null = null;
  private furniture: { kind: string; x: number; z: number }[] = [];
  private quartier: 'be' | 'tokoin' | 'agoe' = 'be';
  private token: string | null = null;
  private net: { send: (data: unknown) => void; close: () => void } | null = null;
  private selfId = '';
  private online = 1;
  private remotes = new Map<string, THREE.Group>();
  private remoteTargets = new Map<string, { x: number; z: number; yaw: number }>();
  private lastNet = 0;
  private others: { id: string; pseudo: string }[] = [];
  private votes: Record<string, number> = { be: 0, tokoin: 0, agoe: 0 };
  private chat: { from: string; text: string; channel: string }[] = [];
  private districtLabels = new THREE.Group();

  constructor(
    canvas: HTMLCanvasElement,
    save: Save | null,
    birth: {
      name: string;
      gender: Save['gender'];
      shirt: number;
      quality: Save['quality'];
      quartier?: 'be' | 'tokoin' | 'agoe';
      token?: string;
      furniture?: { kind: string; x: number; z: number }[];
    } | null,
  ) {
    this.canvas = canvas;
    if (save) this.save = save;
    else {
      this.save = createSave({
        name: birth?.name || 'Abla',
        gender: birth?.gender || 'femme',
        shirt: birth?.shirt ?? 0,
        quality: birth?.quality || 'low',
        x: Number.NaN,
        z: Number.NaN,
      });
      this.save.quartier = birth?.quartier || 'be';
    }
    this.quartier = this.save.quartier || birth?.quartier || 'be';
    this.token = birth?.token || null;
    this.furniture = this.save.furniture || birth?.furniture || [];
  }

  async start() {
    try {
      const city = await loadCity();
      if (!this.alive) return;
      this.city = city;
      if (!Number.isFinite(this.save.x) || !Number.isFinite(this.save.z)) {
        const spot = city.sites[this.quartier] || city.sites.be;
        const nudge = (this.save.name.length * 7) % 18;
        this.save = { ...this.save, x: spot.x + nudge, z: spot.z + 6, yaw: 2.05 };
      }
      this.x = this.save.x;
      this.z = this.save.z;
      this.yaw = this.save.yaw;
      this.camYaw = this.yaw;
      this.buildScene();
      this.bindInput();
      this.mapX = this.x;
      this.mapZ = this.z;
      this.linkNet();
      this.helpUntil = performance.now() + 9000;
      this.push(true);
      this.last = performance.now();
      const loop = (now: number) => {
        if (!this.alive) return;
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    } catch (error) {
      patchHud({ ...this.baseHud(), loading: 'La carte n’a pas pu se charger.', ready: false });
      console.error(error);
    }
  }

  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    for (const off of this.listeners) off();
    this.renderer?.dispose();
    this.net?.close();
    const placed = reduce(refreshQuests(this.save), { type: 'place', x: this.x, z: this.z, yaw: this.yaw });
    placed.furniture = this.furniture;
    placed.quartier = this.quartier;
    writeSave(placed);
    if (this.token) void saveProfile(this.token, { x: this.x, z: this.z, yaw: this.yaw, money: placed.money, furniture: this.furniture, home: placed.home }).catch(() => undefined);
  }

  setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
    if (Math.hypot(x, y) > 0.2) this.tap = null;
  }

  dragCamera(dx: number) {
    this.camYaw -= dx * 0.005;
  }

  pointer(clientX: number, clientY: number) {
    if (this.interior || this.paused || this.dialogue) return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3(nx, ny, 0.5).unproject(this.camera).sub(origin).normalize();
    if (Math.abs(dir.y) < 0.001) return;
    const t = -origin.y / dir.y;
    if (t < 0) return;
    this.tap = { x: origin.x + dir.x * t, z: origin.z + dir.z * t };
  }

  interact() {
    if (!this.city || this.paused) return;
    if (this.dialogue?.reply) {
      this.dialogue = null;
      this.push(true);
      return;
    }
    if (this.dialogue || this.offer) return;
    const hit = this.nearest();
    if (!hit) return;
    if (hit.kind === 'npc') this.openNpc(hit.npc);
    else if (hit.kind === 'stall') this.openStall(hit.stall);
    else if (hit.kind === 'garage') this.openGarage();
    else if (hit.kind === 'door') this.enter(hit.room);
    else if (hit.kind === 'bed') this.sleep();
    else if (hit.kind === 'party') this.party();
    else if (hit.kind === 'customer') this.openCustomer();
    else if (hit.kind === 'exit') this.exitInterior();
  }

  choose(id: string) {
    if (id === 'close') {
      this.dialogue = null;
      this.offer = null;
      this.push(true);
      return;
    }
    if (id.startsWith('food:')) {
      const food = FOODS.find((item) => item.id === id.slice(5));
      if (!food) return;
      if (this.save.money < food.cost) return this.showToast('Pas assez de francs.');
      this.commit(reduce(this.save, { type: 'eat', cost: food.cost, hunger: food.hunger, mood: food.mood }));
      this.offer = null;
      this.showToast(`${food.name} · −${food.cost} FCFA`);
      return;
    }
    if (id.startsWith('market:')) {
      this.serveMarket(id.slice(7));
      return;
    }
    if (id.startsWith('quiz:')) {
      this.answerQuiz(Number(id.slice(5)));
      return;
    }
    if (id.startsWith('table:')) {
      if (this.service) this.service.selected = Number(id.slice(6));
      this.push(true);
      return;
    }
    if (id.startsWith('dish:')) {
      this.serveTable(id.slice(5));
      return;
    }
    if (id === 'buy-moto' || id === 'buy-car') {
      const kind = id === 'buy-moto' ? 'moto' : 'car';
      const cost = kind === 'moto' ? 8000 : 22000;
      if (this.save.money < cost) return this.showToast('Pas assez de francs.');
      this.commit(reduce(this.save, { type: 'vehicle', kind, cost }));
      this.offer = null;
      this.showToast(kind === 'moto' ? 'La moto est à toi. Touche F.' : 'La voiture est à toi. Touche F.');
      return;
    }
    if (!this.dialogue) return;
    const line = this.dialogue.npc.lines.find((item) => item.id === id);
    if (!line) return;
    this.applyLine(this.dialogue.npc, line);
  }

  toggleVehicle() {
    if (this.interior || this.paused) return;
    if (this.mount !== 'foot') {
      this.dismount();
      return;
    }
    if (this.save.ownsCar) this.mount = 'car';
    else if (this.save.ownsMoto) this.mount = 'moto';
    else this.mount = 'zem';
    this.rentalSeconds = 0;
    this.speed = 0;
    this.showToast(this.mount === 'zem' ? 'Zém loué. F pour descendre.' : 'Tu roules.');
  }

  togglePause(force?: boolean) {
    this.paused = force ?? !this.paused;
    if (this.paused) document.exitPointerLock?.();
    this.push(true);
  }

  setQuality(quality: Save['quality']) {
    this.commit(reduce(this.save, { type: 'pref', quality }));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'high' ? 1.6 : 1.1));
  }

  setMute(mute: boolean) {
    this.commit(reduce(this.save, { type: 'pref', mute }));
  }

  attachMap(canvas: HTMLCanvasElement) {
    this.mapCtx = canvas.getContext('2d');
    this.drawMap();
  }

  private commit(next: Save) {
    this.save = refreshQuests(next);
    this.push(true);
  }

  private showToast(text: string) {
    this.toast = text;
    this.toastUntil = performance.now() + 3400;
    this.push(true);
  }

  private buildScene() {
    const city = this.city!;
    const quality = this.save.quality;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: quality === 'high', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.6 : 1.1));
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc5e4f2, quality === 'high' ? 0.00042 : 0.00072);
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.2, 4000);
    this.ambient = new THREE.AmbientLight(0xfff2dd, 0.7);
    this.sun = new THREE.DirectionalLight(0xfff4d8, 1.05);
    this.sun.position.set(40, 80, 20);
    this.scene.add(this.ambient, this.sun);
    this.scene.add(this.cityRoot, this.roomRoot);
    this.roomRoot.visible = false;

    const { minX, maxX, minZ, maxZ } = city.bounds;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(maxX - minX + 5000, maxZ - minZ + 5000),
      new THREE.MeshStandardMaterial({ color: 0xc5d39a, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
    this.cityRoot.add(ground);
    this.cityRoot.add(this.ribbon(city, 'sand'));
    this.cityRoot.add(this.ribbon(city, 'water'));
    this.cityRoot.add(this.roadMesh(city));
    this.addLandmarks(city);
    this.addLamps(city);
    this.makePlayer();
    this.makeNpcs(city);
    this.makeCars(city);
    this.makeStalls(city);
    this.marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: 0xf0b429, emissive: 0xf0b429, emissiveIntensity: 0.45 }),
    );
    this.cityRoot.add(this.marker);
    this.bakeMap(city);
    this.syncChunks(true);
    this.resize();
  }

  private ribbon(city: City, kind: 'sand' | 'water') {
    const { x0, x1, zs } = city.shore;
    const positions: number[] = [];
    const inner = kind === 'sand' ? -10 : 16;
    const outer = kind === 'sand' ? 22 : 900;
    const y = kind === 'sand' ? 0.02 : -0.25;
    for (let i = 0; i < zs.length - 1; i += 1) {
      const xa = x0 + ((x1 - x0) * i) / (zs.length - 1);
      const xb = x0 + ((x1 - x0) * (i + 1)) / (zs.length - 1);
      const quad = [
        [xa, y, zs[i] + inner],
        [xb, y, zs[i + 1] + inner],
        [xb, y, zs[i + 1] + outer],
        [xa, y, zs[i] + inner],
        [xb, y, zs[i + 1] + outer],
        [xa, y, zs[i] + outer],
      ];
      for (const p of quad) positions.push(p[0], p[1], p[2]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: kind === 'sand' ? 0xf3ddb0 : 0x1c86b0,
      roughness: kind === 'sand' ? 1 : 0.25,
      metalness: kind === 'sand' ? 0 : 0.08,
    });
    return new THREE.Mesh(geo, mat);
  }

  private roadMesh(city: City) {
    const positions: number[] = [];
    const colors: number[] = [];
    const color = new THREE.Color();
    for (const road of city.roads) {
      const width = road.kind === 'trunk' ? 14 : road.kind === 'primary' ? 11 : road.kind === 'secondary' ? 8 : 6;
      color.set(road.kind === 'tertiary' ? 0x6d7278 : 0x4e545c);
      for (let i = 1; i < road.pts.length; i += 1) {
        this.pushRibbon(positions, colors, road.pts[i - 1], road.pts[i], width, 0.07, color);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  }

  private pushRibbon(positions: number[], colors: number[], a: [number, number], b: [number, number], width: number, y: number, color: THREE.Color) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * width * 0.5;
    const pz = (dx / len) * width * 0.5;
    const verts = [
      [a[0] + px, y, a[1] + pz],
      [a[0] - px, y, a[1] - pz],
      [b[0] - px, y, b[1] - pz],
      [a[0] + px, y, a[1] + pz],
      [b[0] - px, y, b[1] - pz],
      [b[0] + px, y, b[1] + pz],
    ];
    for (const v of verts) {
      positions.push(v[0], v[1], v[2]);
      colors.push(color.r, color.g, color.b);
    }
  }

  private addLandmarks(city: City) {
    const add = (site: Site, mesh: THREE.Object3D) => {
      mesh.position.set(site.x, 0, site.z);
      this.cityRoot.add(mesh);
      const label = this.label(site.name);
      label.position.set(site.x, 16, site.z);
      this.cityRoot.add(label);
    };
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 16, 2.2), new THREE.MeshStandardMaterial({ color: 0xf7f4ee }));
    obelisk.position.y = 8;
    const group = new THREE.Group();
    group.add(obelisk);
    add(city.sites.monument, group);

    const market = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const stall = new THREE.Mesh(new THREE.BoxGeometry(6, 2.4, 4), new THREE.MeshStandardMaterial({ color: [0xc43b6e, 0xe2a31a, 0x1f7a4d, 0x314e8a][i % 4] }));
      stall.position.set((i % 4) * 7 - 10, 1.6, Math.floor(i / 4) * 6);
      market.add(stall);
    }
    add(city.sites.marche, market);

    const campus = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(28, 10, 12), new THREE.MeshStandardMaterial({ color: 0xf0e2c8 }));
      block.position.set(i * 34 - 20, 5, 0);
      campus.add(block);
    }
    add(city.sites.universite, campus);

    const port = new THREE.Group();
    const shed = new THREE.Mesh(new THREE.BoxGeometry(40, 12, 18), new THREE.MeshStandardMaterial({ color: 0x8a939c }));
    shed.position.y = 6;
    const crane = new THREE.Mesh(new THREE.BoxGeometry(2, 28, 2), new THREE.MeshStandardMaterial({ color: 0xd9892b }));
    crane.position.set(24, 14, 8);
    port.add(shed, crane);
    add(city.sites.port, port);

    const stade = new THREE.Group();
    const field = new THREE.Mesh(new THREE.CircleGeometry(28, 24), new THREE.MeshStandardMaterial({ color: 0x3c9a55 }));
    field.rotation.x = -Math.PI / 2;
    field.position.y = 0.1;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(34, 6, 6, 24), new THREE.MeshStandardMaterial({ color: 0xd7d2c8 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 4;
    stade.add(field, ring);
    add(city.sites.stade, stade);
    const big: [string, string, number][] = [
      ['BÈ', 'be', 48],
      ['TOKOIN', 'tokoin', 42],
      ['AGOÈ', 'agoe', 46],
      ['GRAND MARCHÉ', 'marche', 36],
      ['LAGUNE DE BÈ', 'be', 34],
      ['PORT', 'port', 40],
      ['UNIVERSITÉ', 'universite', 36],
      ['KÉGUÉ', 'stade', 34],
      ['BOULEVARD DU MONO', 'spawn', 30],
    ];
    for (const [text, id, scale] of big) {
      const site = city.sites[id];
      if (!site) continue;
      const sprite = this.bigLabel(text);
      const shift = text.startsWith('LAGUNE') ? 700 : text.startsWith('BOULEVARD') ? 40 : 0;
      sprite.position.set(site.x + shift, 40, site.z);
      sprite.scale.set(scale * 4, scale * 0.9, 1);
      this.districtLabels.add(sprite);
    }
    this.districtLabels.visible = false;
    this.cityRoot.add(this.districtLabels);
  }

  private bigLabel(text: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(44, 36, 28, 0.2)';
    ctx.font = '800 92px Fraunces, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 384, 110);
    ctx.fillStyle = '#fffaf2';
    ctx.fillText(text, 380, 104);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
    return sprite;
  }

  private label(text: string, scale = 9) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(44,24,16,0.78)';
    ctx.beginPath();
    ctx.roundRect(8, 16, 496, 64, 18);
    ctx.fill();
    ctx.fillStyle = '#fff8ee';
    ctx.font = '700 36px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 60);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
    sprite.scale.set(scale, scale * 0.2, 1);
    return sprite;
  }

  private addLamps(city: City) {
    const count = Math.min(city.lamps.length, this.save.quality === 'high' ? 1600 : 700);
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 5, 5), new THREE.MeshStandardMaterial({ color: 0xf7e2a8, emissive: 0xf0b429, emissiveIntensity: 0.15 }), count);
    this.lampMat = mesh.material as THREE.MeshStandardMaterial;
    for (let i = 0; i < count; i += 1) {
      this.dummy.position.set(city.lamps[i][0], 2.5, city.lamps[i][1]);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.cityRoot.add(mesh);
  }

  private makePlayer() {
    this.shirtMat.color.setHex(SHIRTS[this.save.shirt] ?? SHIRTS[0]);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.7, 4, 8), this.shirtMat);
    body.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc68642 }));
    head.position.y = 1.85;
    const legMat = new THREE.MeshStandardMaterial({ color: 0x2c241c });
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 3, 6), legMat);
    const legR = legL.clone();
    legL.position.set(-0.14, 0.4, 0);
    legR.position.set(0.14, 0.4, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 1.5), new THREE.MeshStandardMaterial({ color: 0x1c1c1c }));
    seat.position.set(0, 0.42, 0);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0x222 }));
    wheel.rotation.z = Math.PI / 2;
    const wheel2 = wheel.clone();
    wheel.position.set(0, 0.28, 0.55);
    wheel2.position.set(0, 0.28, -0.55);
    this.bike.add(seat, wheel, wheel2);
    this.bike.visible = false;
    this.player.add(body, head, legL, legR, this.bike);
    this.player.position.set(this.x, 0, this.z);
    this.scene.add(this.player);
  }

  private makeNpcs(city: City) {
    for (const def of NPCS) {
      const site = city.sites[def.site];
      const x = site.x + def.dx;
      const z = site.z + def.dz;
      const mesh = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.65, 4, 8), new THREE.MeshStandardMaterial({ color: def.shirt }));
      body.position.y = 1.1;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshStandardMaterial({ color: 0xa86b3c }));
      head.position.y = 1.75;
      mesh.add(body, head, this.label(def.name, 3.4));
      mesh.children[2].position.y = 2.6;
      mesh.position.set(x, 0, z);
      this.cityRoot.add(mesh);
      this.actors.push({ def, x, z, mesh });
    }
  }

  private makeCars(city: City) {
    const geo = new THREE.BoxGeometry(1.8, 1.1, 4);
    this.carMesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), 16);
    const paints = [0xf4f7fb, 0xe07a2f, 0x1f4d8a, 0xf2d34a, 0x22262c, 0xc4492c];
    for (let i = 0; i < 16; i += 1) {
      const route = i % city.routes.length;
      this.cars.push({ route, dist: (i * 80) % 400, speed: 7 + (i % 4) });
      this.carMesh.setColorAt(i, new THREE.Color(paints[i % paints.length]));
    }
    this.routeLen = city.routes.map((route) => {
      const lens = [0];
      for (let i = 1; i < route.length; i += 1) lens.push(lens[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
      return lens;
    });
    this.cityRoot.add(this.carMesh);
  }

  private makeStalls(city: City) {
    const spot = (id: string, site: string, foods: string[], dx = 0, dz = 0) => {
      const s = city.sites[site];
      this.stalls.push({ id, x: s.x + dx, z: s.z + dz, foods });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.4), new THREE.MeshStandardMaterial({ color: 0xe2a31a }));
      mesh.position.set(s.x + dx, 0.8, s.z + dz);
      this.cityRoot.add(mesh);
    };
    spot('plage', 'spawn', ['alloco', 'brochettes', 'bissap'], -22, -8);
    spot('marche', 'marche', ['akoume', 'alloco', 'bissap'], -14, 16);
    spot('be', 'be', ['akoume', 'brochettes', 'bissap'], 10, -8);
    const garage = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 6), new THREE.MeshStandardMaterial({ color: 0x8d5524 }));
    const g = city.sites.tokoin;
    garage.position.set(g.x + 34, 2, g.z - 22);
    this.cityRoot.add(garage);
  }

  private syncChunks(force = false) {
    const city = this.city!;
    const rad = this.save.quality === 'high' ? 3 : 2;
    const cx = Math.floor(this.x / CELL);
    const cz = Math.floor(this.z / CELL);
    const need = new Set<string>();
    for (let ix = cx - rad; ix <= cx + rad; ix += 1) {
      for (let iz = cz - rad; iz <= cz + rad; iz += 1) need.add(`${ix},${iz}`);
    }
    if (!force && this.chunks.size) {
      let same = true;
      if (need.size !== [...this.chunks.keys()].filter((key) => need.has(key)).length) same = false;
      for (const key of need) if (!this.chunks.has(key)) same = false;
      if (same) return;
    }
    for (const [key, obj] of this.chunks) {
      if (!need.has(key)) {
        if (obj) this.cityRoot.remove(obj);
        this.chunks.delete(key);
      }
    }
    for (const key of need) {
      if (this.chunks.has(key)) continue;
      const buildings = city.buildings.get(key) ?? [];
      const palms = city.palms.get(key) ?? [];
      if (!buildings.length && !palms.length) {
        this.chunks.set(key, null);
        continue;
      }
      const group = new THREE.Group();
      if (buildings.length) group.add(this.instances(buildings));
      if (palms.length) group.add(this.palmInstances(palms));
      this.cityRoot.add(group);
      this.chunks.set(key, group);
    }
  }

  private instances(buildings: Building[]) {
    const near = (x: number, z: number) => {
      const city = this.city!;
      for (const id of ['marche', 'universite', 'port', 'stade', 'monument']) {
        const site = city.sites[id];
        if (Math.hypot(site.x - x, site.z - z) < 26) return true;
      }
      return false;
    };
    const list = buildings.filter((b) => !near(b.x, b.z));
    const mesh = new THREE.InstancedMesh(this.boxGeo, this.bldMat, Math.max(1, list.length));
    mesh.count = list.length;
    list.forEach((b, i) => {
      this.dummy.position.set(b.x, b.h / 2, b.z);
      this.dummy.rotation.set(0, b.rot, 0);
      this.dummy.scale.set(b.w, b.h, b.d);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(b.color));
    });
    return mesh;
  }

  private palmInstances(palms: [number, number][]) {
    const geo = new THREE.CylinderGeometry(0.2, 0.32, 4.2, 5);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x2f7d32 }), palms.length);
    palms.forEach(([x, z], i) => {
      this.dummy.position.set(x, 2.1, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    });
    return mesh;
  }

  private bindInput() {
    const down = (event: KeyboardEvent) => {
      this.keys.add(event.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      if (event.repeat) return;
      if (event.code === 'KeyE') this.interact();
      if (event.code === 'KeyF') this.toggleVehicle();
      if (event.code === 'Escape') this.togglePause();
    };
    const up = (event: KeyboardEvent) => this.keys.delete(event.code);
    const move = (event: MouseEvent) => {
      if (document.pointerLockElement === this.canvas) this.camYaw -= event.movementX * 0.003;
    };
    const click = () => {
      if (window.matchMedia('(pointer: fine)').matches && !this.paused) this.canvas.requestPointerLock?.();
    };
    const resize = () => this.resize();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('mousemove', move);
    window.addEventListener('resize', resize);
    this.canvas.addEventListener('click', click);
    this.listeners.push(() => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('resize', resize);
      this.canvas.removeEventListener('click', click);
    });
  }

  private resize() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  private update(dt: number) {
    if (!this.city) return;
    if (this.toast && performance.now() > this.toastUntil) this.toast = null;
    if (this.help && performance.now() > this.helpUntil) this.help = false;
    if (!this.paused && !this.dialogue && !this.offer) {
      if (this.interior) this.updateInterior(dt);
      else this.updateWorld(dt);
      this.acc += dt;
      if (this.acc > 5) {
        const drain = this.running ? 0.7 : 0.4;
        this.save = refreshQuests(reduce(this.save, { type: 'tick', minutes: 15, drain }));
        this.acc = 0;
        this.discover();
      }
    }
    if (!this.interior) this.updateCars(dt);
    this.glideRemotes(dt);
    this.lastNet += dt;
    if (this.lastNet > 0.12 && this.net && this.tab === 'rue') {
      this.lastNet = 0;
      this.net.send({ t: 'move', x: this.x, z: this.z, yaw: this.yaw, mount: this.mount });
    }
    this.updateJobs(dt);
    this.updateMarker();
    this.updateCamera(dt);
    this.updateSky();
    this.chunkAcc += dt;
    if (this.chunkAcc > 0.45 && !this.interior) {
      this.syncChunks();
      this.chunkAcc = 0;
    }
    if (Math.floor(performance.now() / 250) !== Math.floor((performance.now() - dt * 1000) / 250)) {
      this.drawMap();
      this.push(false);
      if (Math.floor(performance.now() / 8000) !== Math.floor((performance.now() - dt * 1000) / 8000)) {
        writeSave(reduce(this.save, { type: 'place', x: this.x, z: this.z, yaw: this.yaw }));
      }
    }
  }

  private updateWorld(dt: number) {
    if (this.tab === 'carte' || this.tab === 'maison') return;
    const city = this.city!;
    let ix = 0;
    let iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp')) iz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1;
    if (this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    ix += this.joyX;
    iz += this.joyY;
    this.running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    const rx = Math.sin(this.camYaw + Math.PI / 2);
    const rz = Math.cos(this.camYaw + Math.PI / 2);
    let mx = fx * iz + rx * ix;
    let mz = fz * iz + rz * ix;
    if (this.tap && this.mount === 'foot') {
      mx = this.tap.x - this.x;
      mz = this.tap.z - this.z;
      if (Math.hypot(mx, mz) < 1.3) this.tap = null;
    }
    const mag = Math.hypot(mx, mz);
    if (this.mount === 'foot') {
      const vel = (this.running ? 7.1 : 4.5) * Math.min(1, mag);
      if (mag > 0.05) {
        const nx = mx / mag;
        const nz = mz / mag;
        this.x += nx * vel * dt;
        this.z += nz * vel * dt;
        this.yaw = Math.atan2(nx, nz);
        this.help = false;
      }
      this.resolve();
      if (isWater(city, this.x, this.z)) {
        this.x -= (mx / (mag || 1)) * 0.8;
        this.z -= (mz / (mag || 1)) * 0.8;
      }
    } else {
      const max = this.mount === 'moto' ? 22 : this.mount === 'car' ? 16 : 14;
      const throttle = iz;
      const steer = ix;
      this.speed += throttle * 18 * dt;
      this.speed *= 1 - Math.min(1, dt * 1.4);
      this.speed = Math.max(-3, Math.min(max, this.speed));
      this.yaw += steer * dt * (1.1 + Math.abs(this.speed) * 0.03);
      this.camYaw += (this.yaw - this.camYaw) * Math.min(1, dt * 3);
      const nx = Math.sin(this.yaw);
      const nz = Math.cos(this.yaw);
      this.x += nx * this.speed * dt;
      this.z += nz * this.speed * dt;
      if (this.mount === 'zem') this.rentalSeconds += dt;
      this.resolve(true);
      if (isWater(city, this.x, this.z)) {
        this.speed *= -0.2;
        this.x -= nx * 1.5;
        this.z -= nz * 1.5;
      }
      this.collideCars();
    }
    this.player.position.set(this.x, this.mount === 'foot' ? 0 : 0.15, this.z);
    this.player.rotation.y = this.yaw;
    this.bike.visible = this.mount !== 'foot';
    const walk = mag > 0.1 || Math.abs(this.speed) > 0.4;
    const swing = walk ? Math.sin(performance.now() * 0.012) * 0.5 : 0;
    const legs = this.player.children;
    if (legs[2]) legs[2].rotation.x = swing;
    if (legs[3]) legs[3].rotation.x = -swing;
    for (const actor of this.actors) {
      const t = performance.now() * 0.0004 + actor.def.name.length;
      actor.mesh.position.x = actor.x + Math.sin(t) * 2.2;
      actor.mesh.position.z = actor.z + Math.cos(t * 0.8) * 2.2;
      actor.mesh.visible = this.cityRoot.visible;
    }
    const nextPrompt = this.nearest()?.label ?? null;
    if (nextPrompt !== this.prompt) {
      this.prompt = nextPrompt;
      this.push(false);
    }
  }

  private resolve(vehicle = false) {
    const city = this.city!;
    const radius = vehicle ? 1.3 : 0.55;
    const cx = Math.floor(this.x / CELL);
    const cz = Math.floor(this.z / CELL);
    for (let ix = cx - 1; ix <= cx + 1; ix += 1) {
      for (let iz = cz - 1; iz <= cz + 1; iz += 1) {
        const list = city.buildings.get(`${ix},${iz}`);
        if (!list) continue;
        for (const b of list) {
          const minX = b.x - b.w * 0.5;
          const maxX = b.x + b.w * 0.5;
          const minZ = b.z - b.d * 0.5;
          const maxZ = b.z + b.d * 0.5;
          const qx = Math.max(minX, Math.min(this.x, maxX));
          const qz = Math.max(minZ, Math.min(this.z, maxZ));
          let dx = this.x - qx;
          let dz = this.z - qz;
          const d2 = dx * dx + dz * dz;
          if (d2 >= radius * radius) continue;
          if (d2 < 1e-6) {
            dx = this.x < b.x ? -1 : 1;
            dz = 0;
          }
          const d = Math.sqrt(dx * dx + dz * dz) || 1;
          const push = radius - Math.sqrt(d2) + 0.02;
          this.x += (dx / d) * push;
          this.z += (dz / d) * push;
          if (vehicle) this.speed *= 0.4;
        }
      }
    }
  }

  private collideCars() {
    for (let i = 0; i < this.cars.length; i += 1) {
      const pos = this.carPosition(this.cars[i]);
      if (Math.hypot(pos.x - this.x, pos.z - this.z) < 2.6) {
        this.speed *= 0.15;
        this.crashes += 1;
        if (this.zem) this.showToast('Ça a cogné. Doucement.');
        break;
      }
    }
  }

  private carPosition(car: Car) {
    const route = this.city!.routes[car.route];
    const lens = this.routeLen[car.route];
    const total = lens[lens.length - 1] || 1;
    let dist = car.dist % total;
    let i = 1;
    while (i < lens.length && lens[i] < dist) i += 1;
    const a = route[i - 1];
    const b = route[Math.min(i, route.length - 1)];
    const span = (lens[i] ?? total) - lens[i - 1] || 1;
    const t = (dist - lens[i - 1]) / span;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }

  private updateCars(dt: number) {
    for (let i = 0; i < this.cars.length; i += 1) {
      const car = this.cars[i];
      car.dist += car.speed * dt;
      const pos = this.carPosition(car);
      this.dummy.position.set(pos.x, 0.7, pos.z);
      this.dummy.rotation.set(0, pos.yaw, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.carMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.carMesh.instanceMatrix.needsUpdate = true;
    this.carMesh.visible = this.cityRoot.visible;
  }

  private updateInterior(dt: number) {
    let iz = 0;
    let ix = 0;
    if (this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp')) iz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1;
    if (this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    ix += this.joyX;
    iz += this.joyY;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    this.x = THREE.MathUtils.clamp(this.x + (fx * iz + Math.sin(this.camYaw + Math.PI / 2) * ix) * 4 * dt, -6.5, 6.5);
    this.z = THREE.MathUtils.clamp(this.z + (fz * iz + Math.cos(this.camYaw + Math.PI / 2) * ix) * 4 * dt, 0.4, 11);
    this.player.position.set(this.x, 0, this.z);
    this.prompt = this.z < 1.2 ? 'E Sortir' : this.interior === 'home' ? 'E Lit ou fête' : null;
  }

  private updateCamera(dt: number) {
    const blend = Math.min(1, dt * 4);
    if (this.tab === 'carte') {
      const height = 900 / this.mapZoom;
      this.camera.fov = 36;
      this.camera.position.set(this.mapX, height, this.mapZ + 80);
      this.camera.lookAt(this.mapX, 0, this.mapZ);
      this.camera.updateProjectionMatrix();
      return;
    }
    if (this.tab === 'maison') {
      this.camera.fov = 40;
      this.camera.position.set(11, 13, 20);
      this.camera.lookAt(0, 0.4, 6);
      this.camera.updateProjectionMatrix();
      return;
    }
    const dist = this.mount === 'foot' ? 12 : 16;
    const height = this.mount === 'foot' ? 10 : 12;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    this.camera.fov = 50;
    this.camera.position.x += (this.x - fx * dist - this.camera.position.x) * blend;
    this.camera.position.y += (height - this.camera.position.y) * blend;
    this.camera.position.z += (this.z - fz * dist - this.camera.position.z) * blend;
    this.camera.lookAt(this.x, 1.1, this.z);
    this.camera.updateProjectionMatrix();
  }

  private updateSky() {
    const hour = this.save.minute / 60;
    const day = hour > 6 && hour < 18;
    const dusk = (hour >= 17 && hour < 19) || (hour >= 5 && hour < 7);
    const sun = day ? (dusk ? 0.55 : 1) : 0.22;
    this.ambient.intensity = 0.28 + sun * 0.5;
    this.sun.intensity = 0.15 + sun * 0.95;
    this.lampMat.emissiveIntensity = day ? 0.05 : 0.9;
    this.sky.set(day ? (dusk ? 0xf0a36a : 0x9fd0ea) : 0x12162c);
    this.fog.copy(this.sky);
    this.scene.background = this.sky;
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.copy(this.sky);
  }

  private updateMarker() {
    const target = this.jobTarget() ?? this.questTarget();
    if (!target || this.interior) {
      this.marker.visible = false;
      return;
    }
    this.marker.visible = true;
    this.marker.position.set(target[0], 4.2 + Math.sin(performance.now() * 0.004) * 0.25, target[1]);
  }

  private jobTarget(): [number, number] | null {
    if (this.zem) return this.zem.target;
    if (this.market?.customer) return [this.market.customer.x, this.market.customer.z];
    return null;
  }

  private questTarget(): [number, number] | null {
    if (!this.city) return null;
    const id = QUEST_ORDER.find((quest) => !this.save.flags[`q:${quest}`]);
    if (!id) return null;
    const quest = QUESTS[id];
    if (!quest.site) return null;
    if (id === 'fete' || id === 'toit') {
      const site = this.save.home === 'villa' ? 'kodjo' : 'tokoin';
      const s = this.city.sites[site];
      return [s.x, s.z];
    }
    const site = this.city.sites[quest.site];
    return site ? [site.x, site.z] : null;
  }

  private nearest():
    | { kind: 'npc'; npc: NpcDef; label: string }
    | { kind: 'stall'; stall: Stall; label: string }
    | { kind: 'garage'; label: string }
    | { kind: 'door'; room: 'home' | 'maquis' | 'code'; label: string }
    | { kind: 'bed'; label: string }
    | { kind: 'party'; label: string }
    | { kind: 'customer'; label: string }
    | { kind: 'exit'; label: string }
    | null {
    if (!this.city) return null;
    if (this.interior) {
      if (this.z < 1.3) return { kind: 'exit', label: 'E Sortir' };
      if (this.interior === 'home') {
        if (this.save.flags['q:ami'] || (this.save.rel && Object.values(this.save.rel).some((v) => v >= 25))) {
          return { kind: 'party', label: 'E Lancer la fête (6 000)' };
        }
        return { kind: 'bed', label: 'E Dormir' };
      }
      return null;
    }
    let best = 7;
    let found: ReturnType<Session['nearest']> = null;
    const consider = (d: number, value: NonNullable<typeof found>) => {
      if (d < best) {
        best = d;
        found = value;
      }
    };
    for (const actor of this.actors) {
      const px = actor.mesh.position.x;
      const pz = actor.mesh.position.z;
      consider(Math.hypot(px - this.x, pz - this.z), { kind: 'npc', npc: actor.def, label: `E ${actor.def.name}` });
    }
    for (const stall of this.stalls) consider(Math.hypot(stall.x - this.x, stall.z - this.z), { kind: 'stall', stall, label: 'E Manger' });
    const g = this.city.sites.tokoin;
    consider(Math.hypot(g.x + 34 - this.x, g.z - 22 - this.z), { kind: 'garage', label: 'E Garage' });
    if (this.save.home !== 'none') {
      const home = this.city.sites[this.save.home === 'villa' ? 'kodjo' : 'tokoin'];
      consider(Math.hypot(home.x - this.x, home.z - this.z), { kind: 'door', room: 'home', label: 'E Chez toi' });
    }
    const maquis = this.city.sites.deckon;
    consider(Math.hypot(maquis.x - this.x, maquis.z - this.z), { kind: 'door', room: 'maquis', label: 'E Maquis' });
    const uni = this.city.sites.universite;
    consider(Math.hypot(uni.x - this.x, uni.z - this.z), { kind: 'door', room: 'code', label: 'E Salle info' });
    if (this.market?.customer) {
      const c = this.market.customer;
      consider(Math.hypot(c.x - this.x, c.z - this.z), { kind: 'customer', label: 'E Client' });
    }
    return found;
  }

  private openNpc(npc: NpcDef) {
    this.dialogue = { npc, reply: null };
    this.help = false;
    this.push(true);
  }

  private openStall(stall: Stall) {
    this.offer = {
      title: 'Étal',
      text: 'Tu manges debout, comme tout le monde.',
      choices: [
        ...stall.foods.map((id) => {
          const food = FOODS.find((item) => item.id === id)!;
          return { id: `food:${food.id}`, label: food.name, hint: `${food.cost} FCFA` };
        }),
        { id: 'close', label: 'Pas maintenant' },
      ],
    };
    this.push(true);
  }

  private openGarage() {
    this.offer = {
      title: 'Garage de Tokoin',
      text: 'Une moto d’occasion, ou une voiture qui a déjà vu la corniche.',
      choices: [
        { id: 'buy-moto', label: 'Moto · 8 000 FCFA', hint: this.save.ownsMoto ? 'Déjà à toi' : undefined },
        { id: 'buy-car', label: 'Voiture · 22 000 FCFA', hint: this.save.ownsCar ? 'Déjà à toi' : undefined },
        { id: 'close', label: 'Retour' },
      ],
    };
    this.push(true);
  }

  private openCustomer() {
    if (!this.market?.customer) return;
    const want = this.market.customer.want;
    this.offer = {
      title: 'Client du marché',
      text: `« Je veux : ${want}. »`,
      choices: MARKET_ITEMS.map((item) => ({ id: `market:${item}`, label: item })).concat([{ id: 'close', label: 'Attendre' }]),
    };
    this.push(true);
  }

  private applyLine(npc: NpcDef, line: Line) {
    if ((line.money ?? 0) < 0 && this.save.money < -(line.money ?? 0) && !line.rent && !line.buy) {
      this.showToast('Pas assez de francs.');
      return;
    }
    let next = this.save;
    if (line.rel) next = reduce(next, { type: 'rel', id: npc.id, amount: line.rel, mood: line.mood ?? 1 });
    if (line.flag) next = reduce(next, { type: 'flag', key: line.flag });
    if (!line.flag && !next.flags[`talk:${npc.id}`]) next = reduce(next, { type: 'flag', key: `talk:${npc.id}` });
    if (line.once) next = reduce(next, { type: 'flag', key: `once:${npc.id}:${line.id}` });
    if (line.rent) {
      const cost = -(line.money ?? 0);
      if (next.money < cost) {
        this.showToast('Pas assez pour ce logement.');
        return;
      }
      next = reduce(next, { type: 'home', home: line.rent, cost });
    } else if (line.buy === 'car') {
      if (next.money < 22000) return this.showToast('Pas assez de francs.');
      next = reduce(next, { type: 'vehicle', kind: 'car', cost: 22000 });
    } else if ((line.money ?? 0) < 0) {
      next = reduce(next, { type: 'spend', money: -(line.money ?? 0) });
    }
    this.commit(next);
    if (line.id === 'bye') {
      this.dialogue = null;
      return;
    }
    this.dialogue = { npc, reply: line.reply };
    if (line.job === 'zem') this.startZem(false);
    if (line.job === 'zem-long') this.startZem(true);
    if (line.job === 'marche') this.startMarket();
    if (line.job === 'maquis') {
      this.enter('maquis');
      this.startService();
    }
    if (line.job === 'code') {
      this.enter('code');
      this.startQuiz();
    }
    this.push(true);
  }

  private startZem(long: boolean) {
    const target = this.pickPoint(long ? 500 : 180, long ? 1400 : 520);
    if (!target) return this.showToast('Pas de client dans le coin.');
    if (this.mount === 'foot') this.mount = this.save.ownsMoto ? 'moto' : 'zem';
    this.zem = { time: long ? 240 : 100, leg: 0, total: long ? 3 : 1, target, carrying: false };
    this.dialogue = null;
    this.showToast(long ? 'Trois clients. En route.' : 'Un client t’attend. Roule.');
  }

  private startMarket() {
    this.market = { time: 70, served: 0, customer: null };
    this.spawnCustomer();
    this.dialogue = null;
    this.showToast('L’étal est à toi. Va vers le client.');
  }

  private spawnCustomer() {
    if (!this.market || !this.city) return;
    const site = this.city.sites.marche;
    const angle = Math.random() * Math.PI * 2;
    const dist = 8 + Math.random() * 18;
    this.market.customer = {
      x: site.x + Math.cos(angle) * dist,
      z: site.z + Math.sin(angle) * dist,
      want: MARKET_ITEMS[Math.floor(Math.random() * MARKET_ITEMS.length)],
    };
  }

  private serveMarket(item: string) {
    if (!this.market?.customer) return;
    if (item === this.market.customer.want) {
      const pay = 350 + skillLevel(this.save.xp.trade) * 80;
      this.commit(reduce(this.save, { type: 'earn', money: pay, skill: 'trade', xp: 6, mood: 2 }));
      this.market.served += 1;
      this.showToast(`Bien vu · +${pay} FCFA`);
    } else {
      this.showToast('Ce n’est pas ça.');
      this.save = reduce(this.save, { type: 'spend', money: 0, mood: -2 });
    }
    this.offer = null;
    this.spawnCustomer();
    this.push(true);
  }

  private startService() {
    this.service = {
      time: 60,
      score: 0,
      selected: null,
      tables: [0, 1, 2, 3].map(() => ({ order: DISHES[Math.floor(Math.random() * DISHES.length)] })),
    };
  }

  private serveTable(dish: string) {
    if (!this.service || this.service.selected === null) return;
    const table = this.service.tables[this.service.selected];
    if (table.order === dish) {
      const pay = 280;
      this.commit(reduce(this.save, { type: 'earn', money: pay, skill: 'service', xp: 5 }));
      table.order = Math.random() > 0.25 ? DISHES[Math.floor(Math.random() * DISHES.length)] : null;
      this.service.score += 1;
    } else this.showToast('Mauvaise table, mauvais plat.');
    this.push(true);
  }

  private startQuiz() {
    this.quiz = { time: 70, index: 0, score: 0 };
  }

  private answerQuiz(option: number) {
    if (!this.quiz) return;
    const question = CODE_QUIZ[this.quiz.index];
    if (option === question.answer) {
      this.quiz.score += 1;
      this.commit(reduce(this.save, { type: 'earn', money: 700, skill: 'code', xp: 8, mood: 2 }));
    } else this.showToast('Pas tout à fait.');
    this.quiz.index += 1;
    if (this.quiz.index >= CODE_QUIZ.length) {
      this.showToast(`Contrat fini · ${this.quiz.score}/${CODE_QUIZ.length}`);
      this.quiz = null;
    }
    this.push(true);
  }

  private updateJobs(dt: number) {
    if (this.paused) return;
    if (this.zem) {
      this.zem.time -= dt;
      const [tx, tz] = this.zem.target;
      if (Math.hypot(tx - this.x, tz - this.z) < 7 && Math.abs(this.speed) < 6) {
        if (!this.zem.carrying) {
          const drop = this.pickPoint(220, this.zem.total > 1 ? 900 : 480);
          if (drop) {
            this.zem.target = drop;
            this.zem.carrying = true;
            this.showToast('Client à bord. Dépose-le.');
          }
        } else {
          this.zem.leg += 1;
          this.zem.carrying = false;
          if (this.zem.leg >= this.zem.total) {
            const bonus = Math.max(0, Math.round(this.zem.time * 8) - this.crashes * 40);
            const pay = (this.zem.total > 1 ? 1600 : 800) + bonus;
            this.commit(reduce(this.save, { type: 'earn', money: pay, skill: 'drive', xp: 14, rep: 1 }));
            this.commit(reduce(this.save, { type: 'flag', key: 'didZem' }));
            this.showToast(`Course finie · +${pay} FCFA`);
            this.zem = null;
            this.crashes = 0;
          } else {
            const next = this.pickPoint(400, 1200);
            if (next) this.zem.target = next;
            this.showToast(`Client ${this.zem.leg + 1}/${this.zem.total}`);
          }
        }
      }
      if (this.zem && this.zem.time <= 0) {
        this.showToast('Trop lent. Le client est parti.');
        this.zem = null;
      }
    }
    if (this.market) {
      this.market.time -= dt;
      if (this.market.time <= 0) {
        this.showToast(`Étal fermé · ${this.market.served} clients`);
        this.market = null;
        this.offer = null;
      }
    }
    if (this.service) {
      this.service.time -= dt;
      if (this.service.time <= 0) {
        this.showToast('Service terminé.');
        this.service = null;
      }
    }
    if (this.quiz) {
      this.quiz.time -= dt;
      if (this.quiz.time <= 0) {
        this.showToast('Le client a raccroché.');
        this.quiz = null;
      }
    }
  }

  private pickPoint(min: number, max: number): [number, number] | null {
    const city = this.city!;
    const pool = city.samples.filter((p) => {
      const d = Math.hypot(p[0] - this.x, p[1] - this.z);
      return d > min && d < max && !isWater(city, p[0], p[1]);
    });
    if (!pool.length) return city.samples[0] ?? null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private enter(room: 'home' | 'maquis' | 'code') {
    this.returnPos = { x: this.x, z: this.z, yaw: this.yaw };
    this.interior = room;
    this.cityRoot.visible = false;
    this.roomRoot.visible = true;
    this.roomRoot.clear();
    this.buildRoom(room);
    this.x = 0;
    this.z = 8;
    this.yaw = Math.PI;
    this.mount = 'foot';
    this.speed = 0;
    this.push(true);
  }

  private buildRoom(room: 'home' | 'maquis' | 'code') {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 12), new THREE.MeshStandardMaterial({ color: room === 'code' ? 0xd9d3c8 : 0xe7c8a2 }));
    floor.position.set(0, 0, 6);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 0.3), new THREE.MeshStandardMaterial({ color: 0xf6efe4 }));
    wall.position.set(0, 1.6, 12);
    this.roomRoot.add(floor, wall);
    if (room === 'home') {
      const tiles = new THREE.Group();
      for (let ix = 0; ix < 8; ix += 1) {
        for (let iz = 0; iz < 6; iz += 1) {
          const tile = new THREE.Mesh(
            new THREE.BoxGeometry(1.45, 0.08, 1.45),
            new THREE.MeshStandardMaterial({ color: (ix + iz) % 2 ? 0xd7b48a : 0xc49662 }),
          );
          tile.position.set(-5.2 + ix * 1.5, 0.05, 2.2 + iz * 1.5);
          tiles.add(tile);
        }
      }
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3, 10), new THREE.MeshStandardMaterial({ color: 0xe6d3b4 }));
      wallL.position.set(-6.2, 1.5, 6);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.12), new THREE.MeshStandardMaterial({ color: 0x6b3a22 }));
      door.position.set(4.2, 1.1, 11.8);
      const windowPane = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.08), new THREE.MeshStandardMaterial({ color: 0x9fd0ea }));
      windowPane.position.set(-3.2, 1.8, 11.85);
      this.roomRoot.add(tiles, wallL, door, windowPane);
      for (const item of this.furniture) this.roomRoot.add(this.prop(item));
    }
    if (room === 'maquis') {
      for (let i = 0; i < 4; i += 1) {
        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x6b3e22 }));
        table.position.set(-4.5 + (i % 2) * 4, 0.4, 4 + Math.floor(i / 2) * 3);
        this.roomRoot.add(table);
      }
    }
    if (room === 'code') {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x24315e }));
      desk.position.set(0, 0.6, 8);
      this.roomRoot.add(desk);
    }
  }

  private exitInterior() {
    this.interior = null;
    this.cityRoot.visible = true;
    this.roomRoot.visible = false;
    this.x = this.returnPos.x;
    this.z = this.returnPos.z + 3;
    this.yaw = this.returnPos.yaw;
    this.service = null;
    this.push(true);
  }

  private sleep() {
    if (this.save.home === 'none') return;
    this.commit(reduce(this.save, { type: 'sleep' }));
    this.showToast('Tu te réveilles avec Lomé.');
  }

  private party() {
    const friend = Object.values(this.save.rel).some((value) => value >= 25);
    if (!friend) return this.showToast('Invite d’abord quelqu’un qui te connaît.');
    if (this.save.money < 6000) return this.showToast('Il te faut 6 000 FCFA.');
    this.commit(reduce(this.save, { type: 'party', cost: 6000 }));
    this.showToast('La musique sort dans la cour. Lomé danse.');
  }

  private dismount() {
    if (this.mount === 'zem') {
      const cost = Math.max(200, Math.round(this.rentalSeconds * 35));
      const paid = Math.min(this.save.money, cost);
      if (paid > 0) this.commit(reduce(this.save, { type: 'spend', money: paid }));
      this.showToast(`Zém · −${paid} FCFA`);
    }
    this.mount = 'foot';
    this.speed = 0;
  }

  private discover() {
    const city = this.city;
    if (!city) return;
    for (const site of Object.values(city.sites)) {
      if (site.id === 'spawn' || site.id === 'plage') continue;
      if (this.save.flags[`seen:${site.id}`]) continue;
      if (Math.hypot(site.x - this.x, site.z - this.z) < 80) {
        this.commit(reduce(reduce(this.save, { type: 'flag', key: `seen:${site.id}` }), { type: 'earn', money: 150, skill: 'drive', xp: 1, mood: 2, rep: 0 }));
        this.showToast(`Tu découvres ${site.name} · +150 FCFA`);
        break;
      }
    }
  }

  private bakeMap(city: City) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 640;
    const g = canvas.getContext('2d')!;
    const pad = 500;
    const X0 = city.bounds.minX - pad;
    const Z0 = city.bounds.minZ - pad;
    const X1 = city.bounds.maxX + pad;
    const Z1 = city.bounds.maxZ + pad;
    this.mapBounds = { X0, Z0, X1, Z1 };
    g.fillStyle = '#d7e6b6';
    g.fillRect(0, 0, 640, 640);
    const sx = (x: number) => ((x - X0) / (X1 - X0)) * 640;
    const sy = (z: number) => ((z - Z0) / (Z1 - Z0)) * 640;
    g.strokeStyle = 'rgba(60,70,80,0.85)';
    g.lineWidth = 2;
    for (const road of city.roads) {
      g.beginPath();
      road.pts.forEach((p, i) => (i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1]))));
      g.stroke();
    }
    this.mapBake = canvas;
  }

  private drawMap() {
    if (!this.mapCtx || !this.mapBake || !this.city) return;
    const ctx = this.mapCtx;
    const view = 700;
    const { X0, Z0, X1, Z1 } = this.mapBounds;
    const sx = ((this.x - view - X0) / (X1 - X0)) * this.mapBake.width;
    const sy = ((this.z - view - Z0) / (Z1 - Z0)) * this.mapBake.height;
    const sw = ((view * 2) / (X1 - X0)) * this.mapBake.width;
    const sh = ((view * 2) / (Z1 - Z0)) * this.mapBake.height;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(this.mapBake, sx, sy, sw, sh, 0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#d4532b';
    ctx.beginPath();
    ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private baseHud(): HudSnapshot {
    const questId = QUEST_ORDER.find((id) => !this.save.flags[`q:${id}`]);
    const quest = questId ? QUESTS[questId] : null;
    const rel = this.dialogue ? this.save.rel[this.dialogue.npc.id] ?? 0 : 0;
    const lines = this.dialogue ? this.visibleLines(this.dialogue.npc, rel) : [];
    return {
      ready: Boolean(this.city),
      loading: this.city ? null : 'On trace les rues de Lomé…',
      name: this.save.name,
      money: this.save.money,
      energy: this.save.energy,
      hunger: this.save.hunger,
      mood: this.save.mood,
      health: this.save.health,
      day: this.save.day,
      minute: this.save.minute,
      prompt: this.prompt,
      toast: this.toast,
      questTitle: quest?.title ?? 'Lomé t’appartient',
      questText: quest?.text ?? 'Explore, travaille, reviens voir les gens.',
      dialogue: this.dialogue
        ? {
            name: this.dialogue.npc.name,
            role: this.dialogue.npc.role,
            text: this.dialogue.reply ?? this.dialogue.npc.greet[greetIndex(rel)],
            hearts: hearts(rel),
            choices: this.dialogue.reply ? [{ id: 'close', label: 'Continuer' }] : lines.map((line) => ({ id: line.id, label: line.label, hint: line.money ? `${line.money} FCFA` : undefined })),
          }
        : null,
      job: this.jobText(),
      paused: this.paused,
      quality: this.save.quality,
      mute: this.save.mute,
      skills: [
        { label: 'Conduite', level: skillLevel(this.save.xp.drive) },
        { label: 'Commerce', level: skillLevel(this.save.xp.trade) },
        { label: 'Service', level: skillLevel(this.save.xp.service) },
        { label: 'Code', level: skillLevel(this.save.xp.code) },
      ],
      interior: this.interior,
      offer: this.offer,
      service: this.service
        ? { seconds: Math.ceil(this.service.time), tables: this.service.tables, selected: this.service.selected }
        : null,
      quiz: this.quiz
        ? {
            prompt: CODE_QUIZ[this.quiz.index]?.prompt ?? '',
            options: CODE_QUIZ[this.quiz.index]?.options ?? [],
            index: this.quiz.index,
            total: CODE_QUIZ.length,
            seconds: Math.ceil(this.quiz.time),
          }
        : null,
      help: this.help,
      online: this.online,
      tab: this.tab,
      speed: Math.abs(this.speed) * 3.6,
      mount: this.mount,
      gps: this.gpsName,
      quartier: this.quartier,
      chat: this.chat.slice(-30),
      players: this.others,
      votes: this.votes,
    };
  }

  private visibleLines(npc: NpcDef, rel: number): Line[] {
    return npc.lines.filter((line) => {
      if (line.min && rel < line.min) return false;
      if (line.max !== undefined && rel > line.max) return false;
      if (line.once && this.save.flags[`once:${npc.id}:${line.id}`]) return false;
      if (line.rent === 'villa' && this.save.home === 'villa') return false;
      if (line.buy === 'car' && this.save.ownsCar) return false;
      return true;
    });
  }

  private jobText(): HudSnapshot['job'] {
    if (this.zem) {
      return {
        title: this.zem.carrying ? 'Dépose le client' : `Client ${this.zem.leg + 1}/${this.zem.total}`,
        detail: `${Math.ceil(this.zem.time)} s · reste près du marqueur et ralentis`,
      };
    }
    if (this.market) return { title: 'Étal du Grand Marché', detail: `${Math.ceil(this.market.time)} s · ${this.market.served} ventes` };
    if (this.service) return { title: 'Service au maquis', detail: `${Math.ceil(this.service.time)} s · ${this.service.score} plats` };
    if (this.quiz) return { title: 'Contrat freelance', detail: `${Math.ceil(this.quiz.time)} s` };
    if (this.mount === 'zem') return { title: 'Zém loué', detail: 'F pour descendre. Le temps est compté.' };
    return null;
  }

  setTab(tab: 'rue' | 'maison' | 'carte' | 'phone') {
    if (tab === 'maison') {
      if (this.interior !== 'home') this.enter('home');
    } else if (this.interior === 'home') {
      this.exitInterior();
    }
    this.tab = tab;
    this.districtLabels.visible = tab === 'carte';
    if (tab === 'carte') {
      this.mapX = this.x;
      this.mapZ = this.z;
    }
    this.push(true);
  }

  panMap(dx: number, dy: number) {
    const scale = 2200 / this.mapZoom / Math.max(400, this.canvas.clientHeight);
    this.mapX -= dx * scale;
    this.mapZ -= dy * scale;
  }

  zoomMap(delta: number) {
    this.mapZoom = Math.max(0.6, Math.min(2.4, this.mapZoom + delta));
  }

  focusPlace(id: string) {
    const site = this.city?.sites[id];
    if (!site) return;
    this.mapX = site.x;
    this.mapZ = site.z;
    this.setGps(id);
    this.setTab('rue');
  }

  setGps(id: string) {
    const site = this.city?.sites[id];
    if (!site || !this.city) return;
    this.gpsName = site.name;
    const points = this.routeTo(site.x, site.z);
    const positions: number[] = [];
    for (const [x, z] of points) positions.push(x, 0.4, z);
    if (!this.gpsLine) {
      const geo = new THREE.BufferGeometry();
      this.gpsLine = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf0b429 }));
      this.cityRoot.add(this.gpsLine);
    }
    this.gpsLine.geometry.dispose();
    this.gpsLine.geometry = new THREE.BufferGeometry();
    this.gpsLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.showToast(`GPS · ${site.name}`);
    this.push(true);
  }

  private routeTo(tx: number, tz: number): [number, number][] {
    const out: [number, number][] = [[this.x, this.z]];
    let x = this.x;
    let z = this.z;
    for (let step = 0; step < 60; step += 1) {
      if (Math.hypot(tx - x, tz - z) < 40) break;
      let best: [number, number] | null = null;
      let bestScore = Infinity;
      for (const sample of this.city!.samples) {
        const hop = Math.hypot(sample[0] - x, sample[1] - z);
        if (hop < 25 || hop > 140) continue;
        const rest = Math.hypot(tx - sample[0], tz - sample[1]);
        const score = rest + hop * 0.15;
        if (score < bestScore) {
          bestScore = score;
          best = sample;
        }
      }
      if (!best) break;
      x = best[0];
      z = best[1];
      out.push(best);
    }
    out.push([tx, tz]);
    return out;
  }

  placeFurniture(kind: string) {
    const slot = this.furniture.length;
    const item = { kind, x: -4 + (slot % 4) * 2.1, z: 5 + Math.floor(slot / 4) * 1.8 };
    this.furniture.push(item);
    this.save.furniture = this.furniture;
    if (this.interior === 'home') this.roomRoot.add(this.prop(item));
    this.showToast(`${kind} posé chez toi.`);
    if (this.token) void saveProfile(this.token, { furniture: this.furniture, x: this.x, z: this.z, money: this.save.money }).catch(() => undefined);
  }

  private prop(item: { kind: string; x: number; z: number }) {
    const colors: Record<string, number> = { lit: 0xf4f1ea, table: 0x8d5524, plante: 0x2f7d32, radio: 0x24315e, natte: 0xc4492c, seau: 0x3d7ea6 };
    const mesh =
      item.kind === 'plante'
        ? new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 6), new THREE.MeshStandardMaterial({ color: colors.plante }))
        : item.kind === 'seau'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 8), new THREE.MeshStandardMaterial({ color: colors.seau }))
          : new THREE.Mesh(new THREE.BoxGeometry(item.kind === 'natte' ? 1.6 : 1.1, item.kind === 'lit' ? 0.45 : 0.35, item.kind === 'natte' ? 2.2 : 0.8), new THREE.MeshStandardMaterial({ color: colors[item.kind] || 0xcccccc }));
    mesh.position.set(item.x, item.kind === 'plante' ? 0.7 : 0.3, item.z);
    return mesh;
  }

  say(channel: string, text: string) {
    const clean = text.trim().slice(0, 180);
    if (!clean) return;
    if (this.net) this.net.send({ t: 'chat', channel, text: clean });
    else {
      this.chat = [...this.chat, { from: this.save.name, text: clean, channel }].slice(-30);
      this.push(true);
    }
  }

  vote() {
    this.net?.send({ t: 'vote' });
    this.showToast('Ton vote pour le quartier est pris.');
  }

  propose(id: string) {
    this.net?.send({ t: 'couple', to: id });
    this.showToast('Demande envoyée.');
  }

  acceptCouple(id: string) {
    this.net?.send({ t: 'couple-yes', id });
  }

  horn() {
    this.showToast('Tuuut !');
  }

  openStand() {
    this.startMarket();
    this.setTab('rue');
  }

  private linkNet() {
    if (!this.token) return;
    this.net = connectCity(this.token, {
      welcome: (_you, players) => this.applyPlayers(players),
      snap: (players, online) => {
        this.online = online;
        this.applyPlayers(players);
      },
      leave: (id) => {
        const mesh = this.remotes.get(id);
        if (mesh) this.cityRoot.remove(mesh);
        this.remotes.delete(id);
        this.others = this.others.filter((item) => item.id !== id);
        this.push(true);
      },
      chat: (msg) => {
        this.chat = [...this.chat, { from: msg.from, text: msg.text, channel: msg.channel }].slice(-30);
        this.push(true);
      },
      couple: (from, id) => {
        this.showToast(`${from} te propose un lien.`);
        this.chat = [...this.chat, { from, text: `Veux-tu qu’on soit ensemble ? (${id.slice(0, 4)})`, channel: 'ici' }];
        this.push(true);
      },
      coupleOk: (names) => this.showToast(`Couple : ${names}`),
      votes: (votes) => {
        this.votes = votes;
        this.push(true);
      },
      online: (n) => {
        this.online = n;
        this.push(false);
      },
    });
  }

  private applyPlayers(players: NetPlayer[]) {
    this.others = players.filter((item) => item.id !== this.selfId).map((item) => ({ id: item.id, pseudo: item.pseudo }));
    const seen = new Set<string>();
    for (const player of players) {
      if (!this.selfId && player.pseudo === this.save.name) {
        this.selfId = player.id;
        continue;
      }
      if (player.id === this.selfId) continue;
      seen.add(player.id);
      this.remoteTargets.set(player.id, { x: player.x, z: player.z, yaw: player.yaw });
      if (!this.remotes.has(player.id)) {
        const group = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.7, 3, 8), new THREE.MeshStandardMaterial({ color: SHIRTS[player.shirt] || 0x1f7a4d }));
        body.position.y = 1.15;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc68642 }));
        head.position.y = 1.8;
        const tag = this.label(player.pseudo, 3.2);
        tag.position.y = 2.5;
        group.add(body, head, tag);
        group.position.set(player.x, 0, player.z);
        this.cityRoot.add(group);
        this.remotes.set(player.id, group);
      }
    }
    for (const [id, mesh] of this.remotes) {
      if (!seen.has(id)) {
        this.cityRoot.remove(mesh);
        this.remotes.delete(id);
      }
    }
    this.push(true);
  }

  private glideRemotes(dt: number) {
    for (const [id, group] of this.remotes) {
      const target = this.remoteTargets.get(id);
      if (!target) continue;
      group.position.x += (target.x - group.position.x) * Math.min(1, dt * 8);
      group.position.z += (target.z - group.position.z) * Math.min(1, dt * 8);
      group.rotation.y = target.yaw;
    }
  }

  private push(force: boolean) {
    if (!force && this.dialogue) return;
    patchHud(this.baseHud());
  }
}

export function bootSave(): Save | null {
  return loadSave();
}
