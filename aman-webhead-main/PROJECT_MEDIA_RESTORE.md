# AmanWebHead project media restoration

This update restores the original project media supplied in `amanwebhead-project-media-review.zip`.

## Restored mappings
- BlisseAllure: 5 images
- Fort Rampura: 4 images
- Four Sigmatic US: 1 image
- Ricky Tasha: 1 image
- LuxeLume India: 1 image
- IJS Coding: 1 image

Pams Bakery remains on its existing cover because no Pams Bakery media file was present in the supplied archive.

The project `images`, `imageAlts`, and `media` fields are synchronized in both published and draft project JSON files. Existing project copy, links, technologies, featured flags, and publication flags are retained from the supplied project data.

## Install
Extract the ZIP into the project root. Before extracting, make copies of:
- `data/projects.json`
- `data/drafts/projects.json`

The ZIP adds the uploaded images under `public/uploads/projects/` and replaces those two JSON files with the restored references.
