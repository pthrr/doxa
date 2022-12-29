/* The Pico has 2 MB of flash. The chip starts with the first 256 bytes, which set up the flash for the program. */
MEMORY {
    BOOT2 : ORIGIN = 0x10000000, LENGTH = 0x100
    FLASH : ORIGIN = 0x10000100, LENGTH = 2048K - 0x100
    PANIC : ORIGIN = 0x20000000, LENGTH = 1K
    RAM   : ORIGIN = 0x20000400, LENGTH = 264K - 1K
}

/* Keeps the message of a crash over a restart. The end of the RAM would lose it: the ROM uses it at every start. */
_panic_dump_start = ORIGIN(PANIC);
_panic_dump_end = ORIGIN(PANIC) + LENGTH(PANIC);
