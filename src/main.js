/**
 * Earth - Calm Space Ambient by Universfield -- https://freesound.org/s/699214/ -- License: Attribution 4.0
 * Volcanic - Simulated underground lava #3.wav by Timbre -- https://freesound.org/s/98858/ -- License: Attribution NonCommercial 4.0
 * Volcanic - blarg.flac by tim.kahn -- https://freesound.org/s/67887/ -- License: Attribution 4.0
 * Scilla Avalanche by Patrick_Corra -- https://freesound.org/s/500863/ -- License: Attribution 4.0
 * Venus - surface of the sun.wav by squidge316 -- https://freesound.org/s/404926/ -- License: Creative Commons 0
 */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader';
import gsap from 'gsap';

const dom = {
  loadingScreen: document.getElementById('loading-screen'),
  descEl: document.querySelector('.planet-desc'),
  canvas: document.querySelector('canvas'),
  audioToggle: document.getElementById('audio-toggle'),
  audioOnIcon: document.getElementById('audio-on-icon'),
  audioOffIcon: document.getElementById('audio-off-icon'),
};

const audio = {
  'earth': new Audio('./music/earth.mp3'),
  'scilla': new Audio('./music/scilla.mp3'),
  'volcanic': new Audio('./music/volcanic.mp3'),
  'venus': new Audio('./music/venus.mp3'),
}

const three = {
  scene: new THREE.Scene(),
  manager: new THREE.LoadingManager(),
  camera: null,
  renderer: null,
  textureLoader: null,
  clock: new THREE.Clock(),
  spheresGroup: null,
  sphereMeshes: [],
};

let currentProgress = 0;
let scrollCount = 0;
let isAnimating = false;
let currentAudio = null;
let isAudioEnabled = true;

const planetDescriptions = [
  'Our blue home, rich with water and life.',
  "Scilla's icy plains shimmer under dim starlight.",
  'Volcanic world with fiery rivers and ash-filled skies.',
  'Venus cloaked in thick clouds and scorching heat.',
];

const planetAudioKeys = ['earth', 'scilla', 'volcanic', 'venus'];

function initDOM() {
  if (dom.descEl) {
    dom.descEl.textContent = planetDescriptions[0];
  }

  // Initialize audio toggle
  updateAudioToggleIcon();
  
  if (dom.audioToggle) {
    dom.audioToggle.addEventListener('click', toggleAudio);
  }
}

function updateAudioToggleIcon() {
  if (dom.audioOnIcon && dom.audioOffIcon) {
    if (isAudioEnabled) {
      dom.audioOnIcon.style.display = 'block';
      dom.audioOffIcon.style.display = 'none';
    } else {
      dom.audioOnIcon.style.display = 'none';
      dom.audioOffIcon.style.display = 'block';
    }
  }
}

function toggleAudio() {
  isAudioEnabled = !isAudioEnabled;
  updateAudioToggleIcon();
  
  if (!isAudioEnabled && currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  } else if (isAudioEnabled) {
    playPlanetAudio(scrollCount);
  }
}

function initLoadingManager() {
  const loadingScreen = dom.loadingScreen;
  const manager = three.manager;

  manager.onStart = () => {
    if (loadingScreen) {
      loadingScreen.style.display = 'flex';
      loadingScreen.style.pointerEvents = 'none';
      dom.audioToggle.style.display = 'none';
    }
    currentProgress = 0;

  };

  const tweenState = { progress: 0 };

  manager.onProgress = (_item, loaded, total) => {
    const targetProgress = (loaded / total) * 100;
    gsap.to(tweenState, {
      progress: targetProgress,
      duration: 0.5,
      ease: 'power2.out',
      onUpdate: () => {
        currentProgress = tweenState.progress;
        if (loadingScreen) {
          const heading = loadingScreen.querySelector('h1');
          if (heading) heading.textContent = `Loading... ${currentProgress.toFixed(1)}%`;
        }
      },
    });
  };

  manager.onLoad = () => {
    gsap.to(tweenState, {
      progress: 100,
      duration: 0.5,
      ease: 'power2.out',
      onUpdate: () => {
        currentProgress = tweenState.progress;
        if (loadingScreen) {
          const heading = loadingScreen.querySelector('h1');
          if (heading) heading.textContent = `Loading... ${currentProgress.toFixed(1)}%`;
        }
      },
      onComplete: () => {
        if (!loadingScreen) return;
        gsap.to(loadingScreen, {
          opacity: 0,
          duration: 0.6,
          ease: 'power2.inOut',
          onComplete: () => {
            dom.audioToggle.style.display = 'block';
            loadingScreen.style.display = 'none';
            loadingScreen.style.opacity = '1';
            if (isAudioEnabled) {
              playPlanetAudio(scrollCount);
            }
          },
        });
      },
    });
  };
}

function initThree() {
  three.camera = new THREE.PerspectiveCamera(25, window.innerWidth / window.innerHeight, 0.1, 100);
  three.camera.position.z = 9;

  const canvas = dom.canvas;
  three.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
  });

  const DPR_CAP = 1.5;
  three.renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR_CAP));
  three.renderer.setSize(window.innerWidth, window.innerHeight);

  three.renderer.outputColorSpace = THREE.SRGBColorSpace;

  three.textureLoader = new THREE.TextureLoader(three.manager);
}

function loadEnvironment() {
  const hdrLoader = new RGBELoader(three.manager);
  hdrLoader.load(
    'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/moonlit_golf_4k.hdr',
    (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      three.scene.environment = texture;
    }
  );
}

function createStars() {
  const starTexture = three.textureLoader.load('./stars.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
  });

  const starGeometry = new THREE.SphereGeometry(50, 32, 32);

  const starMaterial = new THREE.MeshBasicMaterial({
    map: starTexture,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const starMesh = new THREE.Mesh(starGeometry, starMaterial);
  starMesh.frustumCulled = false;
  three.scene.add(starMesh);
}

function createPlanets() {
  const radius = 1.3;
  const segments = 64;
  const orbitRadius = 4.5;

  three.spheresGroup = new THREE.Group();

  const textures = ['./csilla/color.png', './earth/map.jpg', './venus/map.jpg', './volcanic/color.png'];

  const sharedGeometry = new THREE.SphereGeometry(radius, segments, segments);

  for (let i = 0; i < 4; i++) {
    const texture = three.textureLoader.load(textures[i], (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    });

    const material = new THREE.MeshStandardMaterial({ map: texture, metalness: 0, roughness: 1 });

    const mesh = new THREE.Mesh(sharedGeometry, material);

    const angle = (i / 4) * Math.PI * 2;
    mesh.position.set(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius);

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

  const DPR_CAP = 1.5;
  three.renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR_CAP));
}

function playPlanetAudio(planetIndex) {
  if (!isAudioEnabled) return;
  
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }

  const audioKey = planetAudioKeys[planetIndex];
  const audioElement = audio[audioKey];

  if (audioElement) {
    currentAudio = audioElement;
    audioElement.loop = true;
    audioElement.volume = 0.5;
    audioElement.play().catch(error => {
      console.log('Audio play failed:', error);
    });
  }
}

function updatePlanet(direction) {
  if (isAnimating) return;
  isAnimating = true;

  scrollCount = (scrollCount + (direction > 0 ? 1 : -1) + 4) % 4;

  const headings = document.querySelectorAll('.heading');

  const tl = gsap.timeline({
    onComplete: () => {
      isAnimating = false;
    },
  });

  tl.to(headings, {
    duration: 1,
    y: direction > 0 ? `-=${100}%` : `+=${100}%`,
    ease: 'power2.inOut',
  });

  tl.to(
    three.spheresGroup.rotation,
    {
      duration: 1,
      y: direction > 0 ? `-=${Math.PI / 2}` : `+=${Math.PI / 2}`,
      ease: 'power2.inOut',
    },
    '<'
  );

  if (scrollCount === 0 && direction > 0) {
    tl.to(headings, { duration: 1, y: 0, ease: 'power2.inOut' }, '<');
  } else if (scrollCount === 3 && direction < 0) {
    tl.to(headings, { duration: 1, y: `-300%`, ease: 'power2.inOut' }, '<');
  }

  if (dom.descEl) {
    const index = scrollCount % planetDescriptions.length;
    tl.to(dom.descEl, { opacity: 0, duration: 0.35, ease: 'power2.out' }, '<')
      .add(() => {
        dom.descEl.textContent = planetDescriptions[index];
      })
      .to(dom.descEl, { opacity: 1, duration: 0.5, ease: 'power2.inOut' }, '<0.1');
  }

  tl.add(() => {
    playPlanetAudio(scrollCount);
  }, '<0.2');
}

function bindEvents() {
  window.addEventListener('resize', onResize);

  let wheelLocked = false;
  const WHEEL_COOLDOWN_MS = 300;

  window.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (wheelLocked || isAnimating) return;
      wheelLocked = true;

      const direction = event.deltaY > 0 ? 1 : -1;
      updatePlanet(direction);

      setTimeout(() => {
        wheelLocked = false;
      }, WHEEL_COOLDOWN_MS);
    },
    { passive: false }
  );
}

function animate() {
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
