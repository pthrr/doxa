// Doxa case: an open base plate in two halves, with standoffs that tilt the three PCBs. README.md explains the tilt.
//
// Everything follows the keyboard design: the outlines are read from Ergogen's output, and build/hinge.scad holds the
// numbers that scripts/hinge.mts read from there, pcb_thickness included. `task open` updates them and opens this file.
// All sizes are in mm and degrees.

include <../build/hinge.scad>

outlines = "../../ergogen_v4/board/outlines/";

// ---- Sizes to change ----

outward = 14;            // tilt of each half, little-finger side down
downward = 4;            // tilt of the whole keyboard, far edge down
clearance = 2;           // from the plate to the lowest PCB corner; the switch pins end no lower than that corner
plate_thickness = 10;
plate_margin = 2.5;      // how far the plate reaches past the boards
edge_width = 7;          // solid plastic along the edge of the plate
triangle_side = 32;      // between the middle lines of the struts; 32 leaves few small leftover openings
strut_width = 4;         // between two openings, and around everything that has to stay solid
opening_rounding = 2;    // of its corners; an opening narrower than twice this is left out
strut_rounding = 1.9;    // the same for the plastic in between; has to stay below half of `strut_width`
standoff_diameter = 6.2; // at the PCB; leaves 1.5 mm around an insert
standoff_taper = 0.25;   // how much wider a standoff gets per mm towards the plate
insert_diameter = 3.2;   // hole for an M2 heat-set insert
insert_depth = 4;
seam_screws = [27.5, 45.5, 82]; // places of the M2 x 16 screws, from the far end of the joint with pcb_m
seam_screw = 2.4;        // hole for such a screw, halfway up the plate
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

// ---- What to show ----

part = "all";            // "left", "right" or "all"
apart = 0;               // pulls the halves apart and hides the boards, to look at the joint

$fa = 4;
$fs = 0.3;

reach = 100;             // higher than the case
thin = 0.001;

// ---- Tilt ----

// The halves fold down around their joint with pcb_m. The joint runs at an angle, so the fold also raises their far
// edge. Raising the near end of all three boards by `level` makes the halves level again from front to back, and raising
// it further by `downward` tilts everything down.
joint = joint_far - joint_near;
joint_angle = atan2(-joint.x, joint.y);
fold = asin(sin(outward) / cos(joint_angle));
level = atan(sin(joint_angle) * tan(fold));
pitch = level + downward;

// Height of a point on the underside of pcb_l, before the boards are lifted off the plate
function left_height(point) =
    let (
        offset = point - joint_near,
        along = offset * [-sin(joint_angle), cos(joint_angle)],
        out = offset * [-cos(joint_angle), -sin(joint_angle)],
        y = joint_near.y + along * cos(joint_angle) - out * cos(fold) * sin(joint_angle)
    )
    -y * sin(pitch) - out * sin(fold) * cos(pitch);

lift = plate_thickness + clearance - min([for (point = left_edge) left_height(point)]);

// These place what is drawn flat, with the PCB underside at z = 0, onto the tilted boards.
module on_middle() {
    translate([-middle_x, 0, lift])
        rotate([-pitch, 0, 0])
            children();
}

module on_left() {
    on_middle()
        translate([joint_near.x, joint_near.y, 0])
            rotate([0, 0, joint_angle])
                rotate([0, -fold, 0])
                    rotate([0, 0, -joint_angle])
                        translate([-joint_near.x, -joint_near.y, 0])
                            children();
}

module on_both_sides() {
    for (side = [0, 1])
        mirror([side, 0, 0])
            children();
}

module on_both_halves() {
    on_both_sides() on_left() children();
}

// ---- Parts ----

module board(name) {
    linear_extrude(pcb_thickness)
        difference() {
            import(str(outlines, "pcb_", name, ".dxf"));
            import(str(outlines, "holes_", name, ".dxf"));
        }
}

module boards() {
    on_both_halves() board("l");
    on_middle() board("m");
}

// What the tilted boards cover on the desk, including the opening between the thumb keys (pcb_b)
module shadow() {
    projection() {
        on_both_halves() linear_extrude(pcb_thickness) import(str(outlines, "pcb_l.dxf"));
        on_middle() linear_extrude(pcb_thickness) import(str(outlines, "pcb_m.dxf"));
        on_middle() linear_extrude(pcb_thickness) import(str(outlines, "pcb_b.dxf"));
    }
}

module plate_outline() {
    offset(r = plate_margin) shadow();
}

// Everything below the top of a flat board that has no edges, for the palm rests in rest/
module below_top() {
    size = 10 * reach;

    translate([middle_x, 0, pcb_thickness - size / 2]) cube(size, center = true);
}

// Cones from every screw hole down through the plate; the case cuts them off at its outline and underside.
module standoffs(name) {
    top = standoff_diameter - screw_hole;

    translate([0, 0, -0.01])
        minkowski() {
            linear_extrude(0.01) import(str(outlines, "holes_", name, ".dxf"));
            translate([0, 0, -reach]) cylinder(h = reach, d1 = top + standoff_taper * reach, d2 = top);
        }
}

module all_standoffs() {
    intersection() {
        union() {
            on_both_halves() standoffs("l");
            on_middle() standoffs("m");
        }

        linear_extrude(reach) plate_outline();
    }
}

// Where the axis of the middle standoff of pcb_l meets the top of the plate. Its screw hole is the only one that is not
// near an edge of the board. A dot marks the place, less than 0.1 mm wide: the hole is drawn as a polygon, so shrinking
// it by its whole radius would leave nothing.
module middle_foot() {
    projection(cut = true)
        translate([0, 0, -plate_thickness])
            on_left()
                translate([0, 0, -reach])
                    linear_extrude(reach)
                        offset(delta = 0.05 - screw_hole / 2)
                            intersection() {
                                import(str(outlines, "holes_l.dxf"));
                                offset(delta = -20) import(str(outlines, "pcb_l.dxf"));
                            }
}

module insert_holes(name) {
    translate([0, 0, -insert_depth])
        linear_extrude(insert_depth + 1)
            offset(r = (insert_diameter - screw_hole) / 2)
                import(str(outlines, "holes_", name, ".dxf"));
}

// ---- Joint between the halves ----

// Three screws go straight across the seam, inside the plate. The nuts sit in the left half, the heads in the right.
module at_screws() {
    for (place = seam_screws)
        translate([0, joint_far.y - place, 0])
            children();
}

module screw_hole() {
    translate([0, 0, plate_thickness / 2])
        rotate([0, 90, 0]) cylinder(h = 2 * seam_wall + 1, d = seam_screw, center = true);
}

// Cuts through the whole plate between two distances from the seam, across the middle of a screw.
module cut(from, to, width) {
    translate([from, -width / 2, -1]) cube([to - from, width, plate_thickness + 2]);
}

// In the left half: a slot for the washer at the wall, a narrow one that stops the nut from turning, and the opening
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

module joint_holes() {
    at_screws() {
        screw_hole();
        nut_opening();
        key_opening();
    }
}

// What the slots and openings take up of the plate, with the walls between them
module joint_areas() {
    left = seam_wall + nut_slot + nut_room.x;

    at_screws()
        translate([-left, -key_room.y / 2]) square([left + seam_wall + key_room.x, key_room.y]);
}

// The part of the seam that is at least `inset` away from both of its ends, as a thin line
module seam_line(inset) {
    intersection() {
        square([thin, 10 * reach], center = true);
        translate([0, -inset]) plate_outline();
        translate([0, inset]) plate_outline();
    }
}

// Points to the right, away from the seam. All four sides narrow by 45 degrees. `gap` widens it and makes it longer.
module tongue(gap = 0) {
    hull()
        for (step = [[-1, 0], [0, 0], [1, 1] * (tongue_depth + gap)])
            translate([step.x, 0, plate_thickness / 2])
                linear_extrude(tongue_height + 2 * gap - 2 * step.y, center = true)
                    seam_line(tongue_end - gap + step.y);
}

// ---- Openings ----

// Three sets of parallel struts, turned by 60 degrees to each other, leave triangles open. One strut of each set runs
// through the middle standoff of its half.
module struts() {
    distance = triangle_side * sin(60);
    count = ceil(2 * reach / distance);

    on_both_sides()
        intersection() {
            for (turn = [0, 60, 120], number = [-count:count])
                minkowski() {
                    middle_foot();
                    rotate(turn) translate([0, number * distance]) square([4 * reach, strut_width], center = true);
                }

            translate([-10 * reach, -5 * reach]) square(10 * reach);
        }
}

// What stands on the plate, and the joint
module solid_areas() {
    projection()
        intersection() {
            all_standoffs();
            linear_extrude(plate_thickness) square(10 * reach, center = true);
        }

    joint_areas();
}

// Shrinking with `delta` instead of `r` would turn a very pointed corner into a long spike.
module openings() {
    offset(r = -strut_rounding)
        offset(r = strut_rounding + opening_rounding)
            offset(r = -opening_rounding)
                difference() {
                    offset(delta = -edge_width) plate_outline();
                    struts();
                    offset(r = strut_width) solid_areas();
                    square([2 * seam_wall, 10 * reach], center = true);
                }
}

// ---- Case ----

module case() {
    difference() {
        union() {
            linear_extrude(plate_thickness)
                difference() {
                    plate_outline();
                    openings();
                }

            all_standoffs();
        }

        on_both_halves() insert_holes("l");
        on_middle() insert_holes("m");
        joint_holes();
        rotate([0, 45, 0]) cube([sqrt(2) * seam_bevel, 8 * reach, sqrt(2) * seam_bevel], center = true);
    }
}

// ---- Halves ----

module left_of_seam() {
    translate([-4 * reach, -4 * reach, -1]) cube([4 * reach, 8 * reach, reach + 1]);
}

module left_half() {
    difference() {
        union() {
            intersection() {
                case();
                left_of_seam();
            }

            tongue();
        }

        at_screws() screw_hole();
    }
}

module right_half() {
    difference() {
        case();
        left_of_seam();
        tongue(tongue_gap);
    }
}

// ---- Output ----

// render() finishes the halves even in the preview, which would otherwise also measure what is cut off.
if (part == "left" || part == "all") color("gold") translate([-apart / 2, 0, 0]) render() left_half();
if (part == "right" || part == "all") color("orange") translate([apart / 2, 0, 0]) render() right_half();

// Shown on the screen and in the picture, never in the printable files
if ($preview && part == "all" && apart == 0) color("green") boards();
