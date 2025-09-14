import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader';
import gsap from 'gsap';

const scene = new THREE.Scene();
const manager = new THREE.LoadingManager();
const loadingScreen = document.getElementById('loading-screen');

let currentProgress = 0;

manager.onStart = () => {
  loadingScreen.style.display = 'flex';
  currentProgress = 0;
}

manager.onProgress = (item, loaded, total) => {
  const targetProgress = (loaded / total) * 100;
  
  gsap.to({ progress: currentProgress }, {
    progress: targetProgress,
    duration: 0.8,
    delay: 0.5,
    ease: "power2.out",
    onUpdate: function () {
      currentProgress = this.targets()[0].progress;
      loadingScreen.querySelector('h1').textContent = `Loading... ${currentProgress.toFixed(1)}%`;
    }
  });
}

manager.onLoad = () => {
  gsap.to({ progress: currentProgress }, {
    progress: 100,
    duration: 1,
    delay: 0.5,
    ease: "power2.out",
    onUpdate: function () {
      currentProgress = this.targets()[0].progress;
      loadingScreen.querySelector('h1').textContent = `Loading... ${currentProgress.toFixed(1)}%`;
    },
    onComplete: () => {
      gsap.to(loadingScreen, {
        opacity: 0,
        duration: 0.8,
        ease: "power2.inOut",
        onComplete: () => {
          loadingScreen.style.display = 'none';
          loadingScreen.style.opacity = '1';
        }
      });
    }
  });
}

const camera = new THREE.PerspectiveCamera(
  25,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.z = 9;

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));


const loader = new RGBELoader(manager);
loader.load("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/moonlit_golf_4k.hdr", (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = texture;
});

const textureLoader = new THREE.TextureLoader(manager);

const starTexture = textureLoader.load("./stars.jpg");
starTexture.colorSpace = THREE.SRGBColorSpace;
const starGeometry = new THREE.SphereGeometry(50, 64, 64);
const starMaterial = new THREE.MeshStandardMaterial({ map: starTexture, side: THREE.BackSide, opacity: 0.5 });

const starMesh = new THREE.Mesh(starGeometry, starMaterial);
scene.add(starMesh);

const radius = 1.3;
const segments = 64;
const orbitRadius = 4.5;
const spheres = new THREE.Group();


const textures = [
  "./csilla/color.png",
  "./earth/map.jpg",
  "./venus/map.jpg",
  "./volcanic/color.png"
]
const sphereMeshes = [];

for (let i = 0; i < 4; i++) {

  const texture = textureLoader.load(textures[i]);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.SphereGeometry(radius, segments, segments);
  const material = new THREE.MeshStandardMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  /**
   * 0/4 * Math.PI * 2 = 0
   * 1/4 * Math.PI * 2 = 90
   * 2/4 * Math.PI * 2 = 180
   * 3/4 * Math.PI * 2 = 270
   * 4/4 * Math.PI * 2 = 360
   */
  const angle = i / 4 * Math.PI * 2;

  /**
   * https://library.fiveable.me/key-terms/honors-pre-calc/=-cos8
   */

  mesh.position.x = Math.cos(angle) * orbitRadius;
  mesh.position.z = Math.sin(angle) * orbitRadius;
  spheres.add(mesh);
  sphereMeshes.push(mesh);
}
spheres.rotation.x = 0.15;
spheres.position.y = -0.8;
scene.add(spheres);



window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

let scrollCount = 0;
let isAnimating = false;

const planetDescriptions = [
  "Our blue home, rich with water and life.",
  "Scilla's icy plains shimmer under dim starlight.",
  "Volcanic world with fiery rivers and ash-filled skies.",
  "Venus cloaked in thick clouds and scorching heat."
];

const descEl = document.querySelector('.planet-desc');
if (descEl) {
  descEl.textContent = planetDescriptions[0];
}

function updatePlanet(direction) {
  if (isAnimating) return;
  
  isAnimating = true;
  
  if (direction > 0) {
    scrollCount = (scrollCount + 1) % 4;
  } else {
    scrollCount = (scrollCount - 1 + 4) % 4;
  }

  const headings = document.querySelectorAll(".heading");

  gsap.to(headings, {
    duration: 1,
    y: direction > 0 ? `-=${100}%` : `+=${100}%`,
    ease: "power2.inOut",
  });

  gsap.to(spheres.rotation, {
    duration: 1,
    y: direction > 0 ? `-=${Math.PI / 2}` : `+=${Math.PI / 2}`,
    ease: "power2.inOut",
    onComplete: () => {
      isAnimating = false;
    }
  });

  if (scrollCount === 0 && direction > 0) {
    gsap.to(headings, {
      duration: 1,
      y: 0,
      ease: "power2.inOut",
    });
  } else if (scrollCount === 3 && direction < 0) {
    gsap.to(headings, {
      duration: 1,
      y: `-300%`,
      ease: "power2.inOut",
    });
  }

  if (descEl) {
    const index = scrollCount % planetDescriptions.length;
    gsap.to(descEl, {
      opacity: 0, duration: 0.35, ease: "power2.out", onComplete: () => {
        descEl.textContent = planetDescriptions[index];
        gsap.to(descEl, { opacity: 1, duration: 0.5, ease: "power2.inOut" });
      }
    });
  }
}

window.addEventListener("wheel", (event) => {
  event.preventDefault();
  
  const direction = event.deltaY > 0 ? 1 : -1;
  updatePlanet(direction);
}, { passive: false });


const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);

  for (let i = 0; i < sphereMeshes.length; i++) {
    sphereMeshes[i].rotation.y = clock.getElapsedTime() * 0.025;
  }

  renderer.render(scene, camera);
}

animate();
