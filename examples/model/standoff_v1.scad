// Doxa example: a standoff of the case with a metal insert, version 1. README.md explains how to assemble it, and how a
// new version gets into the case.
//
// This model stands alone. Its sizes have the same names as in ../../case/model/case.scad, so that they are easy to
// copy there. All sizes are in mm and degrees.

version = 1;             // every part gets as many dents

// ---- Sizes to change ----

plate_thickness = 3;
standoff_diameter = 6.2; // at the PCB; leaves 1.5 mm around an insert
standoff_taper = 0.25;   // how much wider the standoff gets per mm towards the plate
insert_diameter = 3.2;   // hole for an M2 heat-set insert
insert_depth = 4;

// ---- Set by the shape of the case and the boards ----

standoff_length = 37.8;  // of the long standoffs by the thumbs, along their axis; follows from the tilt of the boards
standoff_lean = 14.549;  // from upright; follows from the tilt too
screw_hole = 2.2;        // in the PCBs
pcb_thickness = 1.6;

// ---- Only for this model ----

plate_size = 30;
tile_size = 20;          // of the tile that stands in for a PCB
part_gap = 5;            // between the parts on the print bed
dent_width = 2;
dent_depth = 0.6;
dent_pitch = 3;          // from one dent to the next

$fa = 4;
$fs = 0.3;

reach = 100;             // higher than the standoff

// Places what is drawn with the underside of the PCB at z = 0 onto the leaning standoff.
module on_standoff() {
    translate([0, 0, plate_thickness])
        rotate([0, -standoff_lean, 0])
            translate([0, 0, standoff_length])
                children();
}

// ---- Parts ----

module plate() {
    translate([-plate_size / 2, -plate_size / 2, 0]) cube([plate_size, plate_size, plate_thickness]);
}

// A cone down through the plate, cut off at its underside
module standoff() {
    intersection() {
        on_standoff()
            translate([0, 0, -reach])
                cylinder(h = reach, d1 = standoff_diameter + standoff_taper * reach, d2 = standoff_diameter);

        translate([-plate_size / 2, -plate_size / 2, 0]) cube([plate_size, plate_size, reach]);
    }
}

module insert_hole() {
    translate([0, 0, -insert_depth]) cylinder(h = insert_depth + 1, d = insert_diameter);
}

module tile() {
    difference() {
        translate([-tile_size / 2, -tile_size / 2, 0]) cube([tile_size, tile_size, pcb_thickness]);
        translate([0, 0, -1]) cylinder(h = pcb_thickness + 2, d = screw_hole);
    }
}

// One dent per version, along the near edge of a square part, counted from its right corner
module dents(size, top) {
    for (index = [0:version - 1])
        translate([size / 2 - 2.5 - index * dent_pitch, -size / 2 + 2.5, top - dent_depth])
            cylinder(h = 2 * dent_depth, d = dent_width);
}

// ---- Output ----

// render() finishes the parts even in the preview, which would otherwise also measure what is cut off.
color("gold")
    render()
        difference() {
            union() {
                plate();
                standoff();
            }

            on_standoff() insert_hole();
            dents(plate_size, plate_thickness);
        }

color("green")
    translate([0, -(plate_size + tile_size) / 2 - part_gap, 0])
        render()
            difference() {
                tile();
                dents(tile_size, pcb_thickness);
            }
