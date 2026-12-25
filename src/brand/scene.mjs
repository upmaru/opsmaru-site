// The drawing parts behind the Upmaru scenes, copied from src/brand/scene.mjs in upmaru/upmaru-web.
// Keep them the same in both places. The scenes for this site are in fleet.mjs.
// Isometric scenes for the site. Ground x runs down-right, y runs down-left and z is up.
// Colors come from the scene tokens, so one drawing works in both themes.
import { RING } from "../design/orb.mjs";

const C = 0.866;
const S = 0.46;
export const n = (v) => +v.toFixed(1);
export const P = (x, y, z = 0) => [n((x - y) * C), n((x + y) * S - z)];
/** The ground point drawn at a given place on screen. */
export const ground = (a, b) => [(a / C + b / S) / 2, (b / S - a / C) / 2];
export const path = (points) => points.map((p) => p.join(" ")).join("L");
export const v = (name) => `var(--scene-${name})`;
const INK = "var(--ink)";
export const PLAIN = [v("top"), v("left"), v("right"), v("edge")];
export const CORE = [v("core-top"), v("core-left"), v("core-right"), v("core-edge")];

export const face = (points, fill, edge, width = 0.8) =>
  `<path d="M${path(points)}Z" fill="${fill}" stroke="${edge}" stroke-width="${width}" stroke-linejoin="round"/>`;

export const line = (points, color, width, extra = "") =>
  `<path d="M${path(points.map((p) => P(...p)))}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;

export function box(x, y, hx, hy, h, z = 0, [top, left, right, edge] = PLAIN) {
  const a = x - hx, b = x + hx, c = y - hy, d = y + hy;
  return (
    face([P(a, d, z), P(b, d, z), P(b, d, z + h), P(a, d, z + h)], left, edge) +
    face([P(b, c, z), P(b, d, z), P(b, d, z + h), P(b, c, z + h)], right, edge) +
    face([P(a, c, z + h), P(b, c, z + h), P(b, d, z + h), P(a, d, z + h)], top, edge)
  );
}

function rounded(x, y, h, r) {
  const points = [];
  for (const [i, j, start] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let k = 0; k <= 4; k++) {
      const a = ((start + k * 22.5) * Math.PI) / 180;
      points.push([x + i * (h - r) + r * Math.cos(a), y + j * (h - r) + r * Math.sin(a)]);
    }
  }
  return points;
}

/** A rounded platform. Each side face is shaded by the direction it points. */
export function tile(x, y, h, z = 0, height = 10) {
  const outline = rounded(x, y, h, 16);
  let sides = "";
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const nx = q[1] - p[1];
    const ny = p[0] - q[0];
    if (nx + ny <= 0) return;
    const k = Math.round(Math.max(0, Math.min(1, nx / Math.hypot(nx, ny))) * 100);
    const fill = `color-mix(in srgb, ${v("right")} ${k}%, ${v("left")})`;
    sides += face([P(...p, z), P(...q, z), P(...q, z + height), P(...p, z + height)], fill, fill, 0.7);
  });
  return (
    sides +
    face(outline.map((p) => P(...p, z + height)), v("top"), v("edge"), 0.9) +
    `<path d="M${path(rounded(x, y, h - 9, 10).map((p) => P(...p, z + height)))}Z" fill="none" stroke="${v("edge")}" stroke-opacity=".35"/>`
  );
}

export function rack(x, y, h, w = 27, z = 10) {
  let s = box(x, y, w, w, h, z, CORE);
  let seams = "";
  let lights = "";
  for (let k = z + 11; k < z + h - 4; k += 13) {
    seams += `M${path([P(x - w + 5, y + w, k), P(x + w - 5, y + w, k)])}M${path([P(x + w, y + w - 5, k), P(x + w, y - w + 5, k)])}`;
    lights += `M${path([P(x - w + 9, y + w, k + 5), P(x - w + 17, y + w, k + 5)])}`;
  }
  return (
    s +
    `<path d="${seams}" stroke="${v("core-edge")}" stroke-opacity=".45"/>` +
    `<path d="${lights}" stroke="${v("led")}" stroke-width="2.6" stroke-linecap="round"/>`
  );
}

function mark(name, x, y, z, size, fill) {
  const [a, b] = P(x, y, z);
  return `<use href="#mark-${name}" width="${size}" height="${size}" transform="matrix(${C} ${S} 0 1 ${n(a - (size * C) / 2)} ${n(b - size / 2 - (size * S) / 2)})" fill="${fill}"/>`;
}

/** A glass container with the mark of the agent that works inside it. */
export function container(x, y, h, height, name, z = 10) {
  const a = x - h, b = x + h, c = y - h, d = y + h;
  const top = z + height;
  const edge = `color-mix(in srgb, ${v("glass")} 80%, ${v("edge")})`;
  const pane = (points, opacity) =>
    `<path d="M${path(points)}Z" fill="${v("glass")}" fill-opacity="${opacity}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  return (
    pane([P(a, c, z), P(b, c, z), P(b, d, z), P(a, d, z)], 0.17) +
    (name && mark(name, x, y, z + height * 0.46, h * 1.15, INK)) +
    pane([P(a, d, z), P(b, d, z), P(b, d, top), P(a, d, top)], 0.11) +
    pane([P(b, c, z), P(b, d, z), P(b, d, top), P(b, c, top)], 0.22) +
    pane([P(a, c, top), P(b, c, top), P(b, d, top), P(a, d, top)], 0.09)
  );
}

/** What each desktop looks like: a floating window on macOS, tiled windows on Omarchy. Values are shares of the screen. */
const DESKTOPS = {
  macos: [[0, 1, 0.93, 1, "#33415f"], [0.14, 0.8, 0.24, 0.82, "#3b4a6c"], [0.14, 0.8, 0.74, 0.82, "#c9d3e8"], [0.3, 0.7, 0.05, 0.14, "#52648c"]],
  omarchy: [[0, 1, 0.94, 1, "#33415f"], [0.04, 0.48, 0.06, 0.88, "#3b4a6c", "#24bcff"], [0.53, 0.96, 0.5, 0.88, "#3b4a6c"], [0.53, 0.96, 0.06, 0.44, "#3b4a6c"]],
};

/** `show` is an agent's name or one of DESKTOPS. */
export function laptop(x, y, w, show, z = 10) {
  const d = w * 0.7, h = w * 1.3;
  const back = y - d * 0.62;
  const screen = [P(x - w + 5, back + 3, z + 10), P(x + w - 5, back + 3, z + 10), P(x + w - 5, back + 3, z + h), P(x - w + 5, back + 3, z + h)];
  const at = (u, t) => P(x - w + 5 + u * (2 * w - 10), back + 3, z + 10 + t * (h - 10));
  const keys = [0, 1, 2]
    .map((i) => `M${path([P(x - w + 9, y + w * 0.02 + i * w * 0.24, z + 5), P(x + w - 9, y + w * 0.02 + i * w * 0.24, z + 5)])}`)
    .join("");
  return (
    box(x, y + w * 0.35, w, d, 5, z) +
    box(x, back, w, 3, h, z + 5) +
    face(screen, "var(--code)", "var(--code)") +
    (DESKTOPS[show]
      ? DESKTOPS[show].map(([a, b, c, e, fill, edge = fill]) => face([at(a, c), at(b, c), at(b, e), at(a, e)], fill, edge, 1.2)).join("")
      : mark(show, x, back + 3, z + h * 0.54, w * 0.86, "#fff")) +
    `<path d="${keys}" stroke="${v("edge")}" stroke-width="${n(w * 0.1)}" stroke-opacity=".5" stroke-dasharray="${n(w * 0.12)} ${n(w * 0.1)}"/>`
  );
}

export function makeKit(id) {
  const shadow = (x, y, h) =>
    `<path class="scene-shadow" d="M${path(rounded(x + 14, y + 14, h, 16).map((p) => P(...p)))}Z" filter="url(#${id}blur)"/>`;

  const drum = (x, y, r, count, z = 10) => {
    const rx = r * C * 1.414, ry = r * S * 1.414, h = 16;
    let s = "";
    for (let i = 0; i < count; i++) {
      const [a, b] = P(x, y, z + i * 21);
      s +=
        `<path d="M${n(a - rx)} ${n(b - h)}v${h}a${n(rx)} ${n(ry)} 0 0 0 ${n(2 * rx)} 0v-${h}" fill="url(#${id}drum)" stroke="${v("edge")}"/>` +
        `<ellipse cx="${a}" cy="${n(b - h)}" rx="${n(rx)}" ry="${n(ry)}" fill="${v("top")}" stroke="${v("edge")}"/>` +
        `<path d="M${n(a - rx * 0.62)} ${n(b - h * 0.2 + ry * 0.72)}l10 2.4" stroke="${v("wire")}" stroke-width="2.6" stroke-linecap="round"/>`;
      if (i === count - 1) s += `<ellipse cx="${a}" cy="${n(b - h)}" rx="${n(rx * 0.45)}" ry="${n(ry * 0.45)}" fill="none" stroke="${v("wire")}" stroke-width="2"/>`;
    }
    return s;
  };

  /** The ring from the logo, lying flat. It marks what the organization owns. */
  const ring = (outer, inner, h) => {
    const ellipse = (r) => ({ rx: n(r * C * Math.SQRT2), ry: n(r * S * Math.SQRT2) });
    const o = ellipse(outer), i = ellipse(inner), m = ellipse((outer - inner) / 2);
    const across = (name, stops, r) =>
      `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" x1="${-r}" x2="${r}">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join("")}</linearGradient>`;
    return {
      defs:
        across("top", RING.a, o.rx) +
        across("low", RING.b, o.rx) +
        across("lowSide", [[0, "#3d459a"], [0.5, "#7a3fb4"], [1, "#b545c6"]], o.rx) +
        across("topSide", [[0, "#2c55bd"], [1, "#0aa3bf"]], i.rx),
      back:
        `<ellipse class="scene-shadow deep" cy="${h + 16}" rx="${n(o.rx * 1.02)}" ry="${n(o.ry * 1.03)}" filter="url(#${id}soft)"/>` +
        `<ellipse rx="${i.rx}" ry="${i.ry}" fill="${v("floor")}"/>` +
        `<path d="M${-i.rx} ${-h}A${i.rx} ${i.ry} 0 0 1 ${i.rx} ${-h}V0A${i.rx} ${i.ry} 0 0 0 ${-i.rx} 0Z" fill="url(#${id}topSide)"/>` +
        `<path d="M${-o.rx} ${-h}A${o.rx} ${o.ry} 0 0 1 ${o.rx} ${-h}H${i.rx}A${i.rx} ${i.ry} 0 0 0 ${-i.rx} ${-h}Z" fill="url(#${id}top)"/>`,
      front:
        `<path d="M${-o.rx} ${-h}A${o.rx} ${o.ry} 0 0 0 ${o.rx} ${-h}V0A${o.rx} ${o.ry} 0 0 1 ${-o.rx} 0Z" fill="url(#${id}lowSide)"/>` +
        `<g fill="url(#${id}low)" stroke="url(#${id}low)" stroke-width=".9"><path d="M${-o.rx} ${-h}A${o.rx} ${o.ry} 0 0 0 ${o.rx} ${-h}H${i.rx}A${i.rx} ${i.ry} 0 0 1 ${-i.rx} ${-h}Z"/>` +
        `<path d="M${-o.rx} ${-h}a${m.rx} ${n(m.ry * 1.5)} 0 0 1 ${n(2 * m.rx)} 0ZM${i.rx} ${-h}a${m.rx} ${n(m.ry * 1.5)} 0 0 1 ${n(2 * m.rx)} 0Z"/></g>`,
    };
  };

  const defs =
    `<filter id="${id}blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>` +
    `<filter id="${id}soft" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>` +
    `<linearGradient id="${id}drum"><stop stop-color="${v("left")}"/><stop offset=".45" stop-color="${v("top")}"/><stop offset="1" stop-color="${v("right")}"/></linearGradient>`;

  return { shadow, drum, ring, defs };
}

/** The grid on the floor of a ring with this inner radius. */
export function floorGrid(inner) {
  let grid = "";
  for (let g = -300; g <= 300; g += 60) {
    const e = Math.sqrt(inner * inner - g * g) - 4;
    grid += `M${path([P(g, -e), P(g, e)])}M${path([P(-e, g), P(e, g)])}`;
  }
  return `<path d="${grid}" stroke="${v("grid")}"/>`;
}

/** Work in progress: the one bright thing on a machine. */
export const FIX = ["#a5f0ff", "#24bcff", "#1584d8", "#e0fbff"];
