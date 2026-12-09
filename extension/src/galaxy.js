import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const RELATION_COLORS = {
  not_following_back: new THREE.Color("#fd1d1d"),
  you_dont_follow_back: new THREE.Color("#38bdf8"),
  mutual: new THREE.Color("#4ade80"),
};

const RELATION_LABELS = {
  not_following_back: "doesn't follow you back",
  you_dont_follow_back: "you don't follow back",
  mutual: "mutual",
};

function fibonacciSphere(count, radius) {
  const points = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = phi * i;
    points.push([
      Math.cos(theta) * r * radius,
      y * radius,
      Math.sin(theta) * r * radius,
    ]);
  }
  return points;
}

let activeCleanup = null;

export function mountGalaxy(container, people, tooltipEl) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  container.innerHTML = "";
  if (!people || people.length === 0) {
    return;
  }

  const width = container.clientWidth || 720;
  const height = container.clientHeight || 280;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
  camera.position.set(0, 0, 9.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const light = new THREE.PointLight(0xffffff, 1.4);
  light.position.set(6, 6, 6);
  scene.add(light);

  // Lightweight starfield
  const starCount = 500;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i++) {
    starPositions[i] = (Math.random() - 0.5) * 70;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0x8888aa, size: 0.12 });
  scene.add(new THREE.Points(starGeo, starMat));

  // Single InstancedMesh for all follower/following nodes
  const sphereGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.1,
  });
  const mesh = new THREE.InstancedMesh(sphereGeo, sphereMat, people.length);
  const positions = fibonacciSphere(people.length, 3.8);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < people.length; i++) {
    const [x, y, z] = positions[i];
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(people[i].relation === "mutual" ? 0.85 : 1.25);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(
      i,
      RELATION_COLORS[people[i].relation] || RELATION_COLORS.mutual
    );
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredIndex = -1;

  function onPointerMove(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(mesh, false);
    if (hits.length > 0 && typeof hits[0].instanceId === "number") {
      hoveredIndex = hits[0].instanceId;
      const p = people[hoveredIndex];
      if (tooltipEl && p) {
        tooltipEl.textContent = `@${p.username} — ${RELATION_LABELS[p.relation]}`;
        tooltipEl.style.display = "block";
      }
      renderer.domElement.style.cursor = "pointer";
    } else {
      hoveredIndex = -1;
      if (tooltipEl) tooltipEl.style.display = "none";
      renderer.domElement.style.cursor = "grab";
    }
  }

  function onPointerLeave() {
    hoveredIndex = -1;
    if (tooltipEl) tooltipEl.style.display = "none";
  }

  function onClick() {
    if (hoveredIndex >= 0 && people[hoveredIndex]) {
      const username = people[hoveredIndex].username;
      chrome.tabs.create({
        url: `https://www.instagram.com/${encodeURIComponent(username)}/`,
      });
    }
  }

  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerleave", onPointerLeave);
  renderer.domElement.addEventListener("click", onClick);

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    mesh.rotation.y += 0.0015;
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  activeCleanup = () => {
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener("pointermove", onPointerMove);
    renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
    renderer.domElement.removeEventListener("click", onClick);
    controls.dispose();
    sphereGeo.dispose();
    sphereMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    renderer.dispose();
  };
}
