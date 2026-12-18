const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function link(path: string) {
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
