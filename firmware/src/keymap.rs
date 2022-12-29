use core::fmt::{self, Display, Formatter};

use usbd_hid::descriptor::KeyboardReport;

/// 14 columns: left GPIO8-14, right GPIO17-22 and 26
pub const COLS: usize = 14;
/// 6 rows: GPIO2-7 (mod, bottom, home, top, num, thumb)
pub const ROWS: usize = 6;
const THUMB_ROW: usize = 5;
const LEFT_THUMB: usize = 6;
const RIGHT_THUMB: usize = 13;
/// Maximum simultaneous keys in a HID report
const MAX_KEYS: usize = 6;

/// Which keys are pressed, by column and row.
pub type KeyState = [[bool; ROWS]; COLS];

// USB HID scancodes are positional (US-QWERTY physical layout).
// Set the OS keyboard layout to German (QWERTZ) for correct output.
// KEY_LABELS says what each code types there.
pub mod keycode {
    pub const NO: u8 = 0x00;
    /// No key, but the sign for more keys than a report can hold. Linux then keeps the keys it had.
    pub const TOO_MANY: u8 = 0x01;
    pub const A: u8 = 0x04;
    pub const B: u8 = 0x05;
    pub const C: u8 = 0x06;
    pub const D: u8 = 0x07;
    pub const E: u8 = 0x08;
    pub const F: u8 = 0x09;
    pub const G: u8 = 0x0A;
    pub const H: u8 = 0x0B;
    pub const I: u8 = 0x0C;
    pub const J: u8 = 0x0D;
    pub const K: u8 = 0x0E;
    pub const L: u8 = 0x0F;
    pub const M: u8 = 0x10;
    pub const N: u8 = 0x11;
    pub const O: u8 = 0x12;
    pub const P: u8 = 0x13;
    pub const Q: u8 = 0x14;
    pub const R: u8 = 0x15;
    pub const S: u8 = 0x16;
    pub const T: u8 = 0x17;
    pub const U: u8 = 0x18;
    pub const V: u8 = 0x19;
    pub const W: u8 = 0x1A;
    pub const X: u8 = 0x1B;
    pub const Y: u8 = 0x1C;
    pub const Z: u8 = 0x1D;
    pub const N1: u8 = 0x1E;
    pub const N2: u8 = 0x1F;
    pub const N3: u8 = 0x20;
    pub const N4: u8 = 0x21;
    pub const N5: u8 = 0x22;
    pub const N6: u8 = 0x23;
    pub const N7: u8 = 0x24;
    pub const N8: u8 = 0x25;
    pub const N9: u8 = 0x26;
    pub const N0: u8 = 0x27;
    pub const ENTER: u8 = 0x28;
    pub const ESC: u8 = 0x29;
    pub const BKSP: u8 = 0x2A;
    pub const TAB: u8 = 0x2B;
    pub const SPACE: u8 = 0x2C;
    pub const MINUS: u8 = 0x2D;
    pub const EQUAL: u8 = 0x2E;
    pub const LBRC: u8 = 0x2F;
    pub const RBRC: u8 = 0x30;
    pub const BSLASH: u8 = 0x31;
    pub const SEMI: u8 = 0x33;
    pub const QUOTE: u8 = 0x34;
    pub const GRAVE: u8 = 0x35;
    pub const COMMA: u8 = 0x36;
    pub const DOT: u8 = 0x37;
    pub const SLASH: u8 = 0x38;
    pub const CAPS: u8 = 0x39;
    pub const F1: u8 = 0x3A;
    pub const F2: u8 = 0x3B;
    pub const F3: u8 = 0x3C;
    pub const F4: u8 = 0x3D;
    pub const F5: u8 = 0x3E;
    pub const F6: u8 = 0x3F;
    pub const F7: u8 = 0x40;
    pub const F8: u8 = 0x41;
    pub const F9: u8 = 0x42;
    pub const F10: u8 = 0x43;
    pub const F11: u8 = 0x44;
    pub const F12: u8 = 0x45;
    pub const HOME: u8 = 0x4A;
    pub const PGUP: u8 = 0x4B;
    pub const DEL: u8 = 0x4C;
    pub const END: u8 = 0x4D;
    pub const PGDN: u8 = 0x4E;
    pub const RIGHT: u8 = 0x4F;
    pub const LEFT: u8 = 0x50;
    pub const DOWN: u8 = 0x51;
    pub const UP: u8 = 0x52;
    pub const NUBS: u8 = 0x64;
}

// Modifier bit flags for KeyboardReport.modifier
pub mod modifier {
    pub const LCTRL: u8 = 1 << 0;
    pub const LSHIFT: u8 = 1 << 1;
    pub const LALT: u8 = 1 << 2;
    pub const LGUI: u8 = 1 << 3;
    pub const RCTRL: u8 = 1 << 4;
    pub const RSHIFT: u8 = 1 << 5;
    pub const RALT: u8 = 1 << 6;
    pub const RGUI: u8 = 1 << 7;
}

/// Key action — either a regular keycode, a modifier, the Fn key, or nothing
#[derive(Clone, Copy, Default)]
enum Action {
    Key(u8),
    Mod(u8),
    /// While it is held, the keys pressed do what `FN_LAYER` says
    Function,
    #[default]
    No,
}

type Layer = [[Action; ROWS]; COLS];

/// What the key codes type on a computer with the German layout. `scripts/render.mts` reads the labels from here.
#[rustfmt::skip]
const KEY_LABELS: &[(u8, &str)] = &[
    (A, "A"), (B, "B"), (C, "C"), (D, "D"), (E, "E"), (F, "F"), (G, "G"), (H, "H"), (I, "I"), (J, "J"), (K, "K"),
    (L, "L"), (M, "M"), (N, "N"), (O, "O"), (P, "P"), (Q, "Q"), (R, "R"), (S, "S"), (T, "T"), (U, "U"), (V, "V"),
    (W, "W"), (X, "X"), (Y, "Z"), (Z, "Y"),
    (N1, "1"), (N2, "2"), (N3, "3"), (N4, "4"), (N5, "5"), (N6, "6"), (N7, "7"), (N8, "8"), (N9, "9"), (N0, "0"),
    (MINUS, "ß"), (EQUAL, "´"), (LBRC, "Ü"), (RBRC, "+"), (BSLASH, "#"), (SEMI, "Ö"), (QUOTE, "Ä"), (GRAVE, "^"),
    (COMMA, ","), (DOT, "."), (SLASH, "-"), (NUBS, "<"),
    (ENTER, "Enter"), (ESC, "Esc"), (BKSP, "Bksp"), (TAB, "Tab"), (SPACE, "Space"), (CAPS, "Caps"), (DEL, "Del"),
    (F1, "F1"), (F2, "F2"), (F3, "F3"), (F4, "F4"), (F5, "F5"), (F6, "F6"), (F7, "F7"), (F8, "F8"), (F9, "F9"),
    (F10, "F10"), (F11, "F11"), (F12, "F12"),
    (HOME, "Home"), (END, "End"), (PGUP, "PgUp"), (PGDN, "PgDn"),
    (LEFT, "←"), (DOWN, "↓"), (UP, "↑"), (RIGHT, "→"),
];

/// The names of the modifiers. `scripts/render.mts` reads them too.
#[rustfmt::skip]
const MODIFIER_LABELS: &[(u8, &str)] = &[
    (LCTRL, "Ctrl"), (LSHIFT, "Shift"), (LALT, "Alt"), (LGUI, "Super"),
    (RCTRL, "Ctrl"), (RSHIFT, "Shift"), (RALT, "AltGr"), (RGUI, "Super"),
];

impl Action {
    fn label(self) -> &'static str {
        let (labels, value) = match self {
            Key(code) => (KEY_LABELS, code),
            Mod(bit) => (MODIFIER_LABELS, bit),
            Function => return "Fn",
            No => return "",
        };
        let entry = labels.iter().find(|(labelled, _)| *labelled == value);

        entry.map_or("?", |(_, label)| label)
    }
}

use Action::*;
use keycode::*;
use modifier::*;

/// QWERTZ base layer — requires OS set to German keyboard layout.
///
/// Matrix layout (COLS × ROWS):
///
/// Columns 0-6 = left half (outer→inner + thumb)
/// Columns 7-13 = right half (mirror: outer→inner + thumb)
///
/// Rows: 0=mod, 1=bottom, 2=home, 3=top, 4=num, 5=thumb
///
/// Inner column (5, 12) skips rows 3(top) and 4(num).
/// Thumb column (6, 13) only uses row 5.
///
/// README.md explains why the keys are where they are, and `render/layout.svg` shows them. Redraw it with `task render`
/// after a change.
#[rustfmt::skip]
const BASE_LAYER: Layer = {
    //               mod          bottom       home         top          num          thumb
    //               (row 0)      (row 1)      (row 2)      (row 3)      (row 4)      (row 5)
    [
        // Col 0: left outer     — QWERTZ output: Ctrl / Y / A / Q / 1
        [Mod(LCTRL), Key(Z),      Key(A),      Key(Q),      Key(N1),     No          ],
        // Col 1: left pinky     — QWERTZ output: Super / X / S / W / 2
        [Mod(LGUI),  Key(X),      Key(S),      Key(W),      Key(N2),     No          ],
        // Col 2: left ring      — QWERTZ output: Alt / C / D / E / 3
        [Mod(LALT),  Key(C),      Key(D),      Key(E),      Key(N3),     No          ],
        // Col 3: left middle    — QWERTZ output: Tab / V / F / R / 4
        [Key(TAB),   Key(V),      Key(F),      Key(R),      Key(N4),     No          ],
        // Col 4: left index     — QWERTZ output: Esc / B / G / T / 5
        [Key(ESC),   Key(B),      Key(G),      Key(T),      Key(N5),     No          ],
        // Col 5: left inner     — QWERTZ output: Bksp / < / ´ (rows 3,4 skipped)
        [Key(BKSP),  Key(NUBS),   Key(EQUAL),  No,          No,          No          ],
        // Col 6: left thumb     — QWERTZ output: Shift
        [No,         No,          No,          No,          No,          Mod(LSHIFT) ],
        // Col 7: right outer    — QWERTZ output: ß / - / Ö / P / 0
        [Key(MINUS), Key(SLASH),  Key(SEMI),   Key(P),      Key(N0),     No          ],
        // Col 8: right pinky    — QWERTZ output: # / . / L / O / 9
        [Key(BSLASH),Key(DOT),    Key(L),      Key(O),      Key(N9),     No          ],
        // Col 9: right ring     — QWERTZ output: + / , / K / I / 8
        [Key(RBRC),  Key(COMMA),  Key(K),      Key(I),      Key(N8),     No          ],
        // Col 10: right middle  — QWERTZ output: AltGr / M / J / U / 7
        [Mod(RALT),  Key(M),      Key(J),      Key(U),      Key(N7),     No          ],
        // Col 11: right index   — QWERTZ output: Enter / N / H / Z / 6
        [Key(ENTER), Key(N),      Key(H),      Key(Y),      Key(N6),     No          ],
        // Col 12: right inner   — QWERTZ output: Fn / Ä / Ü (rows 3,4 skipped)
        [Function,   Key(QUOTE),  Key(LBRC),   No,          No,          No          ],
        // Col 13: right thumb   — QWERTZ output: Space
        [No,         No,          No,          No,          No,          Key(SPACE)  ],
    ]
};

/// What the keys do while Fn is held. A key with `No` does the same as without Fn.
#[rustfmt::skip]
const FN_LAYER: Layer = {
    //               mod          bottom       home         top          num          thumb
    //               (row 0)      (row 1)      (row 2)      (row 3)      (row 4)      (row 5)
    [
        // Col 0: 1 → F1
        [No,         No,          No,          No,          Key(F1),     No          ],
        // Col 1: 2 → F2
        [No,         No,          No,          No,          Key(F2),     No          ],
        // Col 2: 3 → F3
        [No,         No,          No,          No,          Key(F3),     No          ],
        // Col 3: 4 → F4
        [No,         No,          No,          No,          Key(F4),     No          ],
        // Col 4: 5 → F5
        [No,         No,          No,          No,          Key(F5),     No          ],
        // Col 5: Bksp → Del, ´ → ^
        [Key(DEL),   No,          Key(GRAVE),  No,          No,          No          ],
        // Col 6: nothing
        [No,         No,          No,          No,          No,          No          ],
        // Col 7: Ö → F12, P → F11, 0 → F10
        [No,         No,          Key(F12),    Key(F11),    Key(F10),    No          ],
        // Col 8: L → right, O → End, 9 → F9
        [No,         No,          Key(RIGHT),  Key(END),    Key(F9),     No          ],
        // Col 9: K → up, I → page up, 8 → F8
        [No,         No,          Key(UP),     Key(PGUP),   Key(F8),     No          ],
        // Col 10: J → down, U → page down, 7 → F7
        [No,         No,          Key(DOWN),   Key(PGDN),   Key(F7),     No          ],
        // Col 11: H → left, Z → Home, 6 → F6
        [No,         No,          Key(LEFT),   Key(HOME),   Key(F6),     No          ],
        // Col 12: nothing
        [No,         No,          No,          No,          No,          No          ],
        // Col 13: nothing
        [No,         No,          No,          No,          No,          No          ],
    ]
};

#[derive(Default)]
pub struct Keymap {
    /// What each pressed key does. A key keeps it until its release, also if Fn changes in between.
    held: Layer,
}

impl Keymap {
    /// Convert the debounced key state into a USB HID keyboard report.
    pub fn report(&mut self, state: &KeyState) -> KeyboardReport {
        let mut modifier = 0;
        let mut keycodes = [0; MAX_KEYS];
        let mut free_slots = keycodes.iter_mut();
        let mut are_too_many = false;
        let pressed = state.as_flattened().iter();
        let base = BASE_LAYER.as_flattened().iter();
        let is_fn_held = pressed
            .clone()
            .zip(base.clone())
            .any(|(is_pressed, action)| *is_pressed && matches!(action, Function));
        let layers = base.zip(FN_LAYER.as_flattened());
        let keys = pressed.zip(self.held.as_flattened_mut()).zip(layers);

        for ((is_pressed, held), (base, with_fn)) in keys {
            if !is_pressed {
                *held = No;
            } else if matches!(held, No) {
                let has_second_action = !matches!(with_fn, No);
                *held = if is_fn_held && has_second_action {
                    *with_fn
                } else {
                    *base
                };
            }

            match held {
                Mod(bit) => modifier |= *bit,
                Key(code) => {
                    if let Some(slot) = free_slots.next() {
                        *slot = *code;
                    } else {
                        are_too_many = true;
                    }
                }
                Function | No => {}
            }
        }

        if are_too_many {
            keycodes = [TOO_MANY; MAX_KEYS];
        }

        KeyboardReport {
            modifier,
            reserved: 0,
            leds: 0,
            keycodes,
        }
    }
}

/// Shows what each key does as two tables, without and with Fn. The keys are where they are on the keyboard.
pub struct Overview;

impl Display for Overview {
    fn fmt(&self, formatter: &mut Formatter<'_>) -> fmt::Result {
        write!(formatter, "keymap:")?;
        write_table(formatter, |col, row| BASE_LAYER[col][row].label())?;
        write!(formatter, "\r\nwith Fn (a dot: the same as without):")?;
        write_table(formatter, |col, row| {
            match (BASE_LAYER[col][row], FN_LAYER[col][row]) {
                (No, _) => "",
                (_, No) => ".",
                (_, action) => action.label(),
            }
        })
    }
}

fn write_table(
    formatter: &mut Formatter<'_>,
    label: impl Fn(usize, usize) -> &'static str,
) -> fmt::Result {
    for row in (0..THUMB_ROW).rev() {
        write!(formatter, "\r\n")?;

        for col in 0..LEFT_THUMB {
            write!(formatter, "{:<6}", label(col, row))?;
        }

        write!(formatter, "  ")?;

        for col in (LEFT_THUMB + 1..RIGHT_THUMB).rev() {
            write!(formatter, "{:<6}", label(col, row))?;
        }
    }

    // Below the inner columns
    let left = label(LEFT_THUMB, THUMB_ROW);
    let right = label(RIGHT_THUMB, THUMB_ROW);
    write!(formatter, "\r\n{:30}{left:<6}  {right}", "")
}
