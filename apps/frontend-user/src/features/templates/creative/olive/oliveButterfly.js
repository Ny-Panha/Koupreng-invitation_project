import {
  Group, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace,
  TextureLoader, WebGLRenderer, DoubleSide,
} from "three";
import { OLIVE_MEDIA } from "./oliveRoyaleModel";

export async function mountOliveButterfly(canvas, quality, active) {
  const texture = await new TextureLoader().loadAsync(`${OLIVE_MEDIA}/butterfly.webp`);
  if (!active()) { texture.dispose(); return null; }
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: quality === "high", powerPreference: "low-power" });
  } catch {
    texture.dispose();
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.5 : 1));
  renderer.setSize(160, 120, false);
  texture.colorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, .75, -.75, .1, 20);
  camera.position.z = 3;
  const wings = new Group();
  const material = new MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .05, side: DoubleSide });
  const halves = [-1, 1].map(side => {
    const geometry = new PlaneGeometry(.91, 1.2);
    geometry.translate(side * .455, 0, 0);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + Number(side === 1)) / 2);
    const half = new Mesh(geometry, material);
    wings.add(half);
    return half;
  });
  scene.add(wings);
  const lost = () => { delete canvas.dataset.rendered; };
  canvas.addEventListener("webglcontextlost", lost);
  const frame = progress => {
    if (renderer.getContext().isContextLost()) return;
    const stroke = Math.sin(progress * 38) * .67 + .12;
    halves[0].rotation.y = stroke;
    halves[1].rotation.y = -stroke;
    wings.rotation.x = .28 + Math.sin(progress * 9) * .16;
    renderer.render(scene, camera);
    canvas.dataset.rendered = "";
  };
  return {
    frame,
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      delete canvas.dataset.rendered;
      halves.forEach(half => half.geometry.dispose());
      material.dispose();
      texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
