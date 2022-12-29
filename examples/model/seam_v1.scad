// Doxa example: a joint between the two halves of the case that a screw holds straight across the seam, version 1.
// README.md explains how to try it, and how a new version gets into the case.
//
// This model stands alone. All sizes are in mm.

version = 1;             // both parts get as many dents

// ---- Sizes to change ----

block_thickness = 6;     // of each of the two blocks, across the seam
block_width = 14;        // along the seam
block_height = 24;       // from the desk
seam_screw = 2.4;        // hole for the M2 x 12 screw, halfway up the blocks
insert_diameter = 3.2;   // hole for an M2 heat-set insert, in the outer face, so that the screw pulls it deeper
insert_depth = 4;
cone_diameter = 4;       // of the cone on the left block that lines up both halves; its sides rise by 45 degrees
cone_height = 1.5;
cone_top = 5;            // from its center to the top of the block
cone_gap = 0.15;         // around the cone, in the dimple of the right block
seam_bevel = 0.5;        // along the bottom of the seam, so that the wide first layers do not hold it open

// ---- Set by the shape of the case ----

plate_thickness = 3;
rim_width = 3;           // of the rim along the seam
rim_height = 4;          // above the plate

// ---- Only for the test print ----

plate = [22, 30];        // the piece of the plate below each block
part_gap = 8;            // between the parts on the print bed
dent_width = 2;
dent_depth = 0.6;
dent_pitch = 3;          // from one dent to the next

$fa = 4;
$fs = 0.3;

// ---- Joint ----

// The cone points to the right, away from the seam at x = 0. `gap` widens it and makes it longer.
module cone(gap = 0) {
    bottom = cone_diameter / 2 + gap;

    translate([-1, 0, block_height - cone_top])
        rotate([0, 90, 0]) {
            cylinder(h = 1.001, r = bottom);
            translate([0, 0, 1]) cylinder(h = cone_height + gap, r1 = bottom, r2 = bottom - cone_height - gap);
        }
}

module block() {
    translate([0, -block_width / 2, 0]) cube([block_thickness, block_width, block_height]);
}

module screw_hole() {
    translate([-1, 0, block_height / 2]) rotate([0, 90, 0]) cylinder(h = block_thickness + 2, d = seam_screw);
}

module insert_hole() {
    translate([block_thickness - insert_depth, 0, block_height / 2])
        rotate([0, 90, 0]) cylinder(h = insert_depth + 1, d = insert_diameter);
}

// ---- Test print ----

// What both parts have in common, on the right of the seam: a piece of the plate with the rim, the block and the hole
module part() {
    difference() {
        union() {
            translate([0, -plate.y / 2, 0]) cube([plate.x, plate.y, plate_thickness]);
            translate([0, -plate.y / 2, 0]) cube([rim_width, plate.y, plate_thickness + rim_height]);
            block();
        }

        screw_hole();
        rotate([0, 45, 0]) cube([sqrt(2) * seam_bevel, 2 * plate.y, sqrt(2) * seam_bevel], center = true);

        // One dent per version, on top of the block
        for (index = [0:version - 1])
            translate([block_thickness / 2, block_width / 2 - 2 - index * dent_pitch, block_height - dent_depth])
                cylinder(h = 2 * dent_depth, d = dent_width);
    }
}

module left_part() {
    difference() {
        mirror([1, 0, 0]) part();
        mirror([1, 0, 0]) insert_hole();
    }

    cone();
}

module right_part() {
    difference() {
        part();
        cone(cone_gap);
    }
}

// ---- Output ----

// render() finishes the parts even in the preview, which would otherwise also measure what is cut off.
color("gold") translate([-part_gap / 2, 0, 0]) render() left_part();
color("orange") translate([part_gap / 2, 0, 0]) render() right_part();
