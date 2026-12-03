import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  DOOR_HEIGHT,
  DOOR_THICKNESS,
  DOOR_WIDTH,
  HANDLE_LOCAL_RIGHT_POS,
  HINGE_Y_LEVELS,
  KEYHOLE_LOCAL_RIGHT_POS,
  LEFT_HINGE_POS,
  RIGHT_HINGE_POS,
} from "./opening3DMath";

function BrassHinge({ position, side }) {
  const leafOffsetX = side === "left" ? 0.022 : -0.022;
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.028, 0.028, 0.21, 14]} />
        <meshPhongMaterial color="#e6b942" specular="#fff4c4" shininess={110} emissive="#3c2604" emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[0, 0.118, 0]}>
        <sphereGeometry args={[0.028, 10, 10]} />
        <meshPhongMaterial color="#f8db7e" specular="#ffffff" shininess={125} emissive="#4d3206" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, -0.118, 0]}>
        <sphereGeometry args={[0.028, 10, 10]} />
        <meshPhongMaterial color="#f8db7e" specular="#ffffff" shininess={125} emissive="#4d3206" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[leafOffsetX, 0, -0.026]}>
        <boxGeometry args={[0.056, 0.17, 0.016]} />
        <meshPhongMaterial color="#cfa032" specular="#ffeaa0" shininess={90} emissive="#2d1c03" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

BrassHinge.propTypes = {
  position: PropTypes.arrayOf(PropTypes.number).isRequired,
  side: PropTypes.oneOf(["left", "right"]).isRequired,
};

function BrassLeverHandle({ side, dipRef }) {
  const dir = side === "right" ? 1 : -1;
  return (
    <group ref={dipRef}>
      <mesh rotation={[Math.PI * 0.5, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.036, 0.024, 16]} />
        <meshPhongMaterial color="#ebbf46" specular="#fff6c8" shininess={120} emissive="#402905" emissiveIntensity={0.24} />
      </mesh>
      <mesh position={[0, 0, 0.026]} rotation={[Math.PI * 0.5, 0, 0]}>
        <cylinderGeometry args={[0.016, 0.018, 0.036, 12]} />
        <meshPhongMaterial color="#f5d572" specular="#ffffff" shininess={130} emissive="#4d3206" emissiveIntensity={0.26} />
      </mesh>
      <mesh position={[dir * 0.068, 0, 0.044]} rotation={[0, 0, Math.PI * 0.5]}>
        <capsuleGeometry args={[0.013, 0.11, 6, 12]} />
        <meshPhongMaterial color="#f8da7c" specular="#ffffff" shininess={135} emissive="#4f3407" emissiveIntensity={0.28} />
      </mesh>
    </group>
  );
}

BrassLeverHandle.propTypes = {
  side: PropTypes.oneOf(["left", "right"]).isRequired,
  dipRef: PropTypes.shape({ current: PropTypes.object }),
};

/**
 * Two independent 3D mahogany double doors with real thickness, 6 brass hinges,
 * 3D handles, and a prominent 3D keyhole assembly mounted on the right door.
 */
export default function DoubleDoor3D({ doorLeftTex, doorRightTex, poseRef }) {
  const leftPivotRef = useRef(null);
  const rightPivotRef = useRef(null);
  const rightHandleDipRef = useRef(null);
  const lockBarrelRef = useRef(null);
  const burstRingRef = useRef(null);
  const burstHaloRef = useRef(null);

  const sharedMats = useMemo(() => {
    const woodEdge = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#492613"),
    });
    const woodBack = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#3c1f0f"),
    });
    const brassTrim = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#e3b94a"),
      specular: new THREE.Color("#fff3c2"),
      shininess: 100,
      emissive: new THREE.Color("#3b2605"),
      emissiveIntensity: 0.22,
    });
    const keyholeVoid = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#050301"),
    });
    const burstMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff0a8"),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffd970"),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const leftFront = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#5a3119"),
    });
    const rightFront = new THREE.MeshLambertMaterial({
      color: new THREE.Color("#5a3119"),
    });
    return { woodEdge, woodBack, brassTrim, keyholeVoid, burstMat, burstHaloMat, leftFront, rightFront };
  }, []);

  useEffect(() => {
    sharedMats.leftFront.map = doorLeftTex || null;
    sharedMats.leftFront.color.set(doorLeftTex ? "#ffffff" : "#5a3119");
    sharedMats.leftFront.needsUpdate = true;
  }, [doorLeftTex, sharedMats]);

  useEffect(() => {
    sharedMats.rightFront.map = doorRightTex || null;
    sharedMats.rightFront.color.set(doorRightTex ? "#ffffff" : "#5a3119");
    sharedMats.rightFront.needsUpdate = true;
  }, [doorRightTex, sharedMats]);

  const leftMaterials = useMemo(
    () => [
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.leftFront,
      sharedMats.woodBack,
    ],
    [sharedMats]
  );

  const rightMaterials = useMemo(
    () => [
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.woodEdge,
      sharedMats.rightFront,
      sharedMats.woodBack,
    ],
    [sharedMats]
  );

  useEffect(() => {
    return () => {
      Object.values(sharedMats).forEach((m) => m.dispose());
    };
  }, [sharedMats]);

  useFrame(() => {
    const pose = poseRef.current;
    if (!pose) return;

    if (leftPivotRef.current) {
      leftPivotRef.current.rotation.y = pose.doorAngleRad;
    }
    if (rightPivotRef.current) {
      rightPivotRef.current.rotation.y = -pose.doorAngleRad;
    }
    if (rightHandleDipRef.current) {
      rightHandleDipRef.current.rotation.z = -pose.handleDipRad;
    }
    if (lockBarrelRef.current) {
      lockBarrelRef.current.rotation.z = pose.lockBarrelTurnRad;
    }
    if (burstRingRef.current) {
      const b = pose.unlockBurst;
      const active = b > 0 && b < 1;
      const scale = active ? 0.75 + b * 2.1 : 0.001;
      burstRingRef.current.scale.set(scale, scale, 1);
      sharedMats.burstMat.opacity = active ? Math.sin(b * Math.PI) * 0.65 : 0;
    }
    if (burstHaloRef.current) {
      const b = pose.unlockBurst;
      const active = b > 0 && b < 1;
      const haloScale = active ? 0.8 + b * 2.6 : 0.001;
      burstHaloRef.current.scale.set(haloScale, haloScale, 1);
      sharedMats.burstHaloMat.opacity = active ? Math.sin(b * Math.PI) * 0.34 : 0;
    }
  });

  const leftHandlePos = [
    DOOR_WIDTH - DOOR_WIDTH * 0.071,
    HANDLE_LOCAL_RIGHT_POS[1],
    HANDLE_LOCAL_RIGHT_POS[2],
  ];

  return (
    <group name="double-doors-3d">
      {/* LEFT DOOR */}
      <group ref={leftPivotRef} position={LEFT_HINGE_POS} name="door-left-pivot">
        <mesh
          position={[DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.5, 0]}
          material={leftMaterials}
        >
          <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, DOOR_THICKNESS]} />
        </mesh>

        <mesh
          position={[DOOR_WIDTH - 0.008, DOOR_HEIGHT * 0.5, 0.002]}
          material={sharedMats.brassTrim}
        >
          <boxGeometry args={[0.02, DOOR_HEIGHT - 0.06, DOOR_THICKNESS + 0.012]} />
        </mesh>

        <mesh
          position={[DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.52, -DOOR_THICKNESS * 0.5 - 0.006]}
          material={sharedMats.brassTrim}
        >
          <boxGeometry args={[DOOR_WIDTH * 0.72, DOOR_HEIGHT * 0.78, 0.01]} />
        </mesh>
        <mesh
          position={[DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.52, -DOOR_THICKNESS * 0.5 - 0.011]}
          material={sharedMats.woodBack}
        >
          <boxGeometry args={[DOOR_WIDTH * 0.66, DOOR_HEIGHT * 0.73, 0.012]} />
        </mesh>

        {HINGE_Y_LEVELS.map((y) => (
          <BrassHinge key={y} position={[0.018, y, DOOR_THICKNESS * 0.5 + 0.008]} side="left" />
        ))}

        <group position={leftHandlePos}>
          <BrassLeverHandle side="left" />
        </group>
      </group>

      {/* RIGHT DOOR */}
      <group ref={rightPivotRef} position={RIGHT_HINGE_POS} name="door-right-pivot">
        <mesh
          position={[-DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.5, 0]}
          material={rightMaterials}
        >
          <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, DOOR_THICKNESS]} />
        </mesh>

        <mesh
          position={[-DOOR_WIDTH + 0.004, DOOR_HEIGHT * 0.5, 0]}
          material={sharedMats.brassTrim}
        >
          <boxGeometry args={[0.012, DOOR_HEIGHT - 0.06, DOOR_THICKNESS + 0.004]} />
        </mesh>

        <mesh
          position={[-DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.52, -DOOR_THICKNESS * 0.5 - 0.006]}
          material={sharedMats.brassTrim}
        >
          <boxGeometry args={[DOOR_WIDTH * 0.72, DOOR_HEIGHT * 0.78, 0.01]} />
        </mesh>
        <mesh
          position={[-DOOR_WIDTH * 0.5, DOOR_HEIGHT * 0.52, -DOOR_THICKNESS * 0.5 - 0.011]}
          material={sharedMats.woodBack}
        >
          <boxGeometry args={[DOOR_WIDTH * 0.66, DOOR_HEIGHT * 0.73, 0.012]} />
        </mesh>

        {HINGE_Y_LEVELS.map((y) => (
          <BrassHinge key={y} position={[-0.018, y, DOOR_THICKNESS * 0.5 + 0.008]} side="right" />
        ))}

        <group position={HANDLE_LOCAL_RIGHT_POS}>
          <BrassLeverHandle side="right" dipRef={rightHandleDipRef} />
        </group>

        {/* Visible 3D Keyhole Escutcheon & Rotating Lock Cylinder */}
        <group position={KEYHOLE_LOCAL_RIGHT_POS} name="door-keyhole-3d">
          <mesh rotation={[Math.PI * 0.5, 0, 0]}>
            <cylinderGeometry args={[0.064, 0.072, 0.024, 20]} />
            <meshPhongMaterial color="#e6b946" specular="#fff4c4" shininess={115} emissive="#3c2604" emissiveIntensity={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.013]}>
            <torusGeometry args={[0.054, 0.008, 10, 24]} />
            <meshPhongMaterial color="#fae08b" specular="#ffffff" shininess={135} emissive="#4d3206" emissiveIntensity={0.28} />
          </mesh>

          <group ref={lockBarrelRef} position={[0, 0, 0.01]}>
            <mesh rotation={[Math.PI * 0.5, 0, 0]}>
              <cylinderGeometry args={[0.042, 0.042, 0.015, 20]} />
              <meshPhongMaterial color="#be8f28" specular="#ffeaa0" shininess={90} emissive="#2a1903" emissiveIntensity={0.18} />
            </mesh>
            <mesh position={[0, 0.009, 0.009]} rotation={[Math.PI * 0.5, 0, 0]} material={sharedMats.keyholeVoid}>
              <cylinderGeometry args={[0.016, 0.016, 0.009, 14]} />
            </mesh>
            <mesh position={[0, -0.012, 0.009]} material={sharedMats.keyholeVoid}>
              <boxGeometry args={[0.014, 0.04, 0.009]} />
            </mesh>
          </group>

          <mesh ref={burstRingRef} position={[0, 0, 0.032]} material={sharedMats.burstMat} scale={[0.001, 0.001, 1]}>
            <ringGeometry args={[0.088, 0.112, 32]} />
          </mesh>
          <mesh ref={burstHaloRef} position={[0, 0, 0.03]} material={sharedMats.burstHaloMat} scale={[0.001, 0.001, 1]}>
            <circleGeometry args={[0.14, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

DoubleDoor3D.propTypes = {
  doorLeftTex: PropTypes.object,
  doorRightTex: PropTypes.object,
  poseRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
};
