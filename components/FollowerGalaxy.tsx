"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";

export type GalaxyRelation = "not_following_back" | "you_dont_follow_back" | "mutual";

export type GalaxyPerson = {
  username: string;
  full_name?: string;
  relation: GalaxyRelation;
};

const RELATION_COLOR: Record<GalaxyRelation, THREE.Color> = {
  not_following_back: new THREE.Color("#fd1d1d"),
  you_dont_follow_back: new THREE.Color("#38bdf8"),
  mutual: new THREE.Color("#4ade80"),
};

const RELATION_LABEL: Record<GalaxyRelation, string> = {
  not_following_back: "doesn't follow you back",
  you_dont_follow_back: "you don't follow back",
  mutual: "mutual",
};

// Distribute N points evenly on a sphere (fibonacci sphere)
function fibonacciSphere(count: number, radius: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = phi * i;
    points.push([Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius]);
  }
  return points;
}

function InstancedNodes({
  people,
  onHover,
}: {
  people: GalaxyPerson[];
  onHover: (person: GalaxyPerson | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(() => fibonacciSphere(people.length, 4), [people.length]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < people.length; i++) {
      const [x, y, z] = positions[i];
      dummy.position.set(x, y, z);
      const scale = people[i].relation === "mutual" ? 0.9 : 1.25;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, RELATION_COLOR[people[i].relation]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [people, positions]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.08;
    }
  });

  function handlePointerMove(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    if (typeof e.instanceId === "number" && people[e.instanceId]) {
      onHover(people[e.instanceId]);
    }
  }

  return (
    <group ref={groupRef}>
      <instancedMesh
        key={people.length}
        ref={meshRef}
        args={[undefined, undefined, people.length]}
        onPointerMove={handlePointerMove}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

function GalaxyScene({ people }: { people: GalaxyPerson[] }) {
  const [hovered, setHovered] = useState<GalaxyPerson | null>(null);

  return (
    <>
      <ambientLight intensity={0.75} />
      <pointLight position={[6, 6, 6]} intensity={1.4} />
      <Stars radius={60} depth={30} count={800} factor={2} fade speed={0.4} />
      <InstancedNodes people={people} onHover={setHovered} />
      {hovered && (
        <Html center distanceFactor={8} position={[0, 4.6, 0]}>
          <div className="px-2.5 py-1 rounded bg-black/85 text-white text-xs whitespace-nowrap border border-white/20 pointer-events-none">
            @{hovered.username} — {RELATION_LABEL[hovered.relation]}
          </div>
        </Html>
      )}
      <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.35} />
    </>
  );
}

export default function FollowerGalaxy({ people }: { people: GalaxyPerson[] }) {
  if (people.length === 0) {
    return (
      <div className="h-[460px] flex items-center justify-center text-gray-500 border border-white/10 rounded-xl">
        No sync data yet — run a sync from the extension first.
      </div>
    );
  }

  return (
    <div>
      <div className="h-[480px] rounded-xl overflow-hidden border border-white/10 bg-black">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 9], fov: 50 }}>
          <GalaxyScene people={people} />
        </Canvas>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-gray-400 mt-2.5">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#fd1d1d] inline-block" />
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
        <span className="text-gray-500 ml-auto">Hover any dot to inspect</span>
      </div>
    </div>
  );
}
