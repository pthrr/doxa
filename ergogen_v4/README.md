# Doxa Ergogen configuration

![Front view of the keyboard: three boards, 58 keys and the Pico](render/doxa.png)

Doxa is a one-piece split keyboard with 58 keys. It consists of a left and a right key board and a middle board with one
Raspberry Pi Pico.

This directory uses Ergogen 4.3.0. The version is pinned both by `meta.engine` in `doxa/config.yaml` and the exact
development dependency in `package.json`.

The design is the folder `doxa/`: `config.yaml` holds the layout, outlines and boards, and `footprints/` holds what
Ergogen does not ship: the Raspberry Pi Pico, the wire holes, the board titles and the parts that JLCPCB solders.
Ergogen only loads custom footprints from such a folder, and it requires the name `config.yaml`.

## Generate and verify

Run the tasks inside the development shell (`nix develop`). From the repository root, they have the prefix `ergogen:`,
for example `task ergogen:build`.

```sh
task build
```

`task build` installs Ergogen if needed, generates the files in `board/` and runs the geometry checks. The other tasks
are:

- `task pre`: `build`, and check the formatting. Every commit runs it.
- `task test`: rerun `pre` whenever the design, a script or the case changes. `build` reads the width of the standoffs
  from the case.
- `task render`: redraw `render/doxa.png`, the picture above, after the design changed
- `task lint`: check the lints, and the types of the scripts in every folder; every build does this first
- `task format`: format the design, the scripts and this page
- `task update`: update the Nix inputs and the packages. If this raises Ergogen, set `meta.engine` to the same version.

Other folders read what they need directly from `board/`. Never edit the files in it: the next build overwrites them.

## Generated parts

The configuration contains three electrical PCBs:

- `pcb_l`: left key board
- `pcb_m`: middle Raspberry Pi Pico controller board
- `pcb_r`: right key board

Ergogen places the parts and assigns their nets, but it draws no tracks. Those are added in KiCad, in copies of the
boards in `pcb/`. From the repository root, `task pcb:copy` makes the copies.

Each board has its name and version printed on the front. The version is `meta.version` in `doxa/config.yaml`: raise it
before you order changed boards.

For the case, these outlines are exported as DXF next to those of the three boards:

- `board`: outer shape of the whole keyboard
- `keys`: space taken up by each key
- `holes_l`, `holes_m`: screw holes of a board; `screwSize` in `config.yaml` is their radius
- `mounting`: all screw holes
- `pcb_b`: the opening between the thumb keys, which the bottom plate of the case also covers; it intentionally is not a
  fourth electrical PCB

## Light

Every key has a white LED on the back of the board. It shines up through a hole, into the window that the switch has for
it, so the switches and the keycaps must let light through.

- All LEDs run from the 5 V of USB, each with its own resistor of 470 Ω. One transistor on the middle board switches
  them together, from GPIO28 of the Pico.
- An LED gets about 5 mA. All 58 together take about 0.27 A, and never more than 0.34 A, whatever the firmware does.
  With the Pico, that stays below the 0.5 A of a USB 2 port.

## Parts

JLCPCB can solder these. [`pcb/`](../pcb/README.md) describes the order.

| Part                                   | Count | Place                     |
| -------------------------------------- | ----- | ------------------------- |
| Diode 1N4148W                          | 58    | back of the key boards    |
| White reverse-mount LED MHT151WDT      | 58    | back of the key boards    |
| Resistor 470 Ω, size 0805              | 58    | back of the key boards    |
| Transistor AO3400A                     | 1     | front of the middle board |
| Button TS-1187A-B-A-B, resets the Pico | 1     | front of the middle board |

Each of their footprints holds the part number of JLCPCB. To use another part, change its number there and compare its
size and the order of its pins with the footprint. The LED has to be a reverse-mount one, whose lens fits into the 2.1
mm hole.

These are soldered by hand: 58 Cherry MX2A switches with five pins, the Raspberry Pi Pico and 30 wires.

## Assembly

- The switches are soldered directly to the PCBs, after the parts on the back. There is no switch plate.
- 15 wires per side connect `pcb_l` and `pcb_r` to `pcb_m`. Each wire is 5 mm long and joins two holes that face each
  other. The number beside each hole on the key boards is its GPIO on the Pico. `5V` and `LED` supply the light.
- 14 M2 screws hold the PCBs from above: five in each key board and four in the middle board. Their heads must be at
  most 3.8 mm wide to fit between the switches.
- The screws go into standoffs that are 3D-printed together with the bottom plate.

## References

- [Ergogen](https://ergogen.xyz)
- "Let's Design A Keyboard With Ergogen v4", a series by FlatFootFox:
    - [Introduction](https://flatfootfox.com/ergogen-introduction/)
    - [Units & Points (Part 1)](https://flatfootfox.com/ergogen-part1-units-points/)
    - [Outlines (Part 2)](https://flatfootfox.com/ergogen-part2-outlines/)
    - [The PCB (Part 3)](https://flatfootfox.com/ergogen-part3-pcbs/)
    - [Offline Ergogen, External Footprints, & Cases (Part 4)](https://flatfootfox.com/ergogen-part4-footprints-cases/)
    - [KiCAD, Firmwares, & Assembly (Finale)](https://flatfootfox.com/ergogen-part5-kicad-firmware-assembly/)
- Articles by Kevin Lynagh:
    - [Notes from a year of building keyboards](https://kevinlynagh.com/keyboards/)
    - [Why I rewrote my Rust keyboard firmware in Zig: consistency, mastery, and fun](https://kevinlynagh.com/rust-zig/)
