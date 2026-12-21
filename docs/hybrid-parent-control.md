# Twin Adventures remote parent control

## Candidate release

The production candidate includes the painted Enchanted Forest and eight optional room missions. World 2 opens after the Paradise Island home objective. Existing production save keys and PeerJS room IDs are retained. Install the same game version on both tablets.

Remote Parent Control runs beside PeerJS. The parent dashboard never joins a gameplay room. The same HTTPS service works on Wi-Fi and mobile data. The tablet remembers the last applied policy when it loses connectivity and applies a newer revision after reconnecting. Sending fresh commands during a home internet outage would require a separate trusted local gateway. This implementation does not include one.

## Configure a managed Supabase project

The managed option provides Auth, PostgreSQL and HTTPS without a home server. A self-hosted Supabase deployment on a Synology would add TLS, database maintenance, email delivery and outside-network access. The candidate uses the managed service and keeps the repository deployable as static files.

1. Create a Supabase project for the game. Apply `supabase/migrations/202612210001_parent_control.sql` via the Supabase SQL editor or linked CLI migrations.
2. Enable email sign-in, disable public signup, and provision the parent's account in Authentication → Users. Configure email delivery for the parent address. In the Magic Link / OTP template, include `{{ .Token }}` so it sends a code. The parent signs in with their email and the code. The dashboard keeps the access token in memory and asks for a new code when the session expires or the page is reopened.
3. Set `url` and `publishableKey` in `src/parent-control/config.js` to the project's HTTPS URL and publishable key. Never put a secret key or service-role key here. The matching game service-worker build must be updated when changing this configuration after publishing.
4. Publish the candidate to a test location and open `parent-control/` on the iPhone. Safari’s Share → Add to Home Screen can install the dashboard. On each tablet, open the PIN-protected Parent Panel and generate a pairing code. Sign in to the dashboard and confirm each code and tablet name under Add tablet.
5. On both tablets, move through World 2 together while testing a family command and an individual command. Confirm each device says Applied, then repeat with one tablet offline. Try app close/reopen offline and reconnection. Repeat with the iPhone on mobile data. Verify existing saves, wake-up, and the daily reset before using the controls routinely.

## Behavior and limits

- Family and tablet locks are independent. Unlock a family lock at family scope. Use End immediate bedtime at the same scope to cancel Bedtime now. It leaves scheduled bedtime in effect.
- Bedtimes and the daily reset use Malaysia time. Playtime counting includes foreground active play and questions, and pauses in parent menus, restriction screens and backgrounded pages. A brief save interval can lose a few seconds if the browser terminates abruptly.
- Family-managed learning and World 2 settings take precedence over individual choices for the same setting. Temporary extensions cannot lift a game lock. Playtime extensions last for the current play day. Bedtime exceptions expire at the relevant wake-up window.
- The dashboard records command lifecycle status per tablet. A later snapshot may supersede an undelivered older command. An Applied status follows the tablet persisting and evaluating the received snapshot.
- Remote reports send character identity, world, aggregate learning counters, mission count, pet count and active-time totals. They do not transmit full saves or custom hero names.
- Device credentials are independent of the gameplay family code. Revoke an old tablet from the dashboard and pair a new credential on the tablet. The tablet retains its last policy when disconnected or revoked until it is paired again. Browser data clearing, browser developer controls, and changing the device clock across offline restarts can defeat PWA-only restrictions. Android OS use is outside the game’s control.
- Email account access serves as the recovery path. Optional biometric sign-in and a direct offline LAN gateway are outside this candidate. Supabase configuration and iPhone/realme Pad X acceptance testing remain required.

## Verification

`node tests/parent-control-policy.mjs` checks policy precedence and time calculations. The integration workflow applies the migration to PostgreSQL and tests pairing, role isolation, delivery, acknowledgements and revocation. The browser test exercises both World 2 sessions, touch encounters and offline artwork.

Export game saves through the existing Parent Panel before rollout. Rollback the game release by reverting the integration commit and publishing with a new service-worker revision. Preserve the Supabase project and its data for recovery, and revoke obsolete device credentials if retiring remote control.
