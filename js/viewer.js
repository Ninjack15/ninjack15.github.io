/* ============================================================
   NINJACK · Visores 3D interactivos (three.js + FBX)
   Cada <canvas data-viewer="..."> se convierte en una escena
   con órbita, rotación automática, wireframe y estadísticas.
   ============================================================ */

import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* Rutas de los modelos (carpeta "Modelos 3d") */
const MODELS = {
  runner: {
    low: 'Modelos%203d/RunnerLowPoly.fbx',
    high: 'Modelos%203d/RunnerHighPoly.fbx',
  },
  motosierra: { low: 'Modelos%203d/Motosierra.fbx' },
  fusil: { low: 'Modelos%203d/Fusil.fbx' },
};

const TARGET_SIZE = 2; // tamaño normalizado en unidades de escena

class Viewer {
  constructor(canvas, key) {
    this.canvas = canvas;
    this.key = key;
    this.stage = canvas.parentElement;
    this.loaderEl = document.querySelector(`[data-loader="${key}"]`);
    this.cache = {};
    this.current = null;          // versión actual: 'low' | 'high'
    this.currentModel = null;
    this.visible = false;
    this.spinning = true;
    this.wireframe = false;

    this._initRenderer();
    this._initScene();
    this._initControls();
    this._bindUI();
    this._observe();
    this._loop();
  }

  /* ---------- Renderer ---------- */
  _initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      this._fail('WebGL no está disponible en este navegador.');
      throw e;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  /* ---------- Escena, luces, suelo ---------- */
  _initScene() {
    this.scene = new THREE.Scene();

    const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x14161d, 0.75);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(4, 7, 5);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xff7a4d, 1.1);
    fill.position.set(-6, 2, -3);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x6fd3ff, 1.0);
    rim.position.set(0, 3, -7);
    this.scene.add(rim);

    // Rejilla técnica de fondo
    this.grid = new THREE.GridHelper(10, 20, 0xff4d2e, 0x39404f);
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.16;
    this.grid.material.depthWrite = false;
    this.scene.add(this.grid);

    // Mancha de sombra suave bajo el modelo
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshBasicMaterial({
        map: Viewer._radialTexture(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        color: 0x000000,
      })
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.002;
    this.scene.add(this.shadowPlane);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
    this.resetView();
  }

  static _radialTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------- Controles de órbita ---------- */
  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 12;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.1;
    this.resetView();
  }

  resetView() {
    const y = this.centerY ?? 1;
    if (this.camera) this.camera.position.set(2.3, y + 0.85, 3.3);
    if (this.controls) {
      this.controls.target.set(0, y, 0);
      this.controls.update();
    }
  }

  /* ---------- Carga de FBX ---------- */
  load(path, onProgress) {
    if (this.cache[path]) return Promise.resolve(this.cache[path]);
    const loader = new FBXLoader();
    return new Promise((resolve, reject) => {
      loader.load(
        path,
        (obj) => {
          this.cache[path] = obj;
          resolve(obj);
        },
        (evt) => {
          if (evt.total && onProgress) {
            onProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
        (err) => reject(err)
      );
    });
  }

  /* ---------- Preparar modelo: escala, centrado, materiales ---------- */
  _prepare(obj) {
    obj.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = false;
      child.receiveShadow = false;
      const geo = child.geometry;
      if (geo && !geo.attributes.normal) geo.computeVertexNormals();

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        m.side = THREE.DoubleSide;
        if ('roughness' in m) m.roughness = Math.min(1, m.roughness ?? 0.7);
        // Si el material llega casi negro, se aclara para que se lea bien
        if (m.color && m.color.r + m.color.g + m.color.b < 0.08) {
          m.color.setHex(0xb9bec9);
        }
        m.wireframe = this.wireframe;
      });
    });

    // Centrar y normalizar tamaño
    const box = new THREE.Box3().setFromObject(obj);
    if (!isFinite(box.min.x)) return obj;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = TARGET_SIZE / maxDim;

    obj.position.set(-center.x, -center.y, -center.z);
    const pivot = new THREE.Group();
    pivot.add(obj);
    pivot.scale.setScalar(scale);
    // Los pies quedan apoyados sobre la rejilla (y = 0)
    const scaledH = size.y * scale;
    pivot.position.y = scaledH / 2;
    pivot.userData.centerY = scaledH / 2;
    this.lastInfo = {
      size: { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3) },
      scale: +scale.toFixed(3),
      scaledW: +(size.x * scale).toFixed(3),
    };
    return pivot;
  }

  /* ---------- Estadísticas ---------- */
  _stats(obj) {
    let tris = 0, verts = 0;
    obj.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      const g = child.geometry;
      const pos = g.attributes.position;
      if (pos) verts += pos.count;
      tris += g.index ? g.index.count / 3 : (pos ? pos.count / 3 : 0);
    });
    return {
      tris: Math.round(tris).toLocaleString('es'),
      verts: Math.round(verts).toLocaleString('es'),
    };
  }

  _setStat(name, value) {
    const el = document.querySelector(`[data-stat="${this.key}-${name}"]`);
    if (el) el.textContent = value;
  }

  /* ---------- Mostrar una versión ---------- */
  async show(version = 'low', onProgress) {
    const path = (MODELS[this.key] || {})[version];
    if (!path) return;
    try {
      const raw = await this.load(path, onProgress);
      const model = this._prepare(raw.clone(true));

      if (this.currentModel) this.scene.remove(this.currentModel);
      this.scene.add(model);
      this.currentModel = model;
      this.current = version;

      // Mirada centrada en el modelo recién cargado
      this.centerY = model.userData.centerY ?? 1;
      this.resetView();

      const s = this._stats(model);
      this._setStat('tris', `${s.tris} triángulos`);
      this._setStat('verts', `${s.verts} vértices`);
      if (MODELS[this.key].high) {
        this._setStat('version', `Versión: ${version === 'high' ? 'High Poly' : 'Low Poly'}`);
      }
      this._hideLoader();
    } catch (err) {
      console.error(`[${this.key}] error al cargar ${path}`, err);
      this._fail('No se pudo cargar el modelo. ¿Estás sirviendo la página con un servidor local?');
    }
  }

  /* ---------- UI del visor ---------- */
  _bindUI() {
    const head = this.stage.closest('.viewer')?.querySelector('.viewer__head');
    if (!head) return;

    head.querySelectorAll('[data-runner]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const version = btn.dataset.runner;
        if (version === this.current) return;
        head.querySelectorAll('[data-runner]').forEach((b) => b.classList.toggle('is-active', b === btn));
        this._showLoader(version === 'high' ? 'Cargando high poly…' : 'Cargando low poly…');
        await this.show(version, (p) => this._progress(p));
      });
    });

    head.querySelector('[data-action="wire"]')?.addEventListener('click', (e) => {
      this.wireframe = !this.wireframe;
      e.currentTarget.classList.toggle('is-active', this.wireframe);
      this._applyWireframe();
    });

    head.querySelector('[data-action="spin"]')?.addEventListener('click', (e) => {
      this.spinning = !this.spinning;
      this.controls.autoRotate = this.spinning;
      e.currentTarget.classList.toggle('is-active', this.spinning);
    });

    head.querySelector('[data-action="reset"]')?.addEventListener('click', () => this.resetView());
  }

  _applyWireframe() {
    this.scene.traverse((c) => {
      if (!c.isMesh) return;
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      mats.forEach((m) => { if (m) m.wireframe = this.wireframe; });
    });
  }

  /* ---------- Loader ---------- */
  _showLoader(text = 'Cargando modelo…') {
    if (!this.loaderEl) return;
    this.loaderEl.classList.remove('is-hidden', 'is-error');
    const p = this.loaderEl.querySelector('p');
    if (p) p.textContent = text;
  }

  _progress(pct) {
    if (!this.loaderEl) return;
    const p = this.loaderEl.querySelector('p');
    if (p) p.textContent = `Cargando modelo… ${pct}%`;
  }

  _hideLoader() {
    this.loaderEl?.classList.add('is-hidden');
  }

  _fail(msg) {
    if (!this.loaderEl) return;
    this.loaderEl.classList.remove('is-hidden');
    this.loaderEl.classList.add('is-error');
    const p = this.loaderEl.querySelector('p');
    if (p) p.textContent = msg;
    const sp = this.loaderEl.querySelector('.spinner');
    if (sp) sp.style.display = 'none';
  }

  /* ---------- Visibilidad + resize ---------- */
  _observe() {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { this.visible = e.isIntersecting; }),
      { rootMargin: '120px' }
    );
    io.observe(this.canvas);

    const resize = () => {
      const w = this.stage.clientWidth || 1;
      const h = this.stage.clientHeight || 1;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    resize();
    new ResizeObserver(resize).observe(this.stage);
    window.addEventListener('resize', resize);
  }

  /* ---------- Bucle de render ---------- */
  _loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.visible) return;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

/* ============================================================
   Inicialización perezosa: cada visor arranca cuando se
   acerca a la pantalla (mejor rendimiento con el high poly).
   ============================================================ */
export function initViewers() {
  const canvases = document.querySelectorAll('[data-viewer]');
  if (!canvases.length) return;

  const instances = new Map();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const canvas = entry.target;
      io.unobserve(canvas);
      const key = canvas.dataset.viewer;
      try {
        const v = new Viewer(canvas, key);
        instances.set(key, v);
        v.show('low', (p) => v._progress(p));
      } catch (err) {
        console.error(err);
      }
    });
  }, { rootMargin: '300px' });

  canvases.forEach((c) => io.observe(c));
  return instances;
}
