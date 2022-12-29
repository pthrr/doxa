# Doxa firmware

![What each of the 58 keys types, alone and with Fn, with its column and row](render/layout.svg)

The program for the Raspberry Pi Pico in the keyboard, written in Rust with [Embassy](https://embassy.dev). It scans the
58 keys, debounces them and reports them over USB as a normal keyboard.

Set the keyboard layout of the computer to German (QWERTZ). USB sends positions, not letters, so another layout types
other characters.

The blue print is what a key does while Fn is held. Keys without it do the same as always. The small gray print is the
column and row in the key matrix: `c3 r1` is column 3, row 1. The log and the key tables in `src/keymap.rs` count the
same way.

The keyboard reports up to six keys at once, plus any number of modifiers such as Ctrl. With a seventh key, it reports
that they are too many, as the USB standard asks. Linux, for example, then keeps the keys it had until six or fewer are
left.

The light behind the keys is on by default. It starts once the computer has accepted the keyboard, and goes off while
the computer sleeps, because USB allows too little current for it then. The keyboard asks the computer for 400 mA. A USB
hub without its own power supply offers only 100 mA, so the whole keyboard may not work there. Plug it into the computer
or into a hub with a power supply.

## Layout

The digits, all letters except Ü, Ä and ß, and `, . -` are where a normal QWERTZ keyboard has them. The other 18 keys
cannot all keep their usual places, so the most frequent ones got the best places:

- The thumbs have the most frequent keys. Of all key presses in published logs, 10 to 16 % are Space, 6 to 7 % Backspace
  [1, 2, 3, 4] and about 4 % Shift [1]. In this repository, about 15 % of the characters need Shift.
- Shift and Space are on different thumbs, because German often needs a capital letter right after a space.
- Fn is next to Space, not Enter: hitting Fn by mistake does nothing, but Enter can send a message.
- Ctrl, Super, Alt and Shift are on the left and Fn is on the right, so all of them combine with the arrows.
- Ctrl, Super, Alt and AltGr are in their usual order and places.
- The rest is ordered by how often it occurs. Ü and Ä are the most frequent of the extra letters in German [5], and in
  this repository, the key ´ (mostly for backticks) comes before `<`, `+`, `#`, ß and `^`. So `^` needs Fn.

With Fn, the arrows are on H, J, K and L as in Vim. The keys above them go further in the same direction: Home, page
down, page up and End.

A key keeps what it did when you pressed it until you release it. So it does not matter if you release Fn or the arrow
first.

To move a key, change the tables in `src/keymap.rs`, then run `task render`. The tests check the places too, so change
them as well.

## Tasks

Run them inside the development shell (`nix develop`). From the repository root, they have the prefix `firmware:`, for
example `task firmware:pre`.

- `task build`: build the firmware for the Pico
- `task flash`: build it and write it to the Pico over USB
- `task log`: show the log of the keyboard and send it [commands](#commands). Ctrl-t q ends it.
- `task render`: redraw the picture above, for example after you changed `src/keymap.rs`
- `task test:integration`: run the tests of the library
- `task test:system`: run the firmware in an emulated Pico
- `task pre`: check lints and types, build, run the tests and check the formatting. Every commit runs it.
- `task test`: rerun `pre` on every change
- `task lint`: check only the lints and types
- `task format`: format the Rust, Markdown, YAML and script files
- `task update`: bump the Nix inputs, all crates and the packages of the tests. `embassy-usb` and `embassy-usb-logger`
  stay where they are, `Cargo.toml` says why.

## Tests

No test needs a Pico.

- `tests/integration/` checks the library on the computer. Where a rule holds for every set of keys or every sequence of
  scans, the tests try random ones or all of them, not only examples.
- `tests/system/` runs the finished program in [rp2040js](https://github.com/wokwi/rp2040js), an emulator of the Pico's
  chip. The tests press keys at the pins, send commands and read what arrives over USB: the reports of the keyboard and
  the log. They also check the light while the emulated computer sleeps or resets the USB port, and that the watchdog
  restarts a hanging program.
- The emulator needs a small patch, `tests/system/patches/rp2040js.patch`. If `task update` stops because the patch does
  not fit a new version, check first if that version still needs it.

The emulator cannot show ghost keys, wrong soldering, the temperature, the current that the light draws or how a real
computer treats the USB port. The message after a crash is not tested either, because nothing in the finished program
crashes on demand.

## Write the firmware to the Pico

Once per computer, allow access to the bootloader without root, then plug the Pico in again:

```sh
echo 'SUBSYSTEM=="usb", ATTRS{idVendor}=="2e8a", ATTRS{idProduct}=="0003", TAG+="uaccess"' |
  sudo tee /etc/udev/rules.d/60-picotool.rules
sudo udevadm control --reload
```

- The first time, hold the button BOOTSEL on the Pico while you plug it in, then run `task flash`.
- After that, `task flash` is enough. It sends `bootloader` to the serial port of the keyboard, which then restarts into
  the bootloader in its ROM.
- A broken firmware cannot damage that bootloader. If the keyboard does not react any more, start with BOOTSEL again.

## Commands

Besides the keyboard, the USB port offers a serial port. Open it with `task log`, type a command and press Enter:

- `help`: list the commands
- `keymap`: show what each key does, without and with Fn
- `status`: show the longest time between two scans since the last `status`, the key that has bounced most since the
  start, and the temperature. A key far ahead of the others has a failing switch.
- `light`: turn the light off, or on again. After the keyboard was unplugged, the light is on.
- `bootloader`: restart into the bootloader. `task flash` sends it too.

```
42.107 INFO keymap:
1     2     3     4     5                   6     7     8     9     0
Q     W     E     R     T                   Z     U     I     O     P
A     S     D     F     G     ´       Ü     H     J     K     L     Ö
Y     X     C     V     B     <       Ä     N     M     ,     .     -
Ctrl  Super Alt   Tab   Esc   Bksp    Fn    Enter AltGr +     #     ß
                              Shift   Space
```

Any program that may open your serial ports can send these commands. No command shows which keys you press or changes
what they do. Other lines are ignored, except that a single wrong word gets a hint.

## Log

The serial port also shows what happens to the keyboard. Each line starts with the seconds since the start:

```
0.010 INFO doxa keyboard started
```

- The log never shows which keys you press.
- If the firmware crashes, the Pico restarts by itself, and the log starts with the message of the crash. If the
  firmware hangs, a watchdog restarts it after one second.
- Without a reader, the first lines wait in the keyboard. When that buffer is full, new lines are dropped, so the log
  can have a gap after them.

The macros `info!`, `warn!` and `error!` of the crate `log` write to it from everywhere in the program.

## Breakpoints

For breakpoints, and for crashes before USB runs, you need a debug probe. A second Pico can be one:

1. Write `debugprobe_on_pico.uf2` from the [debugprobe releases](https://github.com/raspberrypi/debugprobe/releases) to
   the second Pico.
2. Connect it to the three debug pins of the keyboard's Pico, at the end opposite the USB socket. Solder the wires to
   them before the Pico goes onto the PCB.
3. Use `probe-rs` from the development shell, for example `probe-rs gdb --chip RP2040`. The watchdog pauses while the
   program is stopped.

## Files

- `src/lib.rs`: the library, everything that needs no hardware
    - `src/command.rs`: the commands, and how a line becomes one
    - `src/keymap.rs`: what each key does, alone and with Fn, its label, and the report for the pressed keys
    - `src/debounce.rs`: ignores the bouncing of the switches
- `src/main.rs`: the program: sets up the pins and starts one task per file
    - `src/keys.rs`: the scan loop and the watchdog
    - `src/usb.rs`: the USB port, shared by the keyboard and the serial port
    - `src/serial.rs`: the log, and the answers to the commands
    - `src/telemetry.rs`: the answer to `status`
    - `src/light.rs`: the light behind the keys
    - `src/matrix.rs`: reads the key matrix; no task of its own
- `tests/integration/`: the tests of the library; each file starts with what it checks
- `tests/system/`: the tests of the program, in TypeScript
    - `tests/system/pico.ts`: the emulated Pico with its keys and its USB port
- `scripts/render.mts`: draws `render/layout.svg` from the key tables in `src/keymap.rs` and the places of the keys in
  `../ergogen_v4/board/points/points.yaml`. It stops with an error if the two do not fit together.
- `build.rs`: tells Cargo about the linker script below
- `linker/memory.x`: where the flash and the RAM of the Pico are, and the place for the message of a crash

The pins in `src/main.rs` have to match the nets in `../ergogen_v4/doxa/config.yaml`: columns on GPIO0 to GPIO13, rows
on GPIO14 to GPIO19, and the light on GPIO28.

## References

Only excerpts of these were read.

1. R. W. Soukoreff, I. S. MacKenzie (2003): Input-based language modelling in the design of high performance text input
   techniques. [Paper](https://www.yorku.ca/mack/gi03.html)
2. Text entry systems: mobility, accessibility, universality (2007).
   [Chapter](https://faculty.washington.edu/wobbrock/pubs/text-07.pdf)
3. Shared data set for free-text keystroke dynamics authentication (2021).
   [Preprint](https://www.preprints.org/manuscript/202105.0255/v1/download)
4. D. Stenberg (2015): One year and 6.76 million key-presses later.
   [Post](https://daniel.haxx.se/blog/2015/08/19/one-year-and-6-76-million-key-presses-later/)
5. Wikipedia: Buchstabenhäufigkeit. [Article](https://de.m.wikipedia.org/wiki/Buchstabenh%C3%A4ufigkeit)
