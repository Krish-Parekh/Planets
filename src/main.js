import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

// Scene setup
const scene = new THREE.Scene();

// Camera setup
const camera = new THREE.PerspectiveCamera(
  25,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.z = 9;

// Renderer setup
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ 
    canvas,
    antialias: true 
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// Orbit controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;


const radius = 1.3;
const segments = 64;
const orbitRadius = 4.5;
const colors = [0x00ff00, 0x0000ff, 0xff00ff, 0xffff00];
const spheres = new THREE.Group();

for (let i = 0; i < 4; i++) {
  const geometry = new THREE.SphereGeometry(radius, segments, segments);
  const material = new THREE.MeshBasicMaterial({ color: colors[i] });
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
}
spheres.rotation.x = 0.15;
spheres.position.y = -0.8;
scene.add(spheres);



// Handle window resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
});

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  
  // Update controls
  controls.update();
  
  // Render the scene
  renderer.render(scene, camera);
}

animate();
