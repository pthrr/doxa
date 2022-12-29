/**
 * Draws the tracks of a key board: reads it from Ergogen and writes it with its tracks to boards/.
 *
 * Usage: node scripts/route.mts <pcb_l or pcb_r>
 *
 * Every key has the same tracks, and long lines join the keys and lead to the row of wires. On the front are the columns
 * and the line of the lights, on the back the rows and the 5V area. `task check` finds mistakes.
 *
 * All places are given in mm from the middle of a part and turn with it: x towards the wires, y down. So the long lines
 * of the right board are the mirror image of the left ones. The parts inside a key are not mirrored: what is on the side
 * of the wires on one board is on the other side on the other board.
 */
import { find, openBoard, type Pad, type Part, padOf, type Point, turn } from "./drawing.mts";

type Key = Part & { name: string; column: Pad; diode: Part; led: Part; resistor: Part; pin: Pad };

const NAME = process.argv[2];

if (NAME !== "pcb_l" && NAME !== "pcb_r") {
    throw new Error("usage: node scripts/route.mts <pcb_l or pcb_r>");
}

const IS_RIGHT = NAME === "pcb_r";
const TO_WIRES = IS_RIGHT ? -1 : 1; // the wires are on the right of the left board, and the other way round
const KEY_PREFIX = IS_RIGHT ? "mirror_" : "";
const FRONT = "F.Cu";
const BACK = "B.Cu";
const COLUMNS = ["outer", "pinky", "ring", "middle", "index", "inner"];
const ROWS = ["num", "top", "home", "bottom", "mod"];

const ROW = 9.6; // the row line, below the diode
const LIGHT = { x: -2.5 * TO_WIRES, y: 3.6 }; // the via of the LED
const LIGHT_LINE = -6.4 * TO_WIRES; // the line of the lights through each column, left of the switch
const JOG = 9.5; // where a line changes to the height of the next column
const COLUMN_PITCH = 0.67; // of the columns below the row line, evenly up to the switches of the next row
const ROW_PITCH = 0.75; // of the rows side by side, so that the gap is twice the width of a track
const POWER_GAP = 0.4; // around the 5V area, because the switches and the wires are soldered by hand beside it
const ROWS_BESIDE_WIRES = ["home", "bottom", "mod", "thumb"];

const { parts, track, via, area, write } = openBoard(NAME);

/** The place on the board that is `x` and `y` away from the middle of a part. */
function from(part: Part, x: number, y: number): Point {
    const offset = turn({ x: x * TO_WIRES, y }, part.angle);
    return { x: part.x + offset.x, y: part.y + offset.y };
}

/** The reverse of `from`: how far a place on the board is away from the middle of a part. */
function seenFrom(part: Part, { x, y }: Point): Point {
    const offset = turn({ x: x - part.x, y: y - part.y }, -part.angle);
    return { x: offset.x * TO_WIRES, y: offset.y };
}

function findPart(kind: string, net: string): Part {
    return find(parts, `${kind} on ${net}`, (part) => part.kind === kind && part.pads.some((pad) => pad.net === net));
}

/** A key and its parts, by its name, such as `outer_home`. The switch and the diode are connected by that name. */
function findKey(name: string): Key {
    const net = KEY_PREFIX + name;
    const middle = findPart("MX", net);
    const diode = findPart("D_SOD-123", net);
    const led = findPart("LED_1206_ReverseMount", `light_${net}`);
    const resistor = findPart("R_0805", `light_${net}`);
    return { ...middle, name, column: padOf(middle, "1"), pin: padOf(middle, "2"), diode, led, resistor };
}

/** Where the vertical lines at `x` and `otherX` of two parts meet. */
function corner(part: Part, x: number, other: Part, otherX: number): Point {
    const start = seenFrom(part, from(other, otherX, 0));
    const end = seenFrom(part, from(other, otherX, 1));
    return from(part, x, start.y + ((x - start.x) * (end.y - start.y)) / (end.x - start.x));
}

/**
 * The points where a line below `key` changes to the height that it has below the next key towards the wires. Lines next to
 * each other, below the row line, change a little earlier or later, so that they keep their distance.
 */
function jog(key: Key, height: number, next: Key, nextHeight: number): Point[] {
    const end = seenFrom(key, from(next, 0, nextHeight)).y;
    const length = Math.abs(end - height);
    const isUp = end < height;
    // After this key comes a screw hole, which the line has to pass first
    const middle = key.name === "ring_home" ? JOG + 5 : JOG;
    const shift = Math.max(0, height - ROW) * Math.tan(Math.PI / 8) * (isUp ? 1 : -1);
    return [from(key, middle + shift - length / 2, height), from(key, middle + shift + length / 2, end)];
}

const keys = new Map(
    parts
        .filter(({ kind }) => kind === "MX")
        .map((part) => findKey(padOf(part, "2").net.slice(KEY_PREFIX.length)))
        .map((key) => [key.name, key]),
);
const thumb = keyAt("near", "thumb");
const wires = parts.filter(({ kind }) => kind === "Wire");

function keyAt(column: string, row: string): Key {
    const name = `${column}_${row}`;
    const key = keys.get(name);

    if (!key) {
        throw new Error(`the board has no key called ${name}`);
    }

    return key;
}

function keysIn(names: string[]): Key[] {
    return names.flatMap((name) => keys.get(name) ?? []);
}

function wireOf(net: string): Part {
    return find(wires, `a wire for ${net}`, (wire) => wire.pads[0].net === net);
}

/** The tracks inside a key. */
function drawKey(key: Key): void {
    const { pin, diode, led, resistor } = key;
    const start = seenFrom(key, pin);
    const end = seenFrom(key, padOf(diode, "2"));
    const direction = Math.sign(end.x - start.x);
    track(pin.net, BACK, [
        pin,
        from(key, start.x, 5.8),
        from(key, start.x + direction, 6.8),
        from(key, end.x - 0.7 * direction, 6.8),
        from(key, end.x, 7.5),
        padOf(diode, "2"),
    ]);
    track(`light_${pin.net}`, BACK, [padOf(led, "2"), padOf(resistor, "1")]);

    const light = padOf(led, "1");
    track("LED", BACK, [via("LED", from(key, LIGHT.x, LIGHT.y)), light]);
}

/** The line of a column through all its switches, and the line that joins its lights. */
function drawColumn(column: string): void {
    const inColumn = keysIn(ROWS.map((row) => `${column}_${row}`));
    track(
        inColumn[0].column.net,
        FRONT,
        inColumn.map((key) => key.column),
    );

    // On the right board, the columns cross this line on their way to the wires, so it has a gap below the second key
    const joined = IS_RIGHT && column === "index" ? [inColumn.slice(0, 2), inColumn.slice(2)] : [inColumn];

    for (const group of joined) {
        track("LED", FRONT, [from(group[0], LIGHT_LINE, LIGHT.y), from(group[group.length - 1], LIGHT_LINE, LIGHT.y)]);
    }

    for (const key of inColumn) {
        track("LED", FRONT, [from(key, LIGHT_LINE, LIGHT.y), from(key, LIGHT.x, LIGHT.y)]);
    }
}

/** The height of the row line below a key. A screw hole pushes it down in one place. */
function rowHeight(key: Key): number {
    return key.name === "ring_home" ? 10.2 : ROW;
}

/** The line of a row below its diodes, and on to its wire. */
function drawRow(row: string): void {
    const inRow = keysIn(COLUMNS.map((column) => `${column}_${row}`));
    const { net } = padOf(inRow[0].diode, "1");
    const joints = inRow.map((key) => from(key, seenFrom(key, padOf(key.diode, "1")).x, rowHeight(key)));

    for (const [index, key] of inRow.entries()) {
        const next = inRow[index + 1];
        track(net, BACK, [padOf(key.diode, "1"), joints[index]]);

        if (next) {
            track(net, BACK, [joints[index], ...jog(key, rowHeight(key), next, rowHeight(next)), joints[index + 1]]);
        }
    }

    track(net, BACK, [joints[joints.length - 1], ...pathToWire(row, inRow[inRow.length - 1], wireOf(net))]);
}

/** The way of a row from its last key to its wire. */
function pathToWire(row: string, key: Key, wire: Part): Point[] {
    const end = seenFrom(key, wire);

    if (row === "num") {
        return [from(key, end.x - (ROW - end.y), ROW), wire];
    }

    if (row === "top") {
        return [from(key, 6, ROW), from(key, 7, ROW - 1), from(key, 7, end.y + end.x - 7), wire];
    }

    const { x, path } = pathBesideWires(row, wire);
    const cut = row === "mod" ? 3.1 : 1; // the lowest row has to turn early, because of a screw hole
    return [from(key, x - cut, ROW), from(key, x, ROW - cut), ...path];
}

/**
 * The lower rows go up side by side, first along the inner column and then along the wires. Returns how far the line of a
 * row is away from the middle of the inner column, and its way from there to its wire.
 */
function pathBesideWires(row: string, wire: Part): { x: number; path: Point[] } {
    const place = ROWS_BESIDE_WIRES.indexOf(row);
    const x = 6.6 + ROW_PITCH * place;
    const wireX = -1.5 - ROW_PITCH * (ROWS_BESIDE_WIRES.length - 1 - place);
    return { x, path: [corner(keyAt("inner", "mod"), x, wire, wireX), from(wire, wireX, -wireX), wire] };
}

/**
 * Leads the five long columns from the third row of keys to their wires. They run on the back, between the second and
 * the third row, and change to the front to cross the rows. The last column is already on the front.
 */
function drawColumnsToWires(): void {
    const inRow = keysIn(COLUMNS.map((column) => `${column}_top`));
    const last = inRow[inRow.length - 1];
    const lastPin = seenFrom(last, keyAt("index", "home").column);

    for (const [index, key] of inRow.entries()) {
        const pin = keyAt(COLUMNS[index], "home").column;
        const wire = wireOf(pin.net);
        const end = seenFrom(last, wire);
        const following = inRow.slice(index + 1);
        // On the front, all points of a line at 45 degrees have the same sum of x and y
        const sum = lastPin.x + lastPin.y + 1.2 * following.length;
        let start: Point = pin;

        if (following.length > 0) {
            const { x, y } = seenFrom(key, pin);
            const height = ROW + COLUMN_PITCH * (index + 1);
            const viaHeight = height + 0.28; // away from the line above
            const steps = following.flatMap((next, position) => jog(inRow[index + position], height, next, height));
            start = via(pin.net, from(last, sum - viaHeight, viaHeight));
            track(pin.net, BACK, [
                pin,
                from(key, x + y - height, height),
                ...steps,
                from(last, sum - viaHeight - 0.28, height),
                start,
            ]);
        }

        track(pin.net, FRONT, [start, from(last, sum - end.y, end.y), wire]);
    }
}

/** The inner column, with one bend between its highest switch and its wire. */
function drawInnerColumn(): void {
    const key = keyAt("inner", "home");
    const wire = wireOf(key.column.net);
    const [start, end] = [seenFrom(key, key.column), seenFrom(key, wire)];
    const slanted = Math.min(end.x - start.x, start.y - end.y);
    track(key.column.net, FRONT, [key.column, from(key, end.x - slanted, end.y + slanted), wire]);
}

/** The column and the row of the thumb key. */
function drawThumb(): void {
    const { x } = seenFrom(thumb, thumb.column);
    const columnWire = wireOf(thumb.column.net);
    track(thumb.column.net, FRONT, [thumb.column, corner(thumb, x, columnWire, 0), columnWire]);

    const row = padOf(thumb.diode, "1");
    const rowPlace = seenFrom(thumb, row);
    // On the right board, the other pad of the diode is in the way, so the line passes between it and the edge
    const height = IS_RIGHT ? 9.55 : rowPlace.y;
    const besideKey = from(thumb, -7, height - 1);

    // Up to the other rows, at 45 degrees past the screw hole
    const lastKey = keyAt("inner", "mod");
    const start = seenFrom(lastKey, besideKey);
    const rows = pathBesideWires("thumb", wireOf(row.net));
    const awayFromHole = 3.78;
    track(row.net, BACK, [
        row,
        from(thumb, rowPlace.x, height),
        from(thumb, -6, height),
        besideKey,
        from(lastKey, start.x, Math.min(start.y, start.x - awayFromHole)),
        from(lastKey, rows.x, rows.x - awayFromHole),
        ...rows.path,
    ]);
}

/** Joins the lights of all columns along the lowest row, and leads them to their wire along the top. */
function drawLightLine(): void {
    const inRow = keysIn(COLUMNS.map((column) => `${column}_mod`));
    const [near, far] = [Math.max(LIGHT.x, LIGHT_LINE), Math.min(LIGHT.x, LIGHT_LINE)];

    for (const [index, key] of inRow.slice(0, -1).entries()) {
        const next = inRow[index + 1];
        track("LED", FRONT, [from(key, near, LIGHT.y), ...jog(key, LIGHT.y, next, LIGHT.y), from(next, far, LIGHT.y)]);
    }

    const last = inRow[inRow.length - 1];
    const thumbLight = from(thumb, LIGHT.x, LIGHT.y);
    const end = seenFrom(last, thumbLight);
    // At 45 degrees, or on the right board turned like the thumb key, because of a hole of its switch
    const slope = IS_RIGHT ? Math.tan((Math.abs(thumb.angle - last.angle) * Math.PI) / 180) : 1;
    track("LED", FRONT, [
        from(last, near, LIGHT.y),
        from(last, end.x - (end.y - LIGHT.y) / slope, LIGHT.y),
        thumbLight,
    ]);

    const top = keyAt("index", "num");
    const wire = wireOf("LED");
    const wirePlace = seenFrom(top, wire);
    const height = -7;
    // On the right board, the light line of the index column has a gap, so the way up is the one of the middle column
    const start = IS_RIGHT ? keyAt("middle", "num") : top;
    const startHeight = seenFrom(start, from(top, 0, height)).y;
    track("LED", FRONT, [
        from(start, LIGHT_LINE, LIGHT.y),
        from(start, LIGHT_LINE, startHeight + 1),
        from(start, LIGHT_LINE + 1, startHeight),
        from(top, wirePlace.x - (wirePlace.y - height), height),
        wire,
    ]);

    if (start !== top) {
        track("LED", FRONT, [from(top, LIGHT_LINE, LIGHT.y), from(top, LIGHT_LINE, height)]);
    }
}

for (const key of keys.values()) {
    drawKey(key);
}

for (const column of COLUMNS) {
    drawColumn(column);
}

for (const row of ROWS) {
    drawRow(row);
}

drawColumnsToWires();
drawInnerColumn();
drawThumb();
drawLightLine();
area("5V", BACK, POWER_GAP);
write();
