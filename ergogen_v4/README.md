# Doxa keyboard design

![Front view of the keyboard: three boards, 58 keys and the Pico](render/doxa.png)

This folder defines the keyboard: where the keys are, the shape of the boards, and which parts go where. It has three
circuit boards: one for each hand, and one in the middle with the Raspberry Pi Pico.

The columns are offset for index fingers that rest on G and H, not on F and J as on most keyboards. The outermost column
of each half is an extra reach for the little finger.

[Ergogen](https://ergogen.xyz) generates the boards and outlines from the files in `doxa/`:

- `config.yaml`: the key positions, outlines and boards. Ergogen requires this file name.
- `footprints/`: the parts that Ergogen does not include, or not in the form needed here: the Pico, the wire holes, the
  board titles and everything that JLCPCB solders

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `ergogen:`.

- `task build`: install Ergogen if needed, generate the files in `board/` and check their geometry
- `task pre`: run `build` and check the formatting
- `task test`: keep running, and repeat `pre` whenever the design, a script or the case changes. The case matters
  because the geometry checks read the width of the standoffs from it.
- `task render`: redraw the picture above after a design change
- `task lint`: run the linters, and check the types of the scripts in every folder. Every build starts with this.
- `task format`: format the design, the scripts and this page
- `task clean`: delete the installed packages
- `task update`: update the Nix inputs and the packages

The Ergogen version is pinned twice: in `package.json` and as `meta.engine` in `config.yaml`. If an update raises it in
`package.json`, change `meta.engine` to match.

## Generated files

Everything in `board/` is generated. Other folders read it directly, so never edit it: the next build overwrites your
changes.

The three boards are in `board/pcbs/`:

- `pcb_l`: the left board
- `pcb_m`: the middle board with the Pico
- `pcb_r`: the right board

Ergogen places the parts and defines which of their pads are connected, but it draws no tracks. Scripts add those to
copies of the boards in [`pcb/`](../pcb/README.md).

The front of each board shows its name and version. The version is `meta.version` in `config.yaml`. Raise it before you
order changed boards.

`board/outlines/` holds all outlines from `config.yaml`. The case is built from these:

- `pcb_l` and `pcb_m`: the shapes of the boards. The right side of the case is a mirror image of the left.
- `holes_l` and `holes_m`: their screw holes. The radius is `screwSize` in `config.yaml`.
- `pcb_b`: the gap between the thumb keys, which the base plate also covers. Despite its name, it is not a circuit
  board.

## Backlight

Every key has a white LED on the back of the board. It shines through a hole in the board into the light window of the
switch, so the switches and keycaps must let light through.

- All LEDs run on the 5 V from USB, each with its own 470 Ω resistor. A single transistor on the middle board,
  controlled by GPIO1 of the Pico, switches them all.
- Each LED draws about 4.7 mA. All 58 together draw about 0.27 A, and never more than 0.34 A, whatever the firmware
  does. Including the Pico, the keyboard stays below the 0.5 A that a USB 2 port provides.

## Rows

The firmware turns on one column at a time and reads all rows. When it turns the column off again, a pressed key leaves
its row charged, because the diode of the key blocks the way back. If the row is still charged when the next column is
read, the key also counts for that column.

A 10 kΩ pull-down resistor from each row to GND, on the middle board, prevents this: by calculation, it discharges the
row in about 0.8 µs. The Pico has pull-downs of its own, but they are so weak that they would take up to 8 µs.

## Parts

JLCPCB can solder these parts. [`pcb/`](../pcb/README.md#order-the-boards) explains how to order.

| Part                                   | Count | Place                             |
| -------------------------------------- | ----- | --------------------------------- |
| Diode 1N4148W                          | 58    | back of the left and right boards |
| White reverse-mount LED MHT151WDT      | 58    | back of the left and right boards |
| Resistor 470 Ω, size 0805              | 58    | back of the left and right boards |
| Resistor 10 kΩ, size 0805              | 6     | front of the middle board         |
| Transistor AO3400A                     | 1     | front of the middle board         |
| Button TS-1187A-B-A-B, resets the Pico | 1     | front of the middle board         |

You buy and mount these yourself:

| Part                                                     | Count |
| -------------------------------------------------------- | ----- |
| Cherry MX2A switch, five pins, with a light window       | 58    |
| Keycap, size 1u, that lets light through                 | 58    |
| Raspberry Pi Pico, the original one with the RP2040 chip | 1     |
| Short piece of flexible wire, for holes 5 mm apart       | 30    |
| Micro-USB cable                                          | 1     |

The screws and inserts are in the [list for the case](../case/README.md#print-and-assemble).

The JLCPCB part numbers are the `value` of each footprint in `footprints/`, except for the 10 kΩ resistor, whose number
is in `config.yaml`. If you replace a part, change its number there, and compare its size and pin order with the
footprint. A different LED must also be a reverse-mount type, with a lens that fits into the 2.1 mm hole.

## Assembly

1. Solder the switches directly to the left and the right board. There is no switch plate. If you solder the small parts
   on the back yourself, do that first.
2. Solder the Pico to the front of the middle board, with its USB socket at the far edge. The board has holes for
   headers and pads for soldering the Pico flat.
3. Connect the left and the right board to the middle board with 15 wires each. Every wire joins two holes that face
   each other, 5 mm apart. The number beside a hole on the outer boards is its GPIO on the Pico; `5V` and `LED` supply
   the backlight. On the case, the outer boards tilt by about 15° against the middle one, so use wire that can bend.
4. Before you connect USB, check with a multimeter that `5V` is not connected to any numbered hole. A solder bridge
   there would put 5 V on a pin of the Pico that only tolerates 3.3 V.
5. Screw the boards onto the [case](../case/README.md#print-and-assemble) from above, with 14 M2 screws: five in each
   outer board and four in the middle one. The screw heads may be at most 3.8 mm wide, or they do not fit between the
   switches.

## Further reading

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
