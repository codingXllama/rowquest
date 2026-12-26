# Security

RowQuest is a static page. It has no server, accounts, payments or tracking, and keeps its data in the player's browser.

- The published page may only run its own files and contact its own address (Content Security Policy).
- Bluetooth data is treated as hostile: every packet is bounds-checked, and tests feed the parsers random bytes.
- The game only listens to rowing machines. A test fails if code that writes to one appears.
- Text from devices and players is never turned into HTML, and exported spreadsheets neutralise formulas.

**Known limit:** browser storage belongs to the whole address `codingxllama.github.io`, so other sites published there could read RowQuest's data.

To report a problem, use **Report a vulnerability** on this repository's Security tab.
