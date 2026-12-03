import { useEffect, useState } from "react";
import * as THREE from "three";

const TEXTURE_KEYS = [
  "background",
  "house",
  "doorFrame",
  "doorLeft",
  "doorRight",
  "flowers",
  "lantern",
];

/**
 * Parallel safe Three.js texture loader for all Golden Residence 3D opening assets.
 * Marks `ready = true` once every asset has either loaded or settled gracefully,
 * and properly disposes GPU textures on unmount or URL change.
 */
export function useGoldenTextures(assets = {}) {
  const [state, setState] = useState({ ready: false, textures: {} });

  const keySig = TEXTURE_KEYS.map((k) => `${k}:${assets?.[k] || ""}`).join("|");

  useEffect(() => {
    if (typeof window === "undefined") {
      setState({ ready: true, textures: {} });
      return undefined;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const loadedMap = {};
    let remaining = 0;

    const entries = TEXTURE_KEYS.map((key) => [key, assets?.[key] || ""]).filter(([, url]) => Boolean(url));
    remaining = entries.length;

    if (remaining === 0) {
      setState({ ready: true, textures: {} });
      return undefined;
    }

    const markSettled = () => {
      remaining -= 1;
      if (!cancelled && remaining <= 0) {
        setState({ ready: true, textures: { ...loadedMap } });
      }
    };

    entries.forEach(([key, url]) => {
      loader.load(
        url,
        (tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          loadedMap[key] = tex;
          markSettled();
        },
        undefined,
        () => {
          loadedMap[key] = null;
          markSettled();
        }
      );
    });

    return () => {
      cancelled = true;
      Object.values(loadedMap).forEach((tex) => tex?.dispose?.());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keySig]);

  return state;
}
