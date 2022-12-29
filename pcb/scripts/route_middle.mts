/**
 * Draws the tracks of the middle board: reads it from Ergogen and writes it with its tracks to boards/.
 *
 * Usage: node scripts/route_middle.mts
 *
 * The pins of the Pico are chosen in the order of the wires beside it, so no lines cross and the board needs no vias. On
 * the back are the lines of the keys, and 5V and LED from one side to the other. On the front are the GND area, the
 * lines to the resistors of the rows, and three other short lines. `task check` finds mistakes.
 *
 * All places are given in mm from the middle of the Pico: x to the outside, on the left as on the right, and y down.
 */
import { find, openBoard, type Pad, type Part, type Point } from "./drawing.mts";

type Side = -1 | 1;

const LEFT = -1;
const RIGHT = 1;
const FRONT = "F.Cu";
const BACK = "B.Cu";
const POWER_WIDTH = 0.4; // for 5V and LED, which carry the current of all lights
const HALF_PITCH = 1.27; // from a pin of the Pico to the gap beside it

// From the lowest wire up
const LEFT_COLUMNS = [14, 13, 12, 11, 10, 9, 8];
const RIGHT_COLUMNS = [17, 18, 19, 20, 21, 22, 26];
// Each row runs through the gap below or above its pin, whichever is closer to the height of its wires
const ROWS_BELOW_PIN = [5, 4, 3, 2];
const ROWS_ABOVE_PIN = [7, 6];

// The underside of the Pico has bare contacts here, each spot from corner to corner, as in KiCad's footprint for the Pico
const CONTACTS = [
    [-1.95, -25.25, 1.95, -23.33],
    [-0.95, -21.95, 0.95, -20.05],
    [-3.45, -18.45, -1.55, -10.05],
    [0.05, -5.95, 1.95, -4.05],
];

const { parts, track, area, keepFree, write } = openBoard("pcb_m");
const pico = findPart("Pico");
const transistor = findPart("SOT-23");
const button = findPart("SW_TS-1187A");

function findPart(kind: string): Part {
    return find(parts, kind, (part) => part.kind === kind);
}

function at(side: Side, x: number, y: number): Point {
    return { x: pico.x + side * x, y: pico.y + y };
}

/** The reverse of `at`. */
function seenFrom(side: Side, { x, y }: Point): Point {
    return { x: side * (x - pico.x), y: y - pico.y };
}

function wireOf(net: string, side: Side): Point {
    return find(
        parts,
        `a wire for ${net} on side ${side}`,
        (part) => part.kind === "Wire" && part.pads[0].net === net && seenFrom(side, part).x > 0,
    );
}

/** A pin of the Pico. It has a pad on the front around its hole, at the same place. */
function pinOf(net: string): Pad {
    const pin = pico.pads.find((pad) => pad.net === net);

    if (!pin) {
        throw new Error(`the Pico has no pin for ${net}`);
    }

    return pin;
}

function padOn(part: Part, net: string): Pad {
    return find(part.pads, `a pad for ${net} on a ${part.kind}`, (pad) => pad.net === net);
}

/** Straight on from `start`, and at 45 degrees into `end`. */
function straightThenSlanted(side: Side, start: Point, end: Point): Point[] {
    const [from, to] = [seenFrom(side, start), seenFrom(side, end)];
    const slanted = Math.abs(to.y - from.y);
    return [start, at(side, to.x + Math.sign(from.x - to.x) * slanted, from.y), end];
}

/** The columns of one side, from the wires to the pins, with one bend each. */
function drawColumns(side: Side, columns: number[]): void {
    for (const column of columns) {
        const net = `GPIO${column}`;
        const [wire, pin] = [wireOf(net, side), pinOf(net)];
        const [start, end] = [seenFrom(side, wire), seenFrom(side, pin)];
        const width = start.x - end.x;

        if (end.y - start.y > width) {
            // This pin is further down than to the side, so the straight part goes down
            track(net, BACK, [wire, at(side, start.x, end.y - width), pin]);
        } else {
            track(net, BACK, straightThenSlanted(side, wire, pin));
        }
    }
}

/** A row, straight across under the Pico from wire to wire, with a short piece from its pin. */
function drawRow(row: number, toGap: number): void {
    const net = `GPIO${row}`;
    const pin = pinOf(net);
    const { x, y } = seenFrom(LEFT, pin);
    const gap = y + toGap;

    const half = (side: Side): Point[] => {
        const wire = wireOf(net, side);
        const place = seenFrom(side, wire);
        return [wire, at(side, place.x - Math.abs(place.y - gap), gap)];
    };
    track(net, BACK, [...half(LEFT), ...half(RIGHT).reverse()]);
    track(net, BACK, [pin, at(LEFT, x - HALF_PITCH, gap)]);
}

/** On the front, from the left wire of a row straight to the resistor that pulls it down. */
function drawPulldown(row: number): void {
    const net = `GPIO${row}`;
    const isPulldown = (part: Part): boolean => part.kind === "R_0805" && part.pads.some((pad) => pad.net === net);
    track(net, FRONT, [wireOf(net, LEFT), padOn(find(parts, `a resistor for ${net}`, isPulldown), net)]);
}

/** 5V and LED, between the wires on both sides. Both have to stay away from the upper screw holes. */
function drawPower(): void {
    const powerGap = seenFrom(LEFT, pinOf("GPIO2")).y - HALF_PITCH;
    const lightGap = seenFrom(LEFT, pinOf("GPIO1")).y - HALF_PITCH;

    const halfOfPower = (side: Side): Point[] => {
        const wire = wireOf("5V", side);
        const { y } = seenFrom(side, wire);
        return [wire, at(side, 10.4 + y - powerGap, y), at(side, 10.4, powerGap)];
    };
    track("5V", BACK, [...halfOfPower(LEFT), ...halfOfPower(RIGHT).reverse()], POWER_WIDTH);

    const halfOfLight = (side: Side): Point[] => {
        const wire = wireOf("LED", side);
        const { x, y } = seenFrom(side, wire);
        const step = 0.45; // to the middle between the holes for the USB socket
        return [
            wire,
            at(side, x - (y - lightGap), lightGap),
            at(side, 5, lightGap),
            at(side, 5 - step, lightGap + step),
        ];
    };
    track("LED", BACK, [...halfOfLight(LEFT), ...halfOfLight(RIGHT).reverse()], POWER_WIDTH);
}

/** The transistor of the light, and 5V from the Pico to its right wire. */
function drawLight(): void {
    const pin = pinOf("GPIO1");
    const gate = padOn(transistor, "GPIO1");
    const [start, end] = [seenFrom(LEFT, pin), seenFrom(LEFT, gate)];
    track("GPIO1", FRONT, [pin, at(LEFT, 12.2, start.y), at(LEFT, 12.2 + start.y - end.y, end.y), gate]);

    const drain = padOn(transistor, "LED");
    const wire = wireOf("LED", LEFT);
    const [from, to] = [seenFrom(LEFT, drain), seenFrom(LEFT, wire)];
    track("LED", FRONT, [drain, at(LEFT, to.x, from.y + to.x - from.x), wire], POWER_WIDTH);

    // Above and to the right of the screw hole
    const usb = pinOf("5V");
    const power = wireOf("5V", RIGHT);
    const { y } = seenFrom(RIGHT, usb);
    const place = seenFrom(RIGHT, power);
    const x = 20.3;
    track(
        "5V",
        FRONT,
        [usb, at(RIGHT, x - 1, y), at(RIGHT, x, y + 1), at(RIGHT, x, place.y - (place.x - x)), power],
        POWER_WIDTH,
    );
}

/** The reset button, from its pin down beside the other pins, and between the lower screw holes. */
function drawReset(): void {
    const pin = pinOf("RST");
    const { x, y } = seenFrom(RIGHT, pin);
    const pads = button.pads.filter(({ net }) => net === "RST");
    const inside = x - 1.6;
    const belowPico = 26;
    track("RST", FRONT, [
        pin,
        at(RIGHT, inside + 0.8, y),
        at(RIGHT, inside, y + 0.8),
        at(RIGHT, inside, belowPico),
        at(RIGHT, 0, belowPico + inside),
        at(RIGHT, 0, seenFrom(RIGHT, pads[0]).y),
    ]);
    track("RST", FRONT, pads);
}

drawColumns(LEFT, LEFT_COLUMNS);
drawColumns(RIGHT, RIGHT_COLUMNS);

for (const row of ROWS_BELOW_PIN) {
    drawRow(row, HALF_PITCH);
}

for (const row of ROWS_ABOVE_PIN) {
    drawRow(row, -HALF_PITCH);
}

for (const row of [...ROWS_BELOW_PIN, ...ROWS_ABOVE_PIN]) {
    drawPulldown(row);
}

drawPower();
drawLight();
drawReset();
area("GND", FRONT);

for (const [left, top, right, bottom] of CONTACTS) {
    keepFree(FRONT, at(RIGHT, left, top), at(RIGHT, right, bottom));
}

write();
