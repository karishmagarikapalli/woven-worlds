# Woven Worlds

An interactive, source-led atlas of cloth, culture and place. A separate fifth showcase project, independent of the four engineering games.

- [Explore the atlas](https://karishmagarikapalli.github.io/woven-worlds/)
- [Source repository](https://github.com/karishmagarikapalli/woven-worlds)

## Explore

Discover eight textile traditions through a regional locator, accent-insensitive search and combined region/material filters. Open a field note for history, four making stages, environmental relationships and limits, an evolution timeline, interesting details, recognition and modern-use suggestions. Compare two traditions side by side, with citations preserved. Field-note selections can be shared through the `?textile=` query parameter.

The animated original swatches are schematic illustrations, not authentic pattern reproductions, identification guides or licensed museum photographs. The map is a hand-drawn equirectangular regional locator, not a political map; markers indicate approximate starting points, not exclusive origins or complete ranges.

## Research and editorial boundaries

The public [content module](data/textiles.js) contains original paraphrased field notes and a source registry with organization, source type, URL, check date and scope/limitations. Section-level citations cover history, making stages, environmental context, evolution, facts, recognition, timeline entries and suggested uses.

Sources are selected for their relevance and institutional provenance: museums, heritage institutions, academic sources, legislation and clearly identified technical references. Trade-body perspectives must be disclosed in source notes. Institutional publication is not independent peer review of this website; links and interpretations can become outdated.

This is a curated first edition, not automated live research, an exhaustive encyclopedia, a conservation manual, a provenance authentication service or an audited sustainability assessment. Traditions are not interchangeable with fibres or weave structures: for example, batik is a resist-dyeing technique and barkcloth need not be woven. The "Varied / blended fibres" filter includes traditions with multiple permitted fibre choices; it does not mean every sample is a blend. Geographic and temporal variation matters.

Historical adaptations do not prove that a modern product is environmentally superior. No footprint estimates, sustainability rankings or cultural scores are computed. Farming, processing, dyes, energy, labour, product construction and actual use/care can change outcomes. Heritage recognition is not environmental certification. Modern-use ideas are explicitly editorial, based on the cited context; inspect actual products and relevant standards before choosing them.

### Updating evidence

1. Open and inspect the underlying reference, not just a search snippet.
2. Paraphrase a specific supported claim and preserve qualifications.
3. Add a registry entry and the relevant section's `sourceIds`; include it in the profile bibliography.
4. Distinguish history, documented practice, uncertainty and editorial recommendations.
5. Run the tests and review the rendered citations. Passing structural tests does not establish historical truth.

## Architecture and skills

Dependency-free HTML/CSS and JavaScript ES modules. `core.js` holds pure discovery, comparison-state and content-validation logic; `app.js` renders structured data with DOM `textContent`, manages profile selection and bounds process playback. The content is bundled locally; browsing/searching never calls a model, backend or external data service.

Skills demonstrated: research provenance and content modeling, information architecture, accessible interactive data presentation, state management, original CSS textile illustration and motion design, source integrity validation and GitHub Actions delivery.

## Accessibility and interaction

- All map locations also have ordinary, named card buttons. Marker positions are not the only way to discover a tradition.
- Native form controls, visible keyboard focus, a skip link, stable process buttons and polite action announcements.
- Motion can be paused for the session. System reduced-motion preferences disable animations and automatic process playback. Making stages always work manually.
- Playback runs once, is stoppable, and stops when the page is hidden or the profile changes.
- Comparison is limited to two explicit selections; a third is rejected with a message, never silently substituted.
- No autoplay sound, flashing, external fonts, cookies, analytics or application storage. GitHub may log hosting requests under its own policies. External reference links open only when chosen.

Browser checks are not a full screen-reader, contrast or WCAG audit. Small-screen map markers are supplemented by the larger card controls; schematic swatches should not be used to recognize or authenticate real fabrics.

## Local use and tests

Node.js 20+ (CI uses Node 22). No dependencies to install:

```powershell
npm.cmd test
npm.cmd start
```

Open the loopback address printed by the server (default port 4178). Use an HTTP server rather than opening the ES-module page through `file:`. Stop with Ctrl+C. `PORT` may select another port, or `0` for an available ephemeral port. The preview serves only the public runtime allowlist, not the repository or test files.

Tests cover composed/normalized search, comparison bounds and state preservation, unsafe/missing content references, explicitly labelled editorial uses, complete cited field-note structure, and runtime asset/module reachability. They cannot certify the sources' correctness or measure actual material performance.

## Free GitHub-connected hosting

This public repository uses GitHub Pages with the workflow in [.github/workflows/pages.yml](.github/workflows/pages.yml). Pages must use GitHub Actions as its build source. Every push to `main` and manual dispatch runs `npm test`, stages only the six runtime files (including their subdirectories), then publishes through the `github-pages` environment.

No account beyond GitHub, API key, paid service, AI runtime or billing change is required. Public GitHub Pages and Actions remain subject to GitHub's published limits and terms. The source, tests, preview script and repository metadata are not included in the deployed artifact.
