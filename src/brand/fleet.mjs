// The Opsmaru scenes. Each one is built from the shared parts in scene.mjs.
import { CORE, FIX, P, box, container, floorGrid, laptop, line, makeKit, path, rack, tile, v } from "./scene.mjs";

const work = (x, y, z, size = 10) => box(x, y, size, size, size * 1.7, z, FIX);

const road = (points) =>
  line(points, v("road"), 9) + line(points, "var(--page)", 4.5) + line(points, v("wire"), 2, ' stroke-dasharray="3 11" class="flow"');

/** A machine that is still being created. */
function starting(x, y, w, h, z) {
  const base = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([i, j]) => [x + i, y + j]);
  const ring = (k) => [...base, base[0]].map((p) => [...p, k]);
  const dash = ' stroke-dasharray="4 4"';
  return (
    `<path d="M${path(base.map((p) => P(...p, z)))}Z" fill="${v("wire")}" fill-opacity=".12"/>` +
    line(ring(z), v("wire"), 1.6, dash) + line(ring(z + h), v("wire"), 1.6, dash) +
    base.map((p) => line([[...p, z], [...p, z + h]], v("wire"), 1.6, dash)).join("")
  );
}

/** Opsmaru itself: the same box as in the fleet scene on upmaru.com. */
const hub = (kit, x, y) =>
  kit.shadow(x, y, 76) + tile(x, y, 76) + box(x, y, 48, 48, 32, 10, CORE) +
  line([[x - 32, y + 48, 26], [x + 32, y + 48, 26]], v("led"), 3) + work(x, y, 42, 14);

/** A laptop with a container that runs work on it. */
const desk = (kit, x, y, os) =>
  kit.shadow(x, y, 84) + tile(x, y, 84) + laptop(x - 30, y - 10, 42, os) +
  container(x + 52, y + 48, 20, 40, "") + work(x + 52, y + 48, 10);

/** Virtual machines in one cloud account: [x, y, height, runs work]. No height means it is still starting. */
const cloud = (kit, x, y, machines) =>
  kit.shadow(x, y, 84) + tile(x, y, 84) +
  machines.map(([a, b, h, busy]) =>
    h ? rack(x + a, y + b, h) + (busy ? work(x + a, y + b, h + 10) : "") : starting(x + a, y + b, 27, 58, 10)).join("");

/** Your machines on the left, your cloud on the right, one ring around all of them. */
export function fleetRing(id) {
  const kit = makeKit(id);
  const outer = 420, inner = 366, at = 256;
  const ring = kit.ring(outer, inner, 24);
  return {
    defs: kit.defs + ring.defs,
    body:
      ring.back + floorGrid(inner) +
      road([[-at + 70, 0], [-62, 0]]) + road([[0, -at + 70], [0, -62]]) + road([[62, 0], [at - 70, 0]]) + road([[0, 62], [0, at - 70]]) +
      desk(kit, -at, 0, "macos") +
      cloud(kit, 0, -at, [[-36, -36, 112, 1], [36, -36, 73, 0], [-36, 36, 73, 1], [36, 36, 47, 0]]) +
      hub(kit, 0, 0) +
      desk(kit, 0, at, "omarchy") +
      cloud(kit, at, 0, [[-36, -36, 73, 0], [36, -36, 99, 1], [-36, 36, 47, 1], [36, 36, 0, 0]]) +
      ring.front,
  };
}

/** Opsmaru adds one more machine to a cloud account. */
export function launch(id) {
  const kit = makeKit(id);
  const x = 290;
  return {
    defs: kit.defs,
    body:
      road([[62, 0], [x - 70, 0]]) + hub(kit, 0, 0) +
      cloud(kit, x, 0, [[-36, -36, 86, 1], [36, -36, 60, 1], [-36, 36, 60, 0], [36, 36, 0, 0]]),
  };
}
