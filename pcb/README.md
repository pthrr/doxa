# Doxa PCBs

The three boards with their tracks, in `boards/`. Ergogen places the parts and assigns their connections; the tracks are
drawn here by hand in KiCad. This is the only folder that works on copies, because Ergogen would overwrite the tracks.

![Front of the left board](render/pcb_l.png)

![Front of the middle board](render/pcb_m.png)

![Front of the right board](render/pcb_r.png)

## Tasks

Run them inside the development shell (`nix develop`). From the repository root, they have the prefix `pcb:`, for
example `task pcb:check`.

- `task copy`: copy the boards from `ergogen_v4/board/pcbs/` to `boards/`. A board that KiCad has saved holds your work
  and is never overwritten.
- `task check`: compare the boards with Ergogen's and run KiCad's design rule check. It fails until every connection has
  its track.
- `task export`: run `check`, then write the files for an [order at JLCPCB](#order-the-boards) to `export/`
- `task test`: rerun `check` whenever KiCad saves a board or Ergogen's boards change
- `task render`: redraw the three pictures above, for example after you drew tracks
- `task pre`: check the lints and the formatting, but not the boards. Every commit runs it.
- `task lint`: check only the lints
- `task format`: format the scripts and this page
- `task update`: update the Nix inputs

The full reports of the design rule check are in `.check/`.

## Draw the tracks

Open one board at a time, for example with `pcbnew boards/pcb_l.kicad_pcb`. The thin lines between the pads are the
connections that still need a track.

- Draw tracks, vias and copper areas only. The parts, the edges and the screw holes have to stay where they are, or the
  boards no longer fit each other and the case. `task check` reports any that moved.
- There is no schematic, so do not use "Update PCB from Schematic". The connections come from Ergogen.
- Metal screw heads and inserts touch the boards around the screw holes. `boards/screws.kicad_dru` tells KiCad how far
  copper has to stay away from them. The three `pcb_*.kicad_dru` are links to it, because KiCad looks for a rule file
  named like the board.
- Draw the right board separately. It has the mirrored outline of the left one, but its switches are not mirrored, so
  the left tracks do not fit.
- Fill one side of each key board with a copper area connected to `5V`. Every key needs it, for its resistor, so this
  saves many tracks.
- Fill the middle board with a copper area connected to `GND`. The Pico lies flat on the front, so avoid vias underneath
  it.

## Order the boards

JLCPCB can make the boards and solder everything on them except the switches, the Pico and the wires. Every board has
all its parts on one side, as their cheap assembly ("Economic") needs it.

1. Run `task export`. It stops as long as `check` fails.
2. Order each board on its own: upload `export/<board>_gerbers.zip`. Two layers and the default settings are right.
3. Turn on the assembly, choose "Economic", and the bottom side for `pcb_l` and `pcb_r`, or the top side for `pcb_m`.
4. Upload `<board>_parts.csv` as the BOM and `<board>_positions.csv` as the CPL file.
5. Check that every part is in stock and matches the [list of parts](../ergogen_v4/README.md#parts).
6. Look at the preview: every part has to lie on its pads. The cathode of a diode is the end with the bar in the printed
   arrow, and the cathode of an LED is the closed end of the printed frame.

The angles in the CPL file follow the convention that other tools for KiCad use for parts on the back, because JLCPCB
does not publish one. So the preview of the first order matters most. If parts are turned there, correct the function
`jlcpcbAngle` in `scripts/export.mts`.

## When the design changes

After a change in `ergogen_v4/`, run `task check`. It lists what differs in the boards you have already worked on. Then
either:

- make the same change in KiCad by hand, which keeps the tracks, or
- delete the board in `boards/` and run `task copy`, which starts it again without tracks.

A new version number goes into KiCad's page settings, as the revision. The text printed on the board follows it.
