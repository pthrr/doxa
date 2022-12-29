// Doxa example: a joint between the two halves of the case with a tongue, a groove, and screws that go right through
// the plate, version 2. README.md explains how to try it, and how a new version gets into the case.
//
// This model stands alone. Its sizes have the same names as in ../../case/model/case.scad. All sizes are in mm.

version = 2;             // both parts get as many dents

// ---- Sizes to change ----

plate_thickness = 10;
seam_screw = 2.4;        // hole for an M2 x 16 screw, halfway up the plate
seam_wall = 6;           // of plastic on either side of the seam; the washers press on it
washer_diameter = 5;
nut_width = 4;           // of an M2 nut, between two flat sides
slot_gap = 0.2;          // by how much the slots are wider than the washer and the nut
washer_slot = 1;         // length of the slot for the washer, along the screw
nut_slot = 2.5;          // the same for both slots together
nut_room = [12, 14];     // opening behind the nut, for a finger: along the screw and across
key_room = [28, 14];     // opening for the screw, its head and the tool
tongue_height = 6;       // where it starts, on the left half; its sides narrow by 45 degrees
tongue_depth = 2;        // into the groove of the right half
tongue_end = 5;          // from the ends of the seam to the ends of the tongue
tongue_gap = 0.15;       // around the tongue, in the groove
seam_bevel = 0.5;        // along the bottom of the seam, so that the wide first layers do not hold it open

// ---- Only for the test print ----

seam_length = 30;
strut_width = 4;         // behind the openings
part_gap = 8;            // between the parts on the print bed
dent_width = 2;
dent_depth = 0.6;
dent_pitch = 3;          // from one dent to the next

$fa = 4;
$fs = 0.3;

thin = 0.001;

// ---- Joint ----

// The seam is at x = 0, and the screw goes across its middle.
module screw_hole() {
    translate([0, 0, plate_thickness / 2])
        rotate([0, 90, 0]) cylinder(h = 2 * seam_wall + 1, d = seam_screw, center = true);
}

// Cuts through the whole plate between two distances from the seam, across the middle of a screw.
module cut(from, to, width) {
    translate([from, -width / 2, -1]) cube([to - from, width, plate_thickness + 2]);
}

// In the left part: a slot for the washer at the wall, a narrow one that stops the nut from turning, and the opening
// behind them
module nut_opening() {
    mirror([1, 0, 0]) {
        cut(seam_wall, seam_wall + washer_slot, washer_diameter + slot_gap);
        cut(seam_wall, seam_wall + nut_slot + 1, nut_width + slot_gap);
        cut(seam_wall + nut_slot, seam_wall + nut_slot + nut_room.x, nut_room.y);
    }
}

module key_opening() {
    cut(seam_wall, seam_wall + key_room.x, key_room.y);
}

// Points to the right, away from the seam. All four sides narrow by 45 degrees. `gap` widens it and makes it longer.
module tongue(gap = 0) {
    hull()
        for (step = [[-1, 0], [0, 0], [1, 1] * (tongue_depth + gap)])
            translate([step.x, 0, plate_thickness / 2])
                cube([
                    thin,
                    seam_length - 2 * tongue_end + 2 * gap - 2 * step.y,
                    tongue_height + 2 * gap - 2 * step.y
                ], center = true);
}

// ---- Test print ----

// A piece of the plate on the right of the seam
module plate(width) {
    difference() {
        translate([0, -seam_length / 2, 0]) cube([width, seam_length, plate_thickness]);
        rotate([0, 45, 0]) cube([sqrt(2) * seam_bevel, 2 * seam_length, sqrt(2) * seam_bevel], center = true);

        // One dent per version, on top, along the seam
        for (index = [0:version - 1])
            translate([seam_wall / 2, seam_length / 2 - 2 - index * dent_pitch, plate_thickness - dent_depth])
                cylinder(h = 2 * dent_depth, d = dent_width);
    }
}

module left_part() {
    difference() {
        union() {
            mirror([1, 0, 0]) plate(seam_wall + nut_slot + nut_room.x + strut_width);
            tongue();
        }

        screw_hole();
        nut_opening();
    }
}

module right_part() {
    difference() {
        plate(seam_wall + key_room.x + strut_width);
        tongue(tongue_gap);
        screw_hole();
        key_opening();
    }
}

// ---- Output ----

// render() finishes the parts even in the preview, which would otherwise also measure what is cut off.
color("gold") translate([-part_gap / 2, 0, 0]) render() left_part();
color("orange") translate([part_gap / 2, 0, 0]) render() right_part();
