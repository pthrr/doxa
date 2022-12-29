// White reverse-mount LED, size 1206, on the back of the board. It shines to the front through the hole.
//
// Geometry for the MHT151WDT, whose lens is 1.4 x 1.25 mm: the hole is the one in JLCPCB's footprint, and the pads keep
// KiCad's default distance of 0.25 mm from it. The closed end of the printed frame is the cathode.
//
// Nets
//    cathode: corresponds to pin 1
//    anode: corresponds to pin 2
// Params
//    value: the name and the JLCPCB number of the part, for the parts list

module.exports = {
    params: {
        designator: "LED",
        value: "MHT151WDT C401114",
        cathode: undefined,
        anode: undefined,
    },
    body: (p) => `
    (module LED_1206_ReverseMount (layer B.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer B.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))
        (fp_text value "${p.value}" (at 0 0) (layer B.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))

        (fp_line (start 2.35 -1.2) (end -2.65 -1.2) (layer B.SilkS) (width 0.15))
        (fp_line (start -2.65 -1.2) (end -2.65 1.2) (layer B.SilkS) (width 0.15))
        (fp_line (start -2.65 1.2) (end 2.35 1.2) (layer B.SilkS) (width 0.15))

        (pad "" np_thru_hole circle (at 0 0) (size 2.1 2.1) (drill 2.1) (layers *.Cu *.Mask))
        (pad 1 smd rect (at -1.825 0 ${p.r}) (size 1.05 1.3) (layers B.Cu B.Paste B.Mask) ${p.cathode})
        (pad 2 smd rect (at 1.825 0 ${p.r}) (size 1.05 1.3) (layers B.Cu B.Paste B.Mask) ${p.anode})
    )
    `,
};
