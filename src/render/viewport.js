import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COLORS = {
  fond: '#b88b55', top: '#c69a62', av: '#d7ad75', ar: '#bc905d', g: '#d0a16a', d: '#c1935e',
  sep: '#e0bd8e', lid: '#b9844e', drawer: '#d9b17a', rail: '#8f6843', slideTray: '#d6a86e'
};

/**
 * Vue 3D de l'atelier.
 * Navigation : clic gauche = orbite, molette = zoom, clic milieu/droit = déplacement.
 * Le modèle est recentré à l'origine et la grille est recalculée autour de lui.
 */
export function mountViewport(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#171d26');
  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 100000);
  camera.position.set(300, 260, 340);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'viewport-canvas';
  container.replaceChildren(renderer.domElement);
  const navigationHint = document.createElement('div');
  navigationHint.className = 'viewport-help';
  navigationHint.innerHTML = '<b>Navigation 3D</b><span>Clic gauche : orbiter</span><span>Molette : zoom</span><span>Clic milieu ou droit : déplacer</span><span>Touches : ISO / Dessus / Face</span>';
  container.append(navigationHint);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x657080, 2));
  const light = new THREE.DirectionalLight(0xffffff, 2.4);
  light.position.set(250, 350, 220);
  scene.add(light);

  const modelGroup = new THREE.Group();
  scene.add(modelGroup);
  const referenceGroup = new THREE.Group();
  scene.add(referenceGroup);
  let gridHelper = null;
  let axesHelper = null;
  let gridVisible = true;
  let hasInitialFit = false;
  let currentMaxDimension = 100;
  let isExploded = false;
  let storedSolids = [];

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.screenSpacePanning = true;
  controls.enablePan = true;
  controls.enableZoom = true;
  controls.minDistance = 5;
  controls.maxDistance = 100000;
  controls.maxPolarAngle = Math.PI - 0.001;
  controls.target.set(0, 0, 0);
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.PAN,
    RIGHT: THREE.MOUSE.PAN
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN
  };
  controls.update();

  function clearReference() {
    for (const child of [...referenceGroup.children]) {
      referenceGroup.remove(child);
      child.geometry?.dispose();
      if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
      else child.material?.dispose();
    }
  }

  function rebuildGrid(size) {
    clearReference();
    const horizontalSpan = Math.max(size.x, size.z, 100);
    const gridSize = Math.max(300, Math.ceil(horizontalSpan * 2.4 / 100) * 100);
    const divisions = Math.min(240, Math.max(30, Math.round(gridSize / 10)));
    gridHelper = new THREE.GridHelper(gridSize, divisions, '#68798b', '#354352');
    // La grille se place juste sous le fond de l'objet, au centre de son repère.
    gridHelper.position.y = -size.y / 2 - Math.max(0.5, size.y * 0.006);
    gridHelper.visible = gridVisible;
    axesHelper = new THREE.AxesHelper(Math.max(50, Math.min(gridSize * 0.18, 250)));
    axesHelper.visible = gridVisible;
    referenceGroup.add(gridHelper, axesHelper);
  }

  function fitToObject() {
    const bounds = new THREE.Box3().setFromObject(modelGroup);
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 30);
    currentMaxDimension = maxDim;
    const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const distance = (maxDim * 0.5) / Math.tan(halfFov) * 1.65;
    const direction = new THREE.Vector3(1, 0.78, 1.18).normalize();
    camera.position.copy(direction.multiplyScalar(distance));
    camera.near = Math.max(0.01, distance / 10000);
    camera.far = Math.max(10000, distance * 100);
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function setView(view) {
    const distance = Math.max(camera.position.distanceTo(controls.target), currentMaxDimension * 2.2, 100);
    camera.up.set(0, 1, 0);
    let direction;
    if (view === 'top') {
      direction = new THREE.Vector3(0, 1, 0);
      camera.up.set(0, 0, -1);
    } else if (view === 'front') direction = new THREE.Vector3(0, 0, 1);
    else if (view === 'right') direction = new THREE.Vector3(1, 0, 0);
    else direction = new THREE.Vector3(1, 0.78, 1.18).normalize();
    camera.position.copy(controls.target).add(direction.normalize().multiplyScalar(distance));
    camera.lookAt(controls.target);
    controls.update();
  }

  function update(solids = []) {
    storedSolids = solids;
    while (modelGroup.children.length) {
      const child = modelGroup.children[0];
      modelGroup.remove(child);
      child.geometry?.dispose();
      if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
      else child.material?.dispose();
    }
    modelGroup.position.set(0, 0, 0);

    // Calculer le centre global de l'objet pour l'éclatement
    let globalCenter = new THREE.Vector3(0, 0, 0);
    if (solids.length > 0) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const part of solids) {
        minX = Math.min(minX, part.x0); maxX = Math.max(maxX, part.x1);
        minY = Math.min(minY, part.z0); maxY = Math.max(maxY, part.z1);
        minZ = Math.min(minZ, part.y0); maxZ = Math.max(maxZ, part.y1);
      }
      globalCenter.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    }

    let partIdx = 1;
    for (const part of solids) {
      const w = part.x1 - part.x0;
      const d = part.y1 - part.y0;
      const h = part.z1 - part.z0;
      if (!(w > 0 && d > 0 && h > 0)) continue;
      const geometry = new THREE.BoxGeometry(w, h, d);
      const material = new THREE.MeshStandardMaterial({
        color: COLORS[part.kind] || '#c79d64', roughness: 0.78, metalness: 0.01
      });
      const mesh = new THREE.Mesh(geometry, material);
      const originalPos = new THREE.Vector3((part.x0 + part.x1) / 2, (part.z0 + part.z1) / 2, (part.y0 + part.y1) / 2);
      
      if (isExploded) {
        const dir = originalPos.clone().sub(globalCenter);
        if (dir.lengthSq() < 0.001) dir.set(0, 1, 0);
        dir.normalize();
        originalPos.add(dir.multiplyScalar(65)); // Écart d'éclatement
      }

      mesh.position.copy(originalPos);
      mesh.userData.partKind = part.kind;
      modelGroup.add(mesh);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: '#59452f', transparent: true, opacity: 0.62 })
      );
      edges.position.copy(mesh.position);
      modelGroup.add(edges);
      partIdx++;
    }

    const bounds = new THREE.Box3().setFromObject(modelGroup);
    if (!bounds.isEmpty()) {
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      // Toutes les constructions partagent le même repère : l'objet est centré sur l'origine.
      modelGroup.position.copy(center).multiplyScalar(-1);
      rebuildGrid(size);
      const maxDim = Math.max(size.x, size.y, size.z, 30);
      currentMaxDimension = maxDim;
      // Ajustement automatique uniquement au premier affichage ou si l'objet dépasse nettement la vue.
      if (!hasInitialFit || maxDim > camera.position.distanceTo(controls.target) * 0.72) {
        fitToObject();
        hasInitialFit = true;
      }
    } else {
      rebuildGrid(new THREE.Vector3(300, 100, 300));
    }
    controls.update();
    renderer.render(scene, camera);
  }

  controls.addEventListener('change', () => renderer.render(scene, camera));
  const animate = () => {
    if (disposed) return;
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  let disposed = false;
  animate();

  const resize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  return {
    scene, camera, renderer, controls, update, fit: fitToObject, setView,
    toggleGrid() {
      gridVisible = !gridVisible;
      if (gridHelper) gridHelper.visible = gridVisible;
      if (axesHelper) axesHelper.visible = gridVisible;
      renderer.render(scene, camera);
      return gridVisible;
    },
    toggleExplode() {
      isExploded = !isExploded;
      const btn = document.getElementById('viewExplode');
      if (btn) {
        btn.style.background = isExploded ? '#087f78' : '#252f3b';
        btn.textContent = isExploded ? 'Éclaté ✓' : 'Éclaté ⬌';
      }
      update(storedSolids);
      return isExploded;
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
    }
  };
}
