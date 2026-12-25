// The Opsmaru mark: the original folded chevron, with three lights set into it. Each light is a machine, and the ribbon joins them.
// The rim takes the Upmaru ring colors, cyan above and orchid below. The mark is flat, and only the fold is shaded.
// Geometry sits in a 229 unit box, like the other marks. Run `npm run logo` after changing it.
import { RING } from "../design/orb.mjs";

const c = 114.5;
const BODY = "#0c1226";
const RIBBON = 50;
const LIGHT = 15;
/** The machines sit at the two ends of the ribbon and at the fold, listed clockwise. Each light is tinted by the ribbon around it. */
const LEFT = [c - 45, 134], FOLD = [c, 87], RIGHT = [c + 45, 134];
const machines = [[LEFT, "#cfe4ff"], [FOLD, "#d6fdff"], [RIGHT, "#ffd9ff"]];

const stops = (list) => list.map(([o, color]) => `<stop offset="${o}" stop-color="${color}"/>`).join("");
const along = (id, list, [x1, y1], [x2, y2]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const arm = (from, to, paint) =>
  `<path d="M${from.join(" ")}L${to.join(" ")}" stroke="url(#${paint})" stroke-width="${RIBBON}" stroke-linecap="round"/>`;
const dot = ([x, y], r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`;

/**
 * A whole SVG of the mark.
 * @param {string} id Prefix for gradient ids, unique on the page.
 * @param {{ size?: number, label?: string, relay?: boolean }} [options] An empty label hides the mark from screen readers.
 *   With relay, each light sits in an empty socket, and the page's styles pass one glow from machine to machine.
 */
export function opsmaruSvg(id, { size, label = "Opsmaru", relay = false } = {}) {
  const defs =
    along(`${id}a`, RING.a, [0, 0], [229, 0]) + along(`${id}b`, RING.b, [0, 0], [229, 0]) +
    along(`${id}l`, [[0, "#4e84ff"], [0.55, "#24bcff"], [1, "#00f0ff"]], LEFT, FOLD) +
    // Darkest at the fold, where the left arm passes over the right one.
    along(`${id}r`, [[0, "#3b2a86"], [0.3, "#6b4fc4"], [0.62, "#b56be8"], [1, "#ef6fff"]], FOLD, RIGHT) +
    (relay ? `<filter id="${id}g" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="9"/></filter>` : "");
  const lights = machines.map(([at, tint]) => relay
    ? dot(at, LIGHT, BODY) + `<g class="light">${dot(at, LIGHT + 8, "#fff", ` filter="url(#${id}g)"`)}${dot(at, LIGHT, "#fff")}</g>`
    : dot(at, LIGHT, tint)).join("");
  const body =
    dot([c, c], 114, BODY) + arm(FOLD, RIGHT, `${id}r`) + arm(LEFT, FOLD, `${id}l`) + lights +
    `<path d="M8.5 ${c}a106 106 0 0 1 212 0" stroke="url(#${id}a)" stroke-width="17"/>` +
    `<path d="M8.5 ${c}a106 106 0 0 0 212 0" stroke="url(#${id}b)" stroke-width="17" stroke-linecap="round"/>`;
  const dims = size ? ` width="${size}" height="${size}"` : "";
  const name = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 229 229" fill="none"${dims} ${name}><defs>${defs}</defs>${body}</svg>`;
}
