import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Procedural 3D Royal Khmer Golden Key:
 * - Insertion tip at local (0, 0, 0), shaft extending along +Z
 * - Skeleton bit teeth projecting along -Y (vertical slot orientation)
 * - Lathe-turned ornate shaft & collar
 * - Beaded medallion bow with miniature 3D Khmer house emblem inside
 * - Sculpted ivory silk ribbon bow & flowing tails
 */
export default function GoldenKey3D({ poseRef }) {
  const groupRef = useRef(null);

  const geometries = useMemo(() => {
    // 1. Lathe-turned ornate shaft + rounded tip + stepped collar
    const lathePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.022, 0.015),
      new THREE.Vector2(0.028, 0.032),
      new THREE.Vector2(0.018, 0.048),
      new THREE.Vector2(0.024, 0.068),
      new THREE.Vector2(0.024, 0.25),
      new THREE.Vector2(0.034, 0.268),
      new THREE.Vector2(0.024, 0.286),
      new THREE.Vector2(0.024, 0.405),
      new THREE.Vector2(0.042, 0.422),
      new THREE.Vector2(0.031, 0.438),
      new THREE.Vector2(0.049, 0.458),
      new THREE.Vector2(0.034, 0.478),
      new THREE.Vector2(0.0, 0.486),
    ];
    const shaftGeo = new THREE.LatheGeometry(lathePoints, 28);
    shaftGeo.rotateX(Math.PI * 0.5);

    // 2. Stepped skeleton key bit (YZ plane projecting downward -Y)
    const bitShape = new THREE.Shape();
    bitShape.moveTo(0.04, 0.0);
    bitShape.lineTo(0.168, 0.0);
    bitShape.lineTo(0.168, -0.098);
    bitShape.lineTo(0.132, -0.098);
    bitShape.lineTo(0.132, -0.056);
    bitShape.lineTo(0.105, -0.056);
    bitShape.lineTo(0.105, -0.094);
    bitShape.lineTo(0.072, -0.094);
    bitShape.lineTo(0.072, -0.045);
    bitShape.lineTo(0.04, -0.045);
    bitShape.closePath();

    const bitGeo = new THREE.ExtrudeGeometry(bitShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    bitGeo.rotateY(-Math.PI * 0.5);
    bitGeo.translate(0.01, 0, 0);

    // 3. Medallion bow outer ring & inner filigree bezel (YZ plane)
    const outerBowRing = new THREE.TorusGeometry(0.158, 0.023, 18, 48);
    outerBowRing.rotateY(Math.PI * 0.5);

    const innerBowBezel = new THREE.TorusGeometry(0.128, 0.009, 12, 42);
    innerBowBezel.rotateY(Math.PI * 0.5);

    const inlayDisc = new THREE.CylinderGeometry(0.145, 0.145, 0.018, 36);
    inlayDisc.rotateZ(Math.PI * 0.5);

    // 4. Miniature 3D Khmer House inside bow
    const houseBody = new THREE.BoxGeometry(0.03, 0.088, 0.132);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.086, 0);
    roofShape.lineTo(0, 0.066);
    roofShape.lineTo(0.086, 0);
    roofShape.closePath();
    const houseRoof = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    houseRoof.rotateY(Math.PI * 0.5);
    houseRoof.translate(-0.017, 0.044, 0);

    const hangerRing = new THREE.TorusGeometry(0.042, 0.01, 12, 28);
    hangerRing.rotateY(Math.PI * 0.5);

    // 5. Ivory silk ribbon loops & tails
    const ribbonLoop = new THREE.TorusGeometry(0.056, 0.018, 12, 28);
    ribbonLoop.scale(1.35, 0.72, 0.42);

    const ribbonKnot = new THREE.CylinderGeometry(0.021, 0.023, 0.036, 16);
    ribbonKnot.rotateZ(Math.PI * 0.5);

    const tailCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.01, 0.175, 0.625),
      new THREE.Vector3(0.018, 0.12, 0.555),
      new THREE.Vector3(0.012, 0.04, 0.515),
    ]);
    const tailL = new THREE.TubeGeometry(tailCurveL, 12, 0.013, 8, false);
    tailL.scale(0.5, 1, 1.35);

    const tailCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, 0.175, 0.625),
      new THREE.Vector3(-0.018, 0.12, 0.695),
      new THREE.Vector3(-0.012, 0.04, 0.735),
    ]);
    const tailR = new THREE.TubeGeometry(tailCurveR, 12, 0.013, 8, false);
    tailR.scale(0.5, 1, 1.35);

    return {
      shaftGeo,
      bitGeo,
      outerBowRing,
      innerBowBezel,
      inlayDisc,
      houseBody,
      houseRoof,
      hangerRing,
      ribbonLoop,
      ribbonKnot,
      tailL,
      tailR,
    };
  }, []);

  const materials = useMemo(() => {
    const goldPolished = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#ecc24a"),
      specular: new THREE.Color("#fff7cc"),
      shininess: 120,
      emissive: new THREE.Color("#4a3006"),
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 1,
    });

    const goldBright = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#fce188"),
      specular: new THREE.Color("#ffffff"),
      shininess: 140,
      emissive: new THREE.Color("#5e3d08"),
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 1,
    });

    const mahoganyInlay = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#482714"),
      transparent: true,
      opacity: 1,
    });

    const silkRibbon = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#f0e2c0"),
      specular: new THREE.Color("#fff8e0"),
      shininess: 38,
      emissive: new THREE.Color("#2b1f0b"),
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 1,
    });

    return { goldPolished, goldBright, mahoganyInlay, silkRibbon };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(() => {
    const keyState = poseRef.current?.key;
    const grp = groupRef.current;
    if (!grp || !keyState) return;
    grp.visible = keyState.visible;
    grp.position.set(keyState.pos[0], keyState.pos[1], keyState.pos[2]);
    grp.rotation.set(keyState.rot[0], keyState.rot[1], keyState.rot[2]);
    grp.scale.setScalar(keyState.scale);
    const op = keyState.opacity;
    materials.goldPolished.opacity = op;
    materials.goldBright.opacity = op;
    materials.mahoganyInlay.opacity = op;
    materials.silkRibbon.opacity = op;
  });

  return (
    <group ref={groupRef} name="golden-key-3d">
      <mesh geometry={geometries.shaftGeo} material={materials.goldPolished} />

      {[0.14, 0.34].map((zPos) => (
        <mesh key={zPos} position={[0, 0, zPos]} material={materials.goldBright}>
          <torusGeometry args={[0.028, 0.006, 10, 20]} />
        </mesh>
      ))}

      <mesh geometry={geometries.bitGeo} material={materials.goldBright} />

      <group position={[0, 0, 0.625]}>
        <mesh geometry={geometries.outerBowRing} material={materials.goldPolished} />
        <mesh geometry={geometries.innerBowBezel} material={materials.goldBright} />
        <mesh geometry={geometries.inlayDisc} material={materials.mahoganyInlay} />

        <mesh geometry={geometries.houseBody} position={[0, -0.015, 0]} material={materials.goldBright} />
        <mesh geometry={geometries.houseRoof} position={[0, -0.015, 0]} material={materials.goldPolished} />
        <mesh position={[0, 0.105, 0]} material={materials.goldBright}>
          <coneGeometry args={[0.011, 0.032, 10]} />
        </mesh>

        <mesh geometry={geometries.hangerRing} position={[0, 0.195, 0]} material={materials.goldBright} />

        <group position={[0, 0.168, 0]}>
          <mesh
            geometry={geometries.ribbonLoop}
            position={[0, 0.014, -0.066]}
            rotation={[0.25, Math.PI * 0.5, 0.24]}
            material={materials.silkRibbon}
          />
          <mesh
            geometry={geometries.ribbonLoop}
            position={[0, 0.014, 0.066]}
            rotation={[-0.25, Math.PI * 0.5, -0.24]}
            material={materials.silkRibbon}
          />
          <mesh geometry={geometries.ribbonKnot} material={materials.silkRibbon} />
        </group>
      </group>

      <mesh geometry={geometries.tailL} material={materials.silkRibbon} />
      <mesh geometry={geometries.tailR} material={materials.silkRibbon} />
    </group>
  );
}

GoldenKey3D.propTypes = {
  poseRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
};
