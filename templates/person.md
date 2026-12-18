---
# TEMPLATE PERSON: copy to src/content/people/<firstname-lastname>.md
# The filename becomes their URL (/people/<filename>). Delete any line you don't need.
name: Jane Doe, PhD
role: Principal Investigator
group: Faculty            # Faculty | Researchers | Staff | Students | Alumni
headshot: ../../assets/people/jane-doe.jpg   # square image placed in src/assets/people/
links:                    # each link must be indented under links:
  email: jane.doe@example.edu
  website: https://example.com
  scholar: https://scholar.google.com/citations?user=XXXXXXXX
  orcid: https://orcid.org/0000-0000-0000-0000
  linkedin: https://www.linkedin.com/in/example
  github: https://github.com/example
order: 0                  # lower numbers come first within the group
draft: false              # true = only shown in `npm run dev`, hidden on the live site
---

A first paragraph summarizing research interests: what questions the person works on and why.

A second paragraph can cover background: training, prior positions, and awards.
Markdown works here, so you can add **bold text**, *italics*, and
[links to other pages](https://example.com).
