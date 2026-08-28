# Spoof

Load-test the **Cloudflare edge rate-limit / WAF** of a site behind a Cloudflare
Tunnel by sending requests through **ScraperAPI**'s rotating residential proxy.

## Why this approach

A site behind a Cloudflare Tunnel can't be meaningfully hammered from a single
client IP:

- **Header spoofing** (`X-Forwarded-For`, `CF-Connecting-IP`) is stripped by
  Cloudflare at the edge — forging it has no effect on its rate-limit/WAF logic.
- **Local source-IP binding** doesn't help because tunnel traffic egresses from
  one real internet IP.
- The only way to make Cloudflare's edge see **distinct real client IPs** is to
  route requests through a rotating proxy.

This script sends each request to ScraperAPI, which re-fetches the target from a
rotating residential IP — so Cloudflare treats each request as a new client.

## Prerequisites

- [k6](https://grafana.com/docs/k6/) standalone binary (macOS: `brew install k6`)
- A [ScraperAPI](https://www.scraperapi.com/) API key

## Setup

1. Install k6:

   ```bash
   brew install k6
   ```

2. Create a `.env` file with your key:

   ```bash
   SCRAPER_API_KEY=your_key_here
   ```

   (`bind.js` parses this file at runtime; a shell env var overrides it if set.)

## Usage

```bash
k6 run bind.js
```

Optional CLI overrides (override the `options` block in the file):

```bash
k6 run --vus 50 --duration 60s bind.js
```

## What it does

- Builds a ScraperAPI URL: `https://api.scraperapi.com/?api_key=KEY&url=<target>`
- Calls `http.get` to it (ScraperAPI fetches the target over a rotating IP)
- Checks the response is not `429` (Too Many Requests = rate-limited)
- Logs `RATE LIMITED 429` whenever Cloudflare throttles a request

## Tuning

- `vus` — concurrency (virtual users)
- `duration` — run length
- `http_req_failed` threshold — fails the run if >10% of requests error

Note: `http_req_duration` is typically ~2-4s because you pay for ScraperAPI's
own round-trip, capping per-VU throughput. Raise `vus` (and/or use a paid
ScraperAPI tier with higher concurrency) to increase pressure on Cloudflare.

## Files

- `bind.js` — the k6 load-test script
- `.env` — ScraperAPI key (not committed; add to `.gitignore` if this becomes a repo)
