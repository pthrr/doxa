//! - Exactly the 58 positions with a switch do something. Fn alone types nothing.
//! - The digits, the letters and `, . -` are where a German keyboard has them.
//! - Each modifier key sets its own bit, and several add up.
//! - With Fn, some keys do something else, and all others the same as without it.
//! - Without a key, the report is empty.
//! - For every set of pressed keys: up to six are all reported. With more, every place says that they are too many.
//!   Modifiers always count.
//! - For every sequence of presses and releases: a key does what it did when it was pressed until its release, even if
//!   Fn is pressed or released in between.
//! - As text, the keymap shows every key at its place, without and with Fn.

use doxa_firmware::keymap::{COLS, KeyState, Keymap, Overview, ROWS, keycode::*, modifier::*};
use proptest::collection::vec;
use proptest::prelude::*;
use proptest::sample::{select, subsequence};
use usbd_hid::descriptor::KeyboardReport;

type Position = (usize, usize);

const MOD_ROW: usize = 0;
const THUMB_ROW: usize = 5;
const FN: Position = (12, MOD_ROW);

/// The bits of the modifiers and the codes of the keys, sorted.
type Content = (u8, Vec<u8>);

fn pressed(positions: &[Position]) -> KeyState {
    let mut state = KeyState::default();

    for &(col, row) in positions {
        state[col][row] = true;
    }

    state
}

fn content(report: &KeyboardReport) -> Content {
    let mut keycodes = report.keycodes.to_vec();
    keycodes.retain(|&code| code != NO);
    keycodes.sort();

    (report.modifier, keycodes)
}

/// What is reported if these keys are pressed at the same moment.
fn typed(positions: &[Position]) -> Content {
    content(&Keymap::default().report(&pressed(positions)))
}

/// What keys that do this one by one have to report together.
fn together<'a>(contents: impl IntoIterator<Item = &'a Content>) -> Content {
    let mut modifier = 0;
    let mut keycodes = Vec::new();

    for (bits, codes) in contents {
        modifier |= bits;
        keycodes.extend(codes);
    }

    if keycodes.len() > 6 {
        keycodes = vec![TOO_MANY; 6];
    }

    keycodes.sort();
    (modifier, keycodes)
}

fn all_positions() -> Vec<Position> {
    (0..COLS)
        .flat_map(|col| (0..ROWS).map(move |row| (col, row)))
        .collect()
}

/// Inner columns have no switch in the rows top and num. Thumb columns have one switch, in a row of its own.
fn has_switch((col, row): Position) -> bool {
    match col % 7 {
        5 => row <= 2,
        6 => row == THUMB_ROW,
        _ => row != THUMB_ROW,
    }
}

#[test]
fn exactly_the_positions_with_a_switch_do_something() {
    let nothing = typed(&[]);
    let switches = all_positions()
        .into_iter()
        .filter(|&position| has_switch(position));

    assert_eq!(switches.count(), 58);

    for position in all_positions() {
        let does_something = typed(&[position]) != nothing;
        let is_expected = has_switch(position) && position != FN;

        assert_eq!(does_something, is_expected, "{position:?}");
    }
}

#[test]
fn the_most_used_keys_are_where_a_german_keyboard_has_them() {
    // From left to right, as the fingers find them
    let columns = [0, 1, 2, 3, 4, 11, 10, 9, 8, 7];
    // The codes have the names of the US layout, where Y and Z are swapped, and Ö and - are other characters
    let rows = [
        (4, [N1, N2, N3, N4, N5, N6, N7, N8, N9, N0]),
        (3, [Q, W, E, R, T, Y, U, I, O, P]),
        (2, [A, S, D, F, G, H, J, K, L, SEMI]),
        (1, [Z, X, C, V, B, N, M, COMMA, DOT, SLASH]),
    ];

    for (row, codes) in rows {
        for (col, code) in columns.into_iter().zip(codes) {
            assert_eq!(typed(&[(col, row)]), (0, vec![code]), "{col}, {row}");
        }
    }
}

#[test]
fn each_modifier_sets_its_own_bit() {
    let modifiers = [
        ((0, MOD_ROW), LCTRL),
        ((1, MOD_ROW), LGUI),
        ((2, MOD_ROW), LALT),
        ((6, THUMB_ROW), LSHIFT),
        ((10, MOD_ROW), RALT),
    ];

    for (position, bit) in modifiers {
        assert_eq!(typed(&[position]), (bit, vec![]), "{position:?}");
    }

    let control_and_alt = typed(&[(0, MOD_ROW), (2, MOD_ROW)]);
    assert_eq!(control_and_alt, (LCTRL | LALT, vec![]));
}

#[test]
fn some_keys_do_something_else_with_fn() {
    let second_actions = [
        ((0, 4), F1),
        ((1, 4), F2),
        ((2, 4), F3),
        ((3, 4), F4),
        ((4, 4), F5),
        ((11, 4), F6),
        ((10, 4), F7),
        ((9, 4), F8),
        ((8, 4), F9),
        ((7, 4), F10),
        ((7, 3), F11),
        ((7, 2), F12),
        ((11, 2), LEFT),
        ((10, 2), DOWN),
        ((9, 2), UP),
        ((8, 2), RIGHT),
        ((11, 3), HOME),
        ((10, 3), PGDN),
        ((9, 3), PGUP),
        ((8, 3), END),
        ((5, 0), DEL),
        ((5, 2), GRAVE),
    ];

    for (position, code) in second_actions {
        assert_eq!(typed(&[FN, position]), (0, vec![code]), "{position:?}");
    }

    for position in all_positions() {
        if second_actions.iter().all(|&(other, _)| other != position) {
            assert_eq!(typed(&[FN, position]), typed(&[position]), "{position:?}");
        }
    }
}

#[test]
fn no_key_gives_an_empty_report() {
    assert_eq!(typed(&[]), (0, vec![]));
}

#[test]
fn the_overview_shows_every_key_at_its_place() {
    let expected = "\
keymap:
1     2     3     4     5                   6     7     8     9     0
Q     W     E     R     T                   Z     U     I     O     P
A     S     D     F     G     ´       Ü     H     J     K     L     Ö
Y     X     C     V     B     <       Ä     N     M     ,     .     -
Ctrl  Super Alt   Tab   Esc   Bksp    Fn    Enter AltGr +     #     ß
                              Shift   Space
with Fn (a dot: the same as without):
F1    F2    F3    F4    F5                  F6    F7    F8    F9    F10
.     .     .     .     .                   Home  PgDn  PgUp  End   F11
.     .     .     .     .     ^       .     ←     ↓     ↑     →     F12
.     .     .     .     .     .       .     .     .     .     .     .
.     .     .     .     .     Del     .     .     .     .     .     .
                              .       .";
    let overview = Overview.to_string();
    let lines: Vec<_> = overview.split("\r\n").map(str::trim_end).collect();

    assert_eq!(lines, expected.lines().collect::<Vec<_>>());
}

/// Up to twice as many keys as a report holds.
fn some_positions() -> impl Strategy<Value = Vec<Position>> {
    subsequence(all_positions(), 0..=12)
}

/// Five keys and Fn, each pressed and released several times in any order.
fn some_changes() -> impl Strategy<Value = Vec<Position>> {
    subsequence(all_positions(), 5)
        .prop_flat_map(|positions| vec(prop_oneof![1 => Just(FN), 3 => select(positions)], 0..30))
}

proptest! {
    #![proptest_config(ProptestConfig { failure_persistence: None, ..ProptestConfig::default() })]

    #[test]
    fn every_set_of_keys_is_reported(positions in some_positions()) {
        let is_fn_held = positions.contains(&FN);
        let alone: Vec<_> = positions
            .iter()
            .map(|&position| if is_fn_held { typed(&[FN, position]) } else { typed(&[position]) })
            .collect();

        prop_assert_eq!(typed(&positions), together(&alone));
    }

    #[test]
    fn a_held_key_keeps_what_it_does(changes in some_changes()) {
        let mut keymap = Keymap::default();
        let mut held: Vec<(Position, Content)> = Vec::new();

        for change in changes {
            if held.iter().any(|&(position, _)| position == change) {
                held.retain(|&(position, _)| position != change);
            } else {
                let is_fn_held = held.iter().any(|&(position, _)| position == FN);
                let content = if is_fn_held { typed(&[FN, change]) } else { typed(&[change]) };
                held.push((change, content));
            }

            let positions: Vec<_> = held.iter().map(|&(position, _)| position).collect();
            let report = keymap.report(&pressed(&positions));

            prop_assert_eq!(content(&report), together(held.iter().map(|(_, content)| content)));
        }
    }
}
