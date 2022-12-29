# doxa

Doxa is a one-piece split keyboard with 58 keys and a Raspberry Pi Pico. This repository holds everything to build it:
the boards, a 3D-printed case that tilts them, palm rests, and the firmware.

## Folders

Every value has one home. A folder that needs data from another one reads it there instead of copying it, and builds
only into itself. Two folders work on copies on purpose: `pcb/`, where tracks are drawn by hand in copies of the boards,
and `examples/`, where new versions of a part are tried before one of them is copied into the design.

- [`ergogen_v4/`](ergogen_v4/README.md): the keyboard design. `board/` holds the DXF outlines and the `pcb_l`, `pcb_m`
  and `pcb_r` KiCad boards.
- [`pcb/`](pcb/README.md): the boards with their tracks, drawn in KiCad. `task pcb:copy` copies them from `ergogen_v4/`,
  and `task pcb:check` compares them with it.
- [`case/`](case/README.md): the 3D-printed case, built from the outlines. `model/case.scad` sets the tilt of the
  keyboard, and `build/` holds the printable files.
- [`rest/`](rest/README.md): the wooden palm rests, which follow the outline and the tilt of the case. `build/` holds
  the files for milling them and for a test print.
- [`examples/`](examples/README.md): small test prints in versions, so far of the joint between the halves of the case
  and of a standoff
- [`firmware/`](firmware/README.md): the program for the Raspberry Pi Pico, in Rust. Its tests need no Pico.

## Tasks

Run them inside the development shell, which provides every tool in the pinned version. Enter it in the root of the
repository:

```sh
nix develop
```

- `task`: list all tasks, those of the folders included
- `task build`: build every folder that changed, in the right order
- `task render`: redraw the pictures in the READMEs of the folders
- `task pre`: check types and lints, build, run the tests and check the formatting
- `task test`: rerun `pre` on every change
- `task format`: format the files that `pre` checks
- `task lint`: check only the types and lints
- `task update`: bump the flake inputs, packages and crates to their newest versions

`pre` leaves out `task pcb:check`, which fails until every track is drawn.

## Commits

The development shell installs a commit hook the first time you enter it. The hook checks for small mistakes such as
trailing whitespace and then runs `task pre`. If something fails, the commit stops:

- If the formatting is wrong, run `task format`, stage the files and commit again.
- If the hook changed files, stage them and commit again. That happens after a change to the design, the case, the palm
  rests or the examples: `pre` builds, so the generated files always match their sources.

OpenSCAD writes slightly different files at every build, even if the shape stays the same. So the printable files can
also change once in a fresh clone, or if you built them inside their folder: only builds from the root count for the
hook, for example `task case:build`.
