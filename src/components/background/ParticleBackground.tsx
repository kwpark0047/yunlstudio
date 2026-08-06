import { useRef, useMemo, useCallback, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import StaticBackground from "./StaticBackground";

const PARTICLE_COUNT = 200;

// Warm pastel palette — each particle gets assigned a color index
const PASTEL_COLORS = [
  new THREE.Color("hsl(15, 65%, 78%)"),   // soft coral
  new THREE.Color("hsl(35, 70%, 80%)"),   // warm peach
  new THREE.Color("hsl(50, 55%, 82%)"),   // pale gold
  new THREE.Color("hsl(340, 45%, 82%)"),  // dusty rose
  new THREE.Color("hsl(25, 50%, 75%)"),   // terracotta blush
  new THREE.Color("hsl(10, 55%, 84%)"),   // apricot cream
  new THREE.Color("hsl(45, 40%, 78%)"),   // warm sand
];

function DustParticles() {
  const meshRef = useRef<THREE.Points>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  const handlePointerMove = useCallback((e: { clientX: number; clientY: number }) => {
    mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("mousemove", handlePointerMove);
  }, [handlePointerMove]);

  const { positions, velocities, opacities, sizes, colorIndices } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);
    const opa = new Float32Array(PARTICLE_COUNT);
    const siz = new Float32Array(PARTICLE_COUNT);
    const col = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;

      vel[i * 3] = (Math.random() - 0.5) * 0.003;
      vel[i * 3 + 1] = Math.random() * 0.002 + 0.0008;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.002;

      opa[i] = Math.random() * 0.4 + 0.1;
      siz[i] = Math.random() * 4 + 1.2;
      col[i] = Math.floor(Math.random() * PASTEL_COLORS.length);
    }
    return { positions: pos, velocities: vel, opacities: opa, sizes: siz, colorIndices: col };
  }, []);

  const { geometry, colors } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aOpacity", new THREE.BufferAttribute(opacities, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

    // Per-particle color (r,g,b)
    const colArr = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = PASTEL_COLORS[colorIndices[i]];
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
    }
    geo.setAttribute("aColor", new THREE.BufferAttribute(colArr, 3));
    return { geometry: geo, colors: colArr };
  }, [positions, opacities, sizes, colorIndices]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute float aOpacity;
        attribute float aSize;
        attribute vec3 aColor;
        varying float vOpacity;
        varying vec3 vColor;
        uniform float uTime;
        void main() {
          vOpacity = aOpacity;
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (200.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        varying vec3 vColor;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = vOpacity * smoothstep(0.5, 0.12, dist);
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;
    const posAttr = meshRef.current.geometry.attributes.position;
    const colorAttr = meshRef.current.geometry.attributes.aColor;
    const arr = posAttr.array as Float32Array;
    const colArr = colorAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    material.uniforms.uTime.value = t;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      arr[i3] += velocities[i3] + Math.sin(t * 0.3 + i) * 0.001;
      arr[i3 + 1] += velocities[i3 + 1];
      arr[i3 + 2] += velocities[i3 + 2];

      // Subtle mouse influence
      arr[i3] += mouseRef.current.x * 0.0003;
      arr[i3 + 1] += mouseRef.current.y * 0.0002;

      // Wrap around boundaries
      if (arr[i3] > 9) arr[i3] = -9;
      if (arr[i3] < -9) arr[i3] = 9;
      if (arr[i3 + 1] > 6) arr[i3 + 1] = -6;
      if (arr[i3 + 1] < -6) arr[i3 + 1] = 6;
      if (arr[i3 + 2] > 2) arr[i3 + 2] = -6;
      if (arr[i3 + 2] < -6) arr[i3 + 2] = 2;

      // Slowly shift color over time — blend toward next pastel
      const baseIdx = colorIndices[i];
      const nextIdx = (baseIdx + 1) % PASTEL_COLORS.length;
      const blend = (Math.sin(t * 0.15 + i * 0.7) + 1) * 0.5; // 0..1 oscillation
      const baseC = PASTEL_COLORS[baseIdx];
      const nextC = PASTEL_COLORS[nextIdx];
      colArr[i3] = baseC.r + (nextC.r - baseC.r) * blend;
      colArr[i3 + 1] = baseC.g + (nextC.g - baseC.g) * blend;
      colArr[i3 + 2] = baseC.b + (nextC.b - baseC.b) * blend;
    }
    posAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
  });

  return <points ref={meshRef} geometry={geometry} material={material} />;
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

const ParticleBackground = () => {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSupported(isWebGLAvailable());
  }, []);

  if (supported === null) return null;
  if (supported !== true || failed) return <StaticBackground />;

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 60, near: 0.1, far: 50 }}
        gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
        style={{ background: "transparent" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", () => setFailed(true));
        }}
      >
        <DustParticles />
      </Canvas>
    </div>
  );
};

export default ParticleBackground;
