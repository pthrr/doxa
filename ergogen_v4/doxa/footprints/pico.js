// Raspberry Pi Pico, centered on its 21 x 51 mm board, USB end up
//
// Geometry from KiCad's RPi_Pico_SMD_TH footprint: every pin has a plated hole for headers and a long front pad for
// soldering the module flat. The four unplated holes make room for the USB socket on the underside.
//
// Params
//    P1 to P40: net of each pin, by default its signal name

const PIN_NETS = [
    // left side, from the USB end
    "GPIO0",
    "GPIO1",
    "GND",
    "GPIO2",
    "GPIO3",
    "GPIO4",
    "GPIO5",
    "GND",
    "GPIO6",
    "GPIO7",
    "GPIO8",
    "GPIO9",
    "GND",
    "GPIO10",
    "GPIO11",
    "GPIO12",
    "GPIO13",
    "GND",
    "GPIO14",
    "GPIO15",
    // right side, back up to the USB end
    "GPIO16",
    "GPIO17",
    "GND",
    "GPIO18",
    "GPIO19",
    "GPIO20",
    "GPIO21",
    "GND",
    "GPIO22",
    "RST",
    "GPIO26",
    "GPIO27",
    "GND",
    "GPIO28",
    "ADC_VREF",
    "VCC",
    "3V3_EN",
    "GND",
    "VSYS",
    "VBUS",
];

const pin = (p, index) => {
    const side = index < 20 ? -1 : 1;
    const row = index < 20 ? index : 39 - index;
    const at = `(at ${side * 8.89} ${(-24.13 + 2.54 * row).toFixed(2)} ${p.r})`;
    const net = p[`P${index + 1}`];

    return `
        (pad ${index + 1} thru_hole oval ${at} (size 1.7 1.7) (drill 1.02) (layers *.Cu *.Mask) ${net})
        (pad ${index + 1} smd rect ${at} (size 3.5 1.7) (drill (offset ${side * 0.9} 0)) (layers F.Cu F.Mask) ${net})`;
};

module.exports = {
    params: {
        // Ergogen would read a plain "U" as its unit of 19.05 mm
        designator: { type: "string", value: "U" },
        ...Object.fromEntries(PIN_NETS.map((net, index) => [`P${index + 1}`, { type: "net", value: net }])),
    },
    body: (p) => `
    (module Pico (layer F.Cu) (tedit 0)
        ${p.at}
        (fp_text reference "${p.ref}" (at 0 0) (layer F.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))))
        (fp_text value "Pico" (at 0 2.54) (layer F.Fab) (effects (font (size 1.27 1.27) (thickness 0.15))))

        (fp_line (start -10.5 -25.5) (end 10.5 -25.5) (layer F.Fab) (width 0.12))
        (fp_line (start 10.5 -25.5) (end 10.5 25.5) (layer F.Fab) (width 0.12))
        (fp_line (start 10.5 25.5) (end -10.5 25.5) (layer F.Fab) (width 0.12))
        (fp_line (start -10.5 25.5) (end -10.5 -25.5) (layer F.Fab) (width 0.12))

        (pad "" np_thru_hole circle (at -2.725 -24) (size 1.8 1.8) (drill 1.8) (layers *.Cu *.Mask))
        (pad "" np_thru_hole circle (at 2.725 -24) (size 1.8 1.8) (drill 1.8) (layers *.Cu *.Mask))
        (pad "" np_thru_hole circle (at -2.425 -20.97) (size 1.5 1.5) (drill 1.5) (layers *.Cu *.Mask))
        (pad "" np_thru_hole circle (at 2.425 -20.97) (size 1.5 1.5) (drill 1.5) (layers *.Cu *.Mask))
        ${PIN_NETS.map((_, index) => pin(p, index)).join("")}
    )
    `,
};
