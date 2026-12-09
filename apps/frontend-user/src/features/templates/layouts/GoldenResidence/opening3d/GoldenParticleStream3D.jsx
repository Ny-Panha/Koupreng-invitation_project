import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { KEYHOLE_WORLD_POS, S_CURVE_3D_KNOTS } from "./opening3DMath";

const STREAM_COUNT = 260;
const DUST_COUNT = 64;
const BURST_COUNT = 54;
const TOTAL_PARTICLES = STREAM_COUNT + DUST_COUNT + BURST_COUNT;
const TRAIL_CYCLE_SEC = 5.0;
const SPLINE_LUT_STEPS = 256;

const VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / max(0.85, -mvPosition.z)), 1.0, 40.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d2 = dot(uv, uv);
    if (d2 > 0.25 || vAlpha <= 0.004) discard;

    float g = max(0.0, 1.0 - d2 * 4.0);
    float core = g * g * g;
    float halo = g * g;
    float star = max(0.0, 1.0 - abs(uv.x) * 6.0) * max(0.0, 1.0 - abs(uv.y) * 2.2)
               + max(0.0, 1.0 - abs(uv.y) * 6.0) * max(0.0, 1.0 - abs(uv.x) * 2.2);
    float intensity = clamp(core * 1.15 + halo * 0.45 + star * 0.28, 0.0, 1.35);

    gl_FragColor = vec4(vColor * intensity, vAlpha * intensity);
  }
`;

/**
 * Real GPU 3D Golden Particle System:
 * - Flowing luminous S-curve stream weaving around the doorway in 3D space (X, Y, Z)
 * - Pre-baked 256-entry spline lookup table for O(1) per-frame particle kinematics
 * - Ambient floating gold dust motes in courtyard & foyer interior
 * - Radial spark burst erupting from exact 3D keyhole coordinates on unlock click
 */
export default function GoldenParticleStream3D({ poseRef, reducedMotion = false }) {
  const pointsRef = useRef(null);

  // Bake S-curve positions, binormals, and normals once to eliminate 500+ arc-length binary searches per frame
  const splineLut = useMemo(() => {
    const vectors = S_CURVE_3D_KNOTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const spline = new THREE.CatmullRomCurve3(vectors, false, "catmullrom", 0.55);
    const up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const binorm = new THREE.Vector3();
    const norm = new THREE.Vector3();
    const lut = new Float32Array((SPLINE_LUT_STEPS + 1) * 9);

    for (let s = 0; s <= SPLINE_LUT_STEPS; s += 1) {
      const u = s / SPLINE_LUT_STEPS;
      spline.getPointAt(u, pos);
      spline.getTangentAt(u, tan);
      binorm.crossVectors(tan, up).normalize();
      if (binorm.lengthSq() < 0.001) binorm.set(1, 0, 0);
      norm.crossVectors(binorm, tan).normalize();

      const o = s * 9;
      lut[o] = pos.x;
      lut[o + 1] = pos.y;
      lut[o + 2] = pos.z;
      lut[o + 3] = binorm.x;
      lut[o + 4] = binorm.y;
      lut[o + 5] = binorm.z;
      lut[o + 6] = norm.x;
      lut[o + 7] = norm.y;
      lut[o + 8] = norm.z;
    }
    return lut;
  }, []);

  // Precompute static per-particle seeds & radial burst velocities
  const particleSeeds = useMemo(() => {
    const streamSeeds = Array.from({ length: STREAM_COUNT }, (_, i) => {
      const r1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const r2 = Math.sin(i * 78.233 + 4.56) * 19341.123;
      const r3 = Math.sin(i * 39.425 + 7.89) * 28411.771;
      const f1 = r1 - Math.floor(r1);
      const f2 = r2 - Math.floor(r2);
      const f3 = r3 - Math.floor(r3);
      return {
        offset: i / STREAM_COUNT,
        trailBack: f1 * 0.34,
        radius: 0.015 + f2 * 0.11,
        angle: f3 * Math.PI * 2,
        twinklePhase: f1 * Math.PI * 2,
        isCore: i % 4 === 0,
      };
    });

    const dustSeeds = Array.from({ length: DUST_COUNT }, (_, i) => {
      const rx = Math.sin(i * 19.31 + 0.5) * 9182.13;
      const ry = Math.sin(i * 43.17 + 1.7) * 7312.71;
      const rz = Math.sin(i * 61.93 + 2.9) * 5417.39;
      const fx = rx - Math.floor(rx);
      const fy = ry - Math.floor(ry);
      const fz = rz - Math.floor(rz);
      return {
        x: (fx - 0.5) * 4.4,
        y: 0.25 + fy * 4.1,
        z: -3.2 + fz * 5.2,
        phase: fx * Math.PI * 2,
        speed: 0.4 + fy * 0.65,
      };
    });

    const burstSeeds = Array.from({ length: BURST_COUNT }, (_, i) => {
      const a = (i / BURST_COUNT) * Math.PI * 2;
      const r = 0.45 + ((i * 7) % 11) / 11;
      const vz = 0.25 + ((i * 5) % 9) / 12;
      return {
        vx: Math.cos(a) * r * 1.15,
        vy: Math.sin(a) * r * 1.15,
        vz,
        size: 0.06 + (i % 5) * 0.018,
      };
    });

    return { streamSeeds, dustSeeds, burstSeeds };
  }, []);

  const { geometry, material, buffers } = useMemo(() => {
    const positions = new Float32Array(TOTAL_PARTICLES * 3);
    const sizes = new Float32Array(TOTAL_PARTICLES);
    const alphas = new Float32Array(TOTAL_PARTICLES);
    const colors = new Float32Array(TOTAL_PARTICLES * 3);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.25) : 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      geometry: geo,
      material: mat,
      buffers: { positions, sizes, alphas, colors },
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    const pose = poseRef.current;
    const t = reducedMotion ? 1.8 : clock.getElapsedTime();
    const { positions, sizes, alphas, colors } = buffers;
    const headU = ((t / TRAIL_CYCLE_SEC) % 1 + 1) % 1;
    const boost = pose?.doorsOpen ? 1.25 : 1.0;
    const revealAtten = pose ? 1 - pose.revealFade * 0.65 : 1;

    // 1. S-Curve Particle Stream (direct O(1) LUT sampling)
    for (let i = 0; i < STREAM_COUNT; i += 1) {
      const seed = particleSeeds.streamSeeds[i];
      // Cluster tightly behind two staggered luminous comet pulses along the S-curve
      const inComet = i < STREAM_COUNT * 0.78;
      const pulsePhase = i % 2 === 0 ? 0 : 0.5;
      let u = inComet ? ((headU + pulsePhase) % 1) - seed.trailBack : (seed.offset + t * 0.04) % 1;
      if (u < 0) u += 1;

      const fIdx = u * SPLINE_LUT_STEPS;
      const i0 = Math.min(SPLINE_LUT_STEPS - 1, Math.floor(fIdx));
      const frac = fIdx - i0;
      const o0 = i0 * 9;
      const o1 = o0 + 9;

      const sx = splineLut[o0] + (splineLut[o1] - splineLut[o0]) * frac;
      const sy = splineLut[o0 + 1] + (splineLut[o1 + 1] - splineLut[o0 + 1]) * frac;
      const sz = splineLut[o0 + 2] + (splineLut[o1 + 2] - splineLut[o0 + 2]) * frac;
      const bx = splineLut[o0 + 3] + (splineLut[o1 + 3] - splineLut[o0 + 3]) * frac;
      const by = splineLut[o0 + 4] + (splineLut[o1 + 4] - splineLut[o0 + 4]) * frac;
      const bz = splineLut[o0 + 5] + (splineLut[o1 + 5] - splineLut[o0 + 5]) * frac;
      const nx = splineLut[o0 + 6] + (splineLut[o1 + 6] - splineLut[o0 + 6]) * frac;
      const ny = splineLut[o0 + 7] + (splineLut[o1 + 7] - splineLut[o0 + 7]) * frac;
      const nz = splineLut[o0 + 8] + (splineLut[o1 + 8] - splineLut[o0 + 8]) * frac;

      const spiralAngle = seed.angle + t * 2.2 + u * 10.0;
      const cosA = Math.cos(spiralAngle);
      const sinA = Math.sin(spiralAngle);
      const spread = inComet ? seed.radius * (0.22 + seed.trailBack * 2.8) : seed.radius * 1.15;
      const px = sx + (bx * cosA + nx * sinA) * spread;
      const py = sy + (by * cosA + ny * sinA) * spread;
      const pz = sz + (bz * cosA + nz * sinA) * spread;

      const idx3 = i * 3;
      positions[idx3] = px;
      positions[idx3 + 1] = py;
      positions[idx3 + 2] = pz;

      const env = Math.sin(u * Math.PI);
      const cometTailFade = inComet ? Math.pow(1 - seed.trailBack / 0.34, 1.4) : 0.38;
      const twinkle = 0.7 + 0.3 * Math.sin(t * 5.2 + seed.twinklePhase);

      sizes[i] = (seed.isCore && inComet ? 0.28 : 0.13) * (0.78 + cometTailFade * 0.85);
      alphas[i] = env * cometTailFade * twinkle * 0.98 * boost * revealAtten;

      // Rich warm white-gold near head, deep amber-gold in tail
      if (seed.isCore && inComet && seed.trailBack < 0.08) {
        colors[idx3] = 1.0;
        colors[idx3 + 1] = 0.96;
        colors[idx3 + 2] = 0.78;
      } else {
        colors[idx3] = 0.96;
        colors[idx3 + 1] = 0.78;
        colors[idx3 + 2] = 0.28;
      }
    }

    // 2. Ambient Floating Courtyard & Interior Foyer Golden Dust Motes
    for (let j = 0; j < DUST_COUNT; j += 1) {
      const idx = STREAM_COUNT + j;
      const idx3 = idx * 3;
      const d = particleSeeds.dustSeeds[j];
      const driftY = ((d.y + t * 0.14 * d.speed) % 4.3) + 0.15;
      positions[idx3] = d.x + Math.sin(t * 0.8 + d.phase) * 0.18;
      positions[idx3 + 1] = driftY;
      positions[idx3 + 2] = d.z + Math.cos(t * 0.7 + d.phase) * 0.15;

      const twinkle = 0.45 + 0.55 * Math.sin(t * 2.8 + d.phase);
      sizes[idx] = 0.058;
      alphas[idx] = twinkle * 0.55 * revealAtten;
      colors[idx3] = 1.0;
      colors[idx3 + 1] = 0.86;
      colors[idx3 + 2] = 0.45;
    }

    // 3. Keyhole Unlock Radial Spark Burst
    const burst = pose?.unlockBurst ?? 0;
    const [kx, ky, kz] = KEYHOLE_WORLD_POS;
    for (let k = 0; k < BURST_COUNT; k += 1) {
      const idx = STREAM_COUNT + DUST_COUNT + k;
      const idx3 = idx * 3;
      if (burst > 0 && burst < 1) {
        const b = particleSeeds.burstSeeds[k];
        positions[idx3] = kx + b.vx * burst;
        positions[idx3 + 1] = ky + b.vy * burst - burst * burst * 0.28;
        positions[idx3 + 2] = kz + 0.04 + b.vz * burst;
        sizes[idx] = b.size * (1.2 - burst * 0.5);
        alphas[idx] = Math.sin(burst * Math.PI) * 0.98;
        colors[idx3] = 1.0;
        colors[idx3 + 1] = 0.93;
        colors[idx3 + 2] = 0.62;
      } else {
        positions[idx3] = kx;
        positions[idx3 + 1] = ky;
        positions[idx3 + 2] = kz;
        sizes[idx] = 0;
        alphas[idx] = 0;
      }
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
  });

  return (
    <group name="golden-particle-stream-3d">
      <points ref={pointsRef} geometry={geometry} material={material} renderOrder={6} frustumCulled={false} />
    </group>
  );
}

GoldenParticleStream3D.propTypes = {
  poseRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
  reducedMotion: PropTypes.bool,
};
