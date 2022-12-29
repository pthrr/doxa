/**
 * Draws render/layout.svg: every key at its place, with what it types, what it does with Fn, and its column and row.
 *
 * Usage: node scripts/render.mts
 *
 * Reads what each key does and the labels from the tables in src/keymap.rs, the pins of the columns and rows from
 * src/main.rs, and the place and the pins of each key from the points that Ergogen exports. The picture has the real
 * size of the keyboard; all sizes are in mm.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Switch = { x: number; y: number; angle: number; column: number; row: number };

const KEYMAP_FILE = "src/keymap.rs";
const PROGRAM_FILE = "src/main.rs";
const POINTS_FILE = "../ergogen_v4/board/points/points.yaml";
const PICTURE_FILE = "render/layout.svg";
const COLUMNS = 14;
const ROWS = 6;
const KEY_SIZE = 18.1;
const MARGIN = 18; // from the center of the outermost keys to the edge of the picture

const keymap = readFileSync(KEYMAP_FILE, "utf8").replaceAll(/\/\/.*/g, "");

/** What each name in the key tables types, from entries such as `(LBRC, "Ü")`. */
const LABELS = new Map([...keymap.matchAll(/\((\w+), "([^"]+)"\)/g)].map(([, name, label]) => [name, label]));

/** The label of an entry such as `Key(A)` or `Mod(LCTRL)`, or nothing for `No`. */
function readLabel(entry: string): string | undefined {
    if (entry === "No") {
        return undefined;
    }

    if (entry === "Function") {
        return "Fn";
    }

    const name = entry.match(/^(?:Key|Mod)\((\w+)\)$/)?.[1] ?? "";
    const label = LABELS.get(name);

    if (label === undefined) {
        throw new Error(`${KEYMAP_FILE}: no label for ${entry}, add it to KEY_LABELS or MODIFIER_LABELS`);
    }

    return label;
}

/** The labels of one of the key tables, by column and row. */
function readLayer(name: string): (string | undefined)[][] {
    const table = keymap.match(new RegExp(`const ${name}\\b[^=]*=([^;]*);`))?.[1] ?? "";
    const columns = [...table.matchAll(/\[([^[\]]*)\]/g)].map(([, column]) =>
        column
            .split(",")
            .map((entry) => entry.trim())
            .filter((entry) => entry !== ""),
    );

    if (columns.length !== COLUMNS || columns.some((column) => column.length !== ROWS)) {
        const found = columns.map((column) => column.length).join(", ");
        throw new Error(
            `${KEYMAP_FILE}: ${name} needs ${COLUMNS} columns with ${ROWS} rows, found these rows: ${found}`,
        );
    }

    return columns.map((column) => column.map(readLabel));
}

/** The pins in one of the lists in the program, in the order of the columns or rows. */
function readPins(name: string): number[] {
    const list = readFileSync(PROGRAM_FILE, "utf8").match(new RegExp(`let ${name} = \\[([^\\]]*)\\]`))?.[1] ?? "";
    return [...list.matchAll(/PIN_(\d+)/g)].map(([, pin]) => Number(pin));
}

/** Every point of Ergogen that is connected to a column and a row. */
function readSwitches(): Switch[] {
    const points = readFileSync(POINTS_FILE, "utf8").split(/^(?=\S)/m);
    const [columnPins, rowPins] = [readPins("cols"), readPins("rows")];

    return points.flatMap((point) => {
        const read = (pattern: RegExp): number => Number(point.match(pattern)?.[1]);
        const position = {
            x: read(/^ {4}x: (.+)$/m),
            y: read(/^ {4}'y': (.+)$/m),
            angle: read(/^ {4}r: (.+)$/m),
        };
        const columnPin = read(/^ {8}column_net: GPIO(\d+)$/m);
        const rowPin = read(/^ {8}row_net: GPIO(\d+)$/m);

        if (Object.values(position).some(Number.isNaN)) {
            throw new Error(`${POINTS_FILE}: no place for ${point.split(":")[0]}`);
        }

        if (Number.isNaN(columnPin) || Number.isNaN(rowPin)) {
            return [];
        }

        const [column, row] = [columnPins.indexOf(columnPin), rowPins.indexOf(rowPin)];

        if (column < 0 || row < 0) {
            const pins = `column GPIO${columnPin} and row GPIO${rowPin}`;
            throw new Error(`${PROGRAM_FILE}: does not have ${pins} of ${point.split(":")[0]}`);
        }

        return [{ ...position, column, row }];
    });
}

function drawKey({ x, y, angle, column, row }: Switch, label: string, labelWithFn: string): string {
    const corner = -KEY_SIZE / 2;
    const place = `translate(${x.toFixed(2)} ${(-y).toFixed(2)}) rotate(${(-angle).toFixed(2)})`;
    const shape = `<rect x="${corner}" y="${corner}" width="${KEY_SIZE}" height="${KEY_SIZE}" rx="1.8" fill="#f8f7f3" stroke="#787670" stroke-width="0.3"/>`;
    const text = `<text y="1.5" font-size="${label.length > 1 ? 5 : 8}" fill="#1e1e22">${label.replace("<", "&lt;")}</text>`;
    const withFn =
        labelWithFn &&
        `<text x="-7.6" y="-5.2" font-size="3.2" text-anchor="start" fill="#1f5fbf">${labelWithFn}</text>`;
    const matrix = `<text y="6.8" font-size="2.8" fill="#787670">c${column} r${row}</text>`;
    return `<g transform="${place}">${shape}${withFn}${text}${matrix}</g>`;
}

const labels = readLayer("BASE_LAYER");
const labelsWithFn = readLayer("FN_LAYER");
const switches = readSwitches();
const positions = new Set(switches.map(({ column, row }) => `column ${column}, row ${row}`));

for (const [column, rows] of labels.entries()) {
    for (const [row, label] of rows.entries()) {
        const position = `column ${column}, row ${row}`;

        if (positions.has(position) !== (label !== undefined)) {
            const problem = label === undefined ? "has a switch but does nothing" : `types ${label} but has no switch`;
            throw new Error(`${KEYMAP_FILE}: ${position} ${problem}`);
        }

        if (label === undefined && labelsWithFn[column][row] !== undefined) {
            throw new Error(`${KEYMAP_FILE}: ${position} does something with Fn but has no switch`);
        }
    }
}

const keys = switches.map((position) => {
    const { column, row } = position;
    return drawKey(position, labels[column][row] ?? "", labelsWithFn[column][row] ?? "");
});

// Ergogen's y axis points up and SVG's points down, so every y and every angle is negated
const left = Math.min(...switches.map(({ x }) => x)) - MARGIN;
const right = Math.max(...switches.map(({ x }) => x)) + MARGIN;
const top = Math.min(...switches.map(({ y }) => -y)) - MARGIN;
const bottom = Math.max(...switches.map(({ y }) => -y)) + MARGIN;
const [x, y, width, height] = [left, top, right - left, bottom - top].map((size) => size.toFixed(2));

const picture = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${x} ${y} ${width} ${height}" font-family="sans-serif" text-anchor="middle">`,
    "<title>What each key of the Doxa keyboard types</title>",
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="white"/>`,
    ...keys,
    "</svg>\n",
];

writeFileSync(PICTURE_FILE, picture.join("\n"));
console.log(`${PICTURE_FILE}: ${keys.length} keys`);
