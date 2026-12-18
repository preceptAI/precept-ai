// Resource categories for the Resources page.
//
// To ADD a category: add an entry below. The key (e.g. `dataset`) is what you
// write as `type:` in a resource's Markdown file. Entry order = filter-button order.
// To REMOVE a category: delete its entry. The build will then point out any
// resource files still using that type, so you can re-type or delete them.
//
// Fields:
//   label        singular name shown on cards ("Video")
//   plural       name shown on the filter button ("Videos")
//   icon         SVG path data on a 24×24 grid (stroke icons; https://lucide.dev
//                icons work — copy the `d` attribute of each <path>)
//   videoEmbed   true → YouTube links play inline on the card
//   githubStats  true → GitHub repo links show stars, language, last update

export interface ResourceTypeConfig {
  label: string;
  plural: string;
  icon: string[];
  videoEmbed?: boolean;
  githubStats?: boolean;
}

const types = {
  tool: {
    label: "Tool",
    plural: "Tools",
    icon: [
      "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
    ],
  },
  video: {
    label: "Video",
    plural: "Videos",
    icon: ["M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "m10 9 5 3-5 3z"],
    videoEmbed: true,
  },
  reading: {
    label: "Reading",
    plural: "Readings",
    icon: ["M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z", "M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"],
  },
  github: {
    label: "GitHub",
    plural: "GitHub",
    icon: [
      "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4",
      "M9 18c-4.51 2-5-2-7-2",
    ],
    githubStats: true,
  },
  other: {
    label: "Other",
    plural: "Other",
    icon: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M8 12h.01", "M12 12h.01", "M16 12h.01"],
  },
} satisfies Record<string, ResourceTypeConfig>;

export type ResourceType = keyof typeof types;
export const RESOURCE_TYPES: Record<ResourceType, ResourceTypeConfig> = types;
export const RESOURCE_TYPE_KEYS = Object.keys(types) as [ResourceType, ...ResourceType[]];
