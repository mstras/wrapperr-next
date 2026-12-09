# Wrapperr UI style guide

This is the reference for every change to the Wrapperr interface (`web/`).
It describes the current look and makes it binding.

**The rule:** a UI change either follows this guide or updates it in the same
pull request. If a change needs something the guide does not cover, add it
here. If it goes against the guide on purpose, change the guide and say why
in the PR. When the guide and the code disagree, the guide wins for new code.

> v4 redesign: the wrapped page became a story deck inspired by Spotify
> Wrapped, the admin pages became a sidebar dashboard, and both surfaces got a
> dark-first theme with a light mode. The old flat palette (pistachio admin,
> mango front page, yellow-framed panels, Roboto from Google Fonts) is gone.

---

## 1. Identity

Wrapperr is a year-end gift: bold, playful, a little cheeky. Two surfaces
share one set of tokens:

| Surface | Pages | Stylesheets | Job |
|---|---|---|---|
| **Wrapped** (public) | front page `/`, the wrapped story, share links `/?hash=` | `theme.css` + `wrapped.css` | Show one user's year, one idea per card. |
| **Admin** | `/admin`, `/admin/tautulli`, `/admin/settings`, `/admin/customization`, `/admin/caching`, `/admin/logs`, `/admin/users` | `theme.css` + `admin.css` | Set up and watch the server. Quiet and dense. |

Every page loads `web/js/theme.js` first (in `<head>`, so the theme is set
before the first paint), then `theme.css`, then its surface sheet. Don't add a
fourth stylesheet or a CSS framework.

---

## 2. Colour

### 2.1 Tokens (`theme.css`)

Dark mode is the default. `html[data-theme="light"]` (or, with no choice
saved, `prefers-color-scheme: light`) swaps the neutrals. Use `var(--token)`
for every colour; a new colour gets a token here first.

| Token | Role |
|---|---|
| `--bg` | Page background. |
| `--surface`, `--surface-2`, `--surface-3` | Cards; fields and nested boxes; hover and the switch track. |
| `--line`, `--line-2` | 1px borders; stronger border on hover. |
| `--text`, `--text-2`, `--muted`, `--faint` | Body text; labels; secondary text; hints and captions. |
| `--accent` (`#F9C74F`), `--accent-strong`, `--on-accent` | **The action colour**: primary buttons, active nav, focus ring, switches. Text on it is `--on-accent`. |
| `--accent-text` | Accent used *as text* (links, active nav icon): gold on dark, dark amber on light. |
| `--ok`, `--bad`, `--info` and `--tint-*` | State only: success, failure/needs setup, notes. Tints are the soft backgrounds of the same. |
| `--scrim`, `--shadow`, `--shadow-sm` | Overlays and elevation. |
| `--icon-filter` | How the black glyph icons are shown: `invert(1)` on dark, `none` on light. |

Rules:

- **Gold means "you can act here"** (and the current place in the nav). Not for decoration.
- **Green/red mean success/failure**, nothing else.
- The icons in `web/assets/*.svg` are black glyphs. On a gold button they stay
  black; anywhere else they get `filter: var(--icon-filter)`.

### 2.2 Story palettes

The wrapped story uses fixed poster colours that do **not** change with the
theme (a card is a poster, like a Wrapped card). Each palette is a class
`.palette-<name>` that sets `--s-bg`, `--s-ink`, `--s-a`, `--s-b`,
`--s-accent` and `--s-icon-filter`:

| Palette | Background | Ink | Used for |
|---|---|---|---|
| `violet` | `#5B2BE0` | white | Intro |
| `tomato` | `#FF4632` | `#1B0A06` | Movies |
| `sun` | `#FFC72C` | `#1A1400` | Shows |
| `lime` | `#C6F432` | `#10170A` | Music |
| `blue` | `#2D46B9` | white | Server-wide stats |
| `pink` | `#FF5FA2` | `#1E0612` | Personality |
| `night` | `#121318` | white | Top lists and the summary |
| `aqua` | `#1ED3C5` | `#03201D` | Outro |

Top lists sit on `night` with `.accent-<section>`, so a section alternates
between its colour and night, the way a Wrapped deck does. The map lives in
`SECTION_PALETTES` (`get_stats.js`); a new section adds a palette here, in the
token list of `theme.css` and in `wrapped.css`.

### 2.3 Contrast

All ink colours above pass WCAG AA for body text on their background (≥ 5.7:1
for the dark inks on tomato/sun/lime/pink/aqua, ≥ 7:1 for white on
violet/blue/night). Text never sits on a shape: shapes stay in the corners
(§5.16). The medal rows of a leaderboard (`#D4AF37`, `#C0C0C0`, `#CD7F32`)
use `#181818` text.

---

## 3. Typography

- **Two families, self-hosted** in `web/assets/fonts/` (SIL OFL, licences next
  to the files), latin + latin-ext subsets, variable weight:
  - `--font-display`: **Bricolage Grotesque**, 700–800. Headings, big numbers,
    the brand.
  - `--font-ui`: **Inter**, 400–700. Everything else.
- No third-party font hosts: the CSP is `font-src 'self'`.
- Numbers that line up or count use `font-variant-numeric: tabular-nums`.

### Story cards

Card type scales with the card, in container units (`cqi`, the card is the
container), so the same card reads the same in the story, the grid and on a
phone:

| Class | Size | Use |
|---|---|---|
| `.slide-eyebrow` | 3.4cqi, 700, uppercase, tracked | Section name at the top of a card. |
| `.slide-giant` | 36cqi (shrinks for long numbers) | The number that opens a section. |
| `.slide-title` / `-xl` | 8.4 / 11.5cqi, display 800 | Headline of a card. |
| `.stat-number`, `.stat-year` | 21 / 27cqi | Big figure on a fact card. |
| `.slide-lead` | 5.8cqi, 600 | The fact sentence. Data in it is `<b>`. |
| `.slide-sub` | 4.3cqi | The follow-up (often the cheeky line). |

### Admin

Page title (top bar) 1.55rem display; `h3` section titles 1.12rem display;
labels 0.88rem 600; body 15px. Admin copy is plain and factual.

### Emphasis

In generated sentences the **data** is bold and the framing is plain:
`<b>The Last Cartographer</b> (2011)`. No italics, colour or capitals for
emphasis.

---

## 4. Layout

### 4.1 Wrapped

**Front page:** header (brand, theme toggle, Admin), then a two-column hero:
headline + subtitle and the sign-in card on the left, a decorative stack of
three story cards on the right (hidden under 920px). Footer below.
With **Customization → Posters on the front page** on (and posters on),
`load_front_page_posters()` puts a backdrop of cached posters behind it:
nine tilted columns at 16% opacity (12% in light mode), faded out towards
the edges, scrolling very slowly (140–170s per loop). It needs at least six
posters and stops while the story is open. It is off by default because it
shows visitors which titles were watched (artwork only, no names or users). The
headline, subtitle and search label come from the customization
(`wrapperr_front_page_*`).

**Story** (`load_page()` → `storyShellHtml()` → `startStory()`):

```
┌──────────── backdrop: glow in the card's colour ────────────┐
│        ┌────────── .story-card (9:16) ──────────┐           │
│  (‹)   │ ▬▬▬▬▬▭▭▭▭▭▭  progress, one bar per card │   (›)     │
│        │ App name 2026          ⏸  ⊞  ✕          │           │
│        │                                         │           │
│        │   .slide (one at a time, .is-active)    │           │
│        │                                         │           │
│        └─────────────────────────────────────────┘           │
└──────────────────────────────────────────────────────────────┘
```

- Desktop: the card is `min(100dvh − 48px, 900px)` tall at 9:16, with arrow
  buttons beside it. Phones (≤ 600px): the card fills the screen, no arrows.
- Card order: intro → movies → shows → music → server-wide → personality →
  summary → outro. A section with nothing to show keeps its hero card with
  `bored.svg` (`empty_section_html()`).
- Per section: a **hero** card (giant count + the section's sentences), a
  **top list** card on night, then one **fact** card per statistic.
- **Grid** ("See it all", `data-mode="grid"`): every card at 9:16 in a
  responsive grid on the page background; clicking a card opens it in the
  story. The page scrolls normally in this mode (screenshots and the
  `docker-test` tiles use it).

### 4.2 Admin

```
┌ sidebar 264px ┐┌─────────────── main ──────────────────────────┐
│ ▣ App name    ││ Page title                          ☀ ▭ ☾    │ ← sticky top bar
│   Admin       ││ One-line description                          │
│ MANAGE        │├───────────────────────────────────────────────┤
│ ▸ Overview    ││ ┌─ .page-body card ─────────────────────────┐ │
│   Tautulli    ││ │ label        label        label           │ │
│   Settings    ││ │ [ input ]    [ input ]    [ input ]       │ │
│   …           ││ │ ─────────────────── hr ───────────────────│ │
│ YOU           ││ │ h3 Section                                │ │
│   Account     ││ │ [Save]                                    │ │
│   Sign out    ││ └───────────────────────────────────────────┘ │
└───────────────┘└───────────────────────────────────────────────┘
```

- The shell is static HTML, the same in every admin page; the page script
  fills `#setup`. `aria-current="page"` marks the open page in the sidebar.
- Under 900px the sidebar slides in from a menu button (`toggle_sidebar`),
  with a scrim; Esc closes it.
- **Sign-in and first run** (`body.admin-auth`): no sidebar or top bar, one
  420px card centred on the page, headed by `authHeaderHtml()`.
- **Overview** (`/admin`): greeting with status pill and primary actions, a
  "Finish setting up" checklist while anything is missing, status tiles, then
  one tile per admin page. `/admin#account` opens the account and MFA form.
- Form fields are `.form-group` blocks that flow in a wrapping row (min
  250px, max 420px each); `.newline` takes a full row; `<hr>` separates
  topics; `<h3>` names a section. Labels are left-aligned above their field.
- The page's primary action (Save) comes last, with its form message above it.

### 4.3 Shape and spacing

- Radii: `--radius-sm` 10px (fields, small buttons), `--radius` 14px (tiles,
  boxes), `--radius-lg` 20px (cards), `--radius-xl` 28px (story card, front
  card), `--radius-pill` for buttons, badges and chips.
- Spacing in px on the admin and front page (multiples of 2, usually 6–24);
  in `cqi` inside story cards.
- 1px `--line` borders, not shadows, separate things; `--shadow` only for
  floating things (front card, auth card, story card, modal, sidebar on mobile).

### 4.4 Responsive

Every page works at **390px** with no horizontal scroll. Breakpoints:
`920px` (front page to one column), `900px` (admin sidebar off-canvas),
`600px` (story card full-screen), `480px` (tighter front page).

---

## 5. Components

### 5.1 Card / panel

Admin: `.card`, `.stat-tile`, `.page-tile`, and `.page-body` itself — all
`--surface`, 1px `--line`, `--radius-lg`/`--radius`. Front page: `.front-card`.

### 5.2 Button

Build buttons with `buttonHtml()` (`functions.js`), never by hand:

- Default `.btn`: gold pill, `--on-accent` label, icon left. The primary action.
- `.btn-secondary`: surface pill with border; icon inverted in dark mode. Also
  applied automatically to the "Custom text" toggles (`data-action="toggle_hidden_form"`).
- `.btn-compact`: smaller (sort toggles, checklist "Open").
- Result button: `.btn-neutral` while idle, then `.btn-success` / `.btn-failure`.
- `.btn-needs-setup`: red ring (admin tiles use a red border and a "Needs setup" pill).
- Disabled: set the `disabled` property (`setButtonEnabled`); CSS dims it.
- Icon-only: `iconButtonHtml()` (`.icon-btn`, 36px, `--radius-sm`); `title`
  is required and is the `aria-label`.

Story cards have their own buttons: `.slide-cta` (solid in the card's ink,
`.slide-cta-ghost` outlined) and `.slide-chip` (small outlined pill). The
story chrome uses `.story-btn` (round, transparent) and `.story-arrow`.

### 5.3 Icon set

Glyph icons in `web/assets/` keep one meaning each:

| Icon | Meaning |
|---|---|
| `done.svg` | Confirm / save / log in / unwrap |
| `close.svg` | Sign out, close |
| `trash.svg` | Delete (destructive only) |
| `restart.svg` | Return / go back |
| `share.svg` | Create or copy a share link |
| `config.svg` | Open a settings page |
| `tweak.svg` | Change how something is shown (sort toggle, custom text) |
| `synchronize.svg` | Refresh, sync, test connection |
| `plus.svg` | Add |
| `download.svg` | Cache / fetch data |
| `document.svg` | Log, history |
| `users.svg` | Users |
| `about.svg` | Info / explanation |
| `external-link.svg` | Opens something outside the page |
| `gift_icon.svg` | View a user's wrapped page |

The sidebar, story controls and theme toggle use inline stroke SVGs
(`currentColor`, 24×24, 2px stroke, round caps) so they follow the text colour.

The brand mark is `web/assets/logos/mark.svg` (gold rounded square, gift
glyph). The older `logo*.png/svg` stay for the PWA manifest.

### 5.4 Fields

- `.form-control`: `--surface-2` fill, 1px `--line`, `--radius-sm`, 42px min
  height; focus = gold border + 3px `--tint-accent` ring. Selects get a
  chevron, textareas resize vertically (`.textarea-tall` for long texts).
- Every **checkbox is a switch** (pure CSS on `input[type=checkbox]`): gold
  when on. Don't add other checkbox styles.
- Labels end with a colon and carry the long explanation in `title`. Optional
  fields add ` (Optional)`, restart-only fields `(requires restart)`.

### 5.5 Notes and messages

- **Info box** (`.warning`, admin): `--tint-info` with a 3px `--info` bar.
  Put it directly above the setting it is about. (No more `!<br>` prefix.)
- **Form message** (`.form-message`): result of an action next to its form.
  Tinted with a 3px bar: `.form-message-error` (red) / `-success` (green).
  Hidden while empty. Always set with `showFormMessage()` (uses `textContent`).
- **Toast** (`showToast()`, `theme.js`): a short note at the bottom for
  results that have no form next to them ("Image saved.").

### 5.6 Tables

`<table class="data-table">` inside `.table-scroll` (1px border, `--radius`,
scrolls both ways; `.table-scroll-tall` drops the height limit). Sticky
uppercase header on `--surface-2`, row hover, right-aligned data cells,
`.cell-text` for text columns, `.data-table-centered` to centre. Empty cells
show `&mdash;`. State rows: `.cache-line-error` / `.cache-line-success`.

### 5.7 Badges

`.pill` with `.pill-ok`, `.pill-bad`, `.pill-info`, `.pill-accent`,
`.pill-muted`; `.tautulli-server-badge` (accent); `.user-active-true/false`
("Active"/"Inactive", never raw booleans).

### 5.8 Collapsible group and modal (admin)

- `.form_block` groups (customization) are `--surface-2` boxes with a 3px bar:
  violet = plural (`.form_block-plural`, default), info = singular, faint =
  none. `.form_hidden` is fully closed (`display: none`), `.form_shown` open;
  the toggle is a `buttonHtml({..., type: "button", controls: id})`.
- `.modal`: scrim with blur, `.modal-content` card (max 560px), round `.close`
  button with `aria-label`. Starts `hidden`.

### 5.9 Top list (story)

`top_list()` / `top_list_names()` render an `<ol class="toplist">`:

- Number one is featured: big display rank, a 22cqi poster (movies/shows with
  posters on), title clamped to three lines. Rows 2–5 below it.
- Rows 6+ carry `.toplist-more` and stay hidden until "Show the full list"
  (`expand_top_list`) adds `.toplist-expanded`; the card then scrolls.
- With both orders allowed, a compact sort toggle (`sort_top_list`) sits next
  to it and keeps the expanded state.
- Leaderboards of people get medal rows for the top three. Media lists don't.

### 5.10 Posters and illustrations

- A fact about one title shows its poster (`.poster-feature`, 44cqi, 2:3,
  tilted −3°) through `posterOrIllustration()`; otherwise the section's
  illustration in a round tinted frame (`illustrationHtml()`).
- Posters load lazily and fall back via `handlePosterError()` (retry, then
  hide or swap in the illustration).
- The illustrations (`web/assets/img/*.svg`) are decorative (`alt=""`) and
  keep their meanings: `bored.svg` = nothing to show, `old-man.svg` = oldest
  item, `champion.svg` = completion ≥ 90%, `awards.svg` = never paused,
  `watching-tv.svg`/`music.svg` = time spent, `quest.svg`/`social-event.svg` =
  show buddy, `new-years.svg` = outro.

**More posters on cards** (`posterItems()`, needs posters on; music has none):

- **Poster wall** (`posterWallHtml()`, passed as `wall` to `slideHtml()`):
  a tilted 5-column wall of the section's posters behind the text, at 30%
  opacity with the card colour washed over the middle, drifting slowly while
  the card is open. Used on the intro, the movies/shows/server-wide hero
  cards, the personality card and the outro. Needs three posters. The corner
  shapes drop to 35% on a card with a wall.
- **Poster stack** (`posterStackHtml()`): up to three posters fanned out,
  gathered while the card is closed. Used on the "time spent" cards for
  movies and shows, the completion card (below 90%) and the server-wide time
  card. Falls back to the illustration when there are no posters.
- **Summary strip:** the next five posters after the #1 poster.

### 5.11 Loading

`.spinner` is a CSS ring (gold arc). The front page opens behind a full-screen
`.loading-screen` that fades out when the version reply arrives. `loading.gif`
is no longer used.

### 5.12 Footer

Front page: centred muted links `Wrapperr · Admin · GitHub (<version>)`,
hidden while the story is open. Admin: the version link sits at the foot of
the sidebar.

### 5.13 Share link

`shareLinkHtml(prefix, deleteAction)` / `showShareLink(prefix, url)`: heading,
a bar with the URL in mono text and icon buttons for copy, open and (where
the user may) delete. On the front page it sits in the sign-in card; in the
story it sits on the summary card under "Share wrapped page".

### 5.14 Winter theme

`winter_theme` adds `body.winter`: two layers of falling snowflakes and the
blurred `winter.webp` photo behind the front page. Off in the story and with
reduced motion.

### 5.15 Theme toggle

`<div data-theme-toggle></div>` anywhere; `theme.js` fills it with a
three-way segmented control (light / system / dark). The choice is kept per
browser in `localStorage` (`wrapperr-theme`); "system" removes it. The story
cards don't change with the theme (§2.2); the grid view's page does.

### 5.16 Story

- **Card kinds** (`slideHtml({palette, accent, kind, duration, body})`):
  `intro`, `hero`, `list`, `fact`, `spent`, `decade`, `server`,
  `personality`, `summary`, `empty`, `outro`. `data-duration` is how long the
  card stays: hero and intro 8s, facts 9.5s, decade/server/personality 11s,
  outro 10s, top lists 14s, summary 15s, empty sections 6.5s.
- **Shapes:** three decorative shapes per card (`.shape-a/b/c`), laid out by
  one of four `.shapes-N` variants in rotation, always in the corners. Night
  cards keep one quiet circle bottom-right.
- **Controls:** tap the right 70% / left 30% of a card, swipe, ← →, Space to
  pause, press-and-hold to pause, pause button, "See it all", close (back to
  the front page). Keyboard focus on a control pauses the deck. Hidden cards
  are `inert`.
- **Big numbers** use `countUpHtml()`; they count up when their card opens.
- **Completion ring**, **persona badge + meters** and **buddy avatars** are
  the card-specific graphics; their widths/dash values are computed and stay
  inline (§10).
- **Personality card:** `viewingPersonality()` picks one persona from data the
  page already has: Time Traveler (nostalgia peak before 1990) → Audiophile
  (music ≥ 50% of time) → Completionist (≥ 90% finished, ≥ 5 movies) → Binge
  Watcher (shows ≥ 60%) → Cinephile (movies ≥ 60%) → Explorer. The meters show
  each enabled section's share of the time.
- **Summary card** mirrors the share image: name, minutes, plays, the #1
  poster and up to two top-5 lists (movies, shows, artists in that order).
- **Share image:** `downloadShareCard()` draws a 1080×1920 PNG on a canvas
  (same-origin posters only, fonts awaited first) and downloads it, or hands
  it to the system share sheet where `navigator.canShare({files})` is true.

---

## 6. Words

- **Sentence case** for headings, buttons and labels. Product names keep
  their capitals (Plex, Tautulli, Wrapperr, Plex Auth, HTTP Basic).
- Buttons name the action; the result uses the same verb.
- Errors say what failed and what to do next, without apologising.
- **Public-page wording is configuration.** Every user-facing string on the
  front page, the story and share links lives in `wrapperr_customize`
  (`files/configDefault.json`), so admins can translate it:
  - **Story content** (titles, sentences, units): read from `functions` in
    `get_stats.js`, with its own field on the customization page.
  - **Buttons, labels and messages** (Unwrap, Next, Download image, persona
    names…): page-text keys, `pageText("wrapperr_...")` in JS or
    `data-page-text` on static markup. A new key needs: a field in
    `models.WrapperrCustomize` listed in `pageTextFields()`, a default in
    `configDefault.json` **and** `pageTextDefaults` (`functions.js`; a test
    checks they match), and an entry in `pageTextFields` in `customization.js`.
    Empty values fall back to the default, so no migration is needed.
  - Only the loading screen's "Loading..." and the error when the version
    reply itself fails stay in English.
- The default public voice is cheeky and friendly. Admin copy is plain.

---

## 7. Feedback and dialogs

- Show results in the page: a form message, a button state, a table line, or
  a toast when there's no form. `showAdminPageError(text)` replaces an admin
  page that cannot load. Don't reload automatically.
- `confirm()` only before a destructive or disruptive action. No new `alert()`.

---

## 8. Motion

- Allowed: story card cross-fade (0.8s) and reveal when a card opens:
  content rises in one element at a time (0.9–1.1s each, 0.2s apart),
  shapes settle (1.6s), the ring and meters fill (2s / 1.8s), poster stacks
  fan out, numbers count up (1.3–2.8s), the poster wall drifts. Keep the
  story unhurried: new motion uses these durations, not faster ones.
  Also allowed: the front-page poster backdrop's slow scroll;
  progress bars; backdrop colour; hover lifts on tiles and grid cards; the
  sidebar slide-in; the loading fade; the winter snow.
- Motion answers something the user did or shows what changed. No entrance
  animations on scroll.
- With `prefers-reduced-motion: reduce`: transitions and animations are off,
  numbers show their final value, and the story **starts paused** (it only
  moves when the user moves it). The poster wall and the front-page backdrop
  stand still. The spinner keeps turning slowly.

---

## 9. Accessibility floor

- Contrast as in §2.3 (≥ 4.5:1 body text in both themes).
- Every input has a `<label for>`. Icon-only controls have `title` and an
  `aria-label`; decorative images `alt=""`; decorative SVG `aria-hidden`.
- Clickable things are `<button>` or `<a>`.
- Focus is always visible (gold outline; the card's ink inside story cards).
- Story: cards are `aria-roledescription="slide"`, hidden cards `inert`, and a
  polite live region announces "Card N of M".
- No horizontal scroll at 390px.

---

## 10. How to build it

- Styles go in the stylesheets as classes. No new `style=` attributes, except
  values computed at runtime (chart bar heights, meter widths, the ring's
  dash, a shrunken giant number, progress bars).
- JS changes state with classes and the `hidden` property; both stylesheets
  make `[hidden]` win over any `display` rule.
- Shared builders: `functions.js` (`assetUrl`, `buttonHtml`, `iconButtonHtml`,
  `showFormMessage`, `setButtonEnabled`, `shareLinkHtml`/`showShareLink`,
  `pageText`/`setPageText`), `theme.js` (`showToast`, theme toggle),
  `adminFunctions.js` (`adminFormMessageHtml`, `showAdminPageError`,
  `setAdminPageTitle`, `setActiveNav`), `get_stats.js` (`slideHtml`,
  `heroSlide`, `factSlide`, `topListSlide`, `countUpHtml`, `illustrationHtml`,
  `posterOrIllustration`), `story.js` (player, count-up, share image).
- Untrusted text goes through `escapeHtml()`, `ReplaceStandardStrings()` or
  `textContent`; handlers use `data-action` (or `data-story` inside the
  story), never inline `on*=` (the CSP blocks them).

## 11. Checking your change

Use the Docker harness (`docker-test/README.md`):

```sh
cd docker-test
./up.sh                                   # rebuild after every web/ change
./ui.sh check                             # all pages; report.json must have 0 problems
./ui.sh page /admin/settings --admin --mobile --name settings-mobile
./ui.sh page / --mobile --no-full --name front-mobile
```

`ui.sh` opens the wrapped page in grid view ("See it all"), so the full-page
shot and tiles show every card. Look at desktop **and** mobile, and at both
themes, before opening the PR. For the story itself (one card at a time,
pause, share image), check by hand or with a throwaway Playwright script.
