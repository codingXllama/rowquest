# Architecture

```mermaid
flowchart TB
  main[main.tsx: composition root]
  subgraph ui[ui: React, React Three Fiber]
    screens --- scene
  end
  subgraph app[application: use cases and stores]
    device[DeviceService] --- session[SessionController] --- profile[ProfileService]
    ports[[ports.ts]]
  end
  subgraph core[pure core]
    domain[domain: parsing, engine, scoring, XP, analytics]
    content[content: worlds, missions, cosmetics, badges]
  end
  subgraph infra[infrastructure]
    ble[Web Bluetooth] --- sim[Simulated rower] --- idb[IndexedDB] --- audio[Web Audio]
  end
  main --> ui & app & infra
  ui --> app --> core
  infra -. implements .-> ports
  infra --> core
```

## Decisions
| Decision | Why |
|----------|-----|
| No backend | Nothing here needs one, and health data stays on the device |
| Engine is a plain class stepped with `dt` | Testable without a browser; React reads snapshots |
| 3D reads the engine directly each frame, the HUD at 5 Hz | React does not re-render 60 times a second |
| The simulator emits FTMS bytes, not readings | Demo play exercises the same parser as hardware |
| World scenery is procedural | Original assets, small download, works offline |
| Bluetooth sits behind the `RowerLink` port | A native build can swap in another Bluetooth stack |

## Game state
```mermaid
stateDiagram-v2
  [*] --> ready
  ready --> rowing: first stroke or Start
  rowing --> paused: pause key, tab hidden, device lost
  paused --> rowing: resume
  rowing --> finished: end of course
  rowing --> ended: stop
  paused --> ended: stop
  finished --> [*]
  ended --> [*]
```
