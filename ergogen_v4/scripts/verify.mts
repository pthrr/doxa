/**
 * Geometry checks for the doxa ergogen outputs.
 *
 * Usage: node scripts/verify.mts [folder]
 *
 * Reads the outlines (outlines/*.yaml), the points (points/points.yaml) and the footprints (pcbs/*.kicad_pcb) that
 * `task build` wrote to the folder, `board` by default. Checks containment and clearance of the Pico, wire holes,
 * reset button and screw holes, plus the board shapes and the gaps between them.
 *
 * Note: point-in-polygon on the exported segments is only reliable for closed regions; overlap between outlines is
 * therefore tested via segment crossings.
 */
import { readFileSync } from "node:fs";
import makerjs from "makerjs";
import { parse } from "yaml";

type Point = [x: number, y: number];
type Segment = [start: Point, end: Point];
type Footprint = { center: Point; padSize: number };
type ErgogenPoint = { x: number; y: number; r: number };

const ARC_STEPS = 24;
const SIDES = [-1, 1];

const folder = process.argv[2] ?? "board";

function readModel(name: string): makerjs.IModel {
    return parse(readFileSync(`${folder}/outlines/${name}.yaml`, "utf8"));
}

function arcSegments([centerX, centerY]: Point, radius: number, startAngle: number, endAngle: number): Segment[] {
    const start = (startAngle * Math.PI) / 180;
    const sweep = (((endAngle < startAngle ? endAngle + 360 : endAngle) - startAngle) * Math.PI) / 180;
    const corners = Array.from({ length: ARC_STEPS + 1 }, (_, step): Point => {
        const angle = start + (sweep * step) / ARC_STEPS;
        return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
    });

    return corners.slice(1).map((corner, index) => [corners[index], corner]);
}

/** Every line of an outline, with arcs and circles split into short lines. */
function outlineSegments(name: string): Segment[] {
    const segments: Segment[] = [];

    makerjs.model.walk(readModel(name), {
        onPath: ({ pathContext: path, offset }) => {
            const origin: Point = [path.origin[0] + offset[0], path.origin[1] + offset[1]];

            if (path.type === makerjs.pathType.Line) {
                const { end } = path as makerjs.IPathLine;
                segments.push([origin, [end[0] + offset[0], end[1] + offset[1]]]);
            } else if (path.type === makerjs.pathType.Arc) {
                const { radius, startAngle, endAngle } = path as makerjs.IPathArc;
                segments.push(...arcSegments(origin, radius, startAngle, endAngle));
            } else {
                const { radius } = path as makerjs.IPathCircle;
                segments.push(...arcSegments(origin, radius, 0, 360));
            }
        },
    });

    return segments;
}

function circleCenters(name: string): Point[] {
    const centers: Point[] = [];

    makerjs.model.walk(readModel(name), {
        onPath: ({ pathContext: path, offset }) => {
            if (path.type === makerjs.pathType.Circle) {
                centers.push([path.origin[0] + offset[0], path.origin[1] + offset[1]]);
            }
        },
    });

    return centers;
}

/** Every footprint called `name` on a KiCad board, with y pointing up. */
function footprints(board: string, name: string): Footprint[] {
    const text = readFileSync(`${folder}/pcbs/${board}.kicad_pcb`, "utf8");
    const pattern = new RegExp(
        `\\(module ${name} .*?\\(at (\\S+) (\\S+) \\S+\\).*?\\(pad 1 thru_hole \\S+ \\(at [^)]*\\) \\(size (\\S+) `,
        "gs",
    );

    return Array.from(text.matchAll(pattern), ([, x, y, size]) => ({
        center: [Number(x), -Number(y)],
        padSize: Number(size),
    }));
}

function distance([fromX, fromY]: Point, [toX, toY]: Point): number {
    return Math.hypot(fromX - toX, fromY - toY);
}

function edgeDistance([x, y]: Point, segments: Segment[]): number {
    const distances = segments.map(([[startX, startY], [endX, endY]]) => {
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const projection = ((x - startX) * deltaX + (y - startY) * deltaY) / (deltaX ** 2 + deltaY ** 2 + 1e-12);
        const position = Math.max(0, Math.min(1, projection));
        return Math.hypot(x - (startX + position * deltaX), y - (startY + position * deltaY));
    });

    return Math.min(...distances);
}

/** The x positions where the horizontal line at `y` crosses the outline. */
function crossingsAt(y: number, segments: Segment[]): number[] {
    return segments
        .filter(([[, startY], [, endY]]) => startY > y !== endY > y)
        .map(([[startX, startY], [endX, endY]]) => startX + ((y - startY) * (endX - startX)) / (endY - startY));
}

function isInside([x, y]: Point, segments: Segment[]): boolean {
    return crossingsAt(y, segments).filter((crossing) => crossing > x).length % 2 === 1;
}

function areInside(points: Point[], segments: Segment[]): boolean {
    return points.every((point) => isInside(point, segments));
}

function closestToEdge(points: Point[], segments: Segment[]): number {
    return Math.min(...points.map((point) => edgeDistance(point, segments)));
}

function doCross([start, end]: Segment, [otherStart, otherEnd]: Segment): boolean {
    const [deltaX, deltaY] = [end[0] - start[0], end[1] - start[1]];
    const [otherX, otherY] = [otherEnd[0] - otherStart[0], otherEnd[1] - otherStart[1]];
    const [betweenX, betweenY] = [otherStart[0] - start[0], otherStart[1] - start[1]];
    const determinant = deltaX * otherY - deltaY * otherX;

    if (Math.abs(determinant) < 1e-12) {
        return false;
    }

    const position = (betweenX * otherY - betweenY * otherX) / determinant;
    const otherPosition = (betweenX * deltaY - betweenY * deltaX) / determinant;
    return position >= 0 && position <= 1 && otherPosition >= 0 && otherPosition <= 1;
}

/** Every outline vertex must connect exactly two segment ends. */
function isClosed(segments: Segment[]): boolean {
    const ends = segments.flat();
    return ends.length > 0 && ends.every((end) => ends.filter((other) => distance(end, other) <= 1e-6).length === 2);
}

/** Distance from a point to the 15.6 x 15.6 housing of the switch at `key`. */
function housingDistance([x, y]: Point, key: ErgogenPoint): number {
    const angle = (-key.r * Math.PI) / 180;
    const [deltaX, deltaY] = [x - key.x, y - key.y];
    const localX = deltaX * Math.cos(angle) - deltaY * Math.sin(angle);
    const localY = deltaX * Math.sin(angle) + deltaY * Math.cos(angle);
    return Math.hypot(Math.max(Math.abs(localX) - 7.8, 0), Math.max(Math.abs(localY) - 7.8, 0));
}

function boxCorners([centerX, centerY]: Point, halfWidth: number, halfHeight: number): Point[] {
    return SIDES.flatMap((sideX) =>
        SIDES.map((sideY): Point => [centerX + sideX * halfWidth, centerY + sideY * halfHeight]),
    );
}

let hasPassed = true;

function check(condition: boolean, message: string): void {
    console.log(`${condition ? "PASS" : "FAIL"} ${message}`);
    hasPassed &&= condition;
}

const board = outlineSegments("board");
const left = outlineSegments("pcb_l");
const middle = outlineSegments("pcb_m");
const right = outlineSegments("pcb_r");
const bottom = outlineSegments("pcb_b");
const halves = { pcb_l: left, pcb_r: right };

const points: Record<string, ErgogenPoint> = parse(readFileSync(`${folder}/points/points.yaml`, "utf8"));
const pointNames = Object.keys(points);
const position = (name: string): Point => [points[name].x, points[name].y];

// parts: named by letters and a number, as in parts lists, and every name used once
for (const name of ["pcb_l", "pcb_m", "pcb_r"]) {
    const text = readFileSync(`${folder}/pcbs/${name}.kicad_pcb`, "utf8");
    const parts = Array.from(text.matchAll(/fp_text reference "([^"]*)"/g), ([, part]) => part);
    const misnamed = parts.filter((part, index) => !/^[A-Z]+\d+$/.test(part) || parts.indexOf(part) !== index);
    check(
        parts.length > 0 && misnamed.length === 0,
        `${name}: ${parts.length} parts, ${misnamed.length} with a wrong or repeated name ${misnamed.join(" ")}`.trim(),
    );
}

// mid anchor: on the mirror axis, on the top edge, upright
const { mid } = points;
check(Math.abs(mid.r) < 1e-6, `mid r=0 (got ${mid.r.toFixed(3)})`);
console.log(`     mid at (${mid.x.toFixed(2)},${mid.y.toFixed(2)})`);

// mid sits on the top edge of pcb_m, so the pico's USB end is flush with it
const topEdge = Math.max(
    ...middle
        .filter(([[startX], [endX]]) => startX > mid.x !== endX > mid.x)
        .map(([[startX, startY], [endX, endY]]) => startY + ((mid.x - startX) * (endY - startY)) / (endX - startX)),
);
check(
    Math.abs(topEdge - mid.y) < 0.01,
    `mid on the top edge of pcb_m (y=${mid.y.toFixed(2)}, edge ${topEdge.toFixed(2)})`,
);

// pico: one footprint, 51mm long, centered on the axis with its top on the edge
const picoCenter: Point = [mid.x, mid.y - 25.5];
const picos = footprints("pcb_m", "Pico");
check(
    picos.length === 1 && distance(picos[0].center, picoCenter) < 0.01,
    `${picos.length} pico footprint, centered and flush with the top edge`,
);

// pico pads inside pcb_m (the top row is intentionally 1.37 from the edge: USB flush)
const [topPads, ...otherPads] = Array.from({ length: 20 }, (_, row) =>
    SIDES.map((side): Point => [mid.x + side * 8.89, mid.y - 1.37 - 2.54 * row]),
);
const topPadEdge = closestToEdge(topPads, middle);
const otherPadEdge = closestToEdge(otherPads.flat(), middle);
check(
    areInside([topPads, ...otherPads].flat(), middle) && topPadEdge > 1.3 && otherPadEdge > 1.5,
    `all 40 pico pads inside pcb_m (top row ${topPadEdge.toFixed(2)}mm, rest ${otherPadEdge.toFixed(2)}mm)`,
);

// pico module body (51x21, flush top) inside pcb_m; corners 0.01 in, as a point on the edge is neither in nor out
const picoCorners = boxCorners(picoCenter, 10.49, 25.49);
check(
    areInside(picoCorners, middle),
    `51x21 pico body inside pcb_m, min corner clearance ${closestToEdge(picoCorners, middle).toFixed(2)}mm`,
);

// wire holes: plated, inside their boards, clear of the edges and of each other
for (const [name, outline, count] of [
    ["pcb_l", left, 15],
    ["pcb_r", right, 15],
    ["pcb_m", middle, 30],
] as const) {
    const wires = footprints(name, "Wire");
    const centers = wires.map(({ center }) => center);
    check(
        wires.length === count && areInside(centers, outline),
        `${name}: ${wires.length} of ${count} wire holes inside the board`,
    );

    if (wires.length > 0) {
        const edge = Math.min(...wires.map(({ center, padSize }) => edgeDistance(center, outline) - padSize / 2));
        const apart = Math.min(
            ...wires.flatMap((wire) =>
                wires
                    .filter((other) => other !== wire)
                    .map((other) => distance(wire.center, other.center) - (wire.padSize + other.padSize) / 2),
            ),
        );
        check(
            edge > 0.5 && apart > 0.8,
            `${name}: wire pads ${edge.toFixed(2)}mm from the edge, ${apart.toFixed(2)}mm apart`,
        );
    }
}

// every wire hole on a half has its partner 5mm away on pcb_m
const wireLengths = pointNames
    .filter((name) => name.includes("conn_"))
    .map((name) => distance(position(name), position(name.replace("conn_", "connm_"))));
const longestWire = Math.max(...wireLengths);
check(
    wireLengths.length === 30 && longestWire < 5.01,
    `${wireLengths.length} wires, longest ${longestWire.toFixed(2)}mm`,
);

// mounting holes inside their boards (screw r=1.1, want >=1mm rim)
for (const [holes, name, outline] of [
    ["holes_l", "pcb_l", left],
    ["holes_r", "pcb_r", right],
    ["holes_m", "pcb_m", middle],
] as const) {
    const centers = circleCenters(holes);
    const edge = closestToEdge(centers, outline);
    check(
        centers.length > 0 && areInside(centers, outline) && edge > 2.1,
        `${holes}: ${centers.length} holes inside ${name}, min rim clearance ${(edge - 1.1).toFixed(2)}mm`,
    );
}

// M2 screw heads (3.8mm) fit between the housings of the soldered switches
const switches = pointNames.filter((name) => /^(mirror_)?(matrix|thumbfan)_/.test(name)).map((name) => points[name]);
const housingClearance = Math.min(
    ...[...circleCenters("holes_l"), ...circleCenters("holes_r")].flatMap((center) =>
        switches.map((key) => housingDistance(center, key)),
    ),
);
check(
    switches.length === 58 && housingClearance > 1.9,
    `screw holes ${housingClearance.toFixed(2)}mm from the nearest of ${switches.length} switch housings (head r=1.9)`,
);

const screws = circleCenters("mounting");
check(screws.length === 14, `${screws.length} of 14 screw holes`);

// reset button (footprint button_smd: 8 x 4.8) at mid + [0,-66]
const resetCenter: Point = [mid.x, mid.y - 66];
const resetCorners = boxCorners(resetCenter, 4, 2.4);
check(
    areInside(resetCorners, middle),
    `reset button fits at (${resetCenter.map((value) => value.toFixed(1)).join(",")}), ` +
        `min edge clearance ${closestToEdge(resetCorners, middle).toFixed(2)}mm`,
);

// solder joints of the wires clear of the standoffs, which touch the back of the boards around every screw hole
const caseModel = readFileSync("../case/model/case.scad", "utf8");
const standoffRadius = Number(caseModel.match(/^standoff_diameter = ([\d.]+)/m)?.[1]) / 2;

for (const name of ["pcb_l", "pcb_m", "pcb_r"]) {
    const holes = circleCenters(name.replace("pcb", "holes"));
    const room = Math.min(
        ...footprints(name, "Wire").flatMap(({ center, padSize }) =>
            holes.map((hole) => distance(center, hole) - padSize / 2 - standoffRadius),
        ),
    );
    check(room > 2, `${name}: wire pads ${room.toFixed(2)}mm from the standoffs`);

    const others = [left, middle, right].filter((_, index) => ["pcb_l", "pcb_m", "pcb_r"][index] !== name);
    const gap = Math.min(...others.map((outline) => closestToEdge(holes, outline))) - standoffRadius;
    check(gap > 2, `${name}: standoffs ${gap.toFixed(2)}mm from the other boards`);
}

// pcb_m is one solid region from top edge down to the bottom cut, no pinch
let minWidth = Number.POSITIVE_INFINITY;
let isSolid = true;

for (let y = mid.y - 1; y > mid.y - 72; y -= 0.5) {
    const crossings = crossingsAt(y, middle);
    isSolid &&= crossings.length === 2;

    if (crossings.length >= 2) {
        minWidth = Math.min(minWidth, Math.max(...crossings) - Math.min(...crossings));
    }
}

check(isSolid && minWidth > 4, `pcb_m single solid region down to bottom edge, min width ${minWidth.toFixed(1)}mm`);

// halves must not intersect
const haveCrossings = left.some((segment) => right.some((other) => doCross(segment, other)));
const halvesGap = Math.min(
    ...left.map(([start]) => edgeDistance(start, right)),
    ...right.map(([start]) => edgeDistance(start, left)),
);
check(!haveCrossings && halvesGap > 1, `pcb_l/pcb_r do not intersect, min gap ${halvesGap.toFixed(2)}mm`);

// halves stay inside the overall board shape, which is the case cavity
for (const [name, outline] of Object.entries(halves)) {
    const outsidePoints = outline.flat().filter((point) => !isInside(point, board));
    const outside = Math.max(0, ...outsidePoints.map((point) => edgeDistance(point, board)));
    check(outside < 0.02, `${name} stays inside board (sticks out ${outside.toFixed(2)}mm)`);
}

// 0.4mm gap between pcb_m and each half for the manufacturing tolerance
for (const [name, outline] of Object.entries(halves)) {
    const spacing = Math.min(closestToEdge(middle.flat(), outline), closestToEdge(outline.flat(), middle));
    check(Math.abs(spacing - 0.4) < 0.01, `pcb_m/${name} gap ${spacing.toFixed(2)}mm`);
}

// pcb_b is a closed extrusion profile. It intentionally shares its top cut with pcb_m and its slanted boundaries with
// pcb_l/pcb_r, so boundary crossings are expected and are not overlaps.
const bottomX = bottom.flat().map(([x]) => x);
const bottomY = bottom.flat().map(([, y]) => y);
const bottomWidth = Math.max(...bottomX) - Math.min(...bottomX);
const bottomTop = Math.max(...bottomY);
const bottomHeight = bottomTop - Math.min(...bottomY);
const offAxis = Math.abs((Math.max(...bottomX) + Math.min(...bottomX)) / 2 - mid.x);
const middleBottom = Math.min(...middle.flat().map(([, y]) => y));
check(
    isClosed(bottom) && bottomWidth > 20 && bottomHeight > 30 && offAxis < 0.01,
    `pcb_b is a closed extrusion outline (${bottomWidth.toFixed(1)} x ${bottomHeight.toFixed(1)}mm, ` +
        `${offAxis.toFixed(2)}mm off the axis)`,
);
check(Math.abs(bottomTop - middleBottom) < 0.01, `pcb_b meets pcb_m at the cut seam (y=${bottomTop.toFixed(2)})`);

console.log(hasPassed ? "\nALL PASS" : "\nSOME FAILURES");
process.exitCode = hasPassed ? 0 : 1;
