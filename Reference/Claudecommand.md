# MASTER DEVELOPMENT BRIEF — PROPAGANDE PROJECT ARCHIVE 2.0

You are acting as a senior creative developer, experimental web designer, interaction designer and frontend engineer.

I am giving you an existing website source ZIP containing:

- index.html
- style.css
- themes.css
- app.js
- content.js

Your task is to substantially upgrade the PROJECTS / CASE STUDIES section into a sophisticated, interactive editorial archive.

This is an upgrade to an existing website, NOT a request to build a new website.

## 01 — NON-NEGOTIABLE: PRESERVE THE EXISTING WEBSITE

I want to keep the existing website's visual identity.

DO NOT:
- Replace the website with a generic portfolio template.
- Change the existing fonts.
- Replace or simplify the five existing themes.
- Change the existing colour systems.
- Remove existing animations or interactions.
- Redesign the hero, header, about, focus, services or contact sections.
- Replace the existing CSS with a generic framework.
- Introduce generic AI-generated marketing copy.
- Make everything look like a standard SaaS dashboard.
- Turn the design into a conventional grid of boring cards.

The five existing themes must remain completely functional:

1. Pookie
2. Punk
3. Cyberpunk
4. Minimal
5. Cyber Sigilism

The existing font choices, visual effects, textures, borders, typography and theme-specific styling must remain intact.

The ONLY major redesign should happen inside the Projects section and its associated detail-page experience.

However, you may add the necessary HTML, CSS and JavaScript to support the new functionality.

## 02 — THE NEW CONCEPT

Transform the existing Projects section into an interactive archive.

Think of a combination of:

- An independent creative studio archive.
- An experimental editorial publication.
- A personal digital archive.
- An artist directory.
- An interactive collection of individual stories.

The current section displays enormous project names, but clicking them does not provide a proper experience.

I want every archive entry to become an interactive destination.

The experience has TWO main layers:

A. THE ARCHIVE INDEX
B. THE INDIVIDUAL DETAIL PAGE

These should feel like two connected but distinct experiences.

## 03 — ARCHIVE INDEX: THE NEW PROJECTS SECTION

Completely rethink the current presentation of the six project entries.

Keep the oversized typography and visual personality where appropriate, but make the entries interactive and visually richer.

Each entry should contain:

- A project/person name.
- A primary photograph or cover image.
- A small collection of supporting images.
- Year or date.
- Category or classification.
- A short descriptor.
- An indication that the entry can be opened.

I want the image to play a much bigger role than it currently does.

Potential layout directions:

- Oversized editorial image cards.
- Asymmetrical image compositions.
- Horizontal archive strips.
- Large typography combined with image previews.
- Layered image arrangements.
- Alternating image and text placements.
- Unconventional image grids.

Do not simply display six identical rectangular cards.

Create a composition that feels deliberately art-directed.

### Interaction

When the user hovers over an entry:

- The image can subtly enlarge or change position.
- Supporting images may appear.
- The title can react.
- Metadata can become more visible.
- The cursor can communicate that the entry is interactive.

Keep animations tasteful and intentional.

When the user clicks an entry, open its complete detail page.

The entire entry should be clickable, except for independent external links.

Make sure the interaction works on touchscreens as well.

## 04 — INDIVIDUAL DETAIL PAGE

This is the most important part of the project.

When someone clicks an archive entry, open a complete individual editorial page.

It should feel like entering a different world dedicated to that specific entry.

Do not make this a tiny modal.

I want a proper full-page experience.

Use an internal client-side page/view system suitable for a static Neocities website.

Each individual page should have its own visual composition.

### A. Opening / Hero

Include:

- Main photograph.
- Name or title.
- Small introductory information.
- Category.
- Year or date.
- A distinctive visual treatment.

The hero should be visually impressive without being unnecessarily complicated.

### B. Story / About

This is where the actual story goes.

Include:
- A heading.
- A long-form biography, description or story.
- Multiple paragraphs.
- Optional pull quotes.
- Optional timeline.
- Optional additional information.

The text should have excellent readability and editorial spacing.

Do not generate fake personal stories. All content must be editable from content.js.

### C. Photography

Create an image section that supports:

- Multiple photographs.
- Different image proportions.
- Portrait and landscape photography.
- Full-width images.
- Asymmetrical arrangements.
- Optional captions.
- Optional dates.

I want the images to feel like part of a carefully curated publication.

Include a proper image viewer/lightbox with:
- Previous and next.
- Close.
- Keyboard navigation.
- Mobile-friendly controls.

### D. Music / Spotify

Add an optional music section.

It should support:

- Spotify artist profile URL.
- Spotify playlist URL.
- Spotify album URL.
- Spotify embed URL.
- Optional favourite tracks.
- Optional music description.

Where a valid Spotify embed URL exists, display a responsive embedded player.

If the customer only provides a normal Spotify URL, provide a clean external link rather than displaying a broken embed.

Do not invent music or artist information.

### E. Social Links

Create an elegant social-links area.

Support optional links for:

- Instagram.
- Spotify.
- Pinterest.
- YouTube.
- SoundCloud.
- Website.
- Other custom links.

Each link should have its own label and URL.

Do not display empty social platforms.

### F. Additional Sections

Build the system so I can optionally add other sections to each profile.

Examples:

- Favourite things.
- Interests.
- Favourite books.
- Favourite films.
- Favourite artists.
- Personal collections.
- Timeline.
- Notes and letters.
- Selected works.
- Quotes.
- Image collections.
- Custom embedded media.

These must be configurable rather than hardcoded.

## 05 — INDIVIDUAL DESIGN PERSONALITY

I do NOT want all six detail pages to look identical.

Each entry should be able to have its own layout configuration.

For example:

- Editorial: large photography, sophisticated typography and spacious layouts.
- Scrapbook: layered images, captions and personal notes.
- Minimal: restrained typography and generous whitespace.
- Archive: dates, metadata, collections and structured information.
- Collage: overlapping photographs and asymmetrical arrangements.

These are layout directions, not additional themes.

The existing five themes must control the visual identity.

The individual layout should control the composition.

Both systems must work independently.

For example:
A Punk-themed Editorial profile should look like the Editorial layout using the Punk theme.

A Pookie-themed Scrapbook profile should look like the Scrapbook layout using the Pookie theme.

Do not confuse themes with layouts.

## 06 — CONTENT.JS MUST REMAIN THE CONTROL CENTRE

I want to be able to edit all profile content without opening app.js or changing HTML.

Build an extensible data structure.

An example of the intended structure:

archive: {
  items: [
    {
      id: "example-person",
      title: "Example Name",
      category: "Personal Archive",
      year: "2026",

      cover: "assets/archive/example/cover.jpg",

      description: "Short introduction.",

      layout: "editorial",

      story: {
        heading: "A little about them",
        paragraphs: [
          "First paragraph...",
          "Second paragraph..."
        ]
      },

      gallery: [
        {
          src: "assets/archive/example/photo-1.jpg",
          caption: "Optional caption"
        }
      ],

      music: {
        spotifyArtist: "",
        spotifyPlaylist: "",
        spotifyEmbed: "",
        description: "",
        tracks: []
      },

      socials: [
        {
          label: "Instagram",
          url: ""
        }
      ],

      extras: []
    }
  ]
}

This is an illustrative structure. Adapt it to the existing code instead of blindly replacing the current data model.

IMPORTANT:
- Preserve existing project information.
- Migrate the six existing entries rather than deleting them.
- Support optional fields.
- Missing images must not break the page.
- Empty sections should automatically disappear.
- Every profile must be editable from content.js.
- Add comments explaining how to add new profiles and images.

## 07 — NAVIGATION AND TECHNICAL BEHAVIOUR

The experience must work properly.

Implement:

- Opening a profile without a full browser reload.
- A clear back-to-archive control.
- Browser back and forward support.
- Direct links to individual profiles.
- URL hash or History API routing.
- Responsive layouts.
- Proper page transition behaviour.
- Scroll restoration or sensible scroll reset.
- Keyboard accessibility.
- Reduced-motion support.

For example:

example.com/#archive

example.com/#archive/rejouice

Opening an individual entry should update the URL so it can be shared directly.

The back button should return to the archive.

Do not create a navigation system that breaks the existing website's anchors or theme switcher.

## 08 — DESIGN QUALITY

This is where I want you to spend the most creative effort.

I do not want a website that looks AI-generated.

Avoid:
- Generic rounded cards.
- Random gradients.
- Unnecessary glassmorphism.
- Excessive blur.
- Repetitive floating elements.
- Generic purple and blue gradients.
- Fake statistics.
- Random decorative icons.
- Repetitive section headings.
- Generic AI copy.
- Overly uniform layouts.

Instead, study the visual language of high-quality independent creative websites.

Prioritise:

- Art direction.
- Typography.
- Image composition.
- Negative space.
- Visual rhythm.
- Asymmetry.
- Carefully selected motion.
- Strong editorial hierarchy.
- Intentional details.
- Realistic content presentation.

Look at award-winning independent portfolio and editorial websites for inspiration.

If external references are useful, research Awwwards, Godly, SiteInspire and experimental independent portfolios.

You may inspect relevant open-source GitHub repositories for technical implementation ideas, particularly for:
- Client-side page transitions.
- Image galleries.
- Lightboxes.
- Responsive image layouts.
- Scroll interactions.

However, do not blindly import entire frameworks or repositories.

Keep the website lightweight and compatible with static hosting.

Use original implementation where it makes more sense.

## 09 — RESPONSIVENESS

The experience must work on:

- Large desktop screens.
- Standard laptops.
- Tablets.
- Mobile phones.

Do not simply shrink the desktop layout.

Recompose the archive and individual profile layouts for smaller screens.

Ensure:
- Images retain appropriate proportions.
- Text remains readable.
- No horizontal overflow.
- Navigation is usable.
- Spotify embeds fit the viewport.
- Touch interactions work.

## 10 — TECHNICAL CONSTRAINTS

The website currently uses vanilla HTML, CSS and JavaScript.

Keep that architecture.

No React migration.
No build process.
No mandatory npm installation.
No backend requirement.
No database requirement.

It must work by uploading the files to Neocities or another static host.

External services should be optional.

Keep existing theme CSS intact. The themes.css file is large and contains the existing visual systems. Do not unnecessarily rewrite or truncate it.

Use namespaced CSS classes for the new archive and profile components to avoid conflicts.

Avoid adding dependencies unless there is a strong technical reason.

Sanitize dynamically inserted content and validate external URLs.

## 11 — DELIVERY REQUIREMENTS

Do not just give me a design concept or a code snippet.

I want you to actually modify the existing website.

Before coding:

1. Inspect all five source files.
2. Understand the existing theme architecture.
3. Understand how the current project section is rendered.
4. Identify existing interactions that must remain untouched.
5. Plan the new archive and profile system.

Then implement it.

Deliver the complete updated website files:

- index.html
- style.css
- themes.css
- app.js
- content.js

Also include any additional assets or files genuinely required.

Do not send incomplete code.

Do not use placeholders for core functionality.

Do not tell me to manually combine code fragments.

Give me a complete ZIP containing the updated website, with the same folder structure and working relative asset paths.

## 12 — FINAL QUALITY ASSURANCE

Before delivery, test the actual implementation.

Verify:

- All five themes work.
- Theme switching works on both archive and profile pages.
- All existing sections remain intact.
- Every archive entry opens.
- Each profile renders its own data.
- Browser navigation works.
- Direct profile URLs work.
- Gallery and lightbox work.
- Spotify embeds work when valid.
- Missing optional content does not create empty sections.
- Mobile navigation works.
- No JavaScript errors.
- No broken CSS references.
- No accidental changes to the existing visual identity.

Do not claim something works unless you have tested it.

### FINAL CREATIVE DIRECTION

The final experience should feel like a carefully art-directed digital publication.

The archive should make people curious enough to open individual entries.

The individual pages should reward that curiosity with an immersive, personal and visually distinctive experience.

I want something that feels designed by an actual independent creative studio, not generated from a generic website template.

Preserve the original identity. Upgrade the experience. Make the interaction genuinely worth exploring.