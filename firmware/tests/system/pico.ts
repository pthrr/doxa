/**
 * An emulated Pico that runs the firmware `task build` wrote, with the keys at its pins and a computer at its USB port.
 *
 * Time only passes in `run`. All times are in milliseconds.
 */
import { readFileSync } from "node:fs";
import { ConsoleLogger, GPIOPinState, LogLevel, type RP2040, Simulator, USBCDC } from "rp2040js";

export type Key = { column: number; row: number };

type ClockAlarm = ReturnType<Simulator["clock"]["createAlarm"]>;

/** A part of a program and where the chip expects it. */
type Segment = { address: number; bytes: Uint8Array };

/** The parts of the emulated USB port that rp2040js keeps to itself. */
type UsbStatus = { sieStatus: number; sieStatusUpdated: () => void };

/** The parts of the emulated watchdog that rp2040js does not export a type for. */
type Watchdog = { onWatchdogTrigger: () => void; reason: number; readonly scratchData: Uint32Array };

const FIRMWARE = new URL("../../target/thumbv6m-none-eabi/release/doxa-firmware", import.meta.url);
const FLASH = 0x10000000;
const ROM_SIZE = 0x4000;
const WATCHDOG = 0x40058;
const NANOS = 1e6; // in a millisecond
const NANOS_PER_CYCLE = 8; // at 125 MHz
const SHORTEST_SLEEP = 1000; // nanoseconds
/** The pins of the boards, by column and by row. */
const COLUMN_PINS = [12, 11, 10, 9, 8, 13, 14, 19, 20, 21, 22, 26, 18, 17];
const ROW_PINS = [6, 5, 4, 3, 2, 7];
const LIGHT_PIN = 1;
/**
 * Nanoseconds until a row is low after its column. A resistor on the middle board pulls it down in about 800, by
 * estimate. The emulated rows are slower, so that the tests fail if the firmware leaves too little time.
 */
const ROW_FALL = 2000;

/** The ROM writes this number before it restarts the chip into a program of its choice, such as its bootloader. */
const START_FROM_ROM = 0xb007c0d3;

// Bits of the USB port's status
const USB_SLEEPS = 1 << 4;
const USB_WAKES = 1 << 11;

const DESCRIPTOR_INTERFACE = 4;
const DESCRIPTOR_ENDPOINT = 5;
const CLASS_KEYBOARD = "3/1/1";

/** The segments of an ELF file that hold something for the memory of the chip. */
function readProgram(file: string | URL): Segment[] {
    const elf = readFileSync(file);
    const [start, size, count] = [elf.readUInt32LE(28), elf.readUInt16LE(42), elf.readUInt16LE(44)];

    return Array.from({ length: count }, (_, index) => start + index * size)
        .filter((header) => elf.readUInt32LE(header) === 1 && elf.readUInt32LE(header + 16) > 0)
        .map((header) => {
            const offset = elf.readUInt32LE(header + 4);
            return {
                address: elf.readUInt32LE(header + 12),
                bytes: elf.subarray(offset, offset + elf.readUInt32LE(header + 16)),
            };
        });
}

function readRom(): Uint32Array {
    const file = process.env.PICO_BOOTROM;

    if (file === undefined) {
        throw new Error("PICO_BOOTROM is not set. Run this in the development shell.");
    }

    const rom = new Uint8Array(ROM_SIZE);

    for (const { address, bytes } of readProgram(file)) {
        rom.set(bytes, address);
    }

    return new Uint32Array(rom.buffer);
}

const rom = readRom();
const firmware = readProgram(FIRMWARE);

export class Pico {
    /** Everything the serial port has sent. */
    log = "";
    /** The interfaces the computer sees, each as class/subclass/protocol. */
    interfaces: string[] = [];
    /** How often the watchdog has restarted the chip. */
    restarts = 0;
    isInBootloader = false;
    /** Whether the computer has accepted the keyboard. */
    isAccepted = false;

    private simulator = new Simulator();
    private serial = new USBCDC(this.chip.usbCtrl);
    private readonly pressed = new Set<Key>();
    /** The rows that a pressed key connects to a high column. */
    private connectedRows = new Set<number>();
    /** For each row, what makes it low after `ROW_FALL`. */
    private rowFalls: ClockAlarm[] = [];
    private reports: number[][] = [];
    private lastReport = "";
    private keyboardEndpoint = -1;
    private isRestarting = false;

    constructor() {
        this.start();
        // After power on, the RAM holds anything
        this.chip.sram.forEach((_, index, ram) => {
            ram[index] = (index * 7919) >> 3;
        });
    }

    run(milliseconds: number): void {
        let end = this.simulator.clock.nanos + milliseconds * NANOS;

        while (this.simulator.clock.nanos < end && !this.isInBootloader) {
            const { clock } = this.simulator;
            const { core } = this.chip;

            if (core.waiting) {
                // Asleep until something happens. The clock gives 0 if nothing will.
                clock.tick(Math.min(clock.nanosToNextAlarm || SHORTEST_SLEEP, end - clock.nanos));
            } else {
                clock.tick(core.executeInstruction() * NANOS_PER_CYCLE);
            }

            if (this.isRestarting) {
                end -= clock.nanos;
                this.restart();
            }
        }
    }

    press(...keys: Key[]): void {
        for (const key of keys) {
            this.pressed.add(key);
        }

        this.connectKeys();
    }

    release(...keys: Key[]): void {
        for (const key of keys) {
            this.pressed.delete(key);
        }

        this.connectKeys();
    }

    /** Sends a text to the serial port, all at once. */
    send(text: string): void {
        const bytes = [...Buffer.from(text)];
        const last = bytes.pop();

        for (const byte of bytes) {
            this.serial.txFIFO.push(byte);
        }

        if (last !== undefined) {
            this.serial.sendSerialByte(last);
        }
    }

    get isLit(): boolean {
        return this.chip.gpio[LIGHT_PIN].value === GPIOPinState.High;
    }

    /** The computer falls asleep. */
    sleep(): void {
        this.setUsbStatus(USB_SLEEPS);
    }

    /** The computer wakes up. */
    wake(): void {
        this.setUsbStatus(USB_WAKES);
    }

    /** The computer resets the USB port, and does not accept the keyboard again. */
    resetUsb(): void {
        this.chip.usbCtrl.resetDevice();
    }

    /** No interrupt arrives any more, so the firmware sleeps forever. */
    hang(): void {
        this.chip.core.enabledInterrupts = 0;
    }

    /**
     * What the keyboard has reported since the last call, without repetitions. Each report is the byte with the
     * modifiers and then the codes of the keys.
     */
    takeReports(): number[][] {
        const reports = this.reports;
        this.reports = [];
        return reports;
    }

    private get chip(): RP2040 {
        return this.simulator.rp2040;
    }

    private get watchdog(): Watchdog {
        return this.chip.peripherals[WATCHDOG] as unknown as Watchdog;
    }

    private start(): void {
        const { chip } = this;
        chip.logger = new ConsoleLogger(LogLevel.Error);
        chip.loadBootrom(new Uint32Array(rom));

        for (const { address, bytes } of firmware) {
            chip.flash.set(bytes, address - FLASH);
        }

        this.connectedRows.clear();
        this.rowFalls = ROW_PINS.map((pin) =>
            this.simulator.clock.createAlarm(() => chip.gpio[pin].setInputValue(false)),
        );

        for (const pin of COLUMN_PINS) {
            chip.gpio[pin].addListener(() => this.connectKeys());
        }

        this.watchdog.onWatchdogTrigger = () => {
            this.isRestarting = true;
        };
        this.connectUsb();
        chip.core.PC = FLASH;
    }

    /** A restart keeps the RAM and the watchdog's reason. The rest of the chip starts anew. */
    private restart(): void {
        const { chip, watchdog } = this;
        const [, , , , mark, , , entry] = watchdog.scratchData;
        this.isRestarting = false;
        this.restarts += 1;

        if (mark === START_FROM_ROM) {
            this.isInBootloader = entry < ROM_SIZE;
            return;
        }

        this.simulator = new Simulator();
        this.serial = new USBCDC(this.chip.usbCtrl);
        this.start();
        this.chip.sram.set(chip.sram);
        this.watchdog.reason = watchdog.reason;
    }

    /** A pressed key connects its column to its row, and its diode lets only a high column through. */
    private connectKeys(): void {
        const { gpio } = this.chip;
        const isHigh = ({ column }: Key): boolean => gpio[COLUMN_PINS[column]].value === GPIOPinState.High;
        const connectedRows = new Set([...this.pressed].filter(isHigh).map(({ row }) => row));

        for (const [row, pin] of ROW_PINS.entries()) {
            if (connectedRows.has(row)) {
                this.rowFalls[row].cancel();
                gpio[pin].setInputValue(true);
            } else if (this.connectedRows.has(row)) {
                this.rowFalls[row].schedule(ROW_FALL);
            }
        }

        this.connectedRows = connectedRows;
    }

    private setUsbStatus(bit: number): void {
        const usb = this.chip.usbCtrl as unknown as UsbStatus;
        usb.sieStatus |= bit;
        usb.sieStatusUpdated();
    }

    /** rp2040js plays the computer for the serial port. This listens to the rest of what the firmware sends. */
    private connectUsb(): void {
        const { usbCtrl } = this.chip;
        const receive = usbCtrl.onEndpointWrite;
        const descriptors: number[] = [];

        this.serial.onSerialData = (bytes) => {
            this.log += Buffer.from(bytes).toString("utf8");
        };
        this.serial.onDeviceConnected = () => {
            this.isAccepted = true;
        };
        usbCtrl.onEndpointWrite = (endpoint, bytes) => {
            receive?.(endpoint, bytes);

            if (endpoint === 0) {
                descriptors.push(...bytes);
                this.readDescriptors(descriptors);
            } else if (endpoint === this.keyboardEndpoint) {
                this.receiveReport(bytes);
            }
        };
    }

    /** Each descriptor starts with its length and its type. */
    private readDescriptors(descriptors: number[]): void {
        this.interfaces = [];
        let start = 0;

        while (start < descriptors.length && descriptors[start] > 0) {
            const descriptor = descriptors.slice(start, start + descriptors[start]);

            if (descriptor[1] === DESCRIPTOR_INTERFACE) {
                this.interfaces.push(descriptor.slice(5, 8).join("/"));
            } else if (descriptor[1] === DESCRIPTOR_ENDPOINT && this.interfaces.at(-1) === CLASS_KEYBOARD) {
                this.keyboardEndpoint = descriptor[2] & 0xf;
            }

            start += descriptor.length;
        }
    }

    private receiveReport([modifiers, , ...codes]: Uint8Array): void {
        const report = [modifiers, ...codes.filter((code) => code !== 0)];
        const text = report.join();

        if (text !== this.lastReport) {
            this.reports.push(report);
            this.lastReport = text;
        }
    }
}
