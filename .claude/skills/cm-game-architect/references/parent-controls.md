# Parent Panel and safety

## Existing (`src/ui/parent-panel.js`, `src/systems/bedtime*.js`, `src/systems/notices.js`)

- Opened with a 4-digit PIN (set on first use; "forgot PIN" asks an adult arithmetic question).
- Bedtime: school-night and weekend times, wake time, warnings, +15 minutes, skip tonight. The host's bedtime
  ends the guest's session too.
- Notices (latest 10, unread badge): milestones and mission steps.
- Settings: language, subjects, question difficulty and timer, read-aloud, brightness, 2D/3D and quality,
  controls, companions, World 2 Run Away, family code and server, notifications, install and update.
- Progress: per-child stats, island progress and restart (asks twice); save export and import.

## Trust rules

- Parent-only functions require the PIN on this device. **No network message may unlock the panel, lift bedtime,
  change settings or grant items.** The guest can receive bedtime from the host but never cancel it.
- The PIN is a local hash in `localStorage`: it keeps children out, not a determined adult. Say so honestly; do
  not describe it as secure authentication.
- Restarts and imports that overwrite progress need a second confirmation.

## Planned (not built)

- **Playtime limits** (minutes per day, per child): store in settings, count only in `play` mode, warn 5 minutes
  before, end the session like bedtime, and add a parent "+15" button.
- **Remote parent device** (iPhone; today the iPhone only installs and tests the beta web app from Safari): needs real authentication, not the PIN. Options are a parent-only PeerJS
  role with a pairing code shown on a tablet and a signed token, or a small server (a Synology NAS is possible).
  The design must get the parent's approval first. Commands from the parent device are allow-listed: bedtime,
  pause, limits and read-only progress.
- **Progress overview**: a printable summary per child (answers right and wrong per subject).
