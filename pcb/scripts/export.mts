/**
 * Writes what JLCPCB needs to make and assemble each board to export/:
 *
 * - <board>_gerbers.zip: the copper, the solder mask, the print, the edges and the holes
 * - <board>_parts.csv: the parts that JLCPCB solders ("BOM")
 * - <board>_positions.csv: where those parts go ("CPL")
 *
 * Usage: node scripts/export.mts
 *
 * JLCPCB solders every part whose value ends with one of its part numbers, such as `470R C17710`. The footprints in
 * ../ergogen_v4/doxa/footprints/ set these values. All other parts are soldered by hand.
 */
import { execFile } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

type Part = { name: string; value: string; footprint: string; x: string; y: string; angle: number; side: string };

const BOARDS = "boards";
const TARGET = "export";
const LAYERS = "F.Cu,B.Cu,F.Mask,B.Mask,F.Paste,B.Paste,F.Silkscreen,B.Silkscreen,Edge.Cuts";
const JLCPCB_VALUE = /^(.+) (C\d+)$/;

const run = promisify(execFile);

function kicad(...args: string[]): Promise<unknown> {
    return run("kicad-cli", ["pcb", "export", ...args]);
}

async function exportGerbers(board: string, file: string): Promise<void> {
    const folder = join(TARGET, `${board}_gerbers`);
    mkdirSync(folder, { recursive: true });
    await kicad("gerbers", "--layers", LAYERS, "--subtract-soldermask", "--check-zones", "--output", folder, file);
    await kicad("drill", "--excellon-separate-th", "--output", `${folder}/`, file);

    const files = readdirSync(folder).map((name) => join(folder, name));
    // Also removes files from the archive that an earlier export wrote and this one did not
    await run("zip", ["--quiet", "--junk-paths", "--filesync", `${folder}.zip`, ...files]);
}

async function readParts(board: string, file: string): Promise<Part[]> {
    // KiCad's table has other columns and angles than JLCPCB's, which replaces it later
    const positions = join(TARGET, `${board}_positions.csv`);
    await kicad("pos", "--format", "csv", "--units", "mm", "--output", positions, file);
    const [, ...lines] = readFileSync(positions, "utf8").trim().split("\n");

    return lines.map((line) => {
        const [name, value, footprint, x, y, angle, side] = line.split(",").map((cell) => cell.replaceAll('"', ""));
        return { name, value, footprint, x, y, angle: Number(angle), side };
    });
}

/** JLCPCB looks at the back of the board from behind, where the angles run the other way. */
function jlcpcbAngle({ angle, side }: Part): number {
    return ((side === "bottom" ? 180 - angle : angle) + 360) % 360;
}

function groupBy(parts: Part[], key: "value" | "footprint"): [string, Part[]][] {
    return [...Map.groupBy(parts, (part) => part[key])];
}

function writeTable(name: string, rows: (string | number)[][]): void {
    const lines = rows.map((row) => row.map((cell) => `"${cell}"`).join(","));
    writeFileSync(join(TARGET, name), `${lines.join("\n")}\n`);
}

/** Returns what it exported, in words. */
async function exportBoard(board: string): Promise<string> {
    const file = join(BOARDS, `${board}.kicad_pcb`);
    const parts = await readParts(board, file);
    const assembled = parts.filter(({ value }) => JLCPCB_VALUE.test(value));
    const byHand = parts.filter((part) => !assembled.includes(part));
    const sides = new Set(assembled.map(({ side }) => side));

    if (sides.size !== 1) {
        throw new Error(`${board}: JLCPCB's cheap assembly needs all its parts on one side, not on ${sides.size}`);
    }

    await exportGerbers(board, file);
    writeTable(`${board}_parts.csv`, [
        ["Comment", "Designator", "Footprint", "JLCPCB Part #"],
        ...groupBy(assembled, "value").map(([value, group]) => {
            const [, comment, number] = JLCPCB_VALUE.exec(value) ?? [];
            return [comment, group.map(({ name }) => name).join(","), group[0].footprint, number];
        }),
    ]);
    writeTable(`${board}_positions.csv`, [
        ["Designator", "Mid X", "Mid Y", "Layer", "Rotation"],
        ...assembled.map((part) => [part.name, part.x, part.y, part.side, jlcpcbAngle(part)]),
    ]);

    const list = (group: [string, Part[]][]): string =>
        group.map(([name, { length }]) => `${length} ${name}`).join(", ");
    return [
        `${board}: ${assembled.length} parts by JLCPCB, on the ${[...sides][0]}`,
        `       ${list(groupBy(assembled, "value"))}`,
        `       by hand: ${list(groupBy(byHand, "footprint"))}`,
    ].join("\n");
}

mkdirSync(TARGET, { recursive: true });

for (const text of await Promise.all(["pcb_l", "pcb_m", "pcb_r"].map(exportBoard))) {
    console.log(text);
}
