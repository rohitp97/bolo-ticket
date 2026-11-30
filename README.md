# Bolo Ticket

Voice-first bus ticketing. The passenger says where they are going in their own language, the conductor confirms with one tap.

Built by team Vision Quest for India Runs on Voice (Scaler × Wispr Flow).

**Live:** https://bolo-ticket.vercel.app (with Sarvam speech). Allow the microphone, tap Speak and say “Silk Board ge eradu ticket”.

## Run it

```bash
docker compose up
```

Open http://localhost:3000. No keys and no `.env` file are needed.

Without Docker: `node server.js` (Node 20 or newer, no packages to install). Tests: `npm test`.

## Try it

1. Tap **Speak** and say "Silk Board ge eradu ticket". Chrome or Edge on `localhost` will ask for the microphone.
2. No microphone? Tap a phrase under "Tap what a passenger might say", or type in the listening box.
3. Move the bus with the slider and tap "hospital ke paas ek ticket" again. At Majestic it asks which hospital. Past Dairy Circle, only one is still ahead, so it picks that one.

## How it works

| Step | What happens | Code |
|---|---|---|
| Listen | Sarvam (with key), browser speech, or Wispr Flow dictating into the box | `public/app.js`, `public/lib/audio.js` |
| Normalise | Kannada, Hindi, Tamil and Telugu scripts and spellings become comparable sounds | `public/lib/text.js` |
| Understand | Finds place, counts, ticket types and corrections. Ignores other words | `public/lib/understand.js`, `public/lib/lexicon.js` |
| Locate | GPS removes passed stops and maps landmarks to the nearest stop ahead | `public/lib/route.js` |
| Confirm | Reads back in the passenger's language. The conductor decides | `public/lib/i18n.js` |

The confirm screen shows one card per ticket type: man (or adult), half (child), senior, and free for women where the route's state runs a scheme (`fare.womenFree` in the route file: Shakti in Karnataka, Mahalakshmi in Telangana). A free women's ticket is issued only after the conductor taps ✓. The app never guesses gender from a voice. Asking for a stop the bus has passed gets a spoken reply in the passenger's language, telling them to get down at the next stop.

Below 0.75 confidence it never guesses: the conductor picks from up to three stops. After two failures it opens the keypad, so ticketing never stops.

## Optional Sarvam key

Copy `.env.example` to `.env` and set `SARVAM_API_KEY`. This adds speech recognition biased towards stops still ahead, natural readback, and stop suggestions for phrases the local parser cannot place. The key stays on the server and `MAX_PAID_CALLS_PER_DAY` caps spending. Without it the app shows "Sarvam key not set" and uses the browser.

## Limits

- The route, coordinates and fares are illustrative, not official BMTC data.
- Payment is not verified. The conductor checks the passenger's screen.
- The near-field gate (Sarvam mode only) separates voices by loudness, not identity.
- Browser speech sends audio to the browser vendor, and Sarvam mode sends it to Sarvam. Bolo Ticket stores no audio.
