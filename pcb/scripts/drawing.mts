/** What the routing scripts share: reads a board from Ergogen, and writes it with tracks and copper areas to boards/. */
import { readFileSync, writeFileSync } from "node:fs";
import { children, type Node, parse, values } from "./board.mts";

export type Point = { x: number; y: number };
/** A part, and the measure for everything around it. `angle` is in degrees, counted like KiCad does. */
export type Part = Point & { kind: string; angle: number; pads: Pad[] };
export type Pad = Point & { name: string; net: string };
export type Layer = "F.Cu" | "B.Cu";

type Drawing = {
    parts: Part[];
    /** Draws a line through all points. */
    track: (net: string, layer: Layer, points: Point[], width?: number) => void;
    /** Joins the front and the back, and returns the place. */
    via: (net: string, place: Point) => Point;
    /** Covers one side of the board with copper. KiCad keeps it away from the edges, and `gap` from everything else. */
    area: (net: string, layer: Layer, gap?: number) => void;
    /** Keeps the rectangle between two corners free of tracks and copper areas. */
    keepFree: (layer: Layer, corner: Point, opposite: Point) => void;
    write: () => void;
};

const TRACK_WIDTH = 0.25;
const AREA_GAP = 0.2;
const VIA = "(size 0.8) (drill 0.4)";

export function turn({ x, y }: Point, degrees: number): Point {
    const angle = (degrees * Math.PI) / 180;
    return { x: x * Math.cos(angle) + y * Math.sin(angle), y: y * Math.cos(angle) - x * Math.sin(angle) };
}

export function find<Item>(items: Item[], description: string, isWanted: (item: Item) => boolean): Item {
    const found = items.filter(isWanted);

    if (found.length !== 1) {
        throw new Error(`the board has ${found.length} times ${description} instead of once`);
    }

    return found[0];
}

export function padOf(part: Part, name: string): Pad {
    return find(part.pads, `pad ${name} of a ${part.kind}`, (pad) => pad.name === name);
}

function readPart(module: Node): Part {
    const [x, y, angle = 0] = values(module, "at").map(Number);
    const pads = children(module, "pad").map((pad) => {
        const [padX, padY] = values(pad, "at").map(Number);
        const offset = turn({ x: padX, y: padY }, angle);
        return { name: String(pad[1]), net: values(pad, "net")[1] ?? "", x: x + offset.x, y: y + offset.y };
    });

    return { kind: String(module[1]), x, y, angle, pads };
}

/** The corners of the board, in order. The lines of its edge come in any order and direction. */
function cornersOf(root: Node): Point[] {
    let lines = children(root, "gr_line").map((line) =>
        ["start", "end"].map((end) => {
            const [x, y] = values(line, end).map(Number);
            return { x, y };
        }),
    );
    const corners: Point[] = [];

    while (lines.length > 0) {
        const last = corners.at(-1) ?? lines[0][0];
        const distance = ({ x, y }: Point): number => Math.hypot(x - last.x, y - last.y);
        const nearest = lines.flat().reduce((best, end) => (distance(end) < distance(best) ? end : best));
        const next = find(lines, "the next line of the edge", (line) => line.includes(nearest));
        corners.push(nearest, ...next.filter((end) => end !== nearest));
        lines = lines.filter((line) => line !== next);
    }

    return corners;
}

function polygon(corners: Point[]): string {
    return `(polygon (pts ${corners.map(({ x, y }) => `(xy ${x.toFixed(4)} ${y.toFixed(4)})`).join(" ")}))`;
}

export function openBoard(name: string): Drawing {
    const board = readFileSync(`../ergogen_v4/board/pcbs/${name}.kicad_pcb`, "utf8");
    const root = parse(board);
    const netNumbers = new Map(children(root, "net").map(([, number, net]) => [String(net), String(number)]));
    const drawn: string[] = [];

    function numberOf(net: string): string {
        const number = netNumbers.get(net);

        if (number === undefined) {
            throw new Error(`the board has no connection called ${net}`);
        }

        return number;
    }

    return {
        parts: children(root, "module").map(readPart),
        track: (net, layer, points, width = TRACK_WIDTH) => {
            const places = points.map(({ x, y }) => `${x.toFixed(4)} ${y.toFixed(4)}`);

            for (const [index, end] of places.slice(1).entries()) {
                if (end !== places[index]) {
                    const line = `(start ${places[index]}) (end ${end}) (width ${width})`;
                    drawn.push(`(segment ${line} (layer ${layer}) (net ${numberOf(net)}))`);
                }
            }
        },
        via: (net, { x, y }) => {
            drawn.push(`(via (at ${x.toFixed(4)} ${y.toFixed(4)}) ${VIA} (layers F.Cu B.Cu) (net ${numberOf(net)}))`);
            return { x, y };
        },
        area: (net, layer, gap = AREA_GAP) => {
            drawn.push(
                `(zone (net ${numberOf(net)}) (net_name "${net}") (layer ${layer}) (tstamp 0) (hatch edge 0.508)`,
                `  (connect_pads (clearance ${gap})) (min_thickness 0.25)`,
                "  (fill yes (arc_segments 32) (thermal_gap 0.25) (thermal_bridge_width 0.4))",
                `  ${polygon(cornersOf(root))})`,
            );
        },
        keepFree: (layer, corner, opposite) => {
            const corners = [corner, { x: opposite.x, y: corner.y }, opposite, { x: corner.x, y: opposite.y }];
            drawn.push(
                `(zone (net 0) (net_name "") (layer ${layer}) (tstamp 0) (hatch edge 0.508)`,
                "  (connect_pads (clearance 0.2)) (min_thickness 0.25)",
                "  (keepout (tracks not_allowed) (vias not_allowed) (copperpour not_allowed))",
                "  (fill (arc_segments 32) (thermal_gap 0.25) (thermal_bridge_width 0.4))",
                `  ${polygon(corners)})`,
            );
        },
        write: () => {
            const end = board.lastIndexOf(")");
            writeFileSync(`boards/${name}.kicad_pcb`, `${board.slice(0, end)}${drawn.join("\n")}\n${board.slice(end)}`);
        },
    };
}
