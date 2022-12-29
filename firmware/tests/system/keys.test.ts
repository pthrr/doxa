/**
 * - The Pico starts as a keyboard with a serial port, and its log says so.
 * - A key in every column and every row arrives at the computer with its code.
 * - A contact of 2 ms types nothing.
 * - With Fn, a key arrives with its second code, and keeps it when Fn is released first.
 * - Seven keys at once are too many. With six left, they arrive again.
 * - The log shows nothing about the pressed keys.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Pico } from "./pico.ts";

/** One key for each column, together also one for each row. The codes are those of the USB standard for keyboards. */
const KEYS = [
    { name: "1", column: 0, row: 4, report: [0, 0x1e] },
    { name: "W", column: 1, row: 3, report: [0, 0x1a] },
    { name: "D", column: 2, row: 2, report: [0, 0x07] },
    { name: "V", column: 3, row: 1, report: [0, 0x19] },
    { name: "Esc", column: 4, row: 0, report: [0, 0x29] },
    { name: "<", column: 5, row: 1, report: [0, 0x64] },
    { name: "Shift", column: 6, row: 5, report: [0x02] },
    { name: "0", column: 7, row: 4, report: [0, 0x27] },
    { name: "O", column: 8, row: 3, report: [0, 0x12] },
    { name: "K", column: 9, row: 2, report: [0, 0x0e] },
    { name: "M", column: 10, row: 1, report: [0, 0x10] },
    { name: "Enter", column: 11, row: 0, report: [0, 0x28] },
    { name: "Ü", column: 12, row: 2, report: [0, 0x2f] },
    { name: "Space", column: 13, row: 5, report: [0, 0x2c] },
];
const LEFT_CTRL = { column: 0, row: 0 };
const FN = { column: 12, row: 0 };
const H = { column: 11, row: 2 };
const LEFT_ARROW = [0, 0x50];
const NOTHING = [0];

/** Long enough for the debouncing and for the computer to fetch the report. */
const TAP = 10;

let pico: Pico;

beforeEach(() => {
    pico = new Pico();
    pico.run(30);
    pico.takeReports();
});

test("starts as a keyboard with a serial port", () => {
    const [keyboard, serialControl, serialData] = ["3/1/1", "2/2/0", "10/0/0"];

    assert.deepEqual(pico.interfaces, [keyboard, serialControl, serialData]);
    assert.match(pico.log, /^\d\.\d{3} INFO doxa keyboard started\r\n$/);
});

test("reports a key in every column and row, and writes none to the log", () => {
    const log = pico.log;

    for (const key of KEYS) {
        pico.press(key);
        pico.run(TAP);
        pico.release(key);
        pico.run(TAP);

        assert.deepEqual(pico.takeReports(), [key.report, NOTHING], key.name);
    }

    assert.equal(pico.log, log);
});

test("ignores a contact of 2 ms", () => {
    pico.press(KEYS[3]);
    pico.run(2);
    pico.release(KEYS[3]);
    pico.run(TAP);

    assert.deepEqual(pico.takeReports(), []);
});

test("keeps the arrow when Fn is released first", () => {
    pico.press(FN);
    pico.run(TAP);
    pico.press(H);
    pico.run(TAP);
    pico.release(FN);
    pico.run(TAP);
    assert.deepEqual(pico.takeReports(), [LEFT_ARROW]);

    pico.release(H);
    pico.run(TAP);
    assert.deepEqual(pico.takeReports(), [NOTHING]);
});

test("reports seven keys as too many, but still their modifiers", () => {
    const [first, ...six] = KEYS.filter(({ name }) => name !== "Shift").slice(0, 7);
    const sixCodes = six.map(({ report }) => report[1]);
    pico.press(...six);
    pico.run(TAP);
    pico.press(first);
    pico.run(TAP);
    pico.press(LEFT_CTRL);
    pico.run(TAP);
    pico.release(first);
    pico.run(TAP);

    assert.deepEqual(pico.takeReports(), [
        [0, ...sixCodes],
        [0, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, ...sixCodes],
    ]);
});
