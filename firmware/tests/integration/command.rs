//! - Each command word at the end of its line gives its command, for every kind of line end and with spaces around it.
//! - Nothing happens before the line ends.
//! - Another single word of small letters is an unknown command.
//! - Every other line is ignored, also the lines that the keyboard logs itself, and longer ones than any command.
//! - For every text: exactly the lines with a single word of small letters get an answer.

use doxa_firmware::command::{COMMANDS, Command, CommandReader};
use proptest::collection::vec;
use proptest::prelude::*;
use proptest::sample::select;

const LONGEST_LINE: usize = 16;

fn read(text: &str) -> Vec<Command> {
    let mut reader = CommandReader::default();
    text.bytes().filter_map(|byte| reader.read(byte)).collect()
}

#[test]
fn each_word_gives_its_command() {
    let words = [
        ("help", Command::Help),
        ("keymap", Command::Keymap),
        ("status", Command::Status),
        ("light", Command::Light),
        ("bootloader", Command::Bootloader),
    ];

    assert_eq!(words.len(), COMMANDS.len());

    for (word, command) in words {
        for line in [
            format!("{word}\n"),
            format!("{word}\r"),
            format!("{word}\r\n"),
            format!("  {word} \n"),
        ] {
            assert_eq!(read(&line), [command], "{line:?}");
        }
    }
}

#[test]
fn nothing_happens_before_the_line_ends() {
    assert_eq!(read("bootloader"), []);
    assert_eq!(read("boot\nloader"), [Command::Unknown]);
}

#[test]
fn another_word_is_unknown() {
    assert_eq!(
        read("keympa\nstatus\n"),
        [Command::Unknown, Command::Status]
    );
}

#[test]
fn other_lines_are_ignored() {
    for line in [
        "",
        "   ",
        "Help",
        "help me",
        "42",
        "0.010 INFO doxa keyboard started",
        "0.020 WARN unknown command, try help",
        "bootloaderbootloader",
    ] {
        assert_eq!(read(&format!("{line}\r\n")), [], "{line:?}");
        assert_eq!(read(&format!("{line}\r\nhelp\r\n")), [Command::Help]);
    }
}

proptest! {
    #![proptest_config(ProptestConfig { failure_persistence: None, ..ProptestConfig::default() })]

    #[test]
    fn exactly_the_single_words_get_an_answer(
        parts in vec(select(vec!["help", "status", "a", "xyz", "Z", "7", "ü", " ", "\r", "\n", "\n"]), 0..60)
    ) {
        let text = parts.concat() + "\n";
        let words = text
            .split(['\r', '\n'])
            .filter(|line| line.len() <= LONGEST_LINE)
            .map(|line| line.trim_matches(' '))
            .filter(|line| !line.is_empty() && line.chars().all(|letter| letter.is_ascii_lowercase()));

        prop_assert_eq!(read(&text).len(), words.count());
    }
}
