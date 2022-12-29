/**
 * - A command works when it is typed letter by letter.
 * - `help` names every command, `keymap` shows the keys, and `status` how the keyboard is doing.
 * - Without `status`, the log has no such lines.
 * - A wrong word gets a hint.
 * - A terminal that sends the whole log back causes no further answer.
 *
 * restart.test.ts checks the command `bootloader`.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Pico } from "./pico.ts";

const PACKET = 60; // bytes that surely fit into one USB packet

let pico: Pico;

/** Sends a text in parts, and returns what the keyboard logs because of it. */
function ask(text: string, partLength = PACKET): string {
    pico.log = "";

    for (let start = 0; start < text.length; start += partLength) {
        pico.send(text.slice(start, start + partLength));
        pico.run(1);
    }

    pico.run(20);
    return pico.log;
}

beforeEach(() => {
    pico = new Pico();
    pico.run(30);
});

test("shows the keymap, typed letter by letter", () => {
    const lines = ask("keymap\r", 1).split("\r\n");

    assert.match(lines[0], /^\d\.\d{3} INFO keymap:$/);
    assert.match(lines[2], /^Q {5}W {5}E {5}R {5}T +Z {5}U {5}I {5}O {5}P/);
    assert.equal(lines.length, 15);
});

test("lists the commands", () => {
    const names = [...ask("help\n").matchAll(/INFO (\w+): /g)].map(([, name]) => name);

    assert.deepEqual(names, ["help", "keymap", "status", "light", "bootloader"]);
});

test("shows how the keyboard is doing, but only on request", () => {
    const key = { column: 3, row: 1 };
    pico.press(key);
    pico.run(2);
    pico.release(key);
    pico.run(100);
    assert.match(pico.log, /^\d\.\d{3} INFO doxa keyboard started\r\n$/);

    const answer = ask("status\n");
    assert.match(answer, /INFO longest time between two scans: \d+ us\r\n/);
    assert.match(answer, /INFO most bounces: 1, by the key in column 3, row 1\r\n/);
    assert.match(answer, /temperature: /);
});

test("gives a hint for a wrong word", () => {
    assert.match(ask("keympa\n"), /^\d\.\d{3} WARN unknown command, try help\r\n$/);
});

test("does not answer its own log", () => {
    const answers = ask("help\nkeymap\nstatus\nkeympa\n");

    assert.match(answers, /INFO keymap:/);
    assert.match(answers, /WARN unknown command/);
    assert.equal(ask(answers), "");
});
