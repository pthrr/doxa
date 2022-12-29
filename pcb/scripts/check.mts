/**
 * Checks the boards in boards/, where the tracks are drawn by hand, against Ergogen's boards and with KiCad's
 * design rule check.
 *
 * Usage: node scripts/check.mts
 *
 * KiCad first converts copies of both boards in .check/ to its current format, so that they can be compared. Tracks,
 * vias, copper areas and labels are not compared. All sizes are in mm.
 */
import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";

/** A list in KiCad's file format: `(name value ...)`. A value is a text or another list. */
type Node = (string | Node)[];
type Shape = { kind: string; numbers: number[] };
type Pad = Shape & { name: string; net: string };
type Part = { x: number; y: number; angle: number; side: string; pads: Pad[] };
type Violation = { description: string; severity: string; items: { description: string; pos: Point }[] };
type Point = { x: number; y: number };

const BOARDS = "boards";
const ERGOGEN = "../ergogen_v4/board/pcbs";
const WORK = ".check";
const TOLERANCE = 0.01; // KiCad shifts numbers by about 0.000001 when it saves
const LISTED = 5; // of a long list of problems, only so many are printed

const run = promisify(execFile);
let hasPassed = true;

/** Runs KiCad with settings of its own, so that the user's language and preferences do not change the result. */
function kicad(...args: string[]): Promise<unknown> {
    const locale = { LANG: "en_US.UTF-8", LC_ALL: "C.UTF-8" };
    const env = { ...process.env, ...locale, KICAD_CONFIG_HOME: resolve(WORK, "settings") };
    return run("kicad-cli", ["pcb", ...args], { env });
}

function check(name: string, passed: string, problems: string[], failed = passed): void {
    hasPassed &&= problems.length === 0;
    console.log(problems.length === 0 ? `PASS ${name}: ${passed}` : `FAIL ${name}: ${failed}`);
    list(problems);
}

function list(lines: string[]): void {
    for (const line of lines.slice(0, LISTED)) {
        console.log(`       ${line}`);
    }

    if (lines.length > LISTED) {
        console.log(`       and ${lines.length - LISTED} more`);
    }
}

function parse(text: string): Node {
    const open: Node[] = [[]];

    for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[()]|[^\s()]+/g)) {
        if (token === "(") {
            open.push([]);
        } else if (token === ")") {
            const closed = open.pop() ?? [];
            open.at(-1)?.push(closed);
        } else {
            open.at(-1)?.push(token.startsWith('"') ? token.slice(1, -1) : token);
        }
    }

    return open[0][0] as Node;
}

function children(node: Node, name: string): Node[] {
    return node.filter((child): child is Node => Array.isArray(child) && child[0] === name);
}

/** The values of the first child called `name`, or nothing. */
function values(node: Node, name: string): string[] {
    return (children(node, name)[0] ?? []).slice(1).filter((value) => typeof value === "string");
}

function isSame(shape: Shape, other: Shape): boolean {
    return (
        shape.kind === other.kind &&
        shape.numbers.length === other.numbers.length &&
        shape.numbers.every((number, index) => Math.abs(number - other.numbers[index]) <= TOLERANCE)
    );
}

function place({ x, y }: Point): string {
    return `(${x.toFixed(2)}, ${y.toFixed(2)})`;
}

/** A pad with its place on the part. Its angle is left out, because it turns with the part. */
function readPad(pad: Node): Pad {
    const sizes = [...values(pad, "at").slice(0, 2), ...values(pad, "size"), ...values(pad, "drill")];
    const isNumber = (value: string): boolean => !Number.isNaN(Number(value));

    return {
        name: String(pad[1]),
        net: values(pad, "net")[0] ?? "nothing",
        kind: [...pad.slice(1, 4), ...values(pad, "layers"), ...sizes.filter((value) => !isNumber(value))].join(" "),
        numbers: sizes.filter(isNumber).map(Number),
    };
}

/** Every part with pads, by its name. */
function readParts(board: Node): Map<string, Part> {
    return new Map(
        children(board, "footprint")
            .filter((footprint) => children(footprint, "pad").length > 0)
            .map((footprint) => {
                const reference = children(footprint, "property").find((property) => property[1] === "Reference");
                const [x, y, angle = 0] = values(footprint, "at").map(Number);
                const pads = children(footprint, "pad").map(readPad);
                return [String(reference?.[2]), { x, y, angle, side: values(footprint, "layer")[0], pads }];
            }),
    );
}

function compareParts(own: Map<string, Part>, ergogen: Map<string, Part>): string[] {
    const problems = [...own.keys()].filter((name) => !ergogen.has(name)).map((name) => `${name} is not in Ergogen`);

    for (const [name, wanted] of ergogen) {
        const part = own.get(name);

        if (!part) {
            problems.push(`${name} is missing, at ${place(wanted)}`);
            continue;
        }

        const moved = Math.hypot(part.x - wanted.x, part.y - wanted.y);
        const turned = Math.abs(((part.angle - wanted.angle + 540) % 360) - 180);

        if (moved > TOLERANCE) {
            problems.push(`${name} is ${moved.toFixed(2)} mm away from ${place(wanted)}`);
        }

        if (turned > TOLERANCE) {
            problems.push(`${name} is turned by ${turned.toFixed(1)} degrees, at ${place(wanted)}`);
        }

        if (part.side !== wanted.side) {
            problems.push(`${name} is on ${part.side} instead of ${wanted.side}, at ${place(wanted)}`);
        }

        const pads = wanted.pads.map((pad) => part.pads.find((other) => isSame(pad, other)));

        if (part.pads.length !== wanted.pads.length || pads.includes(undefined)) {
            problems.push(`${name} has other pads, at ${place(wanted)}`);
            continue;
        }

        for (const [index, { name: pad, net }] of wanted.pads.entries()) {
            if (pads[index]?.net !== net) {
                problems.push(`${name} pad ${pad} is connected to ${pads[index]?.net} instead of ${net}`);
            }
        }
    }

    return problems;
}

/** Every line, arc and circle that is cut out of the board. */
function readEdges(board: Node): Shape[] {
    return ["gr_line", "gr_arc", "gr_circle", "gr_rect", "gr_poly", "gr_curve"].flatMap((kind) =>
        children(board, kind)
            .filter((shape) => values(shape, "layer")[0] === "Edge.Cuts")
            .map((shape) => ({
                kind,
                numbers: ["center", "start", "mid", "end"].flatMap((name) => values(shape, name).map(Number)),
            })),
    );
}

function compareEdges(own: Shape[], ergogen: Shape[]): string[] {
    const describe = ({ kind, numbers: [x, y] }: Shape): string =>
        `${kind === "gr_circle" ? "screw hole" : "board edge"} at ${place({ x, y })}`;

    return [
        ...ergogen.filter((edge) => !own.some((other) => isSame(edge, other))).map((edge) => `no ${describe(edge)}`),
        ...own
            .filter((edge) => !ergogen.some((other) => isSame(edge, other)))
            .map((edge) => `${describe(edge)} is not in Ergogen`),
    ];
}

function compareTitles(own: Node, ergogen: Node): string[] {
    return ["title", "rev"].flatMap((name) => {
        const [text, wanted] = [own, ergogen].map((board) => values(children(board, "title_block")[0] ?? [], name)[0]);
        return text === wanted ? [] : [`${name} in the page settings is ${text} instead of ${wanted}`];
    });
}

async function convert(from: string, to: string): Promise<Node> {
    copyFileSync(from, to);
    await kicad("upgrade", to);
    return parse(readFileSync(to, "utf8"));
}

async function checkBoard(name: string): Promise<() => void> {
    const file = `${name}.kicad_pcb`;

    if (!existsSync(`${BOARDS}/${file}`)) {
        return () => check(name, "", ["run the task copy first"], "the board is missing");
    }

    const report = `${WORK}/${name}.json`;
    const options = ["--format=json", "--severity-error", "--severity-warning", "--refill-zones", "--output", report];
    const [own, ergogen] = await Promise.all([
        convert(`${BOARDS}/${file}`, `${WORK}/${file}`),
        convert(`${ERGOGEN}/${file}`, `${WORK}/ergogen_${file}`),
        kicad("drc", ...options, `${BOARDS}/${file}`),
    ]);
    const { violations, unconnected_items: missing } = JSON.parse(readFileSync(report, "utf8")) as Record<
        "violations" | "unconnected_items",
        Violation[]
    >;
    const describe = ({ description, items }: Violation): string =>
        `${description}: ${items.map((item) => `${item.description} at ${place(item.pos)}`).join(", ")}`;
    const errors = violations.filter(({ severity }) => severity === "error").map(describe);
    const warnings = violations.filter(({ severity }) => severity !== "error").map(describe);
    const differences = [
        ...compareTitles(own, ergogen),
        ...compareEdges(readEdges(own), readEdges(ergogen)),
        ...compareParts(readParts(own), readParts(ergogen)),
    ];

    return () => {
        check(name, "same edges, holes, parts and connections as Ergogen", differences, "differs from Ergogen");
        check(name, "no design rule errors", errors, `${errors.length} design rule errors`);
        check(name, "every connection has its track", missing.map(describe), `${missing.length} connections missing`);

        if (warnings.length > 0) {
            console.log(`     ${name}: ${warnings.length} warnings, see ${report}`);
        }
    };
}

mkdirSync(WORK, { recursive: true });

for (const print of await Promise.all(["pcb_l", "pcb_m", "pcb_r"].map(checkBoard))) {
    print();
}

console.log(hasPassed ? "ALL PASS" : "SOME FAILURES");
process.exitCode = hasPassed ? 0 : 1;
