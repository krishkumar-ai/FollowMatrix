import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { computeFormationPositions } from "../../lib/galaxyFormations";

const RELATION_COLORS = {
  not_following_back: new THREE.Color("#ff2e4c"),
  you_dont_follow_back: new THREE.Color("#38bdf8"),
  mutual: new THREE.Color("#4ade80"),
};

const RELATION_LABELS = {
  not_following_back: "doesn't follow you back",
  you_dont_follow_back: "you don't follow back",
  mutual: "mutual",
};

let activeCleanup = null;

export function mountGalaxy(container, people, tooltipEl, mode = "vortex", accentHex = "#a855f7") {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  container.innerHTML = "";
  if (!people || people.length === 0) return;

  const width = container.clientWidth || 720;
  const height = container.clientHeight || 280;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
  camera.position.set(0, 4.6, 9.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.75;

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const keyLight = new THREE.PointLight(0xffffff, 1.8);
  keyLight.position.set(6, 8, 6);
  scene.add(keyLight);

  const coreLight = new THREE.PointLight(new THREE.Color(accentHex), 2.5, 18);
  coreLight.position.set(0, 0, 0);
  scene.add(coreLight);

  // Deep starfield
  const starCount = 650;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i++) {
    starPositions[i] = (Math.random() - 0.5) * 80;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xa5b4fc, size: 0.12 });
  scene.add(new THREE.Points(starGeo, starMat));

  // Central Energy Core + Gyroscopic Accretion Rings (non-circle, cyber vortex centerpiece)
  const coreGroup = new THREE.Group();
  const coreGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
    wireframe: true,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreGroup.add(coreMesh);

  const ringGeo1 = new THREE.TorusGeometry(1.45, 0.02, 12, 80);
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: new THREE.Color(accentHex),
    transparent: true,
    opacity: 0.55,
  });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.rotation.x = Math.PI * 0.42;
  coreGroup.add(ring1);

  const ringGeo2 = new THREE.TorusGeometry(2.3, 0.015, 12, 96);
  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.32,
  });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  ring2.rotation.x = -Math.PI * 0.36;
  ring2.rotation.y = Math.PI * 0.25;
  coreGroup.add(ring2);
  scene.add(coreGroup);

  // Crystal Octahedron Nodes via single InstancedMesh
  const crystalGeo = new THREE.OctahedronGeometry(0.11, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.35,
  });
  const mesh = new THREE.InstancedMesh(crystalGeo, crystalMat, people.length);
  const positions = computeFormationPositions(people, mode);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < people.length; i++) {
    const [x, y, z] = positions[i];
    dummy.position.set(x, y, z);
    dummy.rotation.set(i * 0.4, i * 0.7, 0);
    dummy.scale.setScalar(people[i].relation === "mutual" ? 0.85 : 1.3);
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
      if (typeof chrome !== "undefined" && chrome.tabs?.create) {
        chrome.tabs.create({
          url: `https://www.instagram.com/${encodeURIComponent(username)}/`,
        });
      } else {
        window.open(
          `https://www.instagram.com/${encodeURIComponent(username)}/`,
          "_blank",
          "noopener,noreferrer"
        );
      }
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
  let elapsed = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    elapsed += 0.016;
    mesh.rotation.y += mode === "vortex" ? 0.0022 : 0.0014;
    coreMesh.rotation.y -= 0.015;
    coreMesh.rotation.x += 0.008;
    const pulse = 1 + Math.sin(elapsed * 2.4) * 0.08;
    coreMesh.scale.setScalar(pulse);
    ring1.rotation.z += 0.01;
    ring2.rotation.z -= 0.008;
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
    crystalGeo.dispose();
    crystalMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
    ringGeo1.dispose();
    ringMat1.dispose();
    ringGeo2.dispose();
    ringMat2.dispose();
    starGeo.dispose();
    starMat.dispose();
    renderer.dispose();
  };
}
