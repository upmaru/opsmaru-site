// The Upmaru orb. One drawing feeds the logo files, the site and the app icons.
// Geometry sits in a 229 unit box. The orb's eyes and dots lie on a ball inside the glass, so they curve and turn with it.
// A pose describes the right eye in degrees on that ball, and the left eye mirrors it. lon and lat place it, w and h are
// half its size and lean tips its top outward. pill goes from an oval at 0 to the folded chevron's pill at 1.
// yaw turns the whole face to the right and pitch turns it up.
export const POSES = {
  rest: { lon: 11.2, lat: 2.6, w: 12.5, h: 18, lean: -45, pill: 1 },
  awake: { lon: 22, lat: 0, w: 12.5, h: 18, lean: 17 },
  look: { lon: 22, lat: 0, w: 12.5, h: 18, lean: 17, yaw: 18, pitch: 8 },
  think: { lon: 21, lat: 0, w: 11.5, h: 11.5, lean: 0, yaw: 0, pitch: 14 },
  ask: { lon: 23, lat: 2, w: 15, h: 22.5, lean: 15 },
};
// The flat mark has no ball. Each eye is [x, y, rotation, length, width], larger and further apart than the orb's,
// so they stay two shapes at 16px.
export const MARK = [[-41, 0, -14, 72, 46], [41, 0, 14, 72, 46]];
export const RING = {
  a: [[0, "#4e84ff"], [0.54, "#24bcff"], [1, "#00f0ff"]],
  b: [[0, "#5d66c0"], [0.2, "#8468d0"], [0.41, "#a76ae0"], [0.67, "#ce6cf0"], [1, "#ef6fff"]],
  l: [[0, "#8ff8ff"], [0.5, "#35beff"], [1, "#4e84ff"]],
  r: [[0, "#ffc2ff"], [0.5, "#dc7bf7"], [1, "#a06de0"]],
};
const C = 'cx="114.5" cy="114.5"';
const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("");
const across = (id, list) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="229" y1="0" y2="0">${stops(list)}</linearGradient>`;
const down = (id, list) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${stops(list)}</linearGradient>`;
const blur = (id, d) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const halves = (id, r, w, cap = "butt") =>
  `<path d="M${114.5 - r} 114.5a${r} ${r} 0 0 1 ${2 * r} 0" stroke="url(#${id}a)" stroke-width="${w}" fill="none"/>` +
  `<path d="M${114.5 - r} 114.5a${r} ${r} 0 0 0 ${2 * r} 0" stroke="url(#${id}b)" stroke-width="${w}" fill="none" stroke-linecap="${cap}"/>`;

// The inner ball. near is how close the camera is: 0 looks flat on, and more makes the middle bulge.
const BALL = { radius: 93, near: 0.2 };
const PILL = { radius: 9.6, reach: 15.7 };
const rad = Math.PI / 180;
const turn = ([x, y, z], yaw, pitch) => {
  const side = x * Math.cos(yaw) + z * Math.sin(yaw);
  const front = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [side, y * Math.cos(pitch) + front * Math.sin(pitch), front * Math.cos(pitch) - y * Math.sin(pitch)];
};
const project = ([x, y, z], digits) => {
  const k = (BALL.radius * Math.sqrt(1 - BALL.near ** 2)) / (1 - BALL.near * z);
  return `${+(114.5 + x * k).toFixed(digits)} ${+(114.5 - y * k).toFixed(digits)}`;
};
// The point u to the right and v up along the surface from a place on the ball.
const along = (lon, lat, u, v) => {
  const angle = Math.hypot(u, v);
  const s = angle ? Math.sin(angle) / angle : 1;
  const c = Math.cos(angle);
  const out = c * Math.cos(lat) - s * v * Math.sin(lat);
  return [out * Math.sin(lon) + s * u * Math.cos(lon), c * Math.sin(lat) + s * v * Math.cos(lat), out * Math.cos(lon) - s * u * Math.sin(lon)];
};
const eyePath = (side, { lon, lat, w, h, lean, pill = 0, yaw = 0, pitch = 0 }) => {
  const tip = side * lean * rad;
  const points = [];
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) / 24) * Math.PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const u = c * (w + (PILL.radius - w) * pill) * rad;
    const v = (s * h * (1 - pill) + (s * PILL.radius + Math.sign(s) * PILL.reach) * pill) * rad;
    const point = along(side * lon * rad, lat * rad, u * Math.cos(tip) + v * Math.sin(tip), v * Math.cos(tip) - u * Math.sin(tip));
    points.push(project(turn(point, yaw * rad, pitch * rad), 2));
  }
  return `M${points.join("L")}Z`;
};

// A grid of dots on the same ball. Half steps keep a line of dots from running down the middle of the face.
const DOTS = [];
for (let i = -14.5; i < 15; i++)
  for (let j = -14.5; j < 15; j++) if (Math.hypot(i, j) < 17.5) DOTS.push(along(0, 0, i * 0.12, j * 0.12));
// Dots shrink and fade toward the edge, and stay quiet in the middle behind the eyes. Each band is one path of
// round caps, which keeps the SVG small: [depth up to, dot size, strength].
const BANDS = [[0.32, 0.9, 0.25], [0.5, 1.3, 0.55], [0.68, 1.7, 0.9], [0.86, 2.1, 1], [0.95, 2.4, 0.75], [1.01, 2.5, 0.5]];
const dotPaths = ({ yaw = 0, pitch = 0 }) => {
  const paths = BANDS.map(() => "");
  for (const dot of DOTS) {
    const point = turn(dot, yaw * rad, pitch * rad);
    if (point[2] >= BALL.near) paths[BANDS.findIndex(([depth]) => point[2] <= depth)] += `M${project(point, 1)}h.01`;
  }
  return paths;
};

/**
 * The path data for a face, for moving a live orb. Set left and right on every .orb-left and .orb-right,
 * and dots on the .orb-dots paths in order.
 * @param {{ lon: number, lat: number, w: number, h: number, lean: number, pill?: number, yaw?: number, pitch?: number }} face
 */
export const facePaths = (face) => ({ left: eyePath(-1, face), right: eyePath(1, face), dots: dotPaths(face) });

/**
 * @typedef {object} OrbOptions
 * @property {"rest" | "awake" | "look" | "think" | "ask"} [pose] Awake unless set. The flat mark has one pose.
 * @property {boolean} [flat] The small mark, without glass.
 * @property {number} [halo] Glow strength around the ball, 0 to 1.
 * @property {boolean} [live] Adds class names for moving the eyes and dots.
 */

/**
 * Everything inside the 229 box: defs first, then the drawing.
 * @param {string} id
 * @param {OrbOptions} [options]
 */
export function orbParts(id, { pose = "awake", flat = false, halo = 0.5, live = false } = {}) {
  const name = (value) => (live ? ` class="${value}"` : "");
  const defs =
    across(`${id}a`, RING.a) + across(`${id}b`, RING.b) + down(`${id}l`, RING.l) + down(`${id}r`, RING.r) +
    (flat ? "" :
      blur(`${id}f6`, 6) + blur(`${id}f18`, 18) +
      // The eye glow covers the whole ball, so it is not cut off when the eyes close.
      `<filter id="${id}f12" filterUnits="userSpaceOnUse" x="0" y="0" width="229" height="229"><feGaussianBlur stdDeviation="12"/></filter>` +
      `<radialGradient id="${id}w" gradientUnits="userSpaceOnUse" cx="98" cy="74" r="150"><stop offset="0" stop-color="#2c3f78"/><stop offset=".42" stop-color="#121a38"/><stop offset="1" stop-color="#050812"/></radialGradient>` +
      `<linearGradient id="${id}h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".36"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient>` +
      `<linearGradient id="${id}d" gradientUnits="userSpaceOnUse" x1="80" x2="150" y1="22" y2="207"><stop offset="0" stop-color="#8fd8ff" stop-opacity=".5"/><stop offset=".5" stop-color="#a9b4ff"/><stop offset="1" stop-color="#f0a8ff"/></linearGradient>` +
      `<clipPath id="${id}c"><circle ${C} r="113"/></clipPath>`);
  if (flat) {
    const eyes = MARK.map(([x, y, rot, len, width], i) =>
      `<ellipse rx="${width / 2}" ry="${len / 2}" fill="url(#${id}${i ? "r" : "l"})" transform="translate(${114.5 + x} ${114.5 + y}) rotate(${rot})"/>`);
    return { defs, body: `<circle ${C} r="114" fill="#0c1226"/>${halves(id, 106, 17, "round")}${eyes.join("")}` };
  }
  const { left, right, dots } = facePaths(POSES[pose]);
  const eyes = `<path${name("orb-right")} d="${right}" fill="url(#${id}r)"/><path${name("orb-left")} d="${left}" fill="url(#${id}l)"/>`;
  const body =
    (halo ? `<g class="orb-halo" opacity="${halo}" filter="url(#${id}f18)">${halves(id, 106, 18)}</g>` : "") +
    `<g clip-path="url(#${id}c)"><circle ${C} r="114" fill="url(#${id}w)"/>` +
    `<g class="orb-light"><g filter="url(#${id}f18)" opacity=".95">${halves(id, 112, 46)}</g><g filter="url(#${id}f6)">${halves(id, 114, 12)}</g></g>` +
    `<g${name("orb-dots")} fill="none" stroke="url(#${id}d)" stroke-linecap="round" opacity=".36">` +
    dots.map((d, i) => `<path d="${d}" stroke-width="${BANDS[i][1]}" opacity="${BANDS[i][2]}"/>`).join("") + "</g>" +
    // A faint dome reflection makes the ball read as glass.
    `<path d="M22 100C22 50 63 12 114.5 12S207 50 207 100C190 76 154 66 114.5 66S39 76 22 100Z" fill="url(#${id}h)"/></g>` +
    `<g opacity=".7" filter="url(#${id}f12)">${eyes}</g>${eyes}`;
  return { defs, body };
}

/**
 * A complete SVG. Pass label="" when the name is written beside it.
 * @param {string} id
 * @param {OrbOptions & { size?: number, label?: string, className?: string }} [options]
 */
export function orbSvg(id, { size, label = "", className = "", ...options } = {}) {
  const { defs, body } = orbParts(id, options);
  const box = options.flat ? "0 0 229 229" : "-34 -34 297 297";
  const dims = size ? ` width="${size}" height="${size}"` : "";
  const name = label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"';
  const cls = className ? ` class="${className}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${dims}${cls}${name}><defs>${defs}</defs>${body}</svg>`;
}
