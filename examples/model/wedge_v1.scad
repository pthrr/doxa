// Doxa example: the wedge joint between the two halves of the case, version 1. README.md explains how to assemble it,
// and how a new version gets into the case.
//
// This model stands alone. Its sizes and modules have the same names as in ../../case/model/case.scad, so that they are
// easy to copy there. All sizes are in mm.

version = 1;             // every part gets as many dents

// ---- Sizes to change ----

insert_diameter = 3.2;   // hole for an M2 heat-set insert
insert_depth = 4;
key_length = 20;         // of the wedge key that clamps the two blocks together, across the seam
key_width = 14;
key_neck = 6.4;          // leaves 1.6 mm around an insert
key_grip = 4;            // from the seam to a clamping face, beside the neck at the top of the key
key_fit = 0;             // more makes only the key looser, so that it sits lower: 0.07 for every mm of height
key_flank = 2;           // how much further out the clamping faces are at the ends of the bars; centers the blocks
key_slope = 15;          // a clamping face moves 1 mm away from the seam over this height
key_rounding = 1;        // corners that bulge in the print must not touch the slot
key_bevel = 0.6;         // at both ends of the key: room for the wide first layers, and a guide into the slot
key_room = 3;            // how much lower than planned the key can sit
key_gap = 0.2;           // around the key, except at the clamping faces
key_wall = 3;            // of the blocks around the key
key_floor = 4.5;         // from the desk to the bottom of the slot
key_screw = 2.4;         // hole for the M2 screw that pulls the key down from below
key_screw_depth = 10.5;  // how far that hole reaches into the key
screw_recess = 5.5;      // for its socket head and an M2 washer, which is 5 mm wide and 0.3 mm thick
screw_recess_depth = 2.5;
seam_bevel = 0.5;        // along the bottom of the seam, so that the wide first layers do not hold it open

// ---- Set by the shape of the case ----

key_top = 27.7586;       // height of the blocks; follows from the tilt of the boards
edge_wall = 5.07;        // of the blocks, towards the edge of the plate

// ---- Only for this model ----

part_gap = 5;            // between the parts on the print bed
dent_width = 2;
dent_depth = 0.6;
dent_pitch = 3;          // from one dent to the next

$fa = 4;
$fs = 0.3;

reach = 100;             // larger than the joint
thin = 0.001;

key_height = key_top - key_floor - key_room;

module on_both_sides() {
    for (side = [0, 1])
        mirror([side, 0, 0])
            children();
}

// Places what hangs down from z = 0, with y pointing to the edge of the plate.
module at_keys() {
    translate([0, 0, key_top]) children();
}

// ---- Key ----

// One of the two bars of a key, cut at the height z. The clamping faces point to the seam. `gap` widens all others, and
// `fit` moves the clamping faces away from the seam.
module bar(z, gap = 0, fit = 0) {
    neck = key_neck / 2;
    side = key_width / 2 + gap;
    end = key_length / 2 + gap;
    inner = key_grip + fit - z / key_slope;
    outer = inner + key_flank * (side - neck) / (key_width / 2 - neck);

    polygon([[inner, -neck], [outer, -side], [end, -side], [end, side], [outer, side], [inner, neck]]);
}

module slice(z) {
    translate([0, 0, z]) linear_extrude(thin) children();
}

module solid_key() {
    // where the bevels start and end, and how far they are set back there
    levels = [[-key_height, key_bevel], [-key_height + key_bevel, 0], [-key_bevel, 0], [-thin, key_bevel]];

    on_both_sides()
        hull()
            for (level = levels)
                slice(level[0])
                    offset(delta = -level[1])
                        offset(r = key_rounding) offset(delta = -key_rounding) bar(level[0], fit = key_fit);

    // the neck has no bevel at the lower end, where the insert needs the plastic
    hull()
        for (level = [[-key_height, 0], levels[2], levels[3]])
            slice(level[0])
                offset(delta = -level[1])
                    square([key_length - 2 * key_rounding, key_neck], center = true);
}

// The insert goes into the lower end, and the tip of the screw reaches past it.
module key() {
    difference() {
        solid_key();
        translate([0, 0, -key_height - 1]) cylinder(h = insert_depth + 1, d = insert_diameter);
        translate([0, 0, -key_height - 1]) cylinder(h = key_screw_depth + 1, d = key_screw);
    }
}

// ---- Blocks ----

module key_blocks() {
    length = key_length + 2 * key_wall;
    width = key_wall + key_width + edge_wall;

    at_keys() translate([-length / 2, -key_width / 2 - key_wall, -key_top]) cube([length, width, key_top]);
}

module key_slots() {
    depth = key_top - key_floor;

    at_keys() {
        on_both_sides()
            hull() {
                slice(-depth) bar(-depth, key_gap);
                slice(1) bar(1, key_gap);
            }

        translate([0, 0, -depth / 2 + 0.5]) cube([key_length, key_neck + 2 * key_gap, depth + 1], center = true);
        translate([0, 0, -key_top - 1]) cylinder(h = screw_recess_depth + 1, d = screw_recess);
        translate([0, 0, -key_top - 1]) cylinder(h = key_floor + 2, d = key_screw);
    }
}

module blocks() {
    difference() {
        key_blocks();
        key_slots();
        rotate([0, 45, 0]) cube([sqrt(2) * seam_bevel, 2 * reach, sqrt(2) * seam_bevel], center = true);
    }
}

// ---- Dents ----

// One dent per version, in the surface at z = 0
module dent() {
    translate([0, 0, -dent_depth]) cylinder(h = 2 * dent_depth, d = dent_width);
}

// On top of a block, in the wall towards the edge of the plate, counted from the outer corner
module block_dents() {
    on_both_sides()
        for (index = [0:version - 1])
            translate([key_length / 2 + 1 - index * dent_pitch, (key_width + edge_wall) / 2, key_top]) dent();
}

// On the lower end of the key, in one of its bars. It is on top while the key prints, and inside the joint later.
module key_dents() {
    for (index = [0:version - 1])
        translate([key_length / 2 - 2, (index - (version - 1) / 2) * dent_pitch, -key_height]) dent();
}

// ---- Output ----

module right_of_seam() {
    translate([0, -reach, -1]) cube([reach, 2 * reach, reach]);
}

// render() finishes the parts even in the preview, which would otherwise also measure what is cut off.
color("gold")
    translate([-part_gap / 2, 0, 0])
        render()
            difference() {
                blocks();
                block_dents();
                right_of_seam();
            }

color("orange")
    translate([part_gap / 2, 0, 0])
        render()
            intersection() {
                difference() {
                    blocks();
                    block_dents();
                }

                right_of_seam();
            }

// Upside down, on the end with the thicker bars
color("tomato")
    translate([0, -key_width - key_wall - part_gap, 0])
        rotate([180, 0, 0])
            render()
                difference() {
                    key();
                    key_dents();
                }
