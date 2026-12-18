import fs from "node:fs";
import { getCollection, type CollectionEntry } from "astro:content";

export const SHOW_DRAFTS = import.meta.env.DEV;

export const visible = ({ data }: { data: { draft?: boolean } }) => SHOW_DRAFTS || !data.draft;

export const PEOPLE_GROUPS = ["Faculty", "Researchers", "Staff", "Students", "Alumni"] as const;

export async function getGroupedPeople() {
  const people = await getCollection("people", visible);
  return PEOPLE_GROUPS.map((group) => ({
    group,
    people: people
      .filter((p) => p.data.group === group)
      .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name)),
  })).filter((g) => g.people.length > 0);
}

export async function getPublicationsByYear() {
  const pubs = await getCollection("publications", visible);
  const byYear = new Map<number, CollectionEntry<"publications">[]>();
  for (const p of pubs.sort((a, b) => b.data.year - a.data.year || a.data.title.localeCompare(b.data.title))) {
    const list = byYear.get(p.data.year) ?? [];
    list.push(p);
    byYear.set(p.data.year, list);
  }
  return [...byYear.entries()];
}

export type DeadlineSource = "featured" | "recurring" | "discovered";

export const DEADLINE_SOURCES: Record<DeadlineSource, { label: string; description: string }> = {
  featured: { label: "Featured", description: "Opportunities hand-picked as especially relevant" },
  recurring: { label: "Recurring", description: "Standard submission cycles that repeat every year" },
  discovered: { label: "Discovered", description: "Matched automatically from federal funding listings" },
};

export interface Deadline {
  id: string;
  source: DeadlineSource;
  title: string;
  funder: string;
  date: Date;
  url?: string;
  status?: string;
  number?: string;
  amount?: string;
  note?: string;
  estimated?: boolean;
  interests?: string[];
}

const LOOKAHEAD_MONTHS = 12;

function utcDate(y: number, m: number, d: number) {
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, last)));
}

function shiftToWeekday(date: Date) {
  const day = date.getUTCDay();
  const add = day === 6 ? 2 : day === 0 ? 1 : 0;
  return new Date(date.getTime() + add * 86_400_000);
}

function expandRecurring(entry: CollectionEntry<"recurring">, now = new Date()): Deadline[] {
  const r = entry.data;
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + LOOKAHEAD_MONTHS, now.getUTCDate()));
  const dates: Date[] = [];
  for (let y = from.getUTCFullYear(); y <= to.getUTCFullYear(); y++) {
    for (const md of r.yearly) {
      const [m, d] = md.split("-").map(Number);
      dates.push(utcDate(y, m - 1, d));
    }
    for (let m = 0; m < 12; m++) for (const d of r.monthly) dates.push(utcDate(y, m, d));
  }
  const seen = new Set<string>();
  return dates
    .map((d) => (r.shiftWeekends ? shiftToWeekday(d) : d))
    .filter((d) => d >= from && d <= to && (!r.start || d >= r.start) && (!r.end || d <= r.end))
    .filter((d) => !seen.has(isoDay(d)) && seen.add(isoDay(d)))
    .map((d) => ({
      id: `${entry.id}-${isoDay(d)}`,
      source: "recurring" as const,
      title: r.title,
      funder: r.funder,
      date: d,
      url: r.url,
      note: r.note,
    }));
}

const normalizeNumber = (n?: string) => n?.trim().toUpperCase() || undefined;

export async function getDeadlines(sources: DeadlineSource[] = ["featured", "recurring", "discovered"]) {
  const out: Deadline[] = [];
  const featuredNumbers = new Set<string>();

  for (const g of await getCollection("grants", visible)) {
    const number = normalizeNumber(g.data.opportunityNumber);
    if (number) featuredNumbers.add(number);
    if (!sources.includes("featured")) continue;
    out.push({
      id: g.id,
      source: "featured",
      title: g.data.title,
      funder: g.data.funder,
      date: g.data.deadline,
      url: g.data.url,
      number: g.data.opportunityNumber,
      amount: g.data.amount,
      note: g.data.note,
    });
  }

  if (sources.includes("recurring")) {
    for (const r of await getCollection("recurring", visible)) out.push(...expandRecurring(r));
  }

  if (sources.includes("discovered")) {
    for (const d of await getCollection("discovered")) {
      const number = normalizeNumber(d.data.number);
      if (number && featuredNumbers.has(number)) continue;
      out.push({
        id: d.id,
        source: "discovered",
        title: d.data.title,
        funder: d.data.funder,
        date: d.data.deadline,
        url: d.data.url,
        status: d.data.status,
        number: d.data.number,
        amount: d.data.awardCeiling ? `Up to ${formatMoney(d.data.awardCeiling)}` : undefined,
        estimated: d.data.estimated,
        interests: d.data.interests,
      });
    }
  }

  const today = new Date();
  const horizon = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + LOOKAHEAD_MONTHS, today.getUTCDate()));
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const rank: Record<DeadlineSource, number> = { featured: 0, recurring: 1, discovered: 2 };
  return out
    .filter((d) => d.date >= start && d.date <= horizon)
    .sort((a, b) => a.date.getTime() - b.date.getTime() || rank[a.source] - rank[b.source] || a.title.localeCompare(b.title));
}

export async function getFeedInfo() {
  const dir = "./src/data/feeds";
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const feed = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
      return { source: feed.source as string, updated: feed.updated ? new Date(feed.updated) : undefined };
    });
}

export function formatMoney(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000).toLocaleString("en-US")}k`;
  return `$${n.toLocaleString("en-US")}`;
}

export async function getTalks() {
  const talks = await getCollection("talks", visible);
  return talks.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getResources() {
  const resources = await getCollection("resources", visible);
  return resources.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0) ||
      a.data.title.localeCompare(b.data.title),
  );
}

export function youtubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1];
}

export function githubRepo(url: string) {
  const m = url.match(/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#]|$)/);
  return m ? `${m[1]}/${m[2]}` : undefined;
}

export interface RepoStats {
  stars: number;
  language: string | null;
  pushedAt: string;
}

const repoCache = new Map<string, Promise<RepoStats | undefined>>();

export function getRepoStats(repo: string) {
  if (!repoCache.has(repo)) {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    repoCache.set(
      repo,
      fetch(`https://api.github.com/repos/${repo}`, { headers, signal: AbortSignal.timeout(5000) })
        .then((r) => (r.ok ? r.json() : undefined))
        .then((d) => (d ? { stars: d.stargazers_count, language: d.language, pushedAt: d.pushed_at } : undefined))
        .catch(() => undefined),
    );
  }
  return repoCache.get(repo)!;
}

export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function formatDate(date: Date, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  return date.toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function doiUrl(doi: string) {
  return `https://doi.org/${doi}`;
}
