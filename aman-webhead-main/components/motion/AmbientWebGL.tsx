"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function ParticleField({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const values = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const seed = index + 1;
      const radius = 1.2 + ((seed * 37) % 100) / 100 * 3.2;
      const angle = seed * 2.399963229728653;
      values[index * 3] = Math.cos(angle) * radius;
      values[index * 3 + 1] = (Math.sin(seed * 12.9898) * 0.5) * 3.2;
      values[index * 3 + 2] = (Math.cos(seed * 7.233) * 0.5) * 1.8;
    }
    return values;
  }, [count]);

  useFrame((state, delta) => {
    if (!points.current) return;
    points.current.rotation.y += delta * 0.018;
    points.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.12) * 0.035;
    points.current.position.x = state.pointer.x * 0.12;
    points.current.position.y = state.pointer.y * 0.08;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#c9a852" size={0.018} transparent opacity={0.62} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export default function AmbientWebGL() {
  return (
    <div className="aman-ambient-webgl" aria-hidden="true">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [0, 0, 5], fov: 48 }}
        gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
        fallback={<span className="aman-ambient-fallback" />}
      >
        <ParticleField count={110} />
      </Canvas>
    </div>
  );
}
