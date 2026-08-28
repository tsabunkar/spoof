import http from "k6/http";
import { check } from "k6";

function loadEnv(path) {
  const file = open(path);
  const env = {};
  for (const line of file.split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) {
      let value = m[2].replace(/^["']|["']$/g, "");
      if (value.startsWith("#") || value === "") continue;
      env[m[1]] = value;
    }
  }
  return env;
}

const env = loadEnv(".env");
const API_KEY = env.SCRAPER_API_KEY;
const TARGET = "https://tsabunkar.me/";

if (!API_KEY) {
  throw new Error("set SCRAPER_API_KEY in .env or as env var");
}

export const options = {
  vus: 20,
  duration: "30s",
  thresholds: {
    http_req_failed: ["rate<0.10"],
  },
};

export default function () {
  const url = `https://api.scraperapi.com/?api_key=${API_KEY}&url=${encodeURIComponent(TARGET)}`;
  const res = http.get(url);
  check(res, { "not rate limited": (r) => r.status !== 429 });
  if (res.status === 429) console.log(`RATE LIMITED ${res.status}`);
}
