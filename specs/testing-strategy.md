# Testing strategy

- **Unit (Vitest):** everything in `domain`, `application` with fake ports, IndexedDB through `fake-indexeddb`. No timers: time is passed in.
- **Property-style:** course generation runs over many seeds, difficulties and lane counts.
- **Architecture:** import rules, no characteristic writes, no clock or randomness in the core.
- **Browser (Playwright, installed Chrome):** real build, simulated rower at 8x speed through `?speed=8`, and a fake Web Bluetooth device that emits real FTMS bytes.
- **By hand:** a real rower, using the checklist in `docs/hardware-compatibility.md`. No automated test replaces this.
