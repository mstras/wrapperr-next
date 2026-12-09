<div align="center">

<img src="web/assets/logos/mark.svg" width="84" alt="">

# Wrapperr Next

**Your Plex year, wrapped.** A Spotify Wrapped–style recap of everyone's Plex watching and listening, built from your Tautulli history.

[![Latest release](https://img.shields.io/github/v/release/mstras/wrapperr-next?style=for-the-badge)](https://github.com/mstras/wrapperr-next/releases)
[![Container image](https://img.shields.io/badge/ghcr.io-mstras%2Fwrapperr--next-blue?style=for-the-badge&logo=docker&logoColor=white)](https://github.com/mstras/wrapperr-next/pkgs/container/wrapperr-next)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-green?style=for-the-badge)](LICENSE)
[![Based on Wrapperr](https://img.shields.io/badge/based_on-aunefyren%2Fwrapperr-F9C74F?style=for-the-badge&logo=github)](https://github.com/aunefyren/wrapperr)

</div>

![Story cards from a wrapped page: intro, movie count, top movies, viewing personality and the summary card.](docs/screenshots/hero.png)

> **Wrapperr Next is a fork of [Wrapperr](https://github.com/aunefyren/wrapperr) by [Øystein Amundsen (aunefyren)](https://github.com/aunefyren).**
> All the hard parts — the Tautulli pipeline, the statistics, Plex Auth, caching, share links and the admin API — are his work and the work of Wrapperr's contributors. This fork redesigns the interface around a story-card flow and adds a few features on top. If you like it, go star [the original](https://github.com/aunefyren/wrapperr) and [buy him a coffee](https://www.paypal.com/donate/?hosted_button_id=YRKMNM4S8VNBS). ☕️

<br>

## Introduction - What is this?

Many platforms have periodic recaps of user data and statistics, which can be fun and interesting to look at. Typically these statistics are released on a website in December, like Spotify Wrapped.

Wrapperr is a website-based application for pulling Plex user statistics within a set timeframe (sourced from [Tautulli](https://github.com/Tautulli/Tautulli)). The statistics are gathered and processed into a summary, then shown to each user as a deck of full-screen story cards. Yes, you need Tautulli to have been running beforehand and currently for this to work. That is where the data is stored, Wrapperr just processes and displays it.

<br>

## What's new in Wrapperr Next

| | |
|---|---|
| **Story cards** | One full-screen card at a time with progress bars, like Spotify Wrapped. Tap or swipe, use ← / →, press and hold (or Space) to pause. Cards move on by themselves. |
| **See it all** | Every card at once in a grid; pick one to jump back into the story. |
| **Count-ups and reveals** | Big numbers count up and cards animate in when they open. Off for people who prefer reduced motion. |
| **Viewing personality** | The Explorer, Cinephile, Binge Watcher, Audiophile, Completionist or Time Traveler, picked from the stats you already have, with a breakdown of time spent. |
| **Share image** | The summary card downloads as a 1080×1920 PNG (Instagram-story size), or opens the phone's share sheet. |
| **Light and dark** | Dark by default, light mode and "follow the system" on every page. |
| **Admin dashboard** | A sidebar layout with an overview: setup checklist, status at a glance and a tile per page. |
| **Posters everywhere** | Poster walls behind the opening cards, fanned poster stacks, a poster strip on the summary, and (optional) a slow-scrolling poster backdrop on the front page. |
| **Self-hosted fonts** | No calls to Google Fonts; the Content-Security-Policy is tighter as a result. |

Every new piece of wording is customizable (and translatable) from the admin's Customization page, like the rest of Wrapperr.

<br>

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/story-desktop.png" alt="Story view on desktop: the top movies card"><br><sub>Story view on desktop</sub></td>
<td width="50%"><img src="docs/screenshots/see-it-all.png" alt="See it all: every card in a grid"><br><sub>“See it all” grid</sub></td>
</tr>
</table>

![More story cards: completion ring, show buddy, music, top tracks and viewing age.](docs/screenshots/story-cards-1.png)

![More story cards: minutes listened, top users, server-wide time, oldest movie and the outro.](docs/screenshots/story-cards-2.png)

<table>
<tr>
<td width="34%" align="center"><img src="docs/screenshots/share-image.png" alt="The downloadable 1080×1920 share image" width="300"><br><sub>Share image (1080×1920 PNG)</sub></td>
<td width="66%"><img src="docs/screenshots/front-dark.png" alt="Front page, dark theme"><br><sub>Front page, dark</sub><br><br><img src="docs/screenshots/front-light.png" alt="Front page, light theme"><br><sub>Front page, light</sub></td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="docs/screenshots/admin-overview-dark.png" alt="Admin overview, dark theme"><br><sub>Admin overview</sub></td>
<td width="50%"><img src="docs/screenshots/admin-overview-light.png" alt="Admin overview, light theme"><br><sub>Admin overview, light</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/admin-customization.png" alt="Admin customization page"><br><sub>Customization</sub></td>
<td width="50%"><img src="docs/screenshots/admin-tautulli-light.png" alt="Admin Tautulli page, light theme"><br><sub>Tautulli connection</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/admin-login.png" alt="Admin sign-in"><br><sub>Admin sign-in</sub></td>
<td width="50%" align="center"><img src="docs/screenshots/mobile.png" alt="Front page and admin menu on a phone" width="380"><br><sub>On a phone</sub></td>
</tr>
</table>

<sub>Screenshots use made-up data: every title, artist and person in them is fictional.</sub>

<br>

### Features
- Spotify Wrapped-style story cards with a "See it all" grid
- Viewing personality card and a downloadable share image
- Light, dark and system themes
- Custom timeframes for statistics (fixed dates or a rolling window)
- Plex Auth for login
- Supports multiple Tautulli servers
- Customizable text options (every public string can be translated)
- Customizable appearance/results
- Statistics for movies, shows & music
- Caching of Tautulli results, and pre-caching before anyone visits
- Admin dashboard for configuration (with regular, HTTP Basic, and TOTP-based MFA login)
- Option to disable the admin web pages entirely
- Admins can view the generated wrap for any user
- "Viewing age" estimate based on the release years you watch
- Poster artwork for top lists and fact cards
- Shareable links with expiration

<br>

## Explanation - How does it work?
This is a web-based platform. It gathers and displays statistics gathered from the Tautulli API (application programming interface). Install Wrapperr Next, configure the essential options, and Wrapperr will do the rest. Based on your exact configuration, Wrapperr will gather unique statistics for each user interacting with the application and display it in a nice format.

Within Wrapperr you configure a timeframe, from date-time `A` to date-time `B`. This is the timeframe from which the statistics are created. One could for instance have a wrap-up of multiple years of Tautulli data or just a week. If enabled, Wrapperr will also verify the user with their Plex login to ensure personal data is kept private.

Most text is customizable through the Wrapperr admin interface which allows for regional translation. Certain statistics can be disabled and enabled based on relevance/interest. Users can, if enabled, generate random URLs that can be shared between friends who want to see each other's statistics.

<br>
<br>

## Instructions - How do I install this?
Run the container image, download a release, or build it yourself.

<br>
<br>

### Docker
Images are published to the GitHub Container Registry for `linux/amd64`, `linux/arm64`, `linux/arm/v7` and `linux/386`:

```yaml
services:
  wrapperr:
    image: ghcr.io/mstras/wrapperr-next:latest   # or pin a version, e.g. :v1.0.0
    container_name: wrapperr
    restart: unless-stopped
    ports:
      - "8282:8282"
    environment:
      - TIMEZONE=America/New_York
      - PUID=1000
      - PGID=1000
    volumes:
      - ./config:/app/config
```

Coming from the original Wrapperr? Point the `config` volume at your existing folder: the config, cache, users and share links carry over as they are.

<br>
<br>

### Download and start
There are multiple ways to install Wrapperr. The easiest is just to download the latest release from the [Release Page](https://github.com/mstras/wrapperr-next/releases) which matches your operating system, move all the content to a directory, and start the ```wrapperr``` application located within the release. It should start right up, perhaps triggering some operating system or firewall warnings.

<br>
<br>

### Build with Go
If you want to build Wrapperr yourself instead of downloading a release, you can download whatever version/tag/branch/release of the source code you want, and place the files in a directory. With [Go](https://go.dev/dl/) installed, from the Wrapperr directory, run the following commands to build and execute Wrapperr:

```
$ go build
$ ./wrapperr
```
Note, if building on another operating system, the executable could have a different name. Such as ```wrapperr.exe``` on Windows.

<br>
<br>

### Startup flags & environment variables
Most configuration is done from the admin interface and stored in `./config/config.json`. A subset of deploy-level options can also be set at startup, either as command-line flags or (when running in Docker) as environment variables.

How it works:
- A flag/variable is applied **only when it is explicitly provided**. Anything left unset keeps the value already in `config.json` — starting Wrapperr without any flags never overwrites your saved configuration.
- When a value *is* provided, it is written back to `config.json`, so it persists across restarts.
- The Docker entrypoint forwards environment variables to the matching flag. Variables follow `UPPER_SNAKE_CASE`; flags are `lowercase`; the persisted JSON keys are `lower_snake_case`. For example, `APPLICATION_URL` → `--applicationurl` → `application_url`.
- Boolean values accept `true` / `false` (case-insensitive).

| Environment variable | Flag | `config.json` key | Type | Description |
|---|---|---|---|---|
| `PORT` | `--port` | `wrapperr_port` | int | Port Wrapperr listens on (default `8282`). |
| `TIMEZONE` | `--timezone` | `timezone` | string | Timezone Wrapperr runs in (e.g. `Europe/Paris`). |
| `APPLICATION_NAME` | `--applicationname` | `application_name` | string | Display name for this Wrapperr instance. |
| `APPLICATION_URL` | `--applicationurl` | `application_url` | string | External URL Wrapperr is reachable at. |
| `WRAPPERR_ROOT` | `--wrapperrroot` | `wrapperr_root` | string | Sub-path Wrapperr is served from (reverse-proxy root). |
| `CREATE_SHARE_LINK` | `--createsharelink` | `create_share_links` | bool | Allow users to generate shareable links. |
| `PLEX_AUTH` | `--plexauth` | `plex_auth` | bool | Require users to log in with Plex Auth. |
| `BASIC_AUTH` | `--basicauth` | `basic_auth` | bool | Use the browser's login prompt (HTTP Basic) for the admin login instead of the login form. |
| `USE_CACHE` | `--usecache` | `use_cache` | bool | Cache Tautulli data to disk. |
| `USE_LOGS` | `--uselogs` | `use_logs` | bool | Write logs to file and stdout. |
| `WINTER_THEME` | `--wintertheme` | `winter_theme` | bool | Enable the winter theme. |
| `DISABLE_ADMIN_PAGE` | `--disableadminpage` | `disable_admin_page` | bool | Disable the admin web pages. |
| `TRUSTED_PROXIES` | `--trustedproxies` | `trusted_proxies` | string | Comma-separated IPs/CIDR ranges of your reverse proxies (e.g. `172.18.0.0/16`). Only these may set `X-Forwarded-For`/`X-Forwarded-Proto`. Empty (default) trusts none. Restart to apply. |
| `PUID` | _Docker only_ | — | int | UID the container runs Wrapperr as (default `1000`). |
| `PGID` | _Docker only_ | — | int | GID the container runs Wrapperr as (default `1000`). |

`PUID` / `PGID` are handled by the Docker entrypoint, not by Wrapperr itself: when the container starts as root it takes ownership of `/app/config` and drops to that user/group, so set them to match the owner of your mounted `config` directory. They have no flag and are not stored in `config.json`. (If you start the container with `--user`, the entrypoint runs as that user directly and ignores `PUID`/`PGID`.)

Example:

```
$ ./wrapperr --port 9090 --timezone America/New_York --plexauth true
```

More Docker examples (including `PUID`/`PGID` and volume mounts) are in the [original Wrapperr wiki](https://github.com/aunefyren/wrapperr/wiki); swap the image for `ghcr.io/mstras/wrapperr-next`.

> The original lowercase Docker variable names (`port`, `timezone`, `applicationname`, `createsharelink`, `plexauth`) are still accepted as a fallback, but the `UPPER_SNAKE_CASE` names above are preferred.

> **Note on Basic auth:** With `BASIC_AUTH` enabled, the admin login asks for the username and password through the browser's HTTP Basic prompt and then starts a normal session (an HttpOnly cookie). Basic credentials are only accepted by the login itself, not by the other admin routes. MFA still applies: the login page asks for the one-time code next to the browser prompt.

<br>
<br>

### Head to the website
If Wrapperr is successfully started, it should be accessible on ```http://localhost:8282```. From there click ```Admin``` at the top right, or go to ```/admin``` in the URL. The first visit asks you to create the admin account; after that the sidebar has every section, and the Overview shows a checklist of what still needs setting up. 

<br>
<br>

### Essential configuration options
A couple of configuration options are necessary on the admin page for Wrapperr to function. First of all, Tautulli connection details. There is a test button available on the page to ensure you have entered the correct details. The second one is the time zone option on the ```Settings``` page.

It is recommended to keep ```Cache results for later use``` enabled on the ```Settings``` page, and head to the ```Caching``` page after configuration. Click the ```Cache``` button and wait for the caching to finish. This ensures a good, quick user experience. 

<br>
<br>

### Wrap away!
Wrapperr should now be functional. Based on your settings, you can now either search with username/e-mail or log in with Plex on the front page. Continue tweaking on the admin menu to get the appearance/language you desire.

<br>
<br>

## More documentation

Docker, TLS, setup information and more can be found in the original Wrapperr wiki — it applies to this fork too.

[![Wiki hyperlink](https://img.shields.io/badge/Go_To-Wiki-page?style=for-the-badge&labelColor=%23555555&color=%23007ec6)](https://github.com/aunefyren/wrapperr/wiki)

<br>
<br>

## Development & testing

[`docker-test/`](docker-test/README.md) runs Wrapperr from your checkout against a mock Tautulli (a year of seeded watch history) and a mock plex.tv, with no real Plex server needed. `./up.sh` starts and seeds it, `./smoke.sh` runs API checks, and `./ui.sh` takes headless-browser screenshots.

Code style, commit/PR conventions and security rules are in [CONTRIBUTING.md](CONTRIBUTING.md); the look and feel is defined in [STYLE_GUIDE.md](STYLE_GUIDE.md).

<br>
<br>

## Need help?
For problems with this fork (the new interface, the story cards, the share image), open an issue on [mstras/wrapperr-next](https://github.com/mstras/wrapperr-next/issues). For questions about Wrapperr itself, the [original project](https://github.com/aunefyren/wrapperr) and forums like [/r/plex](https://www.reddit.com/r/plex) are good places to ask.

<br>
<br>

## Credits

**Wrapperr** was created by **[Øystein Amundsen (aunefyren)](https://github.com/aunefyren)** — [github.com/aunefyren/wrapperr](https://github.com/aunefyren/wrapperr). Wrapperr Next would not exist without his years of work and the work of everyone who has contributed to Wrapperr. If you enjoy this, please support the original: ⭐ [star it](https://github.com/aunefyren/wrapperr) or [buy him a coffee](https://www.paypal.com/donate/?hosted_button_id=YRKMNM4S8VNBS).

This fork is maintained by [mstras](https://github.com/mstras) and, like the original, is licensed under the [GNU GPL v3](LICENSE). Changes from upstream are listed in the [release notes](https://github.com/mstras/wrapperr-next/releases).

Also thanks to:
- Statistics gathered using [Tautulli](https://github.com/Tautulli/Tautulli)
- Illustrations from [FreeWebIllustrations](https://freewebillustrations.com)
- Web icons from [icons8](https://icons8.com/icon/set/popular/material-rounded)
- Winter background photo from [Pexels](https://www.pexels.com/photo/snowy-forest-235621/)
- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) by Mathieu Triay and [Inter](https://github.com/rsms/inter) by Rasmus Andersson, both under the SIL Open Font License
- Design inspiration: Spotify Wrapped (Wrapperr Next is not affiliated with Spotify or Plex)

Have fun.
