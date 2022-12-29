/**
 * - The light is off until the computer has accepted the keyboard. Then it is on.
 * - The command `light` turns it off, or on again.
 * - It is off while the computer sleeps. After that, it is as before.
 * - It is off after the computer resets the USB port, until the computer accepts the keyboard again.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Pico } from "./pico.ts";

let pico: Pico;

function toggle(): string {
    pico.log = "";
    pico.send("light\n");
    pico.run(5);
    return pico.log;
}

beforeEach(() => {
    pico = new Pico();
    pico.run(30);
});

test("comes on once the computer has accepted the keyboard", () => {
    const fresh = new Pico();
    let waited = 0;

    while (!fresh.isAccepted && waited < 30) {
        assert.ok(!fresh.isLit, `lit after ${waited} ms`);
        fresh.run(0.1);
        waited += 0.1;
    }

    assert.ok(waited > 1 && waited < 30, `accepted after ${waited} ms`);
    fresh.run(1);
    assert.ok(fresh.isLit);
});

test("goes off and on again on command", () => {
    assert.match(toggle(), /^\d\.\d{3} INFO light: off\r\n$/);
    assert.ok(!pico.isLit);

    assert.match(toggle(), /^\d\.\d{3} INFO light: on\r\n$/);
    assert.ok(pico.isLit);
});

test("is off while the computer sleeps", () => {
    pico.sleep();
    pico.run(1);
    assert.ok(!pico.isLit);

    pico.wake();
    pico.run(1);
    assert.ok(pico.isLit);
});

test("stays off after the computer wakes, if it was turned off before", () => {
    toggle();
    pico.sleep();
    pico.run(1);
    pico.wake();
    pico.run(1);
    assert.ok(!pico.isLit);
});

test("is off after a reset of the USB port", () => {
    assert.ok(pico.isLit);
    pico.resetUsb();
    pico.run(15);
    assert.ok(!pico.isLit);
});
