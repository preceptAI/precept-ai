export interface NavItem {
  label: string;
  href: string;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  pi: string;
  institution: string;
  url: string;
  description: string;
  email?: string;
  address: string[];
  social: {
    scholar?: string;
    github?: string;
    bluesky?: string;
  };
  nav: NavItem[];
}

export const site: SiteConfig = {
  name: "PRECEPT - Program for Responsible, Evidence-based Computing in Education, Practice, and Training",
  shortName: "PRECEPT-AI",
  pi: "Dr. Nitin Seam, MD",
  institution: "Institute for Health Computing, University of Maryland",
  url: "https://preceptai.github.io/precept-ai",
  description:
    "PRECEPT brings together experts in medicine, computer science, and artificial intelligence to study the safe and effective use of computing in health professions education. We develop and evaluate personalized education for learners at every stage, from student to practicing clinician. We take an evidence-based approach to setting guardrails, vetting tools with educators before deployment and measuring learner outcomes after deployment. Our aim is to leverage computing to make advances in how we teach that translate to better care for the patients we serve.",
  address: ["PRECEPT-AI", "6116 Executive Blvd, Suite 200", "North Bethesda, MD 20852"],
  social: {},
  nav: [
    { label: "People", href: "/people" },
    { label: "Publications", href: "/publications" },
    { label: "Resources", href: "/resources" },
    { label: "Grants", href: "/grants" },
    { label: "Talks", href: "/talks" },
  ],
};
