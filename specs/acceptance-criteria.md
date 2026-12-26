# Acceptance criteria

| # | Criterion | Checked by |
|---|-----------|-----------|
| A1 | Simulated rower plays a full Lane Challenge to the results screen | browser test |
| A2 | An FTMS device connects through Web Bluetooth and drives live readings | browser test with a fake `navigator.bluetooth`; real hardware by hand |
| A3 | Losing the device pauses play; reconnecting lets the player resume | unit + browser test |
| A4 | A metric the device does not send reads "Not available" | unit + browser test |
| A5 | Three or more visibly different worlds are playable | browser test, screenshots |
| A6 | XP, missions and history survive a reload | browser test |
| A7 | Stopping early saves the session and gives participation XP | unit + browser test |
| A8 | No characteristic write exists in the source | unit test |
| A9 | No layer imports a layer above it | unit test |
| A10 | JSON and CSV exports contain the session, blanks for missing values | unit test |
| A11 | No horizontal overflow at 360x640, 780x360, 820x1180, 1440x900 | browser test |
| A12 | Targets stay in the comfort range for every generated course | unit test over many seeds |
| A13 | Lint, types, unit tests, build and browser tests pass | `npm run check` |
