import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ARCH_FRAME_FRONT_Z,
  ARCH_FRAME_HEIGHT,
  ARCH_FRAME_WIDTH,
  DOOR_HEIGHT,
  DOOR_WIDTH,
} from "./opening3DMath";

function createMarbleApronTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  const grad = ctx.createRadialGradient(256, 210, 40, 256, 240, 252);
  grad.addColorStop(0, "rgba(225, 206, 174, 0.92)");
  grad.addColorStop(0.6, "rgba(210, 189, 152, 0.72)");
  grad.addColorStop(0.86, "rgba(195, 172, 132, 0.25)");
  grad.addColorStop(1, "rgba(185, 160, 120, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "rgba(130, 102, 58, 0.24)";
  ctx.lineWidth = 2;
  for (let x = 128; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, 460);
    ctx.stroke();
  }
  for (let y = 96; y < 480; y += 110) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(472, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFoyerFloorTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#755a39");
  grad.addColorStop(0.5, "#9c7e52");
  grad.addColorStop(1, "#b89968");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Classic luxury marble tiles + gold inlay seams
  ctx.strokeStyle = "rgba(228, 190, 104, 0.35)";
  ctx.lineWidth = 3;
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Center golden carpet/runner accent leading up to the house steps
  const runner = ctx.createLinearGradient(180, 0, 332, 0);
  runner.addColorStop(0, "rgba(18, 56, 44, 0)");
  runner.addColorStop(0.18, "rgba(18, 56, 44, 0.88)");
  runner.addColorStop(0.5, "rgba(25, 72, 56, 0.92)");
  runner.addColorStop(0.82, "rgba(18, 56, 44, 0.88)");
  runner.addColorStop(1, "rgba(18, 56, 44, 0)");
  ctx.fillStyle = runner;
  ctx.fillRect(180, 0, 152, 512);

  ctx.strokeStyle = "rgba(212, 175, 55, 0.72)";
  ctx.lineWidth = 3;
  ctx.strokeRect(202, 0, 108, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFoyerSkyTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#1d2a24");
  grad.addColorStop(0.4, "#4b3822");
  grad.addColorStop(0.75, "#c5843c");
  grad.addColorStop(1, "#f5cc7d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function DoorwayEnvironment3D({
  textures,
  poseRef,
  reducedMotion = false,
}) {
  const flowerLRef = useRef(null);
  const flowerRRef = useRef(null);
  const lanternLRef = useRef(null);
  const lanternRRef = useRef(null);
  const interiorLightRef = useRef(null);
  const houseMeshRef = useRef(null);
  const lightConeRef = useRef(null);

  const archStencilGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const hw = 1.125;
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, 2.46);
    shape.quadraticCurveTo(hw * 0.92, 3.14, 0, 3.16);
    shape.quadraticCurveTo(-hw * 0.92, 3.14, -hw, 2.46);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 28);
  }, []);

  const apronTex = useMemo(() => createMarbleApronTexture(), []);
  const foyerFloorTex = useMemo(() => createFoyerFloorTexture(), []);
  const foyerSkyTex = useMemo(() => createFoyerSkyTexture(), []);

  const materials = useMemo(() => {
    const stencilReadProps = {
      stencilWrite: true,
      stencilWriteMask: 0x00,
      stencilFunc: THREE.EqualStencilFunc,
      stencilRef: 1,
      stencilFuncMask: 0xff,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.KeepStencilOp,
    };

    const stencilMaskMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
      stencilWrite: true,
      stencilWriteMask: 0xff,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilRef: 1,
      stencilFuncMask: 0xff,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.ReplaceStencilOp,
    });

    const backdropMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#12382C"),
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });

    const frameMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#e8dbc2"),
      transparent: true,
      alphaTest: 0.12,
    });

    const flowerMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#ffffff"),
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });

    const lanternMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#ffffff"),
      transparent: true,
      alphaTest: 0.08,
      emissive: new THREE.Color("#ffc452"),
      emissiveIntensity: 0.48,
      side: THREE.DoubleSide,
    });

    const marbleStone = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#e4d5b8"),
    });

    const marbleApron = new THREE.MeshLambertMaterial({
      map: apronTex,
      transparent: true,
      depthWrite: false,
    });

    const foyerBackdrop = new THREE.MeshBasicMaterial({
      map: foyerSkyTex,
      color: new THREE.Color("#ffffff"),
      fog: false,
      toneMapped: false,
      ...stencilReadProps,
    });

    const foyerFloor = new THREE.MeshLambertMaterial({
      map: foyerFloorTex,
      color: new THREE.Color("#d9c298"),
      ...stencilReadProps,
    });

    const foyerWall = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#12382c"),
      ...stencilReadProps,
    });

    const foyerPillar = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#e4d4b4"),
      ...stencilReadProps,
    });

    const goldPillarTrim = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#e0b542"),
      specular: new THREE.Color("#fff3c2"),
      shininess: 95,
      emissive: new THREE.Color("#3b2605"),
      emissiveIntensity: 0.22,
    });

    const foyerGoldTrim = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#e0b542"),
      specular: new THREE.Color("#fff3c2"),
      shininess: 95,
      emissive: new THREE.Color("#3b2605"),
      emissiveIntensity: 0.22,
      ...stencilReadProps,
    });

    const glowRayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffe599"),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      ...stencilReadProps,
    });

    const houseMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff6e0"),
      transparent: true,
      alphaTest: 0.04,
      fog: false,
      toneMapped: false,
      ...stencilReadProps,
    });

    return {
      stencilMaskMat,
      backdropMat,
      frameMat,
      flowerMat,
      lanternMat,
      marbleStone,
      marbleApron,
      foyerBackdrop,
      foyerFloor,
      foyerWall,
      foyerPillar,
      goldPillarTrim,
      foyerGoldTrim,
      glowRayMat,
      houseMat,
    };
  }, [apronTex, foyerFloorTex, foyerSkyTex]);

  useEffect(() => {
    const bgTex = textures?.background || null;
    materials.backdropMat.map = bgTex;
    materials.backdropMat.color.set(bgTex ? "#ffffff" : "#12382C");
    materials.backdropMat.needsUpdate = true;

    const frameTex = textures?.doorFrame || null;
    materials.frameMat.map = frameTex;
    materials.frameMat.color.set(frameTex ? "#ffffff" : "#e8dbc2");
    materials.frameMat.needsUpdate = true;

    const flTex = textures?.flowers || null;
    materials.flowerMat.map = flTex;
    materials.flowerMat.needsUpdate = true;

    const lanTex = textures?.lantern || null;
    materials.lanternMat.map = lanTex;
    materials.lanternMat.needsUpdate = true;

    const hTex = textures?.house || null;
    materials.houseMat.map = hTex;
    materials.houseMat.needsUpdate = true;
  }, [textures, materials]);

  useEffect(() => {
    return () => {
      archStencilGeo.dispose();
      apronTex?.dispose();
      foyerFloorTex?.dispose();
      foyerSkyTex?.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [archStencilGeo, apronTex, foyerFloorTex, foyerSkyTex, materials]);

  useFrame(({ clock, camera }) => {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const glow = poseRef.current?.interiorGlow ?? 0.08;

    const insideDoorway = camera.position.z <= -0.12;
    const nextFunc = insideDoorway ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc;
    if (materials.houseMat.stencilFunc !== nextFunc) {
      [
        materials.foyerBackdrop,
        materials.foyerFloor,
        materials.foyerWall,
        materials.foyerPillar,
        materials.foyerGoldTrim,
        materials.glowRayMat,
        materials.houseMat,
      ].forEach((m) => {
        m.stencilFunc = nextFunc;
      });
    }

    if (flowerLRef.current) {
      flowerLRef.current.rotation.z = Math.sin(t * 0.95) * 0.032;
    }
    if (flowerRRef.current) {
      flowerRRef.current.rotation.z = Math.sin(t * 0.88 + 1.5) * -0.032;
    }

    if (lanternLRef.current) {
      lanternLRef.current.rotation.z = Math.sin(t * 1.15) * 0.035;
    }
    if (lanternRRef.current) {
      lanternRRef.current.rotation.z = Math.sin(t * 1.15 + 2.1) * 0.035;
    }
    materials.lanternMat.emissiveIntensity = 0.44 + Math.sin(t * 6.8) * 0.08 + Math.sin(t * 12.6) * 0.04;

    if (interiorLightRef.current) {
      interiorLightRef.current.intensity = 0.5 + glow * 2.2;
    }
    if (houseMeshRef.current) {
      const s = 1.0 + glow * 0.04;
      houseMeshRef.current.scale.set(s, s, 1);
    }
    if (lightConeRef.current) {
      materials.glowRayMat.opacity = Math.max(0, (glow - 0.15) * 0.26);
    }
  });

  const frameWidth = ARCH_FRAME_WIDTH;
  const frameHeight = ARCH_FRAME_HEIGHT;
  const houseAspect = 1400 / 961;
  const houseH = 4.25;
  const houseW = houseH * houseAspect;
  const flowerAspect = 1000 / 652;
  const flowerW = 1.85;
  const flowerH = flowerW / flowerAspect;
  const lanternAspect = 285 / 900;
  const lanternH = 2.18;
  const lanternW = lanternH * lanternAspect;

  return (
    <group name="doorway-environment-3d">
      <hemisphereLight args={["#fff6e0", "#4d3614", 0.95]} />
      <directionalLight position={[4.0, 6.8, 6.2]} intensity={1.45} color="#ffe3b3" />
      <directionalLight position={[-3.8, 3.6, 4.8]} intensity={0.62} color="#ffd990" />

      {/* Wide Sunset Tropical Garden Backdrop (fills 100% widescreen 1440px & mobile) */}
      <mesh position={[0, 3.0, -8.5]} renderOrder={0} material={materials.backdropMat} name="sunset-backdrop">
        <planeGeometry args={[28, 22]} />
      </mesh>

      {/* Soft-blended Marble Threshold Courtyard Apron */}
      <mesh
        position={[0, 0.002, 1.85]}
        rotation={[-Math.PI * 0.5, 0, 0]}
        renderOrder={0}
        material={materials.marbleApron}
      >
        <planeGeometry args={[6.4, 4.8]} />
      </mesh>
      <mesh position={[0, 0.008, -0.02]} material={materials.goldPillarTrim}>
        <boxGeometry args={[2.32, 0.016, 0.34]} />
      </mesh>

      {/* Stencil Arch Mask */}
      <mesh
        geometry={archStencilGeo}
        material={materials.stencilMaskMat}
        position={[0, 0, -0.18]}
        renderOrder={1}
        name="arch-stencil-mask"
      />

      {/* Interior Foyer Sanctuary Hall */}
      <group position={[0, 0, 0]} name="interior-sanctuary">
        <mesh position={[0, 3.0, -6.5]} renderOrder={2} material={materials.foyerBackdrop}>
          <planeGeometry args={[14, 10]} />
        </mesh>
        <mesh
          position={[0, 0.005, -3.2]}
          rotation={[-Math.PI * 0.5, 0, 0]}
          renderOrder={2}
          material={materials.foyerFloor}
        >
          <planeGeometry args={[6.8, 6.2]} />
        </mesh>
        <mesh
          position={[-2.9, 2.5, -3.2]}
          rotation={[0, Math.PI * 0.5, 0]}
          renderOrder={2}
          material={materials.foyerWall}
        >
          <planeGeometry args={[6.4, 5.2]} />
        </mesh>
        <mesh
          position={[2.9, 2.5, -3.2]}
          rotation={[0, -Math.PI * 0.5, 0]}
          renderOrder={2}
          material={materials.foyerWall}
        >
          <planeGeometry args={[6.4, 5.2]} />
        </mesh>

        {[-1.75, 1.75].map((px) => (
          <group key={px} position={[px, 0, -2.5]}>
            <mesh position={[0, 2.1, 0]} renderOrder={2} material={materials.foyerPillar}>
              <boxGeometry args={[0.34, 4.2, 0.34]} />
            </mesh>
            <mesh position={[0, 0.14, 0]} renderOrder={2} material={materials.foyerGoldTrim}>
              <boxGeometry args={[0.42, 0.28, 0.42]} />
            </mesh>
            <mesh position={[0, 4.02, 0]} renderOrder={2} material={materials.foyerGoldTrim}>
              <boxGeometry args={[0.42, 0.2, 0.42]} />
            </mesh>
          </group>
        ))}

        <mesh ref={houseMeshRef} position={[0, 2.08, -5.6]} renderOrder={2} material={materials.houseMat}>
          <planeGeometry args={[houseW, houseH]} />
        </mesh>

        <pointLight
          ref={interiorLightRef}
          position={[0, 2.2, -2.2]}
          color="#ffd77a"
          intensity={0.45}
          distance={10}
          decay={1.8}
        />

        <mesh ref={lightConeRef} position={[0, 1.55, -0.7]} renderOrder={2} material={materials.glowRayMat}>
          <planeGeometry args={[2.2, 3.0]} />
        </mesh>
      </group>

      {/* Recessed 3D Marble Door Jamb Depth (inset cleanly behind front frame at z=-0.10 to prevent Z-fighting) */}
      <mesh position={[-DOOR_WIDTH - 0.045, DOOR_HEIGHT * 0.48, -0.1]} renderOrder={3} material={materials.marbleStone}>
        <boxGeometry args={[0.09, DOOR_HEIGHT, 0.26]} />
      </mesh>
      <mesh position={[DOOR_WIDTH + 0.045, DOOR_HEIGHT * 0.48, -0.1]} renderOrder={3} material={materials.marbleStone}>
        <boxGeometry args={[0.09, DOOR_HEIGHT, 0.26]} />
      </mesh>

      {/* Architectural Khmer Marble Archway Front Relief */}
      <mesh
        position={[0, frameHeight * 0.5, ARCH_FRAME_FRONT_Z]}
        renderOrder={4}
        material={materials.frameMat}
        name="khmer-marble-arch"
      >
        <planeGeometry args={[frameWidth, frameHeight]} />
      </mesh>

      {/* Swaying Champa Flowers */}
      <group ref={flowerLRef} position={[-1.48, 3.88, 0.28]}>
        <mesh scale={[-1, 1, 1]} renderOrder={5} material={materials.flowerMat}>
          <planeGeometry args={[flowerW, flowerH]} />
        </mesh>
      </group>
      <group ref={flowerRRef} position={[1.48, 3.88, 0.28]}>
        <mesh renderOrder={5} material={materials.flowerMat}>
          <planeGeometry args={[flowerW, flowerH]} />
        </mesh>
      </group>

      {/* Hanging Golden Architectural Lanterns */}
      <group ref={lanternLRef} position={[-1.92, 3.38, 0.24]}>
        <mesh position={[0, -lanternH * 0.5, 0]} renderOrder={5} material={materials.lanternMat}>
          <planeGeometry args={[lanternW, lanternH]} />
        </mesh>
      </group>

      <group ref={lanternRRef} position={[1.92, 3.38, 0.24]}>
        <mesh position={[0, -lanternH * 0.5, 0]} renderOrder={5} material={materials.lanternMat}>
          <planeGeometry args={[lanternW, lanternH]} />
        </mesh>
      </group>
    </group>
  );
}

DoorwayEnvironment3D.propTypes = {
  textures: PropTypes.object.isRequired,
  poseRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
  reducedMotion: PropTypes.bool,
};
