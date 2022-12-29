//! Task: scans the keys and hands over what is pressed.

use doxa_firmware::debounce::Debouncer;
use doxa_firmware::keymap::Keymap;
use embassy_rp::watchdog::Watchdog;
use embassy_time::{Duration, Instant, Timer};

use crate::matrix::Matrix;
use crate::telemetry::{self, Measurements};
use crate::usb;

/// Without a scan for this long, the chip restarts.
const WATCHDOG_TIMEOUT: Duration = Duration::from_secs(1);

#[embassy_executor::task]
pub async fn run(mut matrix: Matrix, mut watchdog: Watchdog) {
    let mut debouncer = Debouncer::default();
    let mut keymap = Keymap::default();
    let mut last_scan = Instant::now();
    let mut longest_gap = Duration::MIN;

    watchdog.pause_on_debug(true);
    watchdog.start(WATCHDOG_TIMEOUT);

    loop {
        let now = Instant::now();
        longest_gap = longest_gap.max(now - last_scan);
        last_scan = now;

        let raw = matrix.scan();
        let stable = debouncer.update(&raw);
        usb::KEYBOARD_REPORT.signal(keymap.report(&stable));
        watchdog.feed(WATCHDOG_TIMEOUT);

        if telemetry::REQUEST.try_take().is_some() {
            telemetry::MEASUREMENTS.signal(Measurements {
                longest_gap,
                most_bounces: debouncer.most_bounces(),
            });
            longest_gap = Duration::MIN;
        }

        Timer::after(Duration::from_millis(1)).await;
    }
}
