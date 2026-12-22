# Multiplayer engineering

## Model (existing)

- PeerJS data channel between two tablets, paired with a family code; tablet A hosts, tablet B joins. Default
  signalling is the PeerJS cloud; a custom PeerServer can be set in the Parent Panel.
- **Host-authoritative:** the host simulates monsters (forest and island), applies every hit, decides kills,
  and pays rewards. The guest sends hits and requests; it shows predicted damage until the host confirms.
- **Each tablet owns its own save** (its hero, gold, items, mission progress). Shared: monsters, kills, combo,
  waves and bosses. Each child keeps their own mission step.

## Protocol (`src/net/protocol.js`, version 3)

- Every incoming message goes through `decode()` → `clean*()`: type checks, ID patterns, clamped numbers,
  allow-listed kinds. Unknown or malformed messages are dropped.
- Main messages: `hello` (versions), `pose` (position, character, area), `snap` (forest `m` and island `im`
  monsters), `hit`, `heal`, `reward` (numbered, with kill info and area), `combo`, `isl` (guest asks for
  tutorial slime, lagoon crabs or cave waves), heartbeat, `bye` (with reason, for example `version`).
- **Bump `PROTO`** whenever a message changes meaning; mismatched tablets refuse to connect and say why.

## Rules that must hold

- Rewards carry a number; the receiver keeps a replay log (500) and pays each once, including replays after a
  reconnect. A host that restarts with the same family code keeps its session ID, reward sequence and logs;
  a new family code starts clean.
- Hits and guest events carry IDs; the host applies each once (deduplication window 5,000).
- World 2 Twin Rune Trial: the host checks whose turn it is; both tablets finish together but each pays its own
  one-time reward.
- Beta builds use their own room namespace (`cmrpg-beta`), so beta and production tablets never meet.
- Reconnect: 5 tries, 3 s apart; then offer single-player.
- Bedtime and other parent restrictions are never lifted by a network message: the guest cannot cancel the
  host's bedtime, and no message can unlock the Parent Panel.

## Trades and transfers (planned)

Atomic commit by the host, with a trade ID paid once on both sides. Disconnects cancel uncommitted trades, and
no gold or item may be created or lost (see `gameplay-systems.md`). Tests must cover a disconnect at every step.

## Testing

Always with two real browser clients and a local PeerServer (`peer` package), as in `tests/e2e/net.mjs` and
`tests/e2e/world2-twin-room.mjs`: connect,
same monsters, guest hit applied once, reconnect within 5 tries, rewards not paid twice, version refusal,
bedtime propagation, island travel.
