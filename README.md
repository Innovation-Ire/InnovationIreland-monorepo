# Innovation Ireland — website

SvelteKit + TypeScript + plain CSS. No Tailwind, no animation library, no CMS yet.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
npm run check    # svelte-check (types + unused CSS)
```

## What's here

No auth, no database, no admin — all content lives in typed arrays under `src/lib/data/`.

```
src/
  app.css                     design tokens, DM Sans, layout helpers, reveal animation
  app.html                    font (Schibsted Grotesk)
  lib/
    motion.ts                 reveal / scrollProgress / tilt actions
    analytics.ts              PostHog, only after consent
    data/                     content arrays, plus ireland-dots.ts (generated map grid)
    components/
      Nav  Footer  Button  Sticker  PageHero  ConsentToast
      IrelandMap              interactive pixel map (`tone` dark/light, `mini` locator mode)
      CommunityCards  EventList  ProjectWall  PartnerLogos  ScrollText
      sections/               Hero, Supporters, Album, Story, PhotoRail, Cta
  routes/                     one folder per page
```

## Design rules

- White page, near-black ink, Irish flag green `--green` as the main colour, orange
  `--orange` and yellow only for stickers and small accents.
- Use real community photography and original brand assets throughout the site. No AI-generated artwork.
- Interior page headers are full-bleed flag green on graph-paper grid lines (`.green.grid-lines`);
  tinted sections use the same grid, faintly.
- No cream backgrounds, no italic or underlined words for emphasis, no handwriting fonts.
- Craft comes from real objects: photo prints with white borders, die-cut stickers,
  event tickets with a tear-off stub. Use real photos (`src/lib/data/photos.ts`) wherever
  possible.
- Buttons are flat, solid colour with a solid darker edge underneath, and they press down
  into that edge when clicked. No gradients, highlights or glows. Variants: `primary`,
  `secondary`, `outline`.
- The analytics prompt is a small corner card, never a page-wide banner.

## Motion

All of it is switched off under `prefers-reduced-motion`.

| Action / component | What it does |
| --- | --- |
| `use:reveal={i}` | fades and slides an element in once, staggered by `i` |
| `use:scrollProgress` | writes `--p` (0 → 1) as the element crosses the viewport; CSS does the rest |
| `use:tilt={deg}` | pointer-driven 3D tilt via `--rx` / `--ry` |
| `use:drag` | pick an element up and move it inside the nearest `[data-drag-area]` |
| `Sticker draggable` | a sticker visitors can peel off and stick elsewhere (hero, join banner) |
| `Tape` | label-maker tape section label; its letters punch in once when scrolled into view |
| `Album` | shuffleable photo prints open a full-size gallery with arrow-key and swipe navigation |
| `IrelandMap` | spring-animated pixels; in linked mode the town labels and join links highlight each other |
| `ScrollText` | words light up one after another while scrolling |
| `PhotoRail` | two rows of photo prints on a 3D plane that slide and flatten with scroll |
| `Cta` | a stack of photo prints that fans out as it scrolls in |

### Regenerating the map

`ireland-dots.ts` is a regular grid sampled from the Natural Earth 1:10m "map units"
outlines for Ireland and Northern Ireland. Community positions come from real lat/lon in
`communities.ts`, so adding a community only needs its coordinates.

## Photos

Originals live in `src/lib/assets/photos/` (not `static/`). At build time they're resized to
400/800/1200/1600px and converted to AVIF and WebP, and each page only downloads the size it
needs. To add one:

1. Drop the original `.jpg` into `src/lib/assets/photos/` (big is fine, it gets resized).
2. Add an entry to `src/lib/data/photos.ts` with `src: pic('your-file.jpg')` and alt text.
3. Show it with `<Photo photo={photos.yourKey} sizes="..." />`, where `sizes` says how wide
   it's drawn (for example `"(max-width: 820px) 100vw, 600px"`). Don't use a plain `<img>`.

The first build after adding photos takes longer (about 45 seconds for all of them) while
the resized copies are made.

## Events

`src/lib/data/events.json` has three lists: `upcomingEvents` (the first is shown as "Next up"),
`recentEvents` (dated write-ups of what has happened, sorted newest first) and `pastEvents`
(the older photo gallery). When an upcoming event finishes, move it into `recentEvents`
with its date and a line about how it went. `npm run add-event` handles the other two lists.

## Join form

`/join` is a real form. Submissions are checked on the server, then emailed to the team
through [Resend](https://resend.com) when these are set in Vercel (Project → Settings →
Environment Variables):

| Variable | Required | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | API key from Resend |
| `JOIN_TO_EMAIL` | no | where sign-ups go, defaults to team@innovationireland.org |
| `JOIN_FROM_EMAIL` | no | sender, defaults to `Innovation Ireland <onboarding@resend.dev>` |

Resend's default sender only delivers to the email the Resend account was created with, so
either sign up to Resend with team@innovationireland.org, or verify innovationireland.org in
Resend and set `JOIN_FROM_EMAIL` to something like `Innovation Ireland <join@innovationireland.org>`.

Without a key (or if sending fails), the form still works: the visitor gets a "Send my
details" button that opens an email to the team with everything already filled in.

"Start a community" buttons open an email to the team with a short template, built by
`mailto()` in `src/lib/data/site.ts`.

## Content still to come

Everything below is deliberately unfinished rather than invented. Search for `TODO`.

- `RESEND_API_KEY` in Vercel so join sign-ups arrive automatically (see "Join form")
- Socials and nonprofit registration details (`Footer.svelte`)
- Community descriptions written by the people who run each community
- Real member projects: name, builder, one-sentence description, photo
- Partner names and logos — nobody gets listed until they've said yes
