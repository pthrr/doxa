//! - A press or a release counts after 5 equal scans in a row.
//! - A shorter bounce changes nothing, and counting starts again after it.
//! - Keys do not influence each other.
//! - For every sequence of scans, a key is what its last run of at least 5 equal scans was, whatever the others do.
//! - A bounce counts once for its key, a clean press does not count.

use doxa_firmware::debounce::Debouncer;
use doxa_firmware::keymap::{COLS, KeyState, ROWS};
use proptest::array::{uniform6, uniform14};
use proptest::collection::vec;
use proptest::prelude::*;

const SCANS: usize = 5;

fn pressed(positions: &[(usize, usize)]) -> KeyState {
    let mut state = KeyState::default();

    for &(col, row) in positions {
        state[col][row] = true;
    }

    state
}

/// Feeds in the same scan several times. Returns the last result.
fn repeat(debouncer: &mut Debouncer, scan: &KeyState, count: usize) -> KeyState {
    let mut stable = KeyState::default();

    for _ in 0..count {
        stable = debouncer.update(scan);
    }

    stable
}

/// The rule for one key, written without a counter.
fn is_pressed_after(scans: &[bool]) -> bool {
    scans
        .windows(SCANS)
        .rev()
        .find(|run| run.iter().all(|scan| *scan == run[0]))
        .is_some_and(|run| run[0])
}

/// Without its bounces, a key has 10 states: pressed or not, and 0 to 4 scans that say otherwise. 12 scans are enough to
/// reach each of them and to leave it in both ways.
#[test]
fn every_sequence_follows_the_rule() {
    const LENGTH: usize = 12;

    for sequence in 0..1 << LENGTH {
        let scans: Vec<_> = (0..LENGTH)
            .map(|index| sequence >> index & 1 == 1)
            .collect();
        let mut debouncer = Debouncer::default();

        for (index, &scan) in scans.iter().enumerate() {
            let mut state = KeyState::default();
            state[3][2] = scan;
            let so_far = &scans[..=index];

            assert_eq!(
                debouncer.update(&state)[3][2],
                is_pressed_after(so_far),
                "{so_far:?}"
            );
        }
    }
}

proptest! {
    #![proptest_config(ProptestConfig { failure_persistence: None, ..ProptestConfig::default() })]

    /// The scans come in runs, because five equal ones in a row are rare by chance.
    #[test]
    fn every_key_follows_the_rule_for_itself(
        runs in vec((uniform14(uniform6(any::<bool>())), 1..8_usize), 1..8)
    ) {
        let scans: Vec<KeyState> = runs
            .iter()
            .flat_map(|&(scan, count)| std::iter::repeat_n(scan, count))
            .collect();
        let mut debouncer = Debouncer::default();
        let mut stable = KeyState::default();

        for scan in &scans {
            stable = debouncer.update(scan);
        }

        for col in 0..COLS {
            for row in 0..ROWS {
                let own: Vec<_> = scans.iter().map(|scan| scan[col][row]).collect();

                prop_assert_eq!(stable[col][row], is_pressed_after(&own), "column {}, row {}", col, row);
            }
        }
    }
}

#[test]
fn a_press_counts_after_five_scans() {
    let mut debouncer = Debouncer::default();
    let key = pressed(&[(3, 2)]);

    assert_eq!(repeat(&mut debouncer, &key, SCANS - 1), pressed(&[]));
    assert_eq!(debouncer.update(&key), key);
}

#[test]
fn a_release_counts_after_five_scans() {
    let mut debouncer = Debouncer::default();
    let key = pressed(&[(3, 2)]);
    repeat(&mut debouncer, &key, SCANS);

    assert_eq!(repeat(&mut debouncer, &pressed(&[]), SCANS - 1), key);
    assert_eq!(debouncer.update(&pressed(&[])), pressed(&[]));
}

#[test]
fn a_bounce_starts_the_count_again() {
    let mut debouncer = Debouncer::default();
    let key = pressed(&[(3, 2)]);
    repeat(&mut debouncer, &key, SCANS - 1);

    assert_eq!(debouncer.update(&pressed(&[])), pressed(&[]));
    assert_eq!(repeat(&mut debouncer, &key, SCANS - 1), pressed(&[]));
    assert_eq!(debouncer.update(&key), key);
}

#[test]
fn keys_do_not_influence_each_other() {
    let mut debouncer = Debouncer::default();
    let (first, second) = ((0, 0), (13, 5));
    repeat(&mut debouncer, &pressed(&[first]), 2);

    // The first key has three scans left, the second one five.
    assert_eq!(
        repeat(&mut debouncer, &pressed(&[first, second]), 3),
        pressed(&[first])
    );
    assert_eq!(
        repeat(&mut debouncer, &pressed(&[first, second]), 2),
        pressed(&[first, second])
    );
}

#[test]
fn a_clean_press_is_no_bounce() {
    let mut debouncer = Debouncer::default();
    repeat(&mut debouncer, &pressed(&[(3, 2)]), 2 * SCANS);
    repeat(&mut debouncer, &pressed(&[]), 2 * SCANS);

    assert_eq!(debouncer.most_bounces(), None);
}

#[test]
fn a_short_bounce_counts_once_for_its_key() {
    let mut debouncer = Debouncer::default();
    repeat(&mut debouncer, &pressed(&[(3, 2)]), SCANS - 1);
    repeat(&mut debouncer, &pressed(&[]), SCANS);
    assert_eq!(debouncer.most_bounces(), Some((3, 2, 1)));

    for _ in 0..2 {
        debouncer.update(&pressed(&[(13, 5)]));
        debouncer.update(&pressed(&[]));
    }

    assert_eq!(debouncer.most_bounces(), Some((13, 5, 2)));
}
