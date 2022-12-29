/// Room for every command. Longer lines are ignored.
const LONGEST_LINE: usize = 16;

/// Every command: the word to type, what it means, and what `help` says about it.
pub const COMMANDS: [(&str, Command, &str); 5] = [
    ("help", Command::Help, "list the commands"),
    ("keymap", Command::Keymap, "show what each key does"),
    (
        "status",
        Command::Status,
        "show scan time, bounces and temperature",
    ),
    ("light", Command::Light, "turn the light off, or on again"),
    (
        "bootloader",
        Command::Bootloader,
        "restart to receive a new firmware",
    ),
];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Command {
    Help,
    Keymap,
    Status,
    Light,
    Bootloader,
    /// A single word that is no command
    Unknown,
}

/// Collects the received bytes until a line ends.
#[derive(Default)]
pub struct CommandReader {
    line: [u8; LONGEST_LINE],
    /// Also counts the bytes that did not fit
    length: usize,
}

impl CommandReader {
    /// Take the next byte. If it ends a line with a single word of small letters, return what the word means.
    ///
    /// Any other line is ignored. A terminal may send the log back, and an answer to that would be sent back too,
    /// without end. No line of the log is a single word of small letters.
    pub fn read(&mut self, byte: u8) -> Option<Command> {
        if byte != b'\r' && byte != b'\n' {
            if let Some(place) = self.line.get_mut(self.length) {
                *place = byte;
            }

            self.length = self.length.saturating_add(1);
            return None;
        }

        let length = core::mem::take(&mut self.length);
        let word = self.line.get(..length)?.trim_ascii();

        if word.is_empty() || !word.iter().all(u8::is_ascii_lowercase) {
            return None;
        }

        let known = COMMANDS.iter().find(|(name, ..)| name.as_bytes() == word);
        Some(known.map_or(Command::Unknown, |(_, command, _)| *command))
    }
}
