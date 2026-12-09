// The wrapped page (STYLE_GUIDE.md §4.1, §5.9–§5.11).
//
// get_stats() asks the server for the statistics, then load_page() turns them
// into a deck of story cards ("slides"): one idea per card, in the order
// intro → movies → shows → music → server-wide → personality → summary →
// outro. story.js plays the deck one card at a time, or shows every card in a
// grid ("See it all").
//
// Every user-facing string comes from the admin's customization
// (`functions`, read from wrapperr_customize) or the page text (pageText()).
// Values from Tautulli/Plex are escaped: ReplaceStandardStrings() escapes the
// template and every value it puts in, escapeHtml() the rest.

var loaded = false;

function get_stats() {

    var loading_icon = document.getElementById("loading_icon");

    stats_form = {
                        "caching" : false,
                        "cache_limit": 0,
                        "plex_identity": plex_identity
                   };

    var stats_data = JSON.stringify(stats_form);

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {
            try {
                var result= JSON.parse(this.responseText);
            } catch(error) {
                console.log('Error: ' + error);
                console.log(this.responseText);
                loading_icon.hidden = true;
                setButtonEnabled("search_wrapped_button", true);
                setButtonEnabled("plex_signout_button", true);
                showFormMessage('results_error', pageText('wrapperr_api_error'), 'error');
                return;
            }
            if(result.error) {
                loading_icon.hidden = true;
                setButtonEnabled("search_wrapped_button", true);
                setButtonEnabled("plex_signout_button", true);
                showFormMessage('results_error', result.error, 'error');

            } else {
                results = result;
                load_page(results);
            }
        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "get/statistics");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(stats_data);

    loading_icon.hidden = false;
}

// --- Poster lazy-loading helpers ---------------------------------------------
// Posters are downloaded by the backend in the background, so a freshly requested
// poster may 404 on first paint. posterImgTag() emits an <img> with data-poster-*
// attributes; a document-level error listener passes failed ones to
// handlePosterError(), which asks the backend to fetch the poster, retries a few
// times, then applies the element's fallback (hide / hide parent / illustration).

// posterFileKey is the name of the cached file: the metadata ID in the thumb
// path (the server names files after the image, not the rating key).
function posterFileKey(thumbPath, ratingKey) {
    var match = /^\/library\/metadata\/(\d+)\/thumb(\/\d+)?$/.exec(thumbPath || "");
    return match ? match[1] : String(ratingKey);
}

// hasPoster reports whether an item carries a poster reference the server can
// serve: the same allowlists as routes/open.go (validServerHash,
// validThumbPath). Anything else is answered with 400, so it is not requested
// and the item's illustration or hide fallback is used straight away.
function hasPoster(item) {
    return !!item && !!item.rating_key &&
        /^[a-f0-9]{16}$/.test(String(item.tautulli_server_hash || "")) &&
        /^\/library\/metadata\/\d+\/thumb(\/\d+)?$/.test(String(item.thumb || ""));
}

function posterUrl(item, retry) {
    return api_url + "get/poster/" + encodeURIComponent(item.tautulli_server_hash) + "/" +
        encodeURIComponent(posterFileKey(item.thumb, item.rating_key)) + ".jpg" + (retry ? "?r=" + retry : "");
}

// posterImgTag builds an <img> HTML string for a cached poster.
// opts: { className, alt, fallback } where fallback is "hide",
// "hide-parent", or a URL to an illustration to swap in on final failure.
function posterImgTag(serverHash, ratingKey, thumbPath, opts) {
    opts = opts || {};
    var url = posterUrl({tautulli_server_hash: serverHash, rating_key: ratingKey, thumb: thumbPath});
    var attrs = "";
    attrs += " class='" + escapeHtml(opts.className || "") + "'";
    attrs += " alt='" + escapeHtml(opts.alt || "Poster") + "'";
    attrs += " data-poster-hash='" + escapeHtml(serverHash) + "'";
    attrs += " data-poster-key='" + escapeHtml(ratingKey) + "'";
    attrs += " data-poster-thumb='" + escapeHtml(encodeURIComponent(thumbPath || "")) + "'";
    attrs += " data-poster-fallback='" + escapeHtml(opts.fallback || "hide") + "'";
    attrs += " data-poster-retry='0'";
    attrs += " loading='lazy' decoding='async'";
    return "<img src='" + escapeHtml(url) + "'" + attrs + " />";
}

// requestPosterDownload asks the backend to fetch a missing poster (best effort).
function requestPosterDownload(serverHash, ratingKey, thumbPath) {
    if (!thumbPath) { return; }
    try {
        var xhttp = new XMLHttpRequest();
        xhttp.open("post", api_url + "download/poster");
        xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
        xhttp.send(JSON.stringify({
            server_hash: serverHash,
            rating_key: parseInt(ratingKey, 10),
            thumb_path: thumbPath
        }));
    } catch (e) { /* best effort, ignore */ }
}

var POSTER_MAX_RETRIES = 4;

// handlePosterError retries a failed poster load, then applies its fallback.
function handlePosterError(img) {
    var serverHash = img.getAttribute("data-poster-hash");
    var ratingKey = img.getAttribute("data-poster-key");
    var thumbPath = decodeURIComponent(img.getAttribute("data-poster-thumb") || "");
    var fallback = img.getAttribute("data-poster-fallback") || "hide";
    var attempts = parseInt(img.getAttribute("data-poster-retry") || "0", 10);

    if (attempts === 0) {
        // First failure: trigger a background download before retrying.
        requestPosterDownload(serverHash, ratingKey, thumbPath);
    }

    if (attempts < POSTER_MAX_RETRIES) {
        img.setAttribute("data-poster-retry", attempts + 1);
        setTimeout(function() {
            img.src = posterUrl({tautulli_server_hash: serverHash, rating_key: ratingKey, thumb: thumbPath}, attempts + 1);
        }, 1200 * (attempts + 1));
        return;
    }

    // Out of retries: apply the fallback, and stop treating the element as a
    // poster so a failing illustration does not start the retries again.
    img.removeAttribute("data-poster-hash");
    if (fallback === "hide-parent" && img.parentElement) {
        img.parentElement.hidden = true;
    } else if (fallback === "hide") {
        img.hidden = true;
    } else {
        // Treat fallback as an illustration URL.
        img.classList.remove("poster-feature");
        img.classList.add("illustration");
        img.alt = "";
        img.src = fallback;
    }
}
// -----------------------------------------------------------------------------

// --- Small builders ------------------------------------------------------------

// The story palettes (§2.3). Each section has a main colour; top lists sit on
// "night" with the section colour as accent, so a section alternates like
// a Wrapped deck does.
var SECTION_PALETTES = {
    intro: "violet",
    movies: "tomato",
    shows: "sun",
    music: "lime",
    year: "blue",
    personality: "pink",
    summary: "night",
    outro: "aqua"
};

var slideCounter = 0;

// slideHtml wraps one card. opts: palette, accent (accent palette for
// night cards), kind (class suffix), duration (ms on screen), label (for
// screen readers), body (HTML).
function slideHtml(opts) {
    slideCounter += 1;
    var classes = "slide palette-" + opts.palette + " slide-" + (opts.kind || "fact") + " shapes-" + (((slideCounter - 1) % 4) + 1);
    if (opts.accent) {
        classes += " accent-" + opts.accent;
    }
    var html = "<section class='" + classes + "' data-duration='" + (opts.duration || 7000) + "' aria-roledescription='slide'" +
        (opts.label ? " aria-label='" + escapeHtml(opts.label) + "'" : "") + ">";
    html += "<div class='slide-shapes' aria-hidden='true'><i class='shape shape-a'></i><i class='shape shape-b'></i><i class='shape shape-c'></i></div>";
    if (opts.wall) {
        html += posterWallHtml(opts.wall);
    }
    html += "<div class='slide-body'>" + opts.body + "</div>";
    html += "</section>";
    return html;
}

// --- Posters on cards (§5.10) ------------------------------------------------------
// posterItems collects items with a poster, in list order, from:
//   "movies" / "shows"  the user's top movies or shows
//   "user"              both, alternating (movie, show, movie, ...)
//   "year"              the server-wide top movies and shows, alternating
// Empty when posters are off. Music has no posters.
function posterItems(source, limit) {
    if (!functions.enable_posters) {
        return [];
    }
    var lists = [];
    try {
        var u = results.user;
        var y = results.year_stats;
        if ((source === "movies" || source === "user") && functions.get_user_movie_stats && !u.user_movies.error) {
            lists.push(u.user_movies.data.movies_duration || []);
        }
        if ((source === "shows" || source === "user") && functions.get_user_show_stats && !u.user_shows.error) {
            lists.push(u.user_shows.data.shows_duration || []);
        }
        if (source === "year" && !y.error) {
            if (functions.get_year_stats_movies && !y.year_movies.error) { lists.push(y.year_movies.data.movies_duration || []); }
            if (functions.get_year_stats_shows && !y.year_shows.error) { lists.push(y.year_shows.data.shows_duration || []); }
        }
    } catch (e) {
        return [];
    }

    var items = [];
    var seen = {};
    var longest = lists.reduce(function(max, list) { return Math.max(max, list.length); }, 0);
    for (var i = 0; i < longest && items.length < (limit || 12); i++) {
        lists.forEach(function(list) {
            var item = list[i];
            if (item && hasPoster(item) && items.length < (limit || 12)) {
                var key = item.tautulli_server_hash + item.thumb;
                if (!seen[key]) {
                    seen[key] = true;
                    items.push(item);
                }
            }
        });
    }
    return items;
}

function posterTag(item, className) {
    return posterImgTag(item.tautulli_server_hash, item.rating_key, item.thumb, {className: className || "", alt: "", fallback: "hide"});
}

// posterWallHtml is a faded, tilted wall of posters behind a card's text.
// It needs three posters; fewer would look like a mistake.
function posterWallHtml(items) {
    if (!items || items.length < 3) {
        return "";
    }
    var html = "<div class='slide-wall' aria-hidden='true'><div class='slide-wall-grid'>";
    for (var i = 0; i < 15; i++) {
        html += "<span class='slide-wall-cell'>" + posterTag(items[i % items.length]) + "</span>";
    }
    html += "</div></div>";
    return html;
}

// posterStackHtml fans out up to three posters, for a card's picture.
function posterStackHtml(items) {
    if (!items || items.length === 0) {
        return "";
    }
    var html = "<div class='poster-stack poster-stack-" + Math.min(3, items.length) + "'>";
    items.slice(0, 3).forEach(function(item) {
        html += posterTag(item, "poster-stack-item");
    });
    html += "</div>";
    return html;
}

// eyebrowHtml is the small label at the top of a card (section name).
function eyebrowHtml(text) {
    return "<p class='slide-eyebrow'>" + text + "</p>";
}

// countUpHtml shows a number that counts up when its card opens (§8).
function countUpHtml(value, className) {
    var n = Math.max(0, Math.floor(Number(value) || 0));
    return "<span class='countup " + (className || "") + "' data-count-to='" + n + "'>" + escapeHtml(number_with_spaces(n)) + "</span>";
}

// illustrationHtml shows one of the flat illustrations in a round frame.
function illustrationHtml(file) {
    return "<div class='slide-illustration'><img src='assets/img/" + file + "' class='illustration' alt=''></div>";
}

// factSlide is the common card: eyebrow, lead sentence, optional big stat,
// image (poster or illustration) and a follow-up line.
function factSlide(opts) {
    var body = "";
    if (opts.eyebrow) { body += eyebrowHtml(opts.eyebrow); }
    if (opts.stat) { body += "<div class='slide-stat'>" + opts.stat + "</div>"; }
    if (opts.lead) { body += "<p class='slide-lead'>" + opts.lead + "</p>"; }
    if (opts.media) { body += "<div class='slide-media'>" + opts.media + "</div>"; }
    if (opts.sub) { body += "<p class='slide-sub'>" + opts.sub + "</p>"; }
    if (opts.extra) { body += opts.extra; }
    return slideHtml({palette: opts.palette, accent: opts.accent, kind: opts.kind || "fact", duration: opts.duration || 9500, wall: opts.wall, body: body});
}

// heroSlide opens a section: giant number, then the section's sentences.
function heroSlide(opts) {
    var body = eyebrowHtml(opts.eyebrow);
    if (typeof opts.count === "number") {
        // Shrink long numbers so they stay on one line (a computed value, §10).
        var digits = number_with_spaces(Math.floor(opts.count)).length;
        body += "<div class='slide-giant' style='font-size: " + Math.min(36, 118 / digits).toFixed(1) + "cqi'>" + countUpHtml(opts.count) + "</div>";
    }
    body += "<h2 class='slide-title'>" + opts.title + "</h2>";
    if (opts.sub) { body += "<p class='slide-sub'>" + opts.sub + "</p>"; }
    return slideHtml({palette: opts.palette, kind: "hero", duration: 8000, wall: opts.wall, body: body});
}

// posterOrIllustration is a poster when one exists and posters are on,
// otherwise the illustration (if any).
function posterOrIllustration(item, illustration, alt) {
    if (functions.enable_posters && hasPoster(item)) {
        return posterImgTag(item.tautulli_server_hash, item.rating_key, item.thumb, {
            className: "poster-feature", alt: alt || "Poster", fallback: illustration ? "assets/img/" + illustration : "hide"
        });
    }
    return illustration ? illustrationHtml(illustration) : "";
}

function yearOf(results_data) {
    try {
        return String(results_data.date).split('-')[0];
    } catch (e) {
        return "";
    }
}

// --- Page ----------------------------------------------------------------------

function load_page(data){

    // Remove snow and background
    ['snowflakes', 'snowflakes2', 'background_image'].forEach(function(id) {
        var element = document.getElementById(id);
        if (element) { element.hidden = true; }
    });

    loaded = true;

    if(results.error) {
        showFormMessage('results_error', results.message, 'error');
        document.getElementById("loading_icon").hidden = true;
        return;
    }

    // Hide the front page
    ["search_input", "login_content", "footer", "front_header"].forEach(function(id) {
        var element = document.getElementById(id);
        if (element) { element.hidden = true; }
    });

    slideCounter = 0;
    var slides = "";

    slides += load_introduction();

    if(!results.user.user_movies.error && functions.get_user_movie_stats) {
        slides += load_movies();
    }

    if(!results.user.user_shows.error && functions.get_user_show_stats) {
        slides += load_shows();
    }

    if(!results.user.user_music.error && functions.get_user_music_stats) {
        slides += load_music();
    }

    if(!results.year_stats.error && (functions.get_year_stats_movies || functions.get_year_stats_shows || functions.get_year_stats_music)) {
        slides += load_users();
    }

    slides += load_personality();
    slides += load_summary();
    slides += load_outro();

    var holder = document.getElementById("search_results");
    holder.innerHTML = storyShellHtml(slides);
    holder.hidden = false;
    document.body.classList.add("story-open");

    startStory(holder.querySelector(".story"));
}

// storyShellHtml is the frame around the cards: progress bar, controls and
// the arrows (§5.16). story.js wires it up.
function storyShellHtml(slides) {
    var html = "<div class='story' id='story' data-mode='story'>";
    html += "<div class='story-backdrop' aria-hidden='true'></div>";
    html += "<div class='story-stage'>";
        html += "<button type='button' class='story-arrow story-arrow-prev' data-story='prev' aria-label='" + escapeHtml(pageText("wrapperr_story_previous")) + "' title='" + escapeHtml(pageText("wrapperr_story_previous")) + "'>" + storyIcon("prev") + "</button>";
        html += "<div class='story-card' tabindex='-1'>";
            html += "<div class='story-top'>";
                html += "<div class='story-progress' aria-hidden='true'></div>";
                html += "<div class='story-bar'>";
                    html += "<span class='story-brand'>" + escapeHtml(application_name) + " <span class='story-year'>" + escapeHtml(yearOf(results)) + "</span></span>";
                    html += "<span class='story-controls'>";
                        html += "<button type='button' class='story-btn' data-story='pause' aria-label='" + escapeHtml(pageText("wrapperr_story_pause")) + "' title='" + escapeHtml(pageText("wrapperr_story_pause")) + "'>" + storyIcon("pause") + "</button>";
                        html += "<button type='button' class='story-btn' data-story='grid' aria-label='" + escapeHtml(pageText("wrapperr_story_grid")) + "' title='" + escapeHtml(pageText("wrapperr_story_grid")) + "'>" + storyIcon("grid") + "</button>";
                        html += "<button type='button' class='story-btn' data-story='close' aria-label='" + escapeHtml(pageText("wrapperr_story_close")) + "' title='" + escapeHtml(pageText("wrapperr_story_close")) + "'>" + storyIcon("close") + "</button>";
                    html += "</span>";
                html += "</div>";
            html += "</div>";
            html += "<div class='story-grid-bar'>";
                html += "<span class='story-brand'>" + escapeHtml(application_name) + " <span class='story-year'>" + escapeHtml(yearOf(results)) + "</span></span>";
                html += "<span class='story-controls'>";
                    html += "<button type='button' class='story-pill' data-story='story'>" + storyIcon("play") + "<span>" + escapeHtml(pageText("wrapperr_story_view")) + "</span></button>";
                    html += "<button type='button' class='story-btn' data-story='close' aria-label='" + escapeHtml(pageText("wrapperr_story_close")) + "' title='" + escapeHtml(pageText("wrapperr_story_close")) + "'>" + storyIcon("close") + "</button>";
                html += "</span>";
            html += "</div>";
            html += "<div class='story-slides'>" + slides + "</div>";
            html += "<p class='visually-hidden' aria-live='polite' id='story_status'></p>";
        html += "</div>";
        html += "<button type='button' class='story-arrow story-arrow-next' data-story='next' aria-label='" + escapeHtml(pageText("wrapperr_story_next")) + "' title='" + escapeHtml(pageText("wrapperr_story_next")) + "'>" + storyIcon("next") + "</button>";
    html += "</div>";
    html += "</div>";
    return html;
}

function storyIcon(name) {
    var paths = {
        prev: "<path d='M15 18l-6-6 6-6'/>",
        next: "<path d='M9 18l6-6-6-6'/>",
        pause: "<path d='M8 5v14M16 5v14'/>",
        play: "<path d='M7 4.5v15l12-7.5z' fill='currentColor'/>",
        grid: "<rect x='4' y='4' width='6.5' height='6.5' rx='1.5'/><rect x='13.5' y='4' width='6.5' height='6.5' rx='1.5'/><rect x='4' y='13.5' width='6.5' height='6.5' rx='1.5'/><rect x='13.5' y='13.5' width='6.5' height='6.5' rx='1.5'/>",
        close: "<path d='M6 6l12 12M18 6L6 18'/>",
        download: "<path d='M12 4v11M7 10l5 5 5-5M5 20h14'/>",
        share: "<path d='M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'/>",
        replay: "<path d='M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4'/>",
        home: "<path d='M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'/>",
        link: "<path d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'/>"
    };
    return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + paths[name] + "</svg>";
}

// --- Intro ---------------------------------------------------------------------

function load_introduction() {
    var body = "";
    body += "<div class='intro-year' aria-hidden='true'>" + escapeHtml(yearOf(results)) + "</div>";
    body += "<h1 class='slide-title slide-title-xl'>" + ReplaceStandardStrings(functions.stats_intro_title) + "</h1>";
    body += "<p class='slide-sub'>" + ReplaceStandardStrings(functions.stats_intro_subtitle) + "</p>";
    body += "<div class='slide-actions'><button type='button' class='slide-cta' data-story='next'>" + escapeHtml(pageText("wrapperr_story_start")) + storyIcon("next") + "</button></div>";
    return slideHtml({palette: SECTION_PALETTES.intro, kind: "intro", duration: 8000, wall: posterItems("user", 12), body: body});
}

// --- Top lists (§5.9) ------------------------------------------------------------

// Sort toggles of the top lists, keyed by button id. Each holds functions that
// return the list sorted by plays and by duration. A list with a toggle starts
// sorted by duration, so the first click sorts it by plays.
var topListSorts = {};

function register_top_list_sort(button_id, sort) {
    sort.by_plays = false;
    topListSorts[button_id] = sort;
}

function sort_top_list(button) {
    var sort = topListSorts[button.id];
    if(!sort) {
        return;
    }
    sort.by_plays = !sort.by_plays;
    var array = sort.by_plays ? sort.plays() : sort.duration();
    var list = document.getElementById(sort.div_id);
    var expanded = list && list.classList.contains("toplist-expanded");
    if(sort.names) {
        list.outerHTML = top_list_names(array, sort.title, sort.div_id);
    } else {
        list.outerHTML = top_list(array, sort.title, sort.music, sort.show, sort.year, sort.div_id);
    }
    if (expanded) {
        document.getElementById(sort.div_id).classList.add("toplist-expanded");
    }

    var button_text = document.getElementById(button.id + '_text');
    button_text.textContent = sort.by_plays ? functions.wrapperr_sort_duration : functions.wrapperr_sort_plays;
}

// topListSlide puts a top list on a night card with the section colour as
// accent. With both orders allowed, a sort toggle sits under the list.
function topListSlide(opts) {
    var useSort = opts.button_id && functions.stats_order_by_plays !== false && functions.stats_order_by_duration !== false;
    var array = functions.stats_order_by_duration !== false ? opts.duration() : opts.plays();

    if (useSort) {
        register_top_list_sort(opts.button_id, {
            names: opts.names, plays: opts.plays, duration: opts.duration, title: opts.title,
            music: opts.music, show: opts.show, year: opts.year, div_id: opts.div_id
        });
    }

    var body = eyebrowHtml(opts.eyebrow);
    if (opts.names) {
        body += top_list_names(array, opts.title, opts.div_id);
    } else {
        body += top_list(array, opts.title, opts.music, opts.show, opts.year, opts.div_id);
    }

    var tools = "";
    if (array.length > 5) {
        tools += "<button type='button' class='slide-chip' data-action='expand_top_list' data-target='" + escapeHtml(opts.div_id) + "'>" + escapeHtml(pageText("wrapperr_story_show_all")) + "</button>";
    }
    if (useSort) {
        tools += buttonHtml({label: functions.wrapperr_sort_plays, icon: "tweak.svg", id: opts.button_id, action: "sort_top_list", className: "btn-compact slide-chip-btn", type: "button"});
    }
    if (tools) {
        body += "<div class='slide-tools'>" + tools + "</div>";
    }

    return slideHtml({palette: "night", accent: opts.accent, kind: "list", duration: 14000, body: body});
}

function itemTitle(item, music, show) {
    if (music === "album") { return item.parent_title; }
    if (music === "artist") { return item.grandparent_title; }
    if (show) { return item.grandparent_title; }
    return item.title;
}

function top_list(array, title, music, show, year, div_id) {
    var html = "";
    var posters = !music && functions.enable_posters;

    html += "<div class='toplist" + (posters ? " toplist-posters" : "") + "' id='" + escapeHtml(div_id || "") + "'>";
        html += "<h2 class='toplist-title'>" + ReplaceStandardStrings(title) + "</h2>";
        html += "<ol class='toplist-items'>";
            for(var i = 0; i < array.length; i++) {
                var item = array[i];
                html += "<li class='toplist-item" + (i === 0 ? " toplist-first" : "") + (i >= 5 ? " toplist-more" : "") + "'>";

                    html += "<span class='toplist-rank'>" + (i + 1) + "</span>";

                    // Posters are not downloaded for music.
                    if(posters && hasPoster(item)) {
                        html += "<span class='toplist-poster'>";
                            html += posterImgTag(item.tautulli_server_hash, item.rating_key, item.thumb, {alt: "", fallback: "hide-parent"});
                        html += "</span>";
                    }

                    html += "<span class='toplist-text'>";
                        html += "<span class='toplist-name'>" + escapeHtml(itemTitle(item, music, show));
                        if(typeof(item.year) !== "undefined" && year && item.year) {
                            html += " <span class='toplist-year'>(" + escapeHtml(item.year) + ")</span>";
                        }
                        html += "</span>";
                        if(music === "track" || music === "album") {
                            html += "<span class='toplist-meta'>" + escapeHtml(item.grandparent_title) + "</span>";
                        }
                        html += "<span class='toplist-meta'>" + escapeHtml(seconds_to_time(item.duration, true)) + " · " + escapeHtml(play_plays(item.plays)) + "</span>";
                    html += "</span>";
                html += "</li>";
            }
        html += "</ol>";
    html += "</div>";

    return html;
}

// top_list_names is the leaderboard of people: the top three get medals.
function top_list_names(array, title, div_id) {
    var html = "";
    var medals = ["gold", "silver", "bronze"];

    html += "<div class='toplist toplist-people' id='" + escapeHtml(div_id || "") + "'>";
        html += "<h2 class='toplist-title'>" + ReplaceStandardStrings(title) + "</h2>";
        html += "<ol class='toplist-items'>";
        for(var i = 0; i < array.length; i++) {
            html += "<li class='toplist-item" + (i < 3 ? " medal-" + medals[i] : "") + (i >= 5 ? " toplist-more" : "") + "'>";
                html += "<span class='toplist-rank'>" + (i + 1) + "</span>";
                html += "<span class='toplist-text'>";
                    html += "<span class='toplist-name'>" + escapeHtml(array[i].user) + "</span>";
                    if(array[i].duration !== 0 && array[i].plays !== 0) {
                        html += "<span class='toplist-meta'>" + escapeHtml(seconds_to_time(array[i].duration, true)) + " · " + escapeHtml(play_plays(array[i].plays)) + "</span>";
                    }
                html += "</span>";
            html += "</li>";
        }
        html += "</ol>";
    html += "</div>";

    return html;
}

function expand_top_list(button) {
    var list = document.getElementById(button.getAttribute("data-target"));
    if (!list) { return; }
    list.classList.add("toplist-expanded");
    button.hidden = true;
}

// --- Movies ----------------------------------------------------------------------

function load_movies() {
    var data = results.user.user_movies.data;
    var palette = SECTION_PALETTES.movies;
    var eyebrow = escapeHtml(functions.get_user_movie_stats_title);
    var text = "";

    if(data.movie_plays > 1) {

        text += heroSlide({palette: palette, eyebrow: eyebrow, count: data.movie_plays, wall: posterItems("movies", 12),
            title: ReplaceStandardStrings(functions.get_user_movie_stats_subtitle),
            sub: ReplaceStandardStrings(functions.get_user_movie_stats_subsubtitle)});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_movie_stats_top_movie_plural,
            duration: function() { return results.user.user_movies.data.movies_duration; },
            plays: function() { return results.user.user_movies.data.movies_plays; },
            music: false, show: false, year: true, div_id: 'user_movies_data_movies', button_id: 'user_movies_data_movies_button'});

        text += completion_movie(data.user_movie_finishing_percent, false, functions);
        text += paused_movie(data.user_movie_most_paused, false, functions);

        if(!data.user_movie_oldest.error) {
            text += oldest_movie(data.user_movie_oldest, functions);
        }

        text += you_spent(data.movie_duration, 'movies', functions);

        if(functions.get_user_movie_stats_birth_decade) {
            text += movie_birth_decade_card(data.user_movie_birth_decade, functions);
        }

    } else if(data.movie_plays == 1) {

        text += heroSlide({palette: palette, eyebrow: eyebrow, count: 1,
            title: ReplaceStandardStrings(functions.get_user_movie_stats_subtitle_one),
            sub: ReplaceStandardStrings(functions.get_user_movie_stats_subsubtitle_one)});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_movie_stats_top_movie,
            duration: function() { return results.user.user_movies.data.movies_duration; },
            plays: function() { return results.user.user_movies.data.movies_duration; },
            music: false, show: false, year: true, div_id: 'user_movies_data_movies'});

        text += completion_movie(data.user_movie_finishing_percent, true, functions);
        text += paused_movie(data.user_movie_most_paused, true, functions);

        if(functions.get_user_movie_stats_birth_decade && !data.user_movie_birth_decade.error) {
            text += movie_birth_decade_card(data.user_movie_birth_decade, functions);
        }

    } else {
        text += empty_section_html(palette, functions.get_user_movie_stats_title, functions.get_user_movie_stats_subtitle_none, functions.get_user_movie_stats_subsubtitle_none);
    }

    return text;
}

// empty_section_html is a section with nothing to show (0 movies, shows or
// tracks): the section's sentences and the "nothing here" illustration.
function empty_section_html(palette, title, subtitle, subsubtitle) {
    var body = eyebrowHtml(escapeHtml(title));
    body += "<h2 class='slide-title'>" + ReplaceStandardStrings(subtitle) + "</h2>";
    body += illustrationHtml("bored.svg");
    body += "<p class='slide-sub'>" + ReplaceStandardStrings(subsubtitle) + "</p>";
    return slideHtml({palette: palette, kind: "empty", duration: 6500, body: body});
}

// --- Shows -----------------------------------------------------------------------

function load_shows() {
    var data = results.user.user_shows.data;
    var palette = SECTION_PALETTES.shows;
    var eyebrow = escapeHtml(functions.get_user_show_stats_title);
    var text = "";

    if(data.show_plays >= 1) {
        var single = data.show_plays == 1;

        text += heroSlide({palette: palette, eyebrow: eyebrow, count: data.show_plays, wall: posterItems("shows", 12),
            title: ReplaceStandardStrings(single ? functions.get_user_show_stats_subtitle_one : functions.get_user_show_stats_subtitle),
            sub: ReplaceStandardStrings(single ? functions.get_user_show_stats_subsubtitle_one : functions.get_user_show_stats_subsubtitle)});

        text += topListSlide({eyebrow: eyebrow, accent: palette,
            title: single ? functions.get_user_show_stats_top_show : functions.get_user_show_stats_top_show_plural,
            duration: function() { return results.user.user_shows.data.shows_duration; },
            plays: function() { return single ? results.user.user_shows.data.shows_duration : results.user.user_shows.data.shows_plays; },
            music: false, show: true, year: false, div_id: 'user_shows_data_shows', button_id: single ? '' : 'user_shows_data_shows_button'});

        if(data.shows_duration.length > 0 && !data.show_buddy.error && functions.get_user_show_stats_buddy) {
            text += load_showbuddy(data.show_buddy, data.shows_duration[0], functions);
        }

        if(data.episode_duration_longest.plays != 0 && data.episode_duration_longest.duration != 0) {
            text += load_longest_episode(data.episode_duration_longest, functions);
        }

        if(!single) {
            text += you_spent(data.show_duration, 'shows', functions);
        }

        if(functions.get_user_show_stats_birth_decade) {
            text += show_birth_decade_card(data.user_show_birth_decade, functions);
        }

    } else {
        text += empty_section_html(palette, functions.get_user_show_stats_title, functions.get_user_show_stats_subtitle_none, functions.get_user_show_stats_subsubtitle_none);
    }

    return text;
}

// --- Music -----------------------------------------------------------------------

function load_music() {
    var data = results.user.user_music.data;
    var palette = SECTION_PALETTES.music;
    var eyebrow = ReplaceStandardStrings(functions.get_user_music_stats_title);
    var text = "";

    if(data.track_plays > 1) {

        text += heroSlide({palette: palette, eyebrow: eyebrow, count: data.track_plays,
            title: ReplaceStandardStrings(functions.get_user_music_stats_subtitle),
            sub: ReplaceStandardStrings(functions.get_user_music_stats_subsubtitle)});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_music_stats_top_track_plural,
            duration: function() { return results.user.user_music.data.tracks_duration; },
            plays: function() { return results.user.user_music.data.tracks_plays; },
            music: "track", show: false, year: false, div_id: 'user_music_data_tracks', button_id: 'user_music_data_tracks_button'});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_music_stats_top_album_plural,
            duration: function() { return results.user.user_music.data.albums_duration; },
            plays: function() { return results.user.user_music.data.albums_plays; },
            music: "album", show: false, year: false, div_id: 'user_music_data_albums', button_id: 'user_music_data_albums_button'});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_music_stats_top_artist_plural,
            duration: function() { return results.user.user_music.data.artists_duration; },
            plays: function() { return results.user.user_music.data.artists_plays; },
            music: "artist", show: false, year: false, div_id: 'user_music_data_artists', button_id: 'user_music_data_artists_button'});

        if(!data.user_album_oldest.error) {
            text += oldest_album(data.user_album_oldest, functions);
        }

        text += you_spent(data.track_duration, 'music', functions);

    } else if(data.track_plays == 1) {

        text += heroSlide({palette: palette, eyebrow: eyebrow, count: 1,
            title: ReplaceStandardStrings(functions.get_user_music_stats_subtitle_one),
            sub: ReplaceStandardStrings(functions.get_user_music_stats_subsubtitle_one)});

        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_user_music_stats_top_track,
            duration: function() { return results.user.user_music.data.tracks_duration; },
            plays: function() { return results.user.user_music.data.tracks_duration; },
            music: "track", show: false, year: false, div_id: 'user_music_data_tracks'});

    } else {
        text += empty_section_html(palette, functions.get_user_music_stats_title, functions.get_user_music_stats_subtitle_none, functions.get_user_music_stats_subsubtitle_none);
    }

    return text;
}

// --- Fact cards --------------------------------------------------------------------

function oldest_movie(movie, functions_data) {
    var sub;
    if(movie.year < 1950) {
        sub = functions_data.get_user_movie_stats_oldest_subtitle_pre_1950;
    } else if(movie.year < 1975) {
        sub = functions_data.get_user_movie_stats_oldest_subtitle_pre_1975;
    } else if(movie.year < 2000) {
        sub = functions_data.get_user_movie_stats_oldest_subtitle_pre_2000;
    } else {
        sub = functions_data.get_user_movie_stats_oldest_subtitle;
    }

    return factSlide({
        palette: SECTION_PALETTES.movies,
        eyebrow: escapeHtml(functions_data.get_user_movie_stats_title),
        stat: "<span class='stat-year'>" + escapeHtml(movie.year) + "</span>",
        lead: ReplaceStandardStrings(functions_data.get_user_movie_stats_oldest_title).replaceAll('{movie_title}', '<b>' + escapeHtml(movie.title) + "</b> (" + escapeHtml(movie.year) + ")"),
        media: posterOrIllustration(movie, "old-man.svg", movie.title),
        sub: ReplaceStandardStrings(sub)
    });
}

function oldest_album(album, functions_data) {
    return factSlide({
        palette: SECTION_PALETTES.music,
        eyebrow: ReplaceStandardStrings(functions_data.get_user_music_stats_title),
        stat: "<span class='stat-year'>" + escapeHtml(album.year) + "</span>",
        lead: ReplaceStandardStrings(functions_data.get_user_music_stats_oldest_album_title).replaceAll('{album_title}', '<b>' + escapeHtml(album.parent_title) + "</b> (" + escapeHtml(album.year) + ")").replaceAll('{album_artist}', escapeHtml(album.grandparent_title)),
        media: illustrationHtml("old-man.svg"),
        sub: ReplaceStandardStrings(functions_data.get_user_music_stats_oldest_album_subtitle)
    });
}

// formatPercent keeps at most two decimals, as before: 92.4567 → 92.45.
function formatPercent(value) {
    var str = JSON.stringify(value);
    if(str.includes('.')) {
        var parts = str.split('.');
        return parts[0] + '.' + parts[1].slice(0, 2);
    }
    return str;
}

function completion_movie(user_movie_finishing_percent, single, functions_data) {
    var percent = formatPercent(user_movie_finishing_percent);
    var template = single ? functions_data.get_user_movie_stats_movie_completion_title : functions_data.get_user_movie_stats_movie_completion_title_plural;
    var ring = Math.max(0, Math.min(100, Number(user_movie_finishing_percent) || 0));

    var stat = "<div class='ring' data-ring='" + ring + "'>";
        stat += "<svg viewBox='0 0 120 120' aria-hidden='true'><circle class='ring-track' cx='60' cy='60' r='52'/><circle class='ring-fill' cx='60' cy='60' r='52' pathLength='100' style='stroke-dasharray: " + ring + " 100'/></svg>";
        stat += "<span class='ring-value'>" + escapeHtml(Math.round(ring)) + "<small>%</small></span>";
    stat += "</div>";

    return factSlide({
        palette: SECTION_PALETTES.movies,
        eyebrow: escapeHtml(functions_data.get_user_movie_stats_title),
        stat: stat,
        lead: "<b>" + ReplaceStandardStrings(template.replaceAll('{movie_finish_percent}', percent)) + "</b>",
        media: user_movie_finishing_percent >= 90.0 ? illustrationHtml("champion.svg") : posterStackHtml(posterItems("movies", 3)),
        sub: escapeHtml(functions_data.get_user_movie_stats_movie_completion_subtitle)
    });
}

function paused_movie(movie, single, functions_data) {
    var eyebrow = escapeHtml(functions_data.get_user_movie_stats_title);

    if(movie.paused_counter > 0) {
        var pause_time = seconds_to_time(movie.paused_counter, false);
        var lead = single ?
            ReplaceStandardStrings(functions_data.get_user_movie_stats_pause_title_one) :
            ReplaceStandardStrings(functions_data.get_user_movie_stats_pause_title).replaceAll('{movie_title}', '<b>' + escapeHtml(movie.title) + '</b> (' + escapeHtml(movie.year) + ')');
        var sub = ReplaceStandardStrings((single ? functions_data.get_user_movie_stats_pause_subtitle_one : functions_data.get_user_movie_stats_pause_subtitle).replaceAll('{pause_duration}', pause_time));

        return factSlide({
            palette: SECTION_PALETTES.movies,
            eyebrow: eyebrow,
            lead: lead,
            media: (functions_data.enable_posters && hasPoster(movie)) ? posterOrIllustration(movie, "", movie.title) : "<div class='pause-glyph' aria-hidden='true'>" + storyIcon("pause") + "</div>",
            sub: sub
        });
    }

    return factSlide({
        palette: SECTION_PALETTES.movies,
        eyebrow: eyebrow,
        lead: '<b>' + ReplaceStandardStrings(functions_data.get_user_movie_stats_pause_title_none) + '</b>',
        media: illustrationHtml("awards.svg"),
        sub: ReplaceStandardStrings(functions_data.get_user_movie_stats_pause_subtitle_none)
    });
}

function load_showbuddy(buddy_object, top_show, functions_data) {
    var eyebrow = escapeHtml(functions_data.get_user_show_stats_title);
    var show = '<b>' + escapeHtml(top_show.grandparent_title) + '</b>';

    if(!buddy_object.buddy_found) {
        return factSlide({
            palette: SECTION_PALETTES.shows,
            eyebrow: eyebrow,
            lead: ReplaceStandardStrings(functions_data.get_user_show_stats_buddy_title_none).replaceAll('{top_show_title}', show),
            media: posterOrIllustration(top_show, "quest.svg", top_show.grandparent_title),
            sub: ReplaceStandardStrings(functions_data.get_user_show_stats_buddy_subtitle_none)
        });
    }

    var combined = seconds_to_time(parseInt(top_show.duration) + parseInt(buddy_object.buddy_duration));
    var buddy = "<div class='buddy' aria-hidden='true'>" +
        "<span class='buddy-avatar'>" + escapeHtml(initialOf(displayName())) + "</span>" +
        "<span class='buddy-plus'>+</span>" +
        "<span class='buddy-avatar buddy-avatar-2'>" + escapeHtml(initialOf(buddy_object.buddy_name)) + "</span></div>";

    return factSlide({
        palette: SECTION_PALETTES.shows,
        eyebrow: eyebrow,
        stat: buddy,
        lead: ReplaceStandardStrings(functions_data.get_user_show_stats_buddy_title).replaceAll('{top_show_title}', show).replaceAll('{buddy_username}', '<b>' + escapeHtml(buddy_object.buddy_name) + '</b>'),
        media: posterOrIllustration(top_show, "social-event.svg", top_show.grandparent_title),
        sub: ReplaceStandardStrings(functions_data.get_user_show_stats_buddy_subtitle).replaceAll('{buddy_duration_sum}', '<b>' + escapeHtml(combined) + '</b>').replaceAll('{top_show_title}', show)
    });
}

function load_longest_episode(episode, functions_data) {
    return factSlide({
        palette: SECTION_PALETTES.shows,
        eyebrow: escapeHtml(functions_data.get_user_show_stats_title),
        stat: countUpHtml(episode.plays, "stat-number") + "<span class='stat-unit'>× " + escapeHtml(episode.plays == 1 ? functions_data.wrapperr_play : functions_data.wrapperr_play_plural) + "</span>",
        lead: ReplaceStandardStrings(functions_data.get_user_show_stats_most_played_title).replaceAll('{show_episode}', '<b>' + escapeHtml(episode.title) + '</b>').replaceAll('{show_title}', escapeHtml(episode.grandparent_title)),
        media: (functions_data.enable_posters && hasPoster(episode)) ? posterOrIllustration(episode, "", episode.grandparent_title) : "",
        sub: ReplaceStandardStrings(functions_data.get_user_show_stats_most_played_subtitle.replaceAll('{episode_play_sum}', play_plays(episode.plays)).replaceAll('{episode_duration_sum}', seconds_to_time(episode.duration, false)))
    });
}

// you_spent: the time of a section, with the minutes as one big number.
function you_spent(time, category, functions_data) {
    var time_str = seconds_to_time(time, false);
    var minutes = Math.floor(time / 60);
    var stat = countUpHtml(minutes, "stat-number") + "<span class='stat-unit'>" + escapeHtml(functions_data.wrapperr_minute_plural) + "</span>";

    if(category === 'movies') {
        return factSlide({palette: SECTION_PALETTES.movies, kind: "spent", eyebrow: escapeHtml(functions_data.get_user_movie_stats_title), stat: stat,
            lead: ReplaceStandardStrings(functions_data.get_user_movie_stats_spent_title.replaceAll('{movie_sum_duration}', time_str)),
            media: posterStackHtml(posterItems("movies", 3)) || illustrationHtml("watching-tv.svg")});
    }
    if(category === 'shows') {
        return factSlide({palette: SECTION_PALETTES.shows, kind: "spent", eyebrow: escapeHtml(functions_data.get_user_show_stats_title), stat: stat,
            lead: ReplaceStandardStrings(functions_data.get_user_show_stats_spent_title.replaceAll('{show_sum_duration}', time_str)),
            media: posterStackHtml(posterItems("shows", 3)) || illustrationHtml("watching-tv.svg")});
    }
    var sub = "";
    if(time > 3600) {
        sub = ReplaceStandardStrings(functions_data.get_user_music_stats_spent_subtitle.replaceAll('{music_sum_minutes}', number_with_spaces(minutes)));
    }
    return factSlide({palette: SECTION_PALETTES.music, kind: "spent", eyebrow: ReplaceStandardStrings(functions_data.get_user_music_stats_title), stat: stat,
        lead: ReplaceStandardStrings(functions_data.get_user_music_stats_spent_title.replaceAll('{music_sum_duration}', time_str)),
        media: illustrationHtml("music.svg"), sub: sub});
}

/**
 * Renders a birth decade age prediction card with media-specific text strings.
 * @param {Object} birthDecadeData - The birth decade calculation results
 * @param {Object} configStrings - Config strings object containing media-specific text
 * @param {string} mediaType - Either 'movie' or 'show'
 * @returns {string} HTML string for the card
 */
function renderBirthDecadeCard(birthDecadeData, configStrings, mediaType) {
    var prefix = 'get_user_' + mediaType + '_stats_birth_decade_';
    var palette = mediaType === 'movie' ? SECTION_PALETTES.movies : SECTION_PALETTES.shows;
    var eyebrow = escapeHtml(mediaType === 'movie' ? configStrings.get_user_movie_stats_title : configStrings.get_user_show_stats_title);
    var ageHtml = function(age) { return '<span class="stat-emphasis">' + escapeHtml(age) + '</span>'; };

    if(birthDecadeData.error) {
        return factSlide({palette: palette, eyebrow: eyebrow,
            lead: "<b>" + ReplaceStandardStrings(configStrings[prefix + 'title_error']) + "</b>",
            sub: ReplaceStandardStrings(configStrings[prefix + 'subtitle_error'])});
    }

    var birth_year = birthDecadeData.estimated_birth_year;
    var age = birthDecadeData.estimated_age;
    var birth_decade = birthDecadeData.estimated_birth_decade;
    var peak_year = birthDecadeData.nostalgia_peak_year;
    var lead, sub;

    if(birth_year >= 2010) {
        lead = ReplaceStandardStrings(configStrings[prefix + 'title_recent'].replaceAll('{peak_year}', peak_year)).replaceAll('{age}', ageHtml(age));
        sub = ReplaceStandardStrings(configStrings[prefix + 'subtitle_recent'].replaceAll('{peak_year}', peak_year));
    } else if(birth_year < 1920) {
        lead = ReplaceStandardStrings(configStrings[prefix + 'title_ancient']).replaceAll('{age}', ageHtml(age));
        sub = ReplaceStandardStrings(configStrings[prefix + 'subtitle_ancient'].replaceAll('{peak_year}', peak_year));
    } else {
        lead = ReplaceStandardStrings(configStrings[prefix + 'title']).replaceAll('{age}', ageHtml(age));
        sub = ReplaceStandardStrings(configStrings[prefix + 'subtitle']).replaceAll('{birth_decade}', '<b>' + escapeHtml(birth_decade) + '</b>');
    }

    var chart = "";
    if(birthDecadeData.raw_year_distribution && Object.keys(birthDecadeData.raw_year_distribution).length > 0) {
        chart = '<div class="decade-chart">' + renderNostalgiaChart(birthDecadeData, configStrings[prefix + 'chart_title'], configStrings[prefix + 'chart_legend']) + '</div>';
    }

    return factSlide({palette: palette, kind: "decade", eyebrow: eyebrow,
        stat: "<span class='stat-number'>" + escapeHtml(age) + "</span>",
        lead: "<b>" + lead + "</b>", sub: sub, extra: chart, duration: 11000});
}

function movie_birth_decade_card(birth_decade_data, functions_data) {
    return renderBirthDecadeCard(birth_decade_data, functions_data, 'movie');
}

function show_birth_decade_card(birth_decade_data, functions_data) {
    return renderBirthDecadeCard(birth_decade_data, functions_data, 'show');
}

function renderNostalgiaChart(birth_decade_data, chartTitle, chartLegend) {
    var html = "";
    var yearDist = birth_decade_data.raw_year_distribution;

    var dataYears = Object.keys(yearDist).map(function(year) {
        return { year: parseInt(year), percentage: yearDist[year] };
    }).sort(function(a, b) { return a.year - b.year; });

    if(dataYears.length === 0) return "";

    var minYear = dataYears[0].year;
    var maxYear = dataYears[dataYears.length - 1].year;

    // Fill in all intermediate years with 0% if no data
    var years = [];
    for(var y = minYear; y <= maxYear; y++) {
        var existingData = dataYears.find(function(item) { return item.year === y; });
        years.push(existingData ? existingData : { year: y, percentage: 0 });
    }

    var maxPercentage = Math.max.apply(Math, years.map(function(y) { return y.percentage; }));
    var peakYear = birth_decade_data.nostalgia_peak_year;

    html += '<p class="decade-chart-title">' + escapeHtml(chartTitle) + '</p>';
    html += '<div class="decade-chart-bars">';

    for(var i = 0; i < years.length; i++) {
        var year = years[i].year;
        var percentage = years[i].percentage;

        // Log scale compresses large values and keeps small ones visible.
        var barHeight = percentage === 0 ? 2 : (Math.log(percentage + 1) / Math.log(maxPercentage + 1)) * 100;
        var state = percentage === 0 ? " bar-empty" : (year === peakYear ? " bar-peak" : "");
        var tip = year + (percentage > 0 ? ": " + percentage.toFixed(1) + "%" : "");

        // The height comes from the data, so it stays inline (STYLE_GUIDE.md §10).
        html += '<span class="decade-chart-bar' + state + '" style="height: ' + barHeight.toFixed(2) + '%" title="' + escapeHtml(tip) + '"></span>';
    }

    html += '</div>';

    html += '<div class="decade-chart-axis"><span>' + minYear + '</span>';
    if(maxYear - minYear > 10) {
        html += '<span>' + Math.floor((minYear + maxYear) / 2) + '</span>';
    }
    html += '<span>' + maxYear + '</span></div>';
    html += '<p class="decade-chart-legend"><i aria-hidden="true"></i>' + escapeHtml(chartLegend) + '</p>';

    return html;
}

// --- Server-wide --------------------------------------------------------------------

function load_users() {
    var palette = SECTION_PALETTES.year;
    var year = results.year_stats;
    var eyebrow = ReplaceStandardStrings(functions.get_year_stats_title);
    var text = "";

    text += heroSlide({palette: palette, eyebrow: eyebrow, wall: posterItems("year", 12),
        title: ReplaceStandardStrings(functions.get_year_stats_subtitle),
        sub: ReplaceStandardStrings(functions.get_year_stats_subsubtitle)});

    if(functions.get_year_stats_leaderboard) {

        text += topListSlide({eyebrow: eyebrow, accent: palette, names: true, title: functions.get_year_stats_leaderboard_title,
            duration: function() { return results.year_stats.year_users.data.users_duration; },
            plays: function() { return results.year_stats.year_users.data.users_plays; },
            div_id: 'year_stats_year_users', button_id: 'year_stats_year_users_button'});

        var lines = [];
        var total = 0;

        if(functions.get_year_stats_movies && year.year_movies.data.movie_plays > 0) {
            lines.push(ReplaceStandardStrings(functions.get_year_stats_movies_duration_title).replaceAll('{movie_duration_sum}', '<b>' + escapeHtml(seconds_to_time(year.year_movies.data.movie_duration, false)) + '</b>'));
            total += year.year_movies.data.movie_duration;
        }
        if(functions.get_year_stats_shows && year.year_shows.data.show_plays > 0) {
            lines.push(ReplaceStandardStrings(functions.get_year_stats_shows_duration_title).replaceAll('{show_duration_sum}', '<b>' + escapeHtml(seconds_to_time(year.year_shows.data.show_duration, false)) + '</b>'));
            total += year.year_shows.data.show_duration;
        }
        if(functions.get_year_stats_music && year.year_music.data.music_plays > 0) {
            lines.push(ReplaceStandardStrings(functions.get_year_stats_music_duration_title).replaceAll('{music_duration_sum}', '<b>' + escapeHtml(seconds_to_time(year.year_music.data.music_duration, false)) + '</b>'));
            total += year.year_music.data.music_duration;
        }

        if(lines.length > 0) {
            var extra = "<ul class='slide-lines'>" + lines.map(function(line) { return "<li>" + line + "</li>"; }).join("") + "</ul>";
            var lead = "";
            if(lines.length > 1) {
                lead = ReplaceStandardStrings(functions.get_year_stats_duration_sum_title).replaceAll('{all_duration_sum}', '<b>' + escapeHtml(seconds_to_time(Math.floor(total), false)) + '</b>');
            }
            text += factSlide({palette: palette, kind: "server", eyebrow: eyebrow,
                stat: countUpHtml(Math.floor(total / 60), "stat-number") + "<span class='stat-unit'>" + escapeHtml(functions.wrapperr_minute_plural) + "</span>",
                lead: lead, media: posterStackHtml(posterItems("year", 3)), extra: extra, duration: 11000});
        }
    }

    if(functions.get_year_stats_movies && year.year_movies.data.movie_plays > 0) {
        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_year_stats_movies_title,
            duration: function() { return results.year_stats.year_movies.data.movies_duration; },
            plays: function() { return results.year_stats.year_movies.data.movies_plays; },
            music: false, show: false, year: true, div_id: 'year_stats_year_movies', button_id: 'year_stats_year_movies_button'});
    }

    if(functions.get_year_stats_shows && year.year_shows.data.show_plays > 0) {
        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_year_stats_shows_title,
            duration: function() { return results.year_stats.year_shows.data.shows_duration; },
            plays: function() { return results.year_stats.year_shows.data.shows_plays; },
            music: false, show: true, year: false, div_id: 'year_stats_year_shows', button_id: 'year_stats_year_shows_button'});
    }

    if(functions.get_year_stats_music && year.year_music.data.music_plays > 0) {
        text += topListSlide({eyebrow: eyebrow, accent: palette, title: functions.get_year_stats_music_title,
            duration: function() { return results.year_stats.year_music.data.artists_duration; },
            plays: function() { return results.year_stats.year_music.data.artists_plays; },
            music: "artist", show: false, year: false, div_id: 'year_stats_year_music', button_id: 'year_stats_year_music_button'});
    }

    return text;
}

// --- Personality (new in the story redesign) ------------------------------------------

// userTotals sums the user's time per category, counting only the sections
// the admin has switched on.
function userTotals() {
    var u = results.user;
    var totals = {movies: 0, shows: 0, music: 0, moviePlays: 0, showPlays: 0, trackPlays: 0};
    if (functions.get_user_movie_stats && !u.user_movies.error) {
        totals.movies = u.user_movies.data.movie_duration || 0;
        totals.moviePlays = u.user_movies.data.movie_plays || 0;
    }
    if (functions.get_user_show_stats && !u.user_shows.error) {
        totals.shows = u.user_shows.data.show_duration || 0;
        totals.showPlays = u.user_shows.data.show_plays || 0;
    }
    if (functions.get_user_music_stats && !u.user_music.error) {
        totals.music = u.user_music.data.track_duration || 0;
        totals.trackPlays = u.user_music.data.track_plays || 0;
    }
    totals.all = totals.movies + totals.shows + totals.music;
    totals.plays = totals.moviePlays + totals.showPlays + totals.trackPlays;
    return totals;
}

// viewingPersonality picks one persona from statistics the page already has.
// Special traits come first, then the category that takes most of the time.
function viewingPersonality(totals) {
    var u = results.user;
    var share = function(value) { return totals.all > 0 ? value / totals.all : 0; };

    var peaks = [];
    try {
        if (functions.get_user_movie_stats && !u.user_movies.error && !u.user_movies.data.user_movie_birth_decade.error) {
            peaks.push(u.user_movies.data.user_movie_birth_decade.nostalgia_peak_year);
        }
    } catch (e) { /* no data */ }
    try {
        if (functions.get_user_show_stats && !u.user_shows.error && !u.user_shows.data.user_show_birth_decade.error) {
            peaks.push(u.user_shows.data.user_show_birth_decade.nostalgia_peak_year);
        }
    } catch (e) { /* no data */ }
    var oldPeak = peaks.length > 0 && peaks.every(function(year) { return year > 0 && year < 1990; });

    var finishing = totals.moviePlays >= 5 ? (u.user_movies.data.user_movie_finishing_percent || 0) : 0;

    if (oldPeak) { return "time_traveler"; }
    if (share(totals.music) >= 0.5) { return "audiophile"; }
    if (finishing >= 90 && share(totals.movies) >= 0.3) { return "completionist"; }
    if (share(totals.shows) >= 0.6) { return "binger"; }
    if (share(totals.movies) >= 0.6) { return "cinephile"; }
    return "explorer";
}

function load_personality() {
    var totals = userTotals();
    if (totals.all <= 0) {
        return "";
    }

    var persona = viewingPersonality(totals);
    var meters = [
        {key: "movies", on: functions.get_user_movie_stats, label: pageText("wrapperr_label_movies"), value: totals.movies},
        {key: "shows", on: functions.get_user_show_stats, label: pageText("wrapperr_label_shows"), value: totals.shows},
        {key: "music", on: functions.get_user_music_stats, label: pageText("wrapperr_label_music"), value: totals.music}
    ].filter(function(meter) { return meter.on; });

    var body = eyebrowHtml(escapeHtml(pageText("wrapperr_personality_title")));
    body += "<div class='persona-badge persona-" + persona + "' aria-hidden='true'>" + personaGlyph(persona) + "</div>";
    body += "<h2 class='slide-title slide-title-xl'>" + escapeHtml(pageText("wrapperr_personality_" + persona)) + "</h2>";
    body += "<p class='slide-sub'>" + escapeHtml(pageText("wrapperr_personality_" + persona + "_text")) + "</p>";
    body += "<ul class='meters'>";
    meters.forEach(function(meter) {
        var pct = Math.round(meter.value / totals.all * 100);
        // The width comes from the data, so it stays inline (§10).
        body += "<li class='meter meter-" + meter.key + "'><span class='meter-label'>" + escapeHtml(meter.label) + "</span>" +
            "<span class='meter-track'><span class='meter-fill' style='width: " + pct + "%'></span></span>" +
            "<span class='meter-value'>" + pct + "%</span></li>";
    });
    body += "</ul>";

    return slideHtml({palette: SECTION_PALETTES.personality, kind: "personality", duration: 11000, wall: posterItems("user", 12), body: body});
}

function personaGlyph(persona) {
    var glyphs = {
        explorer: "<circle cx='32' cy='32' r='22'/><path d='M40 24l-5 11-11 5 5-11z' fill='currentColor'/>",
        cinephile: "<rect x='10' y='18' width='44' height='30' rx='4'/><path d='M10 26h44M18 18l4 8M30 18l4 8M42 18l4 8'/>",
        binger: "<rect x='9' y='14' width='46' height='30' rx='4'/><path d='M24 52h16M32 44v8M28 24l10 5-10 5z' fill='currentColor'/>",
        audiophile: "<path d='M14 38v-6a18 18 0 0 1 36 0v6'/><rect x='10' y='36' width='10' height='16' rx='3'/><rect x='44' y='36' width='10' height='16' rx='3'/>",
        completionist: "<circle cx='32' cy='32' r='22'/><path d='M22 33l7 7 13-15'/>",
        time_traveler: "<circle cx='32' cy='34' r='20'/><path d='M32 22v12l8 5M24 8h16'/>"
    };
    return "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'>" + glyphs[persona] + "</svg>";
}

// --- Summary card ---------------------------------------------------------------------

function displayName() {
    try {
        return results.user.friendlyname !== "" ? results.user.friendlyname : results.user.name;
    } catch (e) {
        return "";
    }
}

function initialOf(name) {
    var trimmed = String(name || "?").trim();
    return trimmed ? Array.from(trimmed)[0].toUpperCase() : "?";
}

// summaryLists returns up to two top-5 lists for the summary card, in the
// order movies, shows, artists.
function summaryLists() {
    var u = results.user;
    var lists = [];
    var byDuration = functions.stats_order_by_duration !== false;
    if (functions.get_user_movie_stats && !u.user_movies.error && u.user_movies.data.movie_plays > 0) {
        lists.push({title: pageText("wrapperr_share_card_top_movies"), items: (byDuration ? u.user_movies.data.movies_duration : u.user_movies.data.movies_plays).slice(0, 5).map(function(i) { return {name: i.title, poster: i}; })});
    }
    if (functions.get_user_show_stats && !u.user_shows.error && u.user_shows.data.show_plays > 0) {
        lists.push({title: pageText("wrapperr_share_card_top_shows"), items: (byDuration ? u.user_shows.data.shows_duration : u.user_shows.data.shows_plays).slice(0, 5).map(function(i) { return {name: i.grandparent_title, poster: i}; })});
    }
    if (functions.get_user_music_stats && !u.user_music.error && u.user_music.data.track_plays > 0) {
        lists.push({title: pageText("wrapperr_share_card_top_artists"), items: (byDuration ? u.user_music.data.artists_duration : u.user_music.data.artists_plays).slice(0, 5).map(function(i) { return {name: i.grandparent_title, poster: null}; })});
    }
    return lists.slice(0, 2);
}

function load_summary() {
    var totals = userTotals();
    var lists = summaryLists();
    var hero = null;
    lists.forEach(function(list) {
        if (!hero && list.items.length > 0 && list.items[0].poster && functions.enable_posters && hasPoster(list.items[0].poster)) {
            hero = list.items[0].poster;
        }
    });

    var body = "<div class='summary' id='summary_card'>";
        body += "<div class='summary-head'>";
            body += "<p class='slide-eyebrow'>" + escapeHtml(pageText("wrapperr_share_card_title")) + "</p>";
            body += "<p class='summary-name'>" + escapeHtml(displayName()) + "</p>";
        body += "</div>";
        body += "<div class='summary-hero'>";
            if (hero) {
                body += "<div class='summary-poster'>" + posterImgTag(hero.tautulli_server_hash, hero.rating_key, hero.thumb, {alt: "", fallback: "hide-parent"}) + "</div>";
            }
            body += "<div class='summary-stats'>";
                body += "<div class='summary-stat'><span class='summary-stat-label'>" + escapeHtml(pageText("wrapperr_share_card_minutes")) + "</span>" + countUpHtml(Math.floor(totals.all / 60), "summary-stat-value") + "</div>";
                body += "<div class='summary-stat'><span class='summary-stat-label'>" + escapeHtml(pageText("wrapperr_share_card_plays")) + "</span>" + countUpHtml(totals.plays, "summary-stat-value") + "</div>";
            body += "</div>";
        body += "</div>";
        var strip = posterItems("user", 6).filter(function(item) { return !hero || item.thumb !== hero.thumb || item.tautulli_server_hash !== hero.tautulli_server_hash; }).slice(0, 5);
        if (strip.length >= 3) {
            body += "<div class='summary-strip' aria-hidden='true'>" + strip.map(function(item) { return "<span>" + posterTag(item) + "</span>"; }).join("") + "</div>";
        }
        body += "<div class='summary-lists'>";
        lists.forEach(function(list) {
            body += "<div class='summary-list'><p class='summary-list-title'>" + escapeHtml(list.title) + "</p><ol>";
            list.items.forEach(function(item) {
                body += "<li>" + escapeHtml(item.name) + "</li>";
            });
            body += "</ol></div>";
        });
        body += "</div>";
        body += "<p class='summary-foot'>" + escapeHtml(application_name) + " · " + escapeHtml(yearOf(results)) + "</p>";
    body += "</div>";

    body += "<div class='slide-actions slide-actions-row'>";
        body += "<button type='button' class='slide-cta' data-action='download_share_card' id='share_card_download'>" + storyIcon("download") + escapeHtml(pageText("wrapperr_share_card_download")) + "</button>";
        body += "<button type='button' class='slide-cta slide-cta-ghost' data-action='share_share_card' id='share_card_share' hidden>" + storyIcon("share") + escapeHtml(pageText("wrapperr_share_card_share")) + "</button>";
    body += "</div>";

    if(!link_mode && functions.create_share_links) {
        body += "<div class='slide-share'>";
            body += "<button type='button' class='slide-chip' data-action='create_wrapped_link' id='share_wrapped_button'>" + storyIcon("link") + "<span id='share_wrapped_button_text'>" + escapeHtml(pageText("wrapperr_share_button")) + "</span></button>";
            body += "<div class='form-message' id='share_wrapped_button_message'></div>";
            body += shareLinkHtml('wrapped_link', functions.plex_auth ? 'delete_new_link_user' : '');
        body += "</div>";
    }

    return slideHtml({palette: SECTION_PALETTES.summary, kind: "summary", duration: 15000, body: body});
}

// --- Outro ------------------------------------------------------------------------------

function load_outro() {
    var url_home = window.location.href.split('?')[0];
    var body = "";
    body += illustrationHtml("new-years.svg");
    body += "<h2 class='slide-title slide-title-xl'>" + ReplaceStandardStrings(functions.stats_outro_title) + "</h2>";
    body += "<p class='slide-sub'>" + ReplaceStandardStrings(functions.stats_outro_subtitle) + "</p>";
    body += "<div class='slide-actions slide-actions-row'>";
        body += "<button type='button' class='slide-cta' data-story='replay'>" + storyIcon("replay") + escapeHtml(pageText("wrapperr_story_replay")) + "</button>";
        body += "<button type='button' class='slide-cta slide-cta-ghost' data-action='go_to' data-href='" + escapeHtml(url_home) + "' id='return_home_button'>" + storyIcon("home") + escapeHtml(pageText("wrapperr_return")) + "</button>";
    body += "</div>";
    return slideHtml({palette: SECTION_PALETTES.outro, kind: "outro", duration: 10000, wall: posterItems("user", 12), body: body});
}

// --- Share link -------------------------------------------------------------------------

function create_wrapped_link() {

    setButtonEnabled("share_wrapped_button", false);

    // The server builds the shared statistics again and adds its own page
    // text, so only the user is sent.
    wrapped_form = {
                        "data" : {
                            "user" : {
                                "id" : results.user.id,
                                "name" : results.user.name
                            }
                        }
                    };

    var wrapped_data = JSON.stringify(wrapped_form);

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
    if (this.readyState == 4) {
        try {
            var result= JSON.parse(this.responseText);
        } catch(error) {
            showFormMessage('share_wrapped_button_message', pageText('wrapperr_api_error'), 'error');
            console.log('Error: ' + error);
            console.log(this.responseText);
            setButtonEnabled("share_wrapped_button", true);
            return;
        }

        if(result.error) {
            showFormMessage('share_wrapped_button_message', result.error, 'error');
            setButtonEnabled("share_wrapped_button", true);

        } else {
            showFormMessage('share_wrapped_button_message', '');
            showShareLink('wrapped_link', window.location.href.split('?')[0] + '?hash=' + result.data);
            document.getElementById("share_wrapped_button").hidden = true;
        }
    }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "create/share-link");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(wrapped_data);
}

function delete_new_link_user() {

    if(!confirm(pageText('wrapperr_share_link_delete_confirm'))) {
        return;
    }

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {

            try {
                var result= JSON.parse(this.responseText);
            } catch(error) {
                console.log('Failed to parse Wrapperr response. Response: ' + this.responseText)
                showFormMessage('wrapped_link_message', pageText('wrapperr_api_error'), 'error');
                return;
            }

            if(!result.error) {
                showShareLink('wrapped_link', '');
                var button = document.getElementById("share_wrapped_button");
                button.hidden = false;
                button.disabled = false;
            } else {
                showFormMessage('wrapped_link_message', result.error, 'error');
            }

        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "delete/user-share-link");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(JSON.stringify({}));
    return;
}

// --- Time strings -------------------------------------------------------------------------

var seconds_in_day = 86400;
var seconds_in_hour = 3600;
var seconds_in_minute = 60;

function seconds_to_time(seconds, comma) {
    if(seconds >= seconds_in_day) {
        return seconds_to_days(seconds, comma, functions);
    } else if(seconds >= seconds_in_hour) {
        return seconds_to_hours(seconds, comma, functions);
    } else if(seconds >= seconds_in_minute) {
        return seconds_to_minutes(seconds, comma, functions);
    }
    return seconds_to_seconds(seconds, functions);
}

// Poster images that fail to load are retried (error events do not bubble,
// so this listens in the capture phase).
document.addEventListener('error', function(event) {
    var img = event.target;
    if(img && img.tagName === 'IMG' && img.hasAttribute('data-poster-hash')) {
        handlePosterError(img);
    }
}, true);

registerActions({
    sort_top_list: function(button) { sort_top_list(button); },
    expand_top_list: function(button) { expand_top_list(button); },
    create_wrapped_link: function() { create_wrapped_link(); },
    delete_new_link_user: function() { delete_new_link_user(); },
    download_share_card: function() { downloadShareCard(false); },
    share_share_card: function() { downloadShareCard(true); }
});

// Returns HTML: the text and every value placed into it are escaped.
function ReplaceStandardStrings(string) {

    string = escapeHtml(string)

    try {
        string = string.replaceAll('{track_count}', number_with_spaces(results.user.user_music.data.track_plays))
    } catch (e) {
        console.log('{track_count} replace failed')
    }

    try {
        string = string.replaceAll('{movie_count}', number_with_spaces(results.user.user_movies.data.movie_plays))
    } catch (e) {
        console.log('{movie_count} replace failed')
    }

    try {
        string = string.replaceAll('{show_count}', number_with_spaces(results.user.user_shows.data.show_plays))
    } catch (e) {
        console.log('{show_count} replace failed')
    }

    try {
        var username = results.user.name
        if(results.user.friendlyname !== "") {
            username = results.user.friendlyname
        }
        string = string.replaceAll('{user}', escapeHtml(username))
    } catch (e) {
        console.log('{user} replace failed')
    }

    try {
        string = string.replaceAll('{username}', escapeHtml(results.user.name))
    } catch (e) {
        console.log('{username} replace failed')
    }

    try {
        string = string.replaceAll('{user_id}', escapeHtml(results.user.id))
    } catch (e) {
        console.log('{user_id} replace failed')
    }

    try {
        string = string.replaceAll('{wrapperr_version}', escapeHtml(wrapperr_version))
    } catch (e) {
        console.log('{wrapperr_version} replace failed')
    }

    try {
        string = string.replaceAll('{application_name}', escapeHtml(application_name))
    } catch (e) {
        console.log('{application_name} replace failed')
    }

    try {
        const splits = results.date.split('-');
        string = string.replaceAll('{current_year}', escapeHtml(splits[0]))
    } catch (e) {
        console.log('{current_year} replace failed')
    }

    try {
        string = string.replaceAll('{current_date}', escapeHtml(results.date))
    } catch (e) {
        console.log('{current_date} replace failed')
    }

    return string
}
