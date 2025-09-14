import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader';
import gsap from 'gsap';

const dom = {
  loadingScreen: document.getElementById('loading-screen'),
  descEl: document.querySelector('.planet-desc'),
  canvas: document.querySelector('canvas')
};

const three = {
  scene: new THREE.Scene(),
  manager: new THREE.LoadingManager(),
  camera: null,
  renderer: null,
  textureLoader: null,
  clock: null,
  spheresGroup: null,
  sphereMeshes: []
};

let currentProgress = 0;
let scrollCount = 0;
let isAnimating = false;

const planetDescriptions = [
  "Our blue home, rich with water and life.",
  "Scilla's icy plains shimmer under dim starlight.",
  "Volcanic world with fiery rivers and ash-filled skies.",
  "Venus cloaked in thick clouds and scorching heat."
];

function initDOM() {
  if (dom.descEl) {
    dom.descEl.textContent = planetDescriptions[0];
  }
}

function initLoadingManager() {
  const loadingScreen = dom.loadingScreen;
  const manager = three.manager;

  manager.onStart = () => {
    if (loadingScreen) loadingScreen.style.display = 'flex';
    currentProgress = 0;
  };

  manager.onProgress = (_item, loaded, total) => {
    const targetProgress = (loaded / total) * 100;
    gsap.to({ progress: currentProgress }, {
      progress: targetProgress,
      duration: 0.8,
      delay: 0.5,
      ease: 'power2.out',
      onUpdate: function () {
        currentProgress = this.targets()[0].progress;
        if (loadingScreen) {
          const heading = loadingScreen.querySelector('h1');
          if (heading) heading.textContent = `Loading... ${currentProgress.toFixed(1)}%`;
        }
      }
    });
  };

  manager.onLoad = () => {
    gsap.to({ progress: currentProgress }, {
      progress: 100,
      duration: 1,
      delay: 0.5,
      ease: 'power2.out',
      onUpdate: function () {
        currentProgress = this.targets()[0].progress;
        if (loadingScreen) {
          const heading = loadingScreen.querySelector('h1');
          if (heading) heading.textContent = `Loading... ${currentProgress.toFixed(1)}%`;
        }
      },
      onComplete: () => {
        if (!loadingScreen) return;
        gsap.to(loadingScreen, {
          opacity: 0,
          duration: 0.8,
          ease: 'power2.inOut',
          onComplete: () => {
            loadingScreen.style.display = 'none';
            loadingScreen.style.opacity = '1';
          }
        });
      }
    });
  };
}

function initThree() {
  three.camera = new THREE.PerspectiveCamera(
    25,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  three.camera.position.z = 9;

  const canvas = dom.canvas;
  three.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true
  });
  three.renderer.setSize(window.innerWidth, window.innerHeight);
  three.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  three.textureLoader = new THREE.TextureLoader(three.manager);
}

function loadEnvironment() {
  const hdrLoader = new RGBELoader(three.manager);
  hdrLoader.load('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/moonlit_golf_4k.hdr', (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    three.scene.environment = texture;
  });
}

function createStars() {
  const starTexture = three.textureLoader.load('./stars.jpg');
  starTexture.colorSpace = THREE.SRGBColorSpace;
  const starGeometry = new THREE.SphereGeometry(50, 64, 64);
  const starMaterial = new THREE.MeshStandardMaterial({
    map: starTexture,
    side: THREE.BackSide,
    opacity: 0.5
  });
  const starMesh = new THREE.Mesh(starGeometry, starMaterial);
  three.scene.add(starMesh);
}

function createPlanets() {
  const radius = 1.3;
  const segments = 64;
  const orbitRadius = 4.5;

  three.spheresGroup = new THREE.Group();
  const textures = [
    './csilla/color.png',
    './earth/map.jpg',
    './venus/map.jpg',
    './volcanic/color.png'
  ];

  for (let i = 0; i < 4; i++) {
    const texture = three.textureLoader.load(textures[i]);
    texture.colorSpace = THREE.SRGBColorSpace;
    const geometry = new THREE.SphereGeometry(radius, segments, segments);
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const mesh = new THREE.Mesh(geometry, material);
    const angle = (i / 4) * Math.PI * 2;
    mesh.position.x = Math.cos(angle) * orbitRadius;
    mesh.position.z = Math.sin(angle) * orbitRadius;
    three.spheresGroup.add(mesh);
    three.sphereMeshes.push(mesh);
  }
  three.spheresGroup.rotation.x = 0.15;
  three.spheresGroup.position.y = -0.8;
  three.scene.add(three.spheresGroup);
}

function onResize() {
  three.camera.aspect = window.innerWidth / window.innerHeight;
  three.camera.updateProjectionMatrix();
  three.renderer.setSize(window.innerWidth, window.innerHeight);
  three.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

function updatePlanet(direction) {
  if (isAnimating) return;
  isAnimating = true;

  if (direction > 0) {
    scrollCount = (scrollCount + 1) % 4;
  } else {
    scrollCount = (scrollCount - 1 + 4) % 4;
  }

  const headings = document.querySelectorAll('.heading');

  gsap.to(headings, {
    duration: 1,
    y: direction > 0 ? `-=${100}%` : `+=${100}%`,
    ease: 'power2.inOut'
  });

  gsap.to(three.spheresGroup.rotation, {
    duration: 1,
    y: direction > 0 ? `-=${Math.PI / 2}` : `+=${Math.PI / 2}`,
    ease: 'power2.inOut',
    onComplete: () => {
      isAnimating = false;
    }
  });

  if (scrollCount === 0 && direction > 0) {
    gsap.to(headings, { duration: 1, y: 0, ease: 'power2.inOut' });
  } else if (scrollCount === 3 && direction < 0) {
    gsap.to(headings, { duration: 1, y: `-300%`, ease: 'power2.inOut' });
  }

  if (dom.descEl) {
    const index = scrollCount % planetDescriptions.length;
    gsap.to(dom.descEl, {
      opacity: 0,
      duration: 0.35,
      ease: 'power2.out',
      onComplete: () => {
        dom.descEl.textContent = planetDescriptions[index];
        gsap.to(dom.descEl, { opacity: 1, duration: 0.5, ease: 'power2.inOut' });
      }
    });
  }
}

function bindEvents() {
  window.addEventListener('resize', onResize);
  window.addEventListener('wheel', (event) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? 1 : -1;
    updatePlanet(direction);
  }, { passive: false });
}

function animate() {
  three.clock = new THREE.Clock();
  const tick = () => {
    const t = three.clock.getElapsedTime();
    for (let i = 0; i < three.sphereMeshes.length; i++) {
      three.sphereMeshes[i].rotation.y = t * 0.025;
    }
    three.renderer.render(three.scene, three.camera);
    requestAnimationFrame(tick);
  };
  tick();
}

function init() {
  initLoadingManager();
  initThree();
  loadEnvironment();
  createStars();
  createPlanets();
  initDOM();
  bindEvents();
  animate();
}

init();
