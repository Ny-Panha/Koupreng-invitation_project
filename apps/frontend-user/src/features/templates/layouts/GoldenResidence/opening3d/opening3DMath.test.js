import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeIdleCamera,
  DOOR_MAX_OPEN_RAD,
  evaluateOpeningPose,
  hasWebGLSupport,
  KEYHOLE_WORLD_POS,
  S_CURVE_3D_KNOTS,
} from "./opening3DMath";

describe("Golden Residence 3D Opening Math & Choreography", () => {
  it("computes responsive idle camera distances that frame the archway on mobile portrait and desktop", () => {
    const mobile = computeIdleCamera(390 / 844, 44);
    const desktop = computeIdleCamera(1440 / 900, 44);
    expect(mobile.pos[2]).toBeGreaterThan(desktop.pos[2]);
    expect(desktop.pos[2]).toBeGreaterThan(5.5);
  });

  it("keeps doors strictly shut until key approaches, inserts, turns 90deg, and withdraws", () => {
    const idle = evaluateOpeningPose({ started: false, progress: 0, aspect: 1.6 });
    expect(idle.stage).toBe("idle");
    expect(idle.doorsOpen).toBe(false);
    expect(idle.doorAngleRad).toBe(0);
    expect(idle.key.visible).toBe(true);

    // Insert phase (p = 0.31): key tip is seated deep inside keyhole Z, doors still shut
    const insert = evaluateOpeningPose({ started: true, progress: 0.31, aspect: 1.6 });
    expect(insert.stage).toBe("insert");
    expect(insert.doorsOpen).toBe(false);
    expect(insert.doorAngleRad).toBe(0);
    expect(insert.key.pos[0]).toBeCloseTo(KEYHOLE_WORLD_POS[0], 2);
    expect(insert.key.pos[1]).toBeCloseTo(KEYHOLE_WORLD_POS[1], 2);
    expect(insert.key.pos[2]).toBeLessThan(KEYHOLE_WORLD_POS[2]);

    // Turn & Click phases (p = 0.44..0.49): key & barrel rotate -90 deg, doors still shut
    const click = evaluateOpeningPose({ started: true, progress: 0.46, aspect: 1.6 });
    expect(click.stage).toBe("click");
    expect(click.doorsOpen).toBe(false);
    expect(click.lockBarrelTurnRad).toBeCloseTo(-Math.PI / 2, 1);
    expect(click.unlockBurst).toBeGreaterThan(0);

    // Withdraw phase (p = 0.55): key pulls out to +Z before doors open
    const withdraw = evaluateOpeningPose({ started: true, progress: 0.55, aspect: 1.6 });
    expect(withdraw.stage).toBe("withdraw");
    expect(withdraw.doorsOpen).toBe(false);
    expect(withdraw.doorAngleRad).toBe(0);
    expect(withdraw.key.pos[2]).toBeGreaterThan(KEYHOLE_WORLD_POS[2]);
  });

  it("opens both 3D doors only after withdraw completes and moves 3D camera through doorway", () => {
    const doors = evaluateOpeningPose({ started: true, progress: 0.72, aspect: 1.6 });
    expect(doors.stage).toBe("doors");
    expect(doors.doorsOpen).toBe(true);
    expect(doors.doorAngleRad).toBeGreaterThan(0.3);
    expect(doors.key.visible).toBe(false);

    const push = evaluateOpeningPose({ started: true, progress: 0.94, aspect: 1.6 });
    expect(push.stage).toBe("push");
    expect(push.doorAngleRad).toBeCloseTo(DOOR_MAX_OPEN_RAD, 3);
    // Camera physically passes through doorway threshold (z = 0) into negative Z interior
    expect(push.camera.pos[2]).toBeLessThan(-1.5);
  });

  it("defines a continuous 3D S-curve path weaving across X, Y, and Z", () => {
    expect(S_CURVE_3D_KNOTS.length).toBeGreaterThanOrEqual(8);
    const zs = S_CURVE_3D_KNOTS.map(([, , z]) => z);
    expect(Math.min(...zs)).toBeLessThan(0);
    expect(Math.max(...zs)).toBeGreaterThan(0.5);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    hasWebGLSupport();
  });

  it("caches WebGL probe results and immediately releases the probe context", () => {
    const loseContext = vi.fn();
    const getCtxMock = vi.fn(() => ({ getExtension: vi.fn(() => ({ loseContext })) }));
    const fakeProbe = {
      window: {},
      document: { createElement: vi.fn(() => ({ getContext: getCtxMock })) },
      navigator: { userAgent: "Mozilla/5.0 Chrome/134" },
    };

    expect(hasWebGLSupport({ ...fakeProbe, fresh: true })).toBe(true);
    expect(hasWebGLSupport(fakeProbe)).toBe(true);
    expect(hasWebGLSupport(fakeProbe)).toBe(true);

    // Must only allocate & probe WebGL once and release the temporary context right away
    expect(getCtxMock).toHaveBeenCalledTimes(1);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});
