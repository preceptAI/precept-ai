// Fetch open/forecasted opportunities from Simpler.Grants.gov that match the
// interests in src/data/grant-search.json, and write them to
// src/data/feeds/simpler-grants.json for the Grants page.
//
//   npm run grants:fetch
//
// Needs SIMPLER_GRANTS_API_KEY (env var, or a line in the project's .env file).
// Without a key it exits without touching the existing feed.

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const CONFIG_FILE = path.join(root, "src/data/grant-search.json");
const OUT_FILE = path.join(root, "src/data/feeds/simpler-grants.json");
const API_URL = "https://api.simpler.grants.gov/v1/opportunities/search";
const PAGE_SIZE = 100;
const MAX_PAGES = 20;

function loadDotEnv() {
  try {
    for (const line of fs.readFileSync(path.join(root, ".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {}
}

async function search(apiKey, config, query, today, horizon) {
  const results = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
      body: JSON.stringify({
        query,
        pagination: {
          page_offset: page,
          page_size: PAGE_SIZE,
          sort_order: [{ order_by: "close_date", sort_direction: "ascending" }],
        },
        filters: {
          opportunity_status: { one_of: config.statuses },
          applicant_type: { one_of: config.applicant_types },
          funding_category: { one_of: config.funding_categories },
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Simpler.Grants ${res.status} for "${query}": ${(await res.text()).slice(0, 300)}`);
    const json = await res.json();
    results.push(...json.data);
    if (page >= (json.pagination_info?.total_pages ?? 1)) break;
  }
  return results.filter((o) => {
    const date = o.summary?.close_date ?? o.summary?.forecasted_close_date;
    return date && date >= today && date <= horizon;
  });
}

function officialUrl(o) {
  const info = o.summary?.additional_info_url?.trim();
  if (info && /^https?:\/\//i.test(info)) return info.replace(/^http:\/\/(grants\.nih\.gov|www\.grants\.gov)/i, "https://$1");
  if (o.legacy_opportunity_id) return `https://www.grants.gov/search-results-detail/${o.legacy_opportunity_id}`;
  return `https://simpler.grants.gov/opportunity/${o.opportunity_id}`;
}

function toItem(o, interests) {
  const s = o.summary ?? {};
  const estimated = !s.close_date;
  return {
    id: o.opportunity_id,
    title: o.opportunity_title.trim(),
    funder: o.agency_name ?? o.top_level_agency_name ?? "Unknown agency",
    number: o.opportunity_number ?? undefined,
    deadline: s.close_date ?? s.forecasted_close_date,
    estimated,
    status: o.opportunity_status,
    awardCeiling: s.award_ceiling || undefined,
    url: officialUrl(o),
    interests,
  };
}

async function main() {
  loadDotEnv();
  const apiKey = process.env.SIMPLER_GRANTS_API_KEY;
  if (!apiKey) {
    console.log("SIMPLER_GRANTS_API_KEY not set — skipping Simpler.Grants fetch (existing feed kept).");
    return;
  }

  const config = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const horizonDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + (config.horizon_months ?? 18), now.getUTCDate()));
  const horizon = horizonDate.toISOString().slice(0, 10);
  const byId = new Map();

  for (const interest of config.interests) {
    const results = await search(apiKey, config, interest, today, horizon);
    for (const o of results) {
      if (!byId.has(o.opportunity_id)) byId.set(o.opportunity_id, { o, interests: [] });
      byId.get(o.opportunity_id).interests.push(interest);
    }
    console.log(`  ${interest}: ${results.length}`);
  }

  const items = [...byId.values()]
    .map(({ o, interests }) => toItem(o, interests))
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.title.localeCompare(b.title));

  const previous = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, "utf8")) : null;
  if (previous && JSON.stringify(previous.items) === JSON.stringify(items)) {
    console.log(`No changes (${items.length} opportunities).`);
    return;
  }

  const feed = { source: "Simpler.Grants.gov", updated: new Date().toISOString(), items };
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(feed, null, 2) + "\n");
  console.log(`Wrote ${items.length} opportunities to ${path.relative(root, OUT_FILE)}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
