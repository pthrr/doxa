# Doxa circuit boards

This folder holds the three finished boards. Ergogen places the parts and defines the connections, and scripts here draw
the tracks. The boards in `boards/` are copies, because Ergogen would overwrite the tracks in its own files.

![Front of the left board](render/pcb_l.png)

![Front of the middle board](render/pcb_m.png)

![Front of the right board](render/pcb_r.png)

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `pcb:`.

- `task copy`: copy the boards from `ergogen_v4/board/pcbs/` to `boards/` and draw their tracks. A board that you have
  saved in KiCad contains your own work, so this task never overwrites it.
- `task open:left`, `task open:middle`, `task open:right`: open a board in KiCad. These tasks start KiCad through
  `nixGLIntel`, which you have to install from [nixGL](https://github.com/nix-community/nixGL) yourself. Without it,
  KiCad does not find the graphics driver outside of NixOS. If you once started KiCad without it, KiCad keeps drawing in
  software until you choose "Accelerated Graphics" in its preferences, under "Common".
- `task check`: compare the boards with Ergogen's and run KiCad's design rule check. It fails until every connection has
  a track. The full reports are in `.check/`.
- `task export`: run `check`, then write the files for an [order at JLCPCB](#order-the-boards) to `export/`
- `task test`: keep running, and repeat `check` whenever KiCad saves a board, a script changes or Ergogen's boards
  change
- `task render`: redraw the three pictures above, for example after you have changed tracks
- `task pre`: run the linters, and check the boards and the formatting
- `task lint`: only run the linters
- `task format`: format the scripts and this page
- `task clean`: delete the reports and the order files, but not KiCad's backups
- `task update`: update the Nix inputs

## Order the boards

JLCPCB can make the boards and solder everything except the switches, the Pico and the wires. The parts that it solders
are all on one side of each board, as its cheaper assembly option, "Economic", requires.

1. Run `task export`. It stops if `check` fails.
2. Order each board separately: upload `export/<board>_gerbers.zip` and keep two layers and the default settings.
3. Turn on assembly and choose "Economic". Select the bottom side for `pcb_l` and `pcb_r`, and the top side for `pcb_m`.
4. Upload `<board>_parts.csv` as the BOM (the parts list) and `<board>_positions.csv` as the CPL file (where they go).
5. Make sure that every part is in stock and matches the [parts list](../ergogen_v4/README.md#parts).
6. Check in the preview that every part lies on its pads and points the right way. The cathode of a diode is at the bar
   of the printed arrow. The cathode of an LED is at the closed end of the printed frame.

JLCPCB does not document which way it counts the angles of parts on the back, so the CPL file follows the convention of
other KiCad tools. The function `jlcpcbAngle` in `scripts/export.mts` sets it.

## The left and right boards

`scripts/route.mts` draws `pcb_l` and `pcb_r`. It defines the tracks of a single key, repeats them for all 29 keys of a
board, and adds the long lines to the wires:

- On the front: the columns, and the line that connects all LEDs
- On the back: the rows, the tracks inside each key, and a copper zone connected to `5V`

The wires are in the same order as the keys, so every line reaches its wire directly and none has to go around the
others. Parallel lines are 0.25 mm wide and at least 0.4 mm apart, or 0.5 mm where there is room.

The `5V` zone keeps 0.4 mm away from other pads and tracks, because the switches and wires beside it are soldered by
hand. A solder bridge would put 5 V on a pin of the Pico that only tolerates 3.3 V.

The long lines of the right board mirror those of the left one. A few differ, because the parts inside a key are not
mirrored. The comments in the script explain each case.

## The middle board

`scripts/route_middle.mts` draws `pcb_m`. The pins of the Pico are assigned in the order of the wires beside it, so no
lines cross and the board needs no vias:

- On the back: the columns, each with a single bend between wire and pin, and the rows, `5V` and `LED`, which run across
  the board under the Pico. A short diagonal piece connects each row to its pin.
- On the front: a copper zone connected to `GND`, a short line from the left wire of each row to its
  [pull-down resistor](../ergogen_v4/README.md#rows), and the lines of the backlight transistor, the reset button and
  the `5V` pin of the Pico

The underside of the Pico has bare contacts between its two rows of pins. Below them, the front has four small spots
without copper. In KiCad, some lines appear to cross these spots, but they are on the back, where the board itself
insulates them.

## Change the tracks

Change the script, then run `task copy` and `task check`. The scripts only write the outlines of the copper zones, and
`check` and `export` fill them. To see them filled in KiCad, press `B`.

You can also draw in KiCad. Once you save a board there, the script no longer touches it. To go back to the script,
delete the board in `boards/` and run `task copy`. When you work in KiCad:

- Draw only tracks, vias and copper zones. If parts, edges or screw holes move, the boards no longer fit each other and
  the case. `task check` reports anything that has moved.
- Do not use "Update PCB from Schematic". There is no schematic: the connections come from Ergogen.
- Keep copper away from the screw holes, where metal screw heads and inserts touch the board. `boards/rules.kicad_dru`
  makes KiCad check this, along with the [limits of the manufacturers](#limits-of-the-manufacturers). The three files
  `pcb_*.kicad_dru` are links to it, because KiCad expects a rule file with the same name as the board.

## When the design changes

After a change in `ergogen_v4/`, run `task copy` to redraw the boards, then `task check`. If you have saved a board in
KiCad, `check` lists how it differs from the new design. You then have two options:

- Make the same change by hand in KiCad, which keeps your tracks. A new version number goes into the page settings as
  the revision, and the text on the board follows it.
- Delete the board in `boards/` and run `task copy`. This starts over with the tracks of the script.

## Limits of the manufacturers

`task check` makes sure that both [JLCPCB](https://jlcpcb.com/capabilities/pcb-capabilities) and
[AISLER](https://community.aisler.net/t/2-layer-1-6-mm-35-m-hasl-design-rules/3735) can make the boards, with two layers
and 35 µm of copper. All values are in mm, as of December 2026:

| Limit                       | JLCPCB            | AISLER       | `task check` |
| --------------------------- | ----------------- | ------------ | ------------ |
| Width of a track            | 0.10              | 0.20         | 0.20         |
| Gap between tracks          | 0.10              | 0.15         | 0.20         |
| Ring around a plated hole   | 0.18, better 0.25 | 0.30         | 0.30         |
| Ring around a via           | no own value      | 0.20         | 0.20         |
| Hole of a via               | from 0.15         | 0.30 to 0.45 | 0.30 to 0.45 |
| Hole to hole                | 0.45              | 0.30         | 0.45         |
| Plated hole to other copper | 0.28, better 0.35 | no own value | 0.35         |
| Unplated hole to copper     | 0.20              | 0.25         | 0.25         |
| Copper to the edge          | 0.20              | 0.30         | 0.50         |
