import * as THREE from './vendor/three/build/three.module.js';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';

const maps = [
  ['model', '模型'],
  ['baseColorMap', '基础颜色'],
  ['normalMap', '法线'],
  ['roughnessMap', '粗糙度'],
  ['metalnessMap', '金属度']
];

export async function mountViewer(root, project) {
  root.replaceChildren();
  root.classList.add('model-viewer');
  const toolbar = document.createElement('div');
  toolbar.className = 'viewer-toolbar';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', '模型和贴图预览');
  const stage = document.createElement('div');
  stage.className = 'viewer-stage';
  stage.setAttribute('aria-label', '可旋转和缩放的三维模型');
  const status = document.createElement('p');
  status.className = 'viewer-status';
  status.textContent = '添加 GLB 或 GLTF 模型链接后，即可在这里旋转和缩放查看。';
  stage.append(status);
  root.append(toolbar, stage);

  let renderer;
  let controls;
  let frame = 0;
  let disposed = false;
  let modelRoot;
  let originals = [];
  const loadedMaps = {};
  let selectedMode = 'model';

  const buttons = new Map();
  maps.forEach(([key, label]) => {
    if (key !== 'model' && !project[key]) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'outline viewer-mode';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(key === 'model'));
    button.addEventListener('click', () => setMode(key));
    toolbar.append(button);
    buttons.set(key, button);
  });

  function setStatus(message) {
    status.textContent = message;
    status.hidden = false;
  }

  function updateButtonState() {
    for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === selectedMode));
  }

  function assignMaterials(mode) {
    if (!modelRoot) return;
    modelRoot.traverse(object => {
      if (!object.isMesh) return;
      const baseMaterials = Array.isArray(object.userData.portfolioMaterials)
        ? object.userData.portfolioMaterials
        : (object.userData.portfolioMaterials = Array.isArray(object.material) ? object.material : [object.material]);
      const materialIsArray = object.userData.portfolioMaterialIsArray ??= Array.isArray(object.material);
      if (mode === 'model') {
        const updated = baseMaterials.map(material => {
          const clone = material.clone();
          clone.map = loadedMaps.baseColorMap || material.map || null;
          clone.normalMap = loadedMaps.normalMap || material.normalMap || null;
          clone.roughnessMap = loadedMaps.roughnessMap || material.roughnessMap || null;
          clone.metalnessMap = loadedMaps.metalnessMap || material.metalnessMap || null;
          if (loadedMaps.baseColorMap) clone.color.set('#ffffff');
          clone.needsUpdate = true;
          return clone;
        });
        object.material = materialIsArray ? updated : updated[0];
        return;
      }
      const texture = loadedMaps[mode];
      if (!texture) return;
      const previewMaterials = baseMaterials.map(() => new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        toneMapped: false
      }));
      object.material = materialIsArray ? previewMaterials : previewMaterials[0];
    });
  }

  function setMode(mode) {
    if (mode !== 'model' && !loadedMaps[mode]) {
      setStatus('尚未添加这张贴图。');
      return;
    }
    selectedMode = mode;
    assignMaterials(mode);
    updateButtonState();
    setStatus('拖动旋转模型，滚动或双指缩放。');
  }

  try {
    const [modelUrl, textureEntries] = [project.model, maps.slice(1).filter(([key]) => project[key])];
    if (!modelUrl) throw new Error('还没有添加模型。编辑项目并填写可访问的 GLB / GLTF 链接。');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor('#101319', 1);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101319');
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
    camera.position.set(3, 2.2, 4);
    scene.add(new THREE.HemisphereLight(0xc8e7f3, 0x25232a, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x82cce8, 1.2);
    fillLight.position.set(-4, 2, -3);
    scene.add(fillLight);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);
    controls.minDistance = 0.25;
    controls.maxDistance = 60;

    const textureLoader = new THREE.TextureLoader();
    await Promise.all(textureEntries.map(async ([key]) => {
      const texture = await textureLoader.loadAsync(project[key]);
      texture.colorSpace = key === 'baseColorMap' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.flipY = false;
      texture.needsUpdate = true;
      loadedMaps[key] = texture;
    }));
    const gltf = await new GLTFLoader().loadAsync(modelUrl);
    if (disposed) return;
    modelRoot = gltf.scene;
    scene.add(modelRoot);
    modelRoot.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      object.userData.portfolioMaterials = Array.isArray(object.material) ? object.material : [object.material];
      object.userData.portfolioMaterialIsArray = Array.isArray(object.material);
    });
    assignMaterials(selectedMode);
    updateButtonState();
    const bounds = new THREE.Box3().setFromObject(modelRoot);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    modelRoot.position.sub(center);
    const longest = Math.max(size.x, size.y, size.z, 0.001);
    const distance = longest / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.5;
    camera.position.set(distance * 0.9, distance * 0.65, distance * 1.2);
    camera.near = Math.max(0.001, longest / 1000);
    camera.far = longest * 100;
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.minDistance = longest * 0.18;
    controls.maxDistance = longest * 12;
    controls.update();
    setStatus('拖动旋转模型，滚动或双指缩放。');

    const resize = () => {
      if (!renderer || disposed) return;
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      for (const texture of Object.values(loadedMaps)) texture.dispose();
      renderer.domElement.remove();
    };
  } catch (error) {
    setStatus(error.message?.includes('Failed to fetch') || error instanceof TypeError
      ? '模型或贴图无法加载。请确认链接可直接访问，并且文件服务器允许跨域读取。'
      : error.message || '模型加载失败。请检查 GLB / GLTF 文件链接。');
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      controls?.dispose();
      renderer?.dispose();
      for (const texture of Object.values(loadedMaps)) texture.dispose();
      renderer?.domElement.remove();
    };
  }
}
