# Data model

IndexedDB database `rowquest`, version 1.

```mermaid
erDiagram
  PROFILE ||--o{ SESSION : records
  PROFILE ||--|| PROGRESS : has
  SETTINGS ||--|| DEVICE_PREFERENCE : includes
  PROFILE { string id string name number comfortLow number comfortHigh number cruisePace }
  PROGRESS { number xp map missions list badges list discoveries object boat }
  SESSION { string id string profileId number startedAt object mode object totals array samples object result string notes number effort }
  SETTINGS { string activeProfileId object audio object access object play }
```

```mermaid
flowchart LR
  E[Engine and hub] -->|1 sample per second| R[Recorder]
  R -->|draft every 15 s| D[(kv: draft)]
  R -->|finish or stop| S[(sessions)]
  S --> X[XP, badges, missions] --> P[(profiles)]
  D -->|after a crash| Q[Offer to save it]
  S --> J[JSON / CSV export]
```

- A `null` in a sample means unavailable. It exports as an empty CSV cell, never 0.
- Each metric in `totals` stores its source.
- Deleting a profile deletes its sessions. "Delete everything" drops the database.

## Progression
```mermaid
flowchart LR
  Row[Any session] --> XP --> Level[Level 1 to 100] --> Boats[Boat parts]
  Row --> Checkpoints --> Mission[Mission complete] --> World[Next world]
  Mission --> Boats
  Row --> Badges
```
