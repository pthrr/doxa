//! Task: the serial port. The log goes out, commands come in.

use core::cell::RefCell;
use core::fmt::Write;

use doxa_firmware::command::{COMMANDS, Command, CommandReader};
use doxa_firmware::keymap::Overview;
use embassy_rp::rom_data::reset_to_usb_boot;
use embassy_rp::watchdog::ResetReason;
use embassy_sync::blocking_mutex::Mutex;
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_time::Instant;
use embassy_usb_logger::{ReceiverHandler, Writer, with_custom_style};
use log::{LevelFilter, Record, error, info, warn};

use crate::usb::SerialPort;
use crate::{light, telemetry};

/// Bytes of log that wait for a reader. When they are full, new lines are dropped.
const LOG_BUFFER: usize = 2048;

#[embassy_executor::task]
pub async fn run(port: SerialPort, restart_reason: Option<ResetReason>) {
    // This also registers the logger. Earlier lines would be lost, so this task has to start first.
    let log = with_custom_style!(LOG_BUFFER, LevelFilter::Info, port, write_line, Commands);
    info!("doxa keyboard started");

    if let Some(message) = panic_persist::get_panic_message_utf8() {
        error!("it crashed before: {}", message.trim_end());
    } else if restart_reason == Some(ResetReason::TimedOut) {
        warn!("it hung before, and the watchdog restarted it");
    }

    log.await;
}

fn write_line(record: &Record, writer: &mut Writer<'_, LOG_BUFFER>) {
    let uptime = Instant::now().as_millis();
    let (seconds, millis) = (uptime / 1000, uptime % 1000);

    // Writing to the log buffer never fails: it drops what does not fit
    let _ = write!(
        writer,
        "{seconds}.{millis:03} {} {}\r\n",
        record.level(),
        record.args()
    );
}

struct Commands(Mutex<CriticalSectionRawMutex, RefCell<CommandReader>>);

impl ReceiverHandler for Commands {
    async fn handle_data(&self, data: &[u8]) {
        for &byte in data {
            let command = self.0.lock(|reader| reader.borrow_mut().read(byte));

            if let Some(command) = command {
                run_command(command);
            }
        }
    }

    fn new() -> Self {
        Self(Mutex::new(RefCell::new(CommandReader::default())))
    }
}

fn run_command(command: Command) {
    match command {
        Command::Help => {
            for (name, _, description) in COMMANDS {
                info!("{name}: {description}");
            }
        }
        Command::Keymap => info!("{Overview}"),
        Command::Status => telemetry::REQUEST.signal(()),
        Command::Light => light::TOGGLE.signal(()),
        Command::Bootloader => reset_to_usb_boot(0, 0),
        Command::Unknown => warn!("unknown command, try help"),
    }
}
