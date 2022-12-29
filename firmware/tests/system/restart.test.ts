/**
 * - If the firmware hangs, the watchdog restarts it after about a second. The log says so, and the keys work again.
 * - The command `bootloader` starts the bootloader in the ROM. Other text does nothing.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Pico } from "./pico.ts";

let pico: Pico;

beforeEach(() => {
    pico = new Pico();
    pico.run(30);
});

test("restarts after it hung", () => {
    pico.hang();
    pico.run(900);
    assert.equal(pico.restarts, 0);

    pico.log = "";
    pico.run(200);
    assert.equal(pico.restarts, 1);
    assert.match(pico.log, /INFO doxa keyboard started\r\n.*WARN it hung before, and the watchdog restarted it\r\n$/);

    pico.takeReports();
    pico.press({ column: 4, row: 2 });
    pico.run(10);
    assert.deepEqual(pico.takeReports(), [[0, 0x0a]]);
});

test("starts the bootloader on command only", () => {
    pico.send("boot\n");
    pico.run(20);
    assert.equal(pico.restarts, 0);

    pico.send("bootloader\n");
    pico.run(20);
    assert.ok(pico.isInBootloader);
});
