# Changelog

All notable changes to Wrapperr Next. Wrapperr Next is a fork of
[Wrapperr](https://github.com/aunefyren/wrapperr) by Øystein Amundsen
([aunefyren](https://github.com/aunefyren)); see its releases for the history
before the fork.

## v1.1.0 — 2026-12-08

### New

- **Poster backdrop on the front page.** Faded, tilted columns of your cached movie and TV posters scroll slowly behind the front page. Turn it on under **Customization → Posters on the front page** (posters must be enabled). It is off by default, because it shows anyone who opens the front page which titles were watched on the server — artwork only, no names or users.
- **More posters on the cards.** A faded poster wall sits behind the intro, the movies, shows and server-wide opening cards, the personality card and the outro. The "time spent" cards, the completion card and the server-wide time card show a fanned stack of your top posters instead of an illustration. The summary card adds a strip of five more posters. Music cards are unchanged (Tautulli has no posters for music here).

### Changed

- **Slower, calmer story.** Cards cross-fade over 0.8s instead of 0.35s, their contents come in one by one more slowly, numbers count up for longer, and every card stays on screen 1.5–3s longer (e.g. facts 9.5s, top lists 14s, summary 15s).

### API

- `GET /api/get/front-page-posters` (open): up to 40 cached posters, newest first, as `{server_hash, file}` pairs for `GET /api/get/poster/…`. Answers with an empty list unless both `enable_posters` and the new `front_page_posters` customization option are on.

## v1.0.0 — 2026-12-07

The first release of Wrapperr Next: the same Wrapperr engine (Tautulli
statistics, Plex Auth, caching, share links, the admin API) with a new
interface built around a Spotify Wrapped–style story.

![Story cards](docs/screenshots/hero.png)

### Highlights

- **Story cards.** The wrapped page is now a deck of full-screen 9:16 cards, one idea per card, with progress bars at the top. Tap or swipe, use ← / →, press and hold (or Space) to pause; cards move on by themselves. Each section opens with a giant count-up number, then its top list, then one card per fact.
- **See it all.** Every card in a grid on one page; pick one to jump back into the story.
- **Viewing personality.** A new card names your viewing type: The Explorer, Cinephile, Binge Watcher, Audiophile, Completionist or Time Traveler, with a breakdown of your time across movies, shows and music. It uses only statistics Wrapperr already computes.
- **Share image.** The new summary card (minutes, plays, your #1 poster, top 5 lists) downloads as a 1080×1920 PNG sized for Instagram stories, or opens the phone's share sheet where supported. Share-link creation moved onto this card.
- **Light and dark themes.** Dark by default, with light and "follow the system" on every page; the choice is remembered per browser.
- **Admin dashboard.** The admin pages are rebuilt around a sidebar, with an Overview showing a setup checklist, status tiles (wrapped period, Tautulli servers, sign-in mode, caching, share links, posters) and a tile per page. Sign-in and first-run get a centred card. Account and MFA settings live at `/admin#account`.

### Wrapped page

- Top lists: the #1 entry is featured with a large poster; entries 6+ open with "Show the full list"; the plays/duration sort toggle keeps its state.
- Fact cards: completion ring, longest pause, oldest movie and album, minutes spent as one big number, show buddy with initials, most-played episode, viewing-age chart, server-wide totals and leaderboard with medals.
- Big numbers count up and cards animate in when they open. With *reduce motion* turned on, the story starts paused and numbers appear at their final value.
- Keyboard and screen readers: focus is always visible, hidden cards are inert, and a live region announces "Card N of M". Focusing a control pauses the story.
- Works in share links (`/?hash=`) and in the admin's "view as user".

### Front page

- New layout: headline, sign-in card and a stack of story cards; the app name from your settings shows in the header.
- The winter theme (snow and the blurred photo) still works.

### Admin

- Sidebar navigation (slides in on phones), sticky page header with title, description and theme toggle.
- Forms laid out as a responsive grid; every checkbox is now a switch; customization groups are colour-coded boxes; tables have sticky headers.
- The Overview flags anything that still needs setting up and links straight to it.

### Customization

- 37 new page-text keys cover every new label and sentence (story controls, share image, personality names and descriptions, section labels). They appear under **Customization → Custom page text** and can be translated like everything else. Empty values fall back to the English defaults, so existing configs need no changes.

### Under the hood

- New shared stylesheet (`theme.css`) with design tokens for both themes; `wrapped.css` and `admin.css` rewritten.
- Fonts (Bricolage Grotesque and Inter, SIL OFL) are served by Wrapperr itself. The Content-Security-Policy no longer allows `fonts.googleapis.com` / `fonts.gstatic.com`, and `.woff2` files are served as `font/woff2`.
- New front-end modules: `theme.js` (theme + toasts) and `story.js` (player, count-ups, share image).
- `STYLE_GUIDE.md` rewritten for the new design; the `docker-test` UI script opens the wrapped page in grid view so full-page screenshots show every card.
- Release and image workflows publish to `ghcr.io/mstras/wrapperr-next` (Docker Hub publishing removed) and use the built-in `GITHUB_TOKEN`.

### Upgrading from Wrapperr

- Swap the image for `ghcr.io/mstras/wrapperr-next:v1.0.0` (or `:latest`) and keep your `config` volume. Config, cache, users, posters and share links carry over unchanged.
- Nothing to reconfigure. To change the new wording, open **Customization → Custom page text**.
- Version numbers restart at 1.0.0 for the fork. On start-up the log shows the config migrations being checked again ("Migrating config from v1.0.0 to …"); they make no changes to an up-to-date config.

### Credits

Wrapperr is the work of [Øystein Amundsen (aunefyren)](https://github.com/aunefyren) and Wrapperr's contributors — please [star the original](https://github.com/aunefyren/wrapperr) or [buy him a coffee](https://www.paypal.com/donate/?hosted_button_id=YRKMNM4S8VNBS). Statistics by [Tautulli](https://github.com/Tautulli/Tautulli); illustrations from [FreeWebIllustrations](https://freewebillustrations.com); icons from [icons8](https://icons8.com); fonts by Mathieu Triay (Bricolage Grotesque) and Rasmus Andersson (Inter). Licensed under the GNU GPL v3, like the original.
