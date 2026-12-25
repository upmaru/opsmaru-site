// The Opsmaru mark: the original folded chevron, with three lights set into it. Each light is a machine, and the ribbon joins them.
// The rim takes the Upmaru ring colors, cyan above and orchid below. Everything is flat apart from the fold.
// Geometry sits in a 229 unit box, like the other marks. Run `npm run logo` after changing it.
import { RING } from "../design/orb.mjs";

const c = 114.5;
/** The machines sit at the fold and at the two ends of the ribbon. */
const FOLD = [c, 89], LEFT = [c - 47, 136], RIGHT = [c + 47, 136];
const RIBBON = 48;
/** How far the shadow of the left arm reaches along the right one. */
const SHADOW = 9;

const stops = (list) => list.map(([o, color]) => `<stop offset="${o}" stop-color="${color}"/>`).join("");
const along = (id, list, [x1, y1], [x2, y2]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const arm = (from, to) => `M${from.join(" ")}L${to.join(" ")}`;

/**
 * A whole SVG of the mark.
 * @param {string} id Prefix for gradient ids, unique on the page.
 * @param {{ size?: number, label?: string, small?: boolean }} [options] The small mark has larger lights and no glow, for icons, the header and the footer.
 */
export function opsmaruSvg(id, { size, label = "Opsmaru", small = false } = {}) {
  const machines = [LEFT, FOLD, RIGHT];
  const lights = (r, extra = "") => `<g fill="#fff"${extra}>${machines.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
  const stroke = `stroke-width="${RIBBON}" stroke-linecap="round"`;
  const defs =
    along(`${id}a`, RING.a, [0, 0], [229, 0]) + along(`${id}b`, RING.b, [0, 0], [229, 0]) +
    along(`${id}l`, [[0, "#4e84ff"], [0.55, "#24bcff"], [1, "#00e4ff"]], LEFT, FOLD) +
    along(`${id}r`, [[0, "#7a5fd0"], [0.45, "#a76ae0"], [1, "#ef6fff"]], FOLD, RIGHT) +
    // The shadow falls only on the right arm.
    `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="229" height="229"><path d="${arm(FOLD, RIGHT)}" stroke="#fff" ${stroke}/></mask>` +
    (small ? "" : `<filter id="${id}g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>`);
  const shift = SHADOW * Math.SQRT1_2;
  const body =
    `<circle cx="${c}" cy="${c}" r="114" fill="#0c1226"/>` +
    `<path d="${arm(FOLD, RIGHT)}" stroke="url(#${id}r)" ${stroke}/>` +
    `<g mask="url(#${id}m)"><path d="${arm(LEFT, FOLD)}" transform="translate(${shift.toFixed(2)} ${shift.toFixed(2)})" stroke="#1b1550" stroke-opacity=".6" ${stroke}/></g>` +
    `<path d="${arm(LEFT, FOLD)}" stroke="url(#${id}l)" ${stroke}/>` +
    (small ? lights(14) : lights(14, ` opacity=".6" filter="url(#${id}g)"`) + lights(11.5)) +
    `<path d="M8.5 ${c}a106 106 0 0 1 212 0" stroke="url(#${id}a)" stroke-width="17"/>` +
    `<path d="M8.5 ${c}a106 106 0 0 0 212 0" stroke="url(#${id}b)" stroke-width="17" stroke-linecap="round"/>`;
  const dims = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 229 229" fill="none"${dims} role="img" aria-label="${label}"><defs>${defs}</defs>${body}</svg>`;
}
