# Phase 27 — Visual Studio CMS Integration

## What is connected

- Published Visual Studio layouts render on the public About, Experience, Services and Contact routes.
- Published `work` layout sections render on individual project case studies.
- Published `home` layout sections render inside the existing cinematic homepage without replacing the custom hero, project deck, skills scene, or contact section.
- `global-header` and `global-footer` layout slots render around the existing public navigation/footer on content pages and the homepage. These are additive slots; the original custom navigation and footer remain intact.
- Project Grid reads project records from the existing project store. In an authenticated preview it reads project drafts.
- Service Grid reads the existing Site Content service records. In an authenticated preview it reads service drafts.
- Text widgets support the safe profile/contact tokens `{{profile.fullName}}`, `{{profile.role}}`, `{{profile.location}}`, `{{profile.experienceLabel}}`, `{{contact.email}}`, and `{{contact.phone}}`.
- Image widgets can select uploaded images from the existing Media Library in the Visual Studio inspector.
- Contact Form widgets render the existing `ContactInquiryForm`, which submits to the existing inquiry API.
- The editor canvas now shows live project and service counts/titles from the existing draft managers.

## Frontend draft preview

Use the editor's **Open frontend preview** action. It opens the relevant public route with `preview=1&vs-preview=1`. The public renderer only reads draft Visual Studio layouts and draft CMS data when the existing admin session cookie is valid. Unauthenticated preview requests are rejected by the preview data API and fall back to published content on server-rendered routes.

## Editable Visual Studio pages

- Home (`/`)
- About (`/about`)
- Experience (`/experience`)
- Services (`/services`)
- Contact (`/contact`)
- Work shared sections (`/work/[project]`)
- Global Header Sections (additive slot)
- Global Footer Sections (additive slot)

Existing draft files are migrated by appending any missing standard pages when the editor loads. Existing page content is preserved.

## Publishing

Page-level Update publishes only the selected Visual Studio page. Publish All publishes all Visual Studio pages. Existing custom-coded page content is not replaced. The public renderer only displays the published Visual Studio document; authenticated preview renders drafts.

## Local test checklist

1. Sign in and open `/admin/visual-studio`.
2. Confirm Home, Work, Global Header Sections and Global Footer Sections appear in the page list.
3. Add a Container, Heading, Project Grid and Service Grid to a draft page.
4. Confirm project/service labels appear in the editor canvas.
5. Add an Image and choose a file from Media Library.
6. Add a Contact Form widget.
7. Click **Open frontend preview** and verify draft sections appear on the correct public route.
8. Open the same route in a private/incognito window and confirm draft sections are not exposed.
9. Click **Update Page** and verify the published route shows the sections.
10. Change a page without publishing and confirm the live route remains unchanged.
11. Add content to Global Header/Footer Sections, publish each page, and verify their additive slots appear.
12. Test at desktop and mobile widths; existing custom-coded animations should remain intact.

## Known boundaries

- The builder is hybrid and additive. It does not convert the existing custom cinematic homepage, 3D laptop, GSAP timelines, or existing navigation into freeform widgets.
- Global header/footer slots add editable sections adjacent to the existing custom header/footer; they do not yet replace the original navigation or footer markup.
- Responsive overrides are stored per breakpoint. The public renderer currently uses desktop style values; dedicated public CSS breakpoint output is a follow-up refinement.
- Project/service widgets currently display the published records in a standard grid. Advanced query controls (manual selection, category filters, sort, count, and card presets) are not yet included.
- All storage remains local JSON/filesystem-based for local development. No hosting or production database setup was performed.
