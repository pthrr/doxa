# Doxa

Doxa is a unibody split keyboard: 58 keys in two angled, tilted halves on a single base, driven by one Raspberry Pi
Pico. Its key layout is German (QWERTZ). This repository contains everything you need to build it: the circuit boards, a
3D-printed case, wooden palm rests and the firmware.

## Folders

- [`ergogen_v4/`](ergogen_v4/README.md): the keyboard design, from the key positions to the parts list. Ergogen turns it
  into board outlines and circuit boards without tracks.
- [`pcb/`](pcb/README.md): the finished circuit boards. Scripts copy them from `ergogen_v4/` and draw the tracks.
- [`case/`](case/README.md): the 3D-printed case, which sets the tilt of the keyboard
- [`rest/`](rest/README.md): the wooden palm rests, which continue the shape and tilt of the case
- [`examples/`](examples/README.md): details of the case as small models of their own
- [`firmware/`](firmware/README.md): the program for the Pico, written in Rust

As far as possible, every value is defined in one place. A folder that needs data from another folder reads it there,
and every folder builds only into itself. Two folders work on copies on purpose: `pcb/`, because Ergogen would overwrite
the tracks, and `examples/`, whose models stand on their own.

## Build the keyboard

1. **Order the boards.** [JLCPCB makes them](pcb/README.md#order-the-boards) and solders the small parts. Buy the
   [remaining parts](ergogen_v4/README.md#parts) and the
   [small hardware for the case](case/README.md#print-and-assemble) yourself.
2. **Flash the Pico.** [Write the firmware](firmware/README.md#flash-the-pico) while the Pico is still loose. If you
   want to use a debug probe, [solder its wires](firmware/README.md#breakpoints) now as well: once the Pico is on the
   board, it is too late.
3. **Solder the switches, the Pico and the wires**, as described under [assembly](ergogen_v4/README.md#assembly).
4. **Print and assemble the case**, then [screw the boards onto it](case/README.md#print-and-assemble).
5. **Fit the keycaps** and set the keyboard layout of your computer to [German](firmware/README.md#layout).
6. **Make the palm rests.** [Have them milled](rest/README.md#make-the-palm-rests) from solid wood.

## Tasks

You need Linux on x86-64 or ARM64, and [Nix](https://nixos.org/download/) with flakes enabled: add the line
`experimental-features = nix-command flakes` to `~/.config/nix/nix.conf`. The development shell provides the other tools
in pinned versions; only opening a board in KiCad [needs one more](pcb/README.md#tasks). Enter the shell in the root of
the repository:

```sh
nix develop
```

These tasks cover the whole repository:

- `task`: list all tasks, including those of the folders
- `task build`: rebuild the design, the case, the palm rests, the examples and the firmware, as far as they have
  changed. The tracks in `pcb/` are drawn separately, by `task pcb:copy`.
- `task render`: redraw the pictures in the READMEs
- `task pre`: check types, run the linters, build, check the boards, run the tests and check the formatting
- `task test`: keep running, and repeat `pre` on every change
- `task format`: format all files that `pre` checks
- `task lint`: only check types and run the linters
- `task clean`: delete installed packages, compiled files, reports and order files. The next build takes longer.
- `task update`: update the flake inputs, packages and crates to their newest versions

Each folder also has tasks of its own, listed in its README. Run them inside the folder, or from the root with a prefix:
`task build` in `case/` is `task case:build` in the root. The prefix is the name of the folder, except for
`ergogen_v4/`, where it is `ergogen:`.

## Commits

The first time you enter the development shell, it installs a commit hook. The hook looks for small mistakes such as
trailing whitespace, then runs `task pre`. If anything fails, the commit stops:

- **Wrong formatting:** run `task format`, stage the files and commit again.
- **The board check fails after a design change:** run `task pcb:copy`, stage the boards and commit again. Boards that
  you have saved in KiCad [need more work](pcb/README.md#when-the-design-changes).
- **The hook changed files:** stage them and commit again. This happens after a change to the design, the case, the palm
  rests or the examples, because `pre` rebuilds the generated files to match their sources.

OpenSCAD writes slightly different files on every build, even if the shape is the same. The printable files can
therefore change once in a fresh clone. The same happens if you build them inside their folder, because the root keeps
its own record of what is up to date and builds them again. To avoid that, build from the root, for example with
`task case:build`.
