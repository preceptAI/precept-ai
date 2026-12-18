import type { APIRoute } from "astro";
import { site } from "../data/site";
import { getDeadlines, isoDay } from "../lib/content";

const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

function fold(line: string) {
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 73) out.push((i ? " " : "") + line.slice(i, i + 73));
  return out.join("\r\n");
}

export const GET: APIRoute = async ({ site: siteUrl }) => {
  const deadlines = await getDeadlines();
  const host = new URL(siteUrl ?? site.url).host;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

  const events = deadlines.map((d) => {
    const start = isoDay(d.date).replace(/-/g, "");
    const end = isoDay(new Date(d.date.getTime() + 86_400_000)).replace(/-/g, "");
    const desc = [d.funder, d.number, d.amount, d.estimated && "Forecast date — may change", d.url].filter(Boolean).join("\n");
    return [
      "BEGIN:VEVENT",
      `UID:grant-${d.id}@${host}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escape(`Deadline: ${d.title}`)}`,
      `DESCRIPTION:${escape(desc)}`,
      ...(d.url ? [`URL:${d.url}`] : []),
      "END:VEVENT",
    ];
  });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escape(site.shortName)}//Grants//EN`,
    `X-WR-CALNAME:${escape(`${site.shortName} funding deadlines`)}`,
    "CALSCALE:GREGORIAN",
    ...events.flat(),
    "END:VCALENDAR",
  ];

  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
};
