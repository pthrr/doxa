/**
 * Reads the numbers that case.scad needs to tilt the boards. OpenSCAD can draw an outline but cannot read points from it.
 *
 * Usage: node scripts/hinge.mts
 *
 * Finds the joint, the edge along which pcb_l meets pcb_m, in Ergogen's output and writes it to build/hinge.scad,
 * together with the middle of the keyboard, the edge points of pcb_l, the size of the screw holes and the thickness of
 * the PCBs.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Point = [x: number, y: number];
type Line = { start: Point; end: Point };
type Entity = { type: string; values: Map<number, number> };

const BOARD = "../ergogen_v4/board";
const ARC_STEPS = 24;
const MAX_GAP = 1; // boards that are closer than this meet at a joint

// The group codes of a DXF entity, see the DXF reference for LINE, ARC and CIRCLE
const X = 10;
const Y = 20;
const END_X = 11;
const END_Y = 21;
const RADIUS = 40;
const START_ANGLE = 50;
const END_ANGLE = 51;

/** Every entity of an outline. A DXF file is a list of code and value lines; code 0 starts an entity. */
function readEntities(name: string): Entity[] {
    const rows = readFileSync(`${BOARD}/outlines/${name}.dxf`, "utf8").split(/\r?\n/);
    const entities: Entity[] = [];

    for (let row = 0; row + 1 < rows.length; row += 2) {
        const code = Number(rows[row]);
        const value = rows[row + 1].trim();

        if (code === 0) {
            entities.push({ type: value, values: new Map() });
        } else {
            entities.at(-1)?.values.set(code, Number(value));
        }
    }

    return entities;
}

function readValue({ type, values }: Entity, code: number): number {
    const value = values.get(code);

    if (value === undefined) {
        throw new Error(`${type} without a value for code ${code}`);
    }

    return value;
}

function readLines(entities: Entity[]): Line[] {
    return entities
        .filter(({ type }) => type === "LINE")
        .map((entity) => ({
            start: [readValue(entity, X), readValue(entity, Y)],
            end: [readValue(entity, END_X), readValue(entity, END_Y)],
        }));
}

function arcPoints(entity: Entity): Point[] {
    const radius = readValue(entity, RADIUS);
    const startAngle = readValue(entity, START_ANGLE);
    const sweep = (readValue(entity, END_ANGLE) - startAngle + 360) % 360;

    return Array.from({ length: ARC_STEPS + 1 }, (_, step) => {
        const angle = ((startAngle + (sweep * step) / ARC_STEPS) * Math.PI) / 180;
        return [readValue(entity, X) + radius * Math.cos(angle), readValue(entity, Y) + radius * Math.sin(angle)];
    });
}

/** How far a point is from the endless line through `start` and `end`. */
function lineDistance([x, y]: Point, { start, end }: Line): number {
    const [deltaX, deltaY] = [end[0] - start[0], end[1] - start[1]];
    return Math.abs((x - start[0]) * deltaY - (y - start[1]) * deltaX) / Math.hypot(deltaX, deltaY);
}

/** Whether two lines run side by side, with less than MAX_GAP between them. */
function meets(line: Line, other: Line): boolean {
    const overlap =
        Math.min(Math.max(line.start[1], line.end[1]), Math.max(other.start[1], other.end[1])) -
        Math.max(Math.min(line.start[1], line.end[1]), Math.min(other.start[1], other.end[1]));

    return overlap > MAX_GAP && lineDistance(other.start, line) < MAX_GAP && lineDistance(other.end, line) < MAX_GAP;
}

function toScad([x, y]: Point): string {
    return `[${x.toFixed(4)}, ${y.toFixed(4)}]`;
}

const left = readEntities("pcb_l");
const leftLines = readLines(left);
const middleLines = readLines(readEntities("pcb_m"));
const middlePoints = middleLines.flatMap(({ start, end }) => [start, end]);
const middleX = (Math.min(...middlePoints.map(([x]) => x)) + Math.max(...middlePoints.map(([x]) => x))) / 2;

// the joint can bend, so it runs from the far end of its first line to the near end of its last one, y pointing away
const jointLines = leftLines
    .filter((line) => middleLines.some((other) => meets(line, other)))
    .map(({ start, end }): Line => (start[1] > end[1] ? { start, end } : { start: end, end: start }))
    .sort((line, other) => other.start[1] - line.start[1]);

if (jointLines.length === 0) {
    throw new Error("pcb_l and pcb_m do not meet anywhere");
}

const jointFar = jointLines[0].start;
const { start: lastStart, end: lastEnd } = jointLines[jointLines.length - 1];
const nearY = Math.max(lastEnd[1], Math.min(...middlePoints.map(([, y]) => y)));
const nearShare = (nearY - lastStart[1]) / (lastEnd[1] - lastStart[1]);
const jointNear: Point = [lastStart[0] + nearShare * (lastEnd[0] - lastStart[0]), nearY];

const leftEdge = [
    ...leftLines.flatMap(({ start, end }) => [start, end]),
    ...left.filter(({ type }) => type === "ARC").flatMap(arcPoints),
];
const screwHoles = readEntities("holes_l").filter(({ type }) => type === "CIRCLE");

if (screwHoles.length === 0) {
    throw new Error("holes_l has no screw holes");
}

const thickness = readFileSync(`${BOARD}/pcbs/pcb_l.kicad_pcb`, "utf8").match(/^\s*\(thickness ([\d.]+)\)$/m)?.[1];

if (thickness === undefined) {
    throw new Error("pcb_l.kicad_pcb does not state its thickness");
}

writeFileSync(
    "build/hinge.scad",
    `// Written by scripts/hinge.mts from Ergogen's output. Do not edit.
middle_x = ${middleX.toFixed(4)};
joint_far = ${toScad(jointFar)};
joint_near = ${toScad(jointNear)};
screw_hole = ${(2 * readValue(screwHoles[0], RADIUS)).toFixed(4)};
pcb_thickness = ${thickness};
left_edge = [
${leftEdge.map((point) => `    ${toScad(point)},`).join("\n")}
];
`,
);
