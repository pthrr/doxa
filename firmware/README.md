# Doxa firmware

![What each of the 58 keys types, alone and with Fn, with its column and row](render/layout.svg)

This is the program for the Raspberry Pi Pico in the keyboard, written in Rust with [Embassy](https://embassy.dev). It
scans the 58 keys, debounces them, reports them over USB as a standard keyboard, and controls the backlight.

In the picture, the large label is what a key types on its own, and the small blue one what it does while you hold Fn.
Keys without a blue label do the same with Fn. The gray text is the position in the key matrix: `c3 r1` is column 3,
row 1. The log and the key tables in `src/keymap.rs` use the same numbers.

## Layout

Set the keyboard layout of your computer to German (QWERTZ). USB transmits key positions, not letters, so any other
layout types different characters.

The digits, the punctuation keys `, . -` and all letters except Ü, Ä and ß are where a normal QWERTZ keyboard has them.
The other 18 keys cannot all keep their usual places, so the most frequent ones get the best places:

- The thumbs get the most frequent keys. In published typing logs, Space makes up 10 to 16 % of all key presses,
  Backspace 6 to 7 % [1, 2, 3, 4] and Shift about 4 % [1]. In this repository, about 15 % of the characters need Shift.
- Shift and Space are on different thumbs, because German often needs a capital letter right after a space.
- Fn is next to Space, and Enter is further away. Hitting Fn by mistake does nothing, but Enter can send a message.
- Ctrl, Super, Alt and Shift are on the left and Fn is on the right, so you can combine all of them with the arrows.
- Ctrl, Super, Alt and AltGr keep their usual order and places.
- The remaining keys are ordered by frequency. Ü and Ä are the most frequent of the extra letters in German [5]. In the
  files of this repository, ´ (mostly for backticks) is more frequent than `<`, `+`, `#`, ß and `^`. There is no room
  left for `^`, so it needs Fn.

With Fn, the arrows are on H, J, K and L, as in Vim. The keys above them go further in the same direction: Home, Page
Down, Page Up and End.

A key keeps its function from the moment you press it until you release it. It does not matter whether you release Fn or
the arrow first.

To move a key, change the tables in `src/keymap.rs` and run `task render`. The tests in `tests/` check the key
positions, so update them as well. Then run `task pre` and `task flash`.

## Behavior

- **Many keys at once:** the keyboard reports up to six keys at once, plus any number of modifiers such as Ctrl. From
  the seventh key on, it reports an overflow, as the USB standard requires. Linux, for example, then ignores further
  changes until six or fewer keys are pressed.
- **Backlight:** it is on by default. It turns on once the computer has accepted the keyboard, and off while the
  computer sleeps, because USB then allows too little current.
- **USB hubs:** the keyboard requests 400 mA, but a hub without its own power supply offers only 100 mA. The whole
  keyboard may not work there, so plug it into the computer or a powered hub.

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `firmware:`.

- `task build`: build the firmware for the Pico
- `task flash`: build the firmware and [write it to the Pico](#flash-the-pico) over USB
- `task log`: show the [log](#log) of the keyboard and send it [commands](#commands). To quit, press Ctrl-t, then q.
- `task render`: redraw the picture above, for example after a change to `src/keymap.rs`
- `task test:integration`: run the tests of the library
- `task test:system`: run the firmware in an emulated Pico
- `task pre`: run the linters, check types, build, run the tests and check the formatting
- `task test`: keep running, and repeat `pre` on every change
- `task lint`: only run the linters and check types
- `task format`: format the Rust, Markdown, YAML and script files
- `task clean`: delete the compiled files and the packages of the emulator tests
- `task update`: update the Nix inputs, the crates and the packages of the tests. `embassy-usb` and `embassy-usb-logger`
  stay at their versions, for the reason given in `Cargo.toml`.

## Flash the Pico

Each computer needs this setup once:

1. Allow access to the bootloader of the Pico without root:

    ```sh
    echo 'SUBSYSTEM=="usb", ATTRS{idVendor}=="2e8a", ATTRS{idProduct}=="0003", TAG+="uaccess"' |
      sudo tee /etc/udev/rules.d/60-picotool.rules
    sudo udevadm control --reload
    ```

2. Make sure that you may open serial ports. Otherwise `task log` and `task flash` fail with "Permission denied". On
   most distributions, you have to be in the group `dialout`: run `sudo usermod -aG dialout "$USER"` and log in again.

To write the firmware for the first time, hold the BOOTSEL button on the Pico while you plug it in, then run
`task flash`.

From then on, `task flash` is enough. It sends the command `bootloader` to the serial port of the keyboard, which then
restarts into its bootloader.

The bootloader is stored in the ROM of the Pico, so broken firmware cannot damage it. If the keyboard stops responding,
start again with BOOTSEL. In the finished keyboard, you do not have to unplug it: hold BOOTSEL while you press the reset
button on the middle board.

## Commands

Besides the keyboard, the USB port provides a serial port. Open it with `task log`, type a command and press Enter:

- `help`: list the commands
- `keymap`: show what each key does, without and with Fn
- `status`: show the longest time between two scans since the last `status`, the key that has bounced most since the
  start, and the temperature. If the same key keeps coming up with a high count, its switch is probably failing.
- `light`: turn the backlight off, or on again. The keyboard does not remember this: after you plug it in, the backlight
  is on again.
- `bootloader`: restart into the bootloader, as `task flash` does

For example, the answer to `keymap` starts like this:

```
42.107 INFO keymap:
1     2     3     4     5                   6     7     8     9     0
Q     W     E     R     T                   Z     U     I     O     P
A     S     D     F     G     ´       Ü     H     J     K     L     Ö
Y     X     C     V     B     <       Ä     N     M     ,     .     -
Ctrl  Super Alt   Tab   Esc   Bksp    Fn    Enter AltGr +     #     ß
                              Shift   Space
```

Any program with access to your serial ports can send these commands. None of them reveals what you type or changes what
the keys do. The keyboard answers an unknown word with a hint and ignores all other input.

## Log

The serial port also shows what happens inside the keyboard. Each line starts with the seconds since the start:

```
0.010 INFO doxa keyboard started
```

- The log never shows what you type.
- After a crash, the Pico restarts by itself, and the log then contains the message of the crash. If the firmware hangs,
  a watchdog restarts it after one second.
- While nobody reads the log, the first lines wait in a buffer. Once it is full, new lines are dropped, so the log can
  have a gap after the first lines.

To write to the log, use the macros `info!`, `warn!` and `error!` of the crate `log` anywhere in the program.

## Tests

None of the tests needs a Pico:

- `tests/integration/` checks the library on your computer. Where a rule must hold for every set of keys or every
  sequence of scans, the tests try random ones or all of them, not just examples.
- `tests/system/` runs the finished program in [rp2040js](https://github.com/wokwi/rp2040js), an emulator of the Pico's
  chip. The tests press keys at the pins, send commands, and read the key reports and the log from USB. They also check
  the backlight while the emulated computer sleeps or resets the USB port, and that the watchdog restarts a program that
  hangs.

The emulated rows take 2 µs to discharge after their column turns off, more than twice the
[calculated 0.8 µs](../ergogen_v4/README.md#rows) of the real ones. If the firmware reads the next column too early, a
key also types its neighbor, and the tests fail.

The emulator does not cover how fast the real rows discharge, how warm the chip gets, how much current the backlight
draws, how a real computer treats the USB port, or the solder joints. The message after a crash is not tested, because
nothing in the finished program crashes on demand.

The emulator needs a small patch, `tests/system/patches/rp2040js.patch`. If `task update` stops because the patch does
not fit a new version, first check whether that version still needs it.

## Breakpoints

For breakpoints, and to investigate crashes before USB is running, you need a debug probe. A second Pico can serve as
one:

1. Write `debugprobe_on_pico.uf2` from the [debugprobe releases](https://github.com/raspberrypi/debugprobe/releases) to
   the second Pico.
2. Connect it to the three debug pins of the keyboard's Pico, at the end opposite the USB socket. Solder the wires to
   these pins before you mount the Pico on the board.
3. Use `probe-rs` from the development shell, for example `probe-rs gdb --chip RP2040`. The watchdog pauses while the
   program is stopped.

## Files

- `src/lib.rs`: the library, with everything that needs no hardware
    - `src/command.rs`: the commands, and how a line of input becomes one
    - `src/keymap.rs`: what each key does, alone and with Fn, its label, and the report for the pressed keys
    - `src/debounce.rs`: filters out the bouncing of the switches
- `src/main.rs`: the program, which sets up the pins and starts one Embassy task per file below, except for `matrix.rs`
    - `src/keys.rs`: the scan loop and the watchdog
    - `src/usb.rs`: the USB port, which the keyboard and the serial port share
    - `src/serial.rs`: the log and the commands
    - `src/telemetry.rs`: the answer to `status`
    - `src/light.rs`: the backlight
    - `src/matrix.rs`: reads the key matrix
- `tests/integration/`: the tests of the library. Each file starts with a list of what it checks.
- `tests/system/`: the tests of the program, in TypeScript
    - `tests/system/pico.ts`: the emulated Pico with its keys and its USB port
- `scripts/render.mts`: draws `render/layout.svg` from the key tables in `src/keymap.rs`, the pins in `src/main.rs` and
  the key positions in `../ergogen_v4/board/points/points.yaml`. It stops with an error if they do not match.
- `build.rs`: tells Cargo about the linker script
- `linker/memory.x`: the linker script, which defines where the flash and RAM of the Pico are, and where the message of
  a crash is kept

The pins in `src/main.rs` must match the nets in `../ergogen_v4/doxa/config.yaml`:

| Pins                     | Use           |
| ------------------------ | ------------- |
| GPIO8 to GPIO14          | left columns  |
| GPIO17 to GPIO22, GPIO26 | right columns |
| GPIO2 to GPIO7           | rows          |
| GPIO1                    | backlight     |

The pins follow the order of the wires beside the Pico, so that the lines between them do not cross.

## References

1. R. W. Soukoreff, I. S. MacKenzie (2003): Input-based language modelling in the design of high performance text input
   techniques. [Paper](https://www.yorku.ca/mack/gi03.html)
2. Text entry systems: mobility, accessibility, universality (2007).
   [Chapter](https://faculty.washington.edu/wobbrock/pubs/text-07.pdf)
3. Shared data set for free-text keystroke dynamics authentication (2021).
   [Preprint](https://www.preprints.org/manuscript/202105.0255/v1/download)
4. D. Stenberg (2015): One year and 6.76 million key-presses later.
   [Post](https://daniel.haxx.se/blog/2015/08/19/one-year-and-6-76-million-key-presses-later/)
5. Wikipedia: Buchstabenhäufigkeit. [Article](https://de.m.wikipedia.org/wiki/Buchstabenh%C3%A4ufigkeit)
