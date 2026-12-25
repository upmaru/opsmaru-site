// The Opsmaru mark: three machines joined in the shape of the original Opsmaru chevron.
// The rim takes the Upmaru ring colors, cyan above and orchid below. Each orb is a machine, as in the ExOS mark.
// Geometry sits in a 229 unit box, like the other marks. Run `npm run logo` after changing it.
import { RING } from "../design/orb.mjs";

const c = 114.5;
/** The machines: one in front, two behind. */
const LEAD = [c, 82], LEFT = [c - 47, 137], RIGHT = [c + 47, 137];
const ORB = 27, LINK = 27;

const stops = (list) => list.map(([o, color]) => `<stop offset="${o}" stop-color="${color}"/>`).join("");
const across = (id, list, from = 0, to = 229) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${from}" x2="${to}" y1="0" y2="0">${stops(list)}</linearGradient>`;

/**
 * A whole SVG of the mark.
 * @param {string} id Prefix for gradient ids, unique on the page.
 * @param {{ size?: number, label?: string, glow?: boolean }} [options] Turn the glow off below 32px, where it only blurs the shapes.
 */
export function opsmaruSvg(id, { size, label = "Opsmaru", glow = true } = {}) {
  const defs =
    across(`${id}a`, RING.a) + across(`${id}b`, RING.b) +
    across(`${id}l`, [[0, "#2f62f0"], [1, "#24bcff"]], LEFT[0], c) +
    across(`${id}r`, [[0, "#8468d0"], [1, "#ef6fff"]], c, RIGHT[0]) +
    `<radialGradient id="${id}w" gradientUnits="userSpaceOnUse" cx="98" cy="66" r="150">${stops([[0, "#2b3c82"], [0.5, "#111a3c"], [1, "#0b1128"]])}</radialGradient>` +
    `<radialGradient id="${id}o" cx=".4" cy=".36" r=".66">${stops([[0, "#ffffff"], [0.24, "#c4f8ff"], [0.6, "#4cc6ff"], [1, "#3a6ff0"]])}</radialGradient>` +
    (glow ? `<filter id="${id}g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>` : "");
  const link = ([x, y], fill) => `<path d="M${LEAD.join(" ")}L${x} ${y}" stroke="url(#${id}${fill})" stroke-width="${LINK}"/>`;
  const orb = ([x, y]) => `<circle cx="${x}" cy="${y}" r="${ORB}" fill="url(#${id}o)"/>`;
  const machines = [LEAD, LEFT, RIGHT];
  const body =
    `<circle cx="${c}" cy="${c}" r="114" fill="url(#${id}w)"/>` +
    (glow ? `<g filter="url(#${id}g)" opacity=".5" fill="#24bcff">${machines.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${ORB + 6}"/>`).join("")}</g>` : "") +
    link(RIGHT, "r") + link(LEFT, "l") + machines.map(orb).join("") +
    `<path d="M8.5 ${c}a106 106 0 0 1 212 0" stroke="url(#${id}a)" stroke-width="17"/>` +
    `<path d="M8.5 ${c}a106 106 0 0 0 212 0" stroke="url(#${id}b)" stroke-width="17" stroke-linecap="round"/>`;
  const dims = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 229 229" fill="none"${dims} role="img" aria-label="${label}"><defs>${defs}</defs>${body}</svg>`;
}
