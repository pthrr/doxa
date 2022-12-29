/**
 * Draws render/doxa.png, the front view of the whole keyboard: case outline, the three boards and the keys.
 *
 * Usage: node scripts/render.mts
 *
 * Reads the outlines and points that `task build` wrote to board/. All sizes are in mm.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import makerjs from "makerjs";
import { parse } from "yaml";

type ErgogenPoint = { x: number; y: number; r: number };

const IMAGE_FILE = "render/doxa.png";
const PIXELS_PER_MM = 12;
const MARGIN = 8;

const CASE = `fill="#dee0e5" stroke="#34363c" stroke-width="0.7"`;
const BOARD = `fill="#1c6848" stroke="#0e3a28" stroke-width="0.2"`;
const PICO = `fill="#288c5c" stroke="#0e3a28" stroke-width="0.2"`;
const METAL = `fill="#bec2c8" stroke="#0e3a28" stroke-width="0.15"`;
const KEY = `fill="#e8e6e0" stroke="#787670" stroke-width="0.2"`;
const KEY_TOP = `fill="#f8f7f3" stroke="#787670" stroke-width="0.1"`;
const COPPER = `fill="#deb254"`;
const HOLE = `fill="#fafafa"`;
const BLACK = `fill="#1e1e22"`;

function readOutline(name: string): makerjs.IModel {
    return parse(readFileSync(`board/outlines/${name}.yaml`, "utf8"));
}

// Ergogen's y axis points up and SVG's points down, so every y is negated; makerjs does the same for its paths

function outline(name: string, style: string): string {
    return `<path d="${makerjs.exporter.toSVGPathData(readOutline(name), { origin: [0, 0] })}" ${style}/>`;
}

function rectangle(centerX: number, centerY: number, width: number, height: number, style: string, radius = 0): string {
    const [x, y] = [centerX - width / 2, -centerY - height / 2];
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" ${style}/>`;
}

function disc(centerX: number, centerY: number, radius: number, style: string): string {
    return `<circle cx="${centerX}" cy="${-centerY}" r="${radius}" ${style}/>`;
}

function platedHole(centerX: number, centerY: number, padRadius: number): string {
    return disc(centerX, centerY, padRadius, COPPER) + disc(centerX, centerY, 0.5, HOLE);
}

function keycap({ x, y, r }: ErgogenPoint): string {
    const shapes = rectangle(0, 0, 18.1, 18.1, KEY, 1.2) + rectangle(0, 0.9, 12.6, 12.6, KEY_TOP, 1.8);
    return `<g transform="translate(${x} ${-y}) rotate(${-r})">${shapes}</g>`;
}

const points: Record<string, ErgogenPoint> = parse(readFileSync("board/points/points.yaml", "utf8"));
const pointsNamed = (pattern: RegExp): ErgogenPoint[] =>
    Object.keys(points)
        .filter((name) => pattern.test(name))
        .map((name) => points[name]);

const { mid } = points;
const keys = pointsNamed(/^(mirror_)?(matrix|thumbfan)_/);

const shapes = [
    outline("board", CASE),
    ...["pcb_l", "pcb_m", "pcb_r"].map((name) => outline(name, BOARD)),
    outline("mounting", HOLE),
    ...pointsNamed(/connm?_/).map(({ x, y }) => platedHole(x, y, 0.85)),

    // Pico: 21 x 51, USB end flush with the top edge
    rectangle(mid.x, mid.y - 25.5, 21, 51, PICO),
    rectangle(mid.x, mid.y - 1.6, 8, 5.8, METAL),
    rectangle(mid.x, mid.y - 27, 7, 7, BLACK),
    ...Array.from({ length: 20 }, (_, row) =>
        [-1, 1].map((side) => platedHole(mid.x + side * 8.89, mid.y - 1.37 - 2.54 * row, 0.8)),
    ).flat(),

    // reset button
    rectangle(mid.x, mid.y - 66, 5.5, 5.5, METAL),
    disc(mid.x, mid.y - 66, 1.4, BLACK),

    ...keys.map(keycap),
];

const extents = makerjs.measure.modelExtents(readOutline("board"));

if (!extents) {
    throw new Error("The outline board is empty");
}

const width = extents.width + 2 * MARGIN;
const height = extents.height + 2 * MARGIN;
const viewBox = [extents.low[0] - MARGIN, -extents.high[1] - MARGIN, width, height].join(" ");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${shapes.join("")}</svg>`;
const image = new Resvg(svg, { background: "white", fitTo: { mode: "zoom", value: PIXELS_PER_MM } }).render();

writeFileSync(IMAGE_FILE, image.asPng());
console.log(`${IMAGE_FILE}: ${image.width}x${image.height}, ${keys.length} keys`);
