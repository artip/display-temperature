# Weather CLI

A simple interactive CLI that detects your location and fetches the current temperature — no API keys required.

## Requirements

- Node.js 18 or later (uses built-in `fetch`)

## Run it

```bash
node index.js
```

Then type your question at the prompt:

```
Weather CLI — ask me about the temperature!
Try: "what is today's temperature"
Press Ctrl+C to quit.

> what is today's temperature
Detecting your location... found San Francisco.
Fetching current temperature... done.

It's currently 14.2°C in San Francisco. Bring a jacket!
```

## How it works

1. **Location** — calls `ip-api.com/json/` (free, no key needed) to detect your city, latitude, and longitude from your public IP.
2. **Weather** — calls `api.open-meteo.com` (free, no key needed) to get the current temperature at those coordinates.
3. **Response** — prints a friendly sentence with the temperature and a short tip.

## Recognised queries

Any input containing the words `temperature`, `weather`, `temp`, `hot`, `cold`, or `warm` triggers a lookup. Everything else gets a gentle nudge to try the right phrasing.
