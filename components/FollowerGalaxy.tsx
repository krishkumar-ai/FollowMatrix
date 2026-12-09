"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import {
  computeFormationPositions,
  GalaxyMode,
  GalaxyPerson,
  GalaxyRelation,
} from "@/lib/galaxyFormations";

export type { GalaxyMode, GalaxyPerson, GalaxyRelation };

const RELATION_COLOR: Record<GalaxyRelation, THREE.Color> = {
  not_following_back: new THREE.Color("#ff2e4c"),
  you_dont_follow_back: new THREE.Color("#38bdf8"),
  mutual: new THREE.Color("#4ade80"),
};

const RELATION_LABEL: Record<GalaxyRelation, string> = {
  not_following_back: "doesn't follow you back",
  you_dont_follow_back: "you don't follow back",
  mutual: "mutual",
};

function VortexCore({ accentColor }: { accentColor: string }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.9;
      coreRef.current.rotation.x += delta * 0.45;
      coreRef.current.scale.setScalar(1 + Math.sin(t * 2.4) * 0.09);
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.65;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= delta * 0.45;
  });

  return (
    <group>
      <pointLight color={accentColor} intensity={2.6} distance={18} />
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.5}
          wireframe
        />
      </mesh>
      <mesh ref={ring1Ref} rotation={[Math.PI * 0.42, 0, 0]}>
        <torusGeometry args={[1.5, 0.022, 12, 84]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.55} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI * 0.36, Math.PI * 0.24, 0]}>
        <torusGeometry args={[2.35, 0.016, 12, 96]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

function InstancedCrystals({
  people,
  mode,
  onHover,
}: {
  people: GalaxyPerson[];
  mode: GalaxyMode;
  onHover: (person: GalaxyPerson | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(
    () => computeFormationPositions(people, mode),
    [people, mode]
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < people.length; i++) {
      const [x, y, z] = positions[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(i * 0.4, i * 0.7, 0);
      dummy.scale.setScalar(people[i].relation === "mutual" ? 0.85 : 1.3);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, RELATION_COLOR[people[i].relation]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [people, positions]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (mode === "vortex" ? 0.13 : 0.08);
    }
  });

  function handlePointerMove(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    if (typeof e.instanceId === "number" && people[e.instanceId]) {
      onHover(people[e.instanceId]);
    }
  }

  function handleClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    if (typeof e.instanceId === "number" && people[e.instanceId]) {
      const username = people[e.instanceId].username;
      window.open(
        `https://www.instagram.com/${encodeURIComponent(username)}/`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  return (
    <group ref={groupRef}>
      <instancedMesh
        key={`${people.length}-${mode}`}
        ref={meshRef}
        args={[undefined, undefined, people.length]}
        onPointerMove={handlePointerMove}
        onPointerOut={() => onHover(null)}
        onClick={handleClick}
      >
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.35} />
      </instancedMesh>
    </group>
  );
}

export default function FollowerGalaxy({
  people,
  mode = "vortex",
  onModeChange,
  accentColor = "#a855f7",
}: {
  people: GalaxyPerson[];
  mode?: GalaxyMode;
  onModeChange?: (mode: GalaxyMode) => void;
  accentColor?: string;
}) {
  const [hovered, setHovered] = useState<GalaxyPerson | null>(null);

  if (people.length === 0) {
    return (
      <div className="h-[460px] flex items-center justify-center text-gray-500 border border-white/10 rounded-xl">
        No sync data yet — sync or load demo data to view the 3D Vortex.
      </div>
    );
  }

  const modes: { id: GalaxyMode; label: string }[] = [
    { id: "vortex", label: "Spiral Vortex" },
    { id: "helix", label: "DNA Helix" },
    { id: "matrix", label: "Matrix Tower" },
  ];

  return (
    <div>
      <div className="relative h-[490px] rounded-xl overflow-hidden border border-white/15 bg-black">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 4.6, 9.6], fov: 50 }}>
          <ambientLight intensity={0.85} />
          <pointLight position={[6, 8, 6]} intensity={1.7} />
          <Stars radius={60} depth={30} count={750} factor={2} fade speed={0.45} />
          <VortexCore accentColor={accentColor} />
          <InstancedCrystals people={people} mode={mode} onHover={setHovered} />
          {hovered && (
            <Html center distanceFactor={8} position={[0, 4.4, 0]}>
              <div className="px-2.5 py-1 rounded-full bg-black/85 text-white text-xs whitespace-nowrap border border-white/25 pointer-events-none">
                @{hovered.username} — {RELATION_LABEL[hovered.relation]}
              </div>
            </Html>
          )}
          <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.45} />
        </Canvas>

        {onModeChange && (
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5 z-10">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => onModeChange(m.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                  mode === m.id
                    ? "bg-gradient-to-r from-ig1 via-ig2 to-ig3 border-transparent text-white"
                    : "bg-black/70 border-white/20 text-gray-300 hover:bg-white/10"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-gray-400 mt-2.5">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff2e4c] inline-block" />
          Doesn&apos;t follow you back
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] inline-block" />
          You don&apos;t follow back
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4ade80] inline-block" />
          Mutuals
        </span>
        <span className="text-gray-500 ml-auto">
          Hover crystal to inspect · Click to open Instagram
        </span>
      </div>
    </div>
  );
}
