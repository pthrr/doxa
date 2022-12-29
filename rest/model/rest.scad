// Doxa palm rest: two mirror-image wooden blocks that continue the tilt of the keyboard halves towards the user. README.md
// explains the shape.
//
// Position and slope follow the case: its outline, its tilt and the boards come from case.scad.
// All sizes are in mm and degrees.

include <../../case/build/hinge.scad>
use <../../case/model/case.scad>

// ---- Sizes to change ----

depth = 70;             // from the foremost point of the case to the front face
turn = 10.5;            // of the front face, about as much as the near edge of the case
rise = 8;               // of the top above the top of the PCBs; the key tops are about 18 mm above it
highest = 54;           // above the desk; from here on the top is level. The slope gets there at the bend by the thumbs
taper = [50, 13];       // towards the middle, the front turns back by this angle, up to this distance from the case
gap = 0.6;              // to the case, and between the two blocks
thumb_cut = [36.5, 20]; // at the thumbs, the back runs straight to the middle, turned by this angle like the side of the
                        // case there; only the case up to this distance from the middle counts for it
front_rounding = 4;     // radius of the upper front edge, where the wrist is, and of the corner where the taper starts
rounding = 1;           // radius of all other edges, except along the underside

// ---- What to show ----

part = "all";           // "left", "right" or "all"

$fa = 5;
$fs = 0.2;

reach = 300;            // larger than the keyboard
thin = 0.01;

// ---- Outline ----

// Everything behind a straight line on the desk, `distance` in front of the left half of the case and turned by `angle`.
// Of the case, only the part up to `width` from the middle counts.
module behind_line(distance, angle, width = reach) {
    minkowski() {
        hull()
            intersection() {
                plate_outline();
                translate([-width, -reach]) square([width, 2 * reach]);
            }

        rotate(-angle) translate([-reach, -distance]) square(2 * reach);
    }
}

// Everything behind the front and the taper
module behind_front() {
    intersection() {
        behind_line(depth, turn);
        behind_line(taper[1], -taper[0]);
    }
}

// The two offsets around the block remove a thin tip that would stand beside the round outer corner of the case.
module left_outline() {
    tip = 6;

    offset(delta = tip)
        offset(delta = -tip)
            difference() {
                intersection() {
                    behind_front();

                    hull() {
                        plate_outline();
                        translate([0, -reach]) plate_outline();
                    }

                    translate([-gap / 2 - reach, -reach]) square([reach, 2 * reach]);
                }

                // The case and everything behind its near edge
                minkowski() {
                    offset(delta = gap) plate_outline();
                    square([thin, reach]);
                }

                behind_line(gap, thumb_cut[0], thumb_cut[1]);
            }
}

// ---- Shape ----

// A thin sheet, parallel to the top and `lower` than it, whose edge is set back from the front by the large radius
module sheet(lower) {
    intersection() {
        translate([0, 0, -reach]) linear_extrude(2 * reach) offset(delta = -front_rounding) behind_front();

        on_left()
            translate([0, 0, rise - lower])
                intersection() {
                    below_top();
                    translate([0, 0, pcb_thickness]) cube([4 * reach, 4 * reach, thin], center = true);
                }
    }
}

// Everything below the top and behind the front, with the round edge between them. The top is level where the slope would
// be higher than `highest`. `inset` leaves room for a rounding that is added later.
module below_top_edge(inset) {
    minkowski() {
        intersection() {
            hull() {
                sheet(front_rounding);
                sheet(reach / 2);
            }

            translate([-reach, -reach, highest - front_rounding - 2 * reach]) cube(2 * reach);
        }

        sphere(front_rounding - inset);
    }
}

// The rounding is added around a smaller body, which starts below the desk. The cut at the desk leaves a flat underside.
// The block has no inner corners. hull() makes sure that OpenSCAD knows this, because it rounds other bodies very slowly.
module left_rest() {
    intersection() {
        minkowski() {
            hull()
                intersection() {
                    translate([0, 0, -2 * rounding]) linear_extrude(reach) offset(delta = -rounding) left_outline();
                    below_top_edge(rounding);
                }

            sphere(rounding);
        }

        translate([-reach, -reach, 0]) cube([2 * reach, 2 * reach, reach]);
    }
}

// ---- Output ----

// render() finishes the blocks even in the preview, which would otherwise also measure what is cut off.
if (part == "left" || part == "all") color("burlywood") render() left_rest();
if (part == "right" || part == "all") color("burlywood") render() mirror([1, 0, 0]) left_rest();

// Shown on the screen and in the picture, never in the files for the workshop
if ($preview && part == "all") {
    color("silver") render() case();
    color("green") boards();
}
