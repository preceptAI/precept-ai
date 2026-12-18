---
# TEMPLATE RESOURCE: copy to src/content/resources/<short-name>.md
# Delete any optional line you don't need.
title: ""                 # required
type: tool                # required: tool | video | reading | github | other
                          # (categories are defined in src/data/resource-types.ts)
description: ""           # required, one or two sentences
url: https://             # required, where the card links (YouTube links play inline for videos)
date: 2027-01-31          # optional, YYYY-MM-DD
image: ../../assets/resources/example.png   # optional, picture in src/assets/resources/
source: ""                # optional, e.g. publisher or YouTube channel
duration: ""              # optional, for videos, e.g. 12 min
links:                    # optional, extra links shown on the card
  docs: https://
  repo: https://
  demo: https://
tags: []                  # optional
people: []                # optional, profile filenames, e.g. [khoi-tran] (also lists it on their profile)
publications: []          # optional, publication filenames, shown as "Cite:"
featured: false           # true = sorted to the top
draft: false              # true = only shown in `npm run dev`
---
