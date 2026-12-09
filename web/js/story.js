// Story player for the wrapped page (STYLE_GUIDE.md §5.16, §8).
//
// get_stats.js builds the cards; startStory() plays them one at a time with
// progress bars, like a Wrapped deck:
//   - tap the right of a card (or →, or swipe left) for the next one,
//     the left of a card (or ←, or swipe right) for the previous one;
//   - press and hold, or Space, to pause; cards also move on by themselves;
//   - "See it all" shows every card in a grid; picking one opens it again.
// With prefers-reduced-motion the deck starts paused and numbers don't count.
// The share card (a 1080×1920 PNG of the summary) is drawn here too.

var story = null;

function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function startStory(root) {
    if (!root) { return; }

    var slides = Array.prototype.slice.call(root.querySelectorAll(".slide"));
    var progress = root.querySelector(".story-progress");
    progress.innerHTML = slides.map(function() { return "<span class='story-seg'><i></i></span>"; }).join("");

    story = {
        root: root,
        card: root.querySelector(".story-card"),
        slides: slides,
        segments: Array.prototype.slice.call(progress.querySelectorAll(".story-seg i")),
        index: -1,
        elapsed: 0,
        last: 0,
        paused: prefersReducedMotion(),
        held: false,
        raf: 0
    };

    slides.forEach(function(slide, i) {
        slide.setAttribute("data-index", i);
        slide.setAttribute("aria-hidden", "true");
    });

    bindStoryEvents(root);
    updatePauseButton();
    goToSlide(0);
    story.card.focus({preventScroll: true});
    story.raf = requestAnimationFrame(storyTick);

    // The share button only shows where the browser can share files.
    try {
        if (navigator.canShare && navigator.canShare({files: [new File([new Blob()], "x.png", {type: "image/png"})]})) {
            var shareButton = document.getElementById("share_card_share");
            if (shareButton) { shareButton.hidden = false; }
        }
    } catch (e) { /* no file sharing */ }
}

function storyDuration(slide) {
    return parseInt(slide.getAttribute("data-duration") || "7000", 10);
}

function goToSlide(index) {
    if (!story) { return; }
    index = Math.max(0, Math.min(story.slides.length - 1, index));
    var previous = story.slides[story.index];
    var next = story.slides[index];

    if (previous && previous !== next) {
        previous.classList.remove("is-active");
        previous.setAttribute("aria-hidden", "true");
        setInert(previous, true);
    }

    story.index = index;
    story.elapsed = 0;
    next.classList.add("is-active");
    next.removeAttribute("aria-hidden");
    setInert(next, false);
    next.scrollTop = 0;

    // Colour the area around the card like the card (§2.3).
    var palette = (next.className.match(/palette-([a-z]+)/) || [])[1];
    var accent = (next.className.match(/accent-([a-z]+)/) || [])[1];
    story.root.setAttribute("data-palette", palette || "night");
    story.root.setAttribute("data-glow", accent || palette || "night");

    story.segments.forEach(function(segment, i) {
        segment.style.transform = "scaleX(" + (i < index ? 1 : 0) + ")";
    });

    runCountUps(next);

    var status = document.getElementById("story_status");
    if (status) {
        status.textContent = pageText("wrapperr_story_slide_of").replace("{current}", index + 1).replace("{total}", story.slides.length);
    }
}

// inert keeps the buttons of hidden cards out of the tab order.
function setInert(slide, inert) {
    if (story && story.root.getAttribute("data-mode") === "grid") {
        inert = false;
    }
    if (inert) {
        slide.setAttribute("inert", "");
    } else {
        slide.removeAttribute("inert");
    }
}

function nextSlide() {
    if (!story) { return; }
    if (story.index < story.slides.length - 1) {
        goToSlide(story.index + 1);
    } else {
        // Last card: fill its bar and stop.
        story.elapsed = storyDuration(story.slides[story.index]);
        setPaused(true);
    }
}

function previousSlide() {
    if (!story) { return; }
    if (story.elapsed > 1500 || story.index === 0) {
        goToSlide(story.index);
    } else {
        goToSlide(story.index - 1);
    }
}

function storyTick(now) {
    if (!story) { return; }
    var delta = story.last ? Math.min(100, now - story.last) : 0;
    story.last = now;

    var running = !story.paused && !story.held && !document.hidden && story.root.getAttribute("data-mode") === "story";
    if (running) {
        story.elapsed += delta;
    }

    var slide = story.slides[story.index];
    var duration = storyDuration(slide);
    var segment = story.segments[story.index];
    if (segment) {
        segment.style.transform = "scaleX(" + Math.min(1, story.elapsed / duration) + ")";
    }

    if (running && story.elapsed >= duration) {
        nextSlide();
    }

    story.raf = requestAnimationFrame(storyTick);
}

function setPaused(paused) {
    if (!story) { return; }
    story.paused = paused;
    updatePauseButton();
}

function updatePauseButton() {
    var button = story.root.querySelector("[data-story='pause']");
    if (!button) { return; }
    var label = pageText(story.paused ? "wrapperr_story_play" : "wrapperr_story_pause");
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    button.innerHTML = storyIcon(story.paused ? "play" : "pause");
    story.root.classList.toggle("is-paused", story.paused);
}

function setStoryMode(mode, index) {
    if (!story) { return; }
    story.root.setAttribute("data-mode", mode);
    document.body.classList.toggle("story-grid", mode === "grid");
    story.slides.forEach(function(slide, i) {
        setInert(slide, mode === "story" && i !== story.index);
        if (mode === "grid") {
            slide.removeAttribute("aria-hidden");
            runCountUps(slide, true);
        } else if (i !== story.index) {
            slide.setAttribute("aria-hidden", "true");
        }
    });
    if (mode === "story") {
        goToSlide(typeof index === "number" ? index : story.index);
        story.card.focus({preventScroll: true});
    }
    window.scrollTo(0, 0);
}

function isInteractive(target) {
    return !!target.closest("button, a, input, select, textarea, label, .share-link, .toplist-expanded, [data-action]");
}

function bindStoryEvents(root) {
    var card = root.querySelector(".story-card");
    var slidesBox = root.querySelector(".story-slides");
    var pointer = null;
    var holdTimer = 0;

    root.addEventListener("click", function(event) {
        var control = event.target.closest("[data-story]");
        if (control) {
            event.preventDefault();
            switch (control.getAttribute("data-story")) {
                case "next": nextSlide(); break;
                case "prev": previousSlide(); break;
                case "pause": setPaused(!story.paused); break;
                case "grid": setStoryMode("grid"); break;
                case "story": setStoryMode("story"); break;
                case "replay": setPaused(prefersReducedMotion()); goToSlide(0); break;
                case "close": window.location.href = window.location.href.split("?")[0]; break;
            }
            return;
        }

        // Grid: picking a card opens it in the story.
        if (root.getAttribute("data-mode") === "grid") {
            var picked = event.target.closest(".slide");
            if (picked && !isInteractive(event.target)) {
                setStoryMode("story", parseInt(picked.getAttribute("data-index"), 10));
            }
        }
    });

    // Tap zones, hold to pause and swipes, on the cards only.
    slidesBox.addEventListener("pointerdown", function(event) {
        if (root.getAttribute("data-mode") !== "story" || isInteractive(event.target) || event.button > 0) {
            return;
        }
        pointer = {x: event.clientX, y: event.clientY, time: Date.now(), held: false};
        clearTimeout(holdTimer);
        holdTimer = setTimeout(function() {
            if (pointer) {
                pointer.held = true;
                story.held = true;
                root.classList.add("is-held");
            }
        }, 220);
    });

    var endPointer = function(event, cancelled) {
        clearTimeout(holdTimer);
        if (!pointer) { return; }
        var start = pointer;
        pointer = null;
        story.held = false;
        root.classList.remove("is-held");
        if (cancelled || start.held) { return; }

        var dx = event.clientX - start.x;
        var dy = event.clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0) { nextSlide(); } else { previousSlide(); }
            return;
        }
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
            var rect = slidesBox.getBoundingClientRect();
            if (event.clientX - rect.left < rect.width * 0.3) {
                previousSlide();
            } else {
                nextSlide();
            }
        }
    };

    slidesBox.addEventListener("pointerup", function(event) { endPointer(event, false); });
    slidesBox.addEventListener("pointercancel", function(event) { endPointer(event, true); });
    slidesBox.addEventListener("pointerleave", function(event) { if (pointer && pointer.held) { endPointer(event, true); } });
    slidesBox.addEventListener("contextmenu", function(event) {
        if (root.getAttribute("data-mode") === "story" && !isInteractive(event.target)) {
            event.preventDefault();
        }
    });

    document.addEventListener("keydown", function(event) {
        if (!story || root.getAttribute("data-mode") !== "story" || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        var typing = event.target.closest && event.target.closest("input, textarea, select");
        if (typing) { return; }
        if (event.key === "ArrowRight") {
            event.preventDefault();
            nextSlide();
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            previousSlide();
        } else if (event.key === " " && !event.target.closest("button, a")) {
            event.preventDefault();
            setPaused(!story.paused);
        }
    });

    card.addEventListener("focusin", function(event) {
        // Keyboard focus on a control pauses, so a card doesn't move away
        // while someone is using it.
        if (event.target !== card && root.getAttribute("data-mode") === "story" && event.target.matches(":focus-visible")) {
            setPaused(true);
        }
    });
}

// --- Count-up (§8) --------------------------------------------------------------

function runCountUps(slide, instant) {
    var numbers = slide.querySelectorAll("[data-count-to]");
    var reduce = instant || prefersReducedMotion();
    numbers.forEach(function(element) {
        var target = parseInt(element.getAttribute("data-count-to"), 10) || 0;
        if (reduce || target < 10) {
            element.textContent = number_with_spaces(target);
            return;
        }
        var start = performance.now();
        var duration = Math.min(2800, 1300 + target / 40);
        var token = String(start);
        element.setAttribute("data-count-run", token);
        var step = function(now) {
            if (element.getAttribute("data-count-run") !== token) { return; }
            var t = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            element.textContent = number_with_spaces(Math.round(target * eased));
            if (t < 1) { requestAnimationFrame(step); }
        };
        element.textContent = "0";
        requestAnimationFrame(step);
    });
}

// --- Share card (1080×1920 PNG) ---------------------------------------------------

var SHARE_COLORS = {
    bg: "#121318", ink: "#FFFFFF", muted: "rgba(255,255,255,0.62)",
    violet: "#5B2BE0", tomato: "#FF4632", sun: "#FFC72C", lime: "#C6F432", pink: "#FF5FA2", accent: "#F9C74F"
};

function loadImage(url, timeout) {
    return new Promise(function(resolve) {
        var img = new Image();
        var done = false;
        var finish = function(value) { if (!done) { done = true; resolve(value); } };
        img.onload = function() { finish(img); };
        img.onerror = function() { finish(null); };
        setTimeout(function() { finish(null); }, timeout || 2500);
        img.src = url;
    });
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// fitText shortens text with an ellipsis so it fits in width.
function fitText(ctx, text, width) {
    text = String(text || "");
    if (ctx.measureText(text).width <= width) { return text; }
    var chars = Array.from(text);
    while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > width) {
        chars.pop();
    }
    return chars.join("").trim() + "…";
}

function drawShareCard() {
    var W = 1080, H = 1920;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    var display = "'Bricolage Grotesque', 'Inter', sans-serif";
    var ui = "'Inter', sans-serif";

    var lists = summaryLists();
    var totals = userTotals();
    var hero = null;
    lists.forEach(function(list) {
        if (!hero && list.items.length && list.items[0].poster && functions.enable_posters && hasPoster(list.items[0].poster)) {
            hero = list.items[0].poster;
        }
    });

    var fontsReady = document.fonts && document.fonts.load ?
        Promise.all([document.fonts.load("800 100px 'Bricolage Grotesque'"), document.fonts.load("600 40px 'Inter'")]).catch(function() {}) :
        Promise.resolve();

    return fontsReady.then(function() {
        return hero ? loadImage(posterUrl(hero), 3000) : null;
    }).then(function(poster) {
        // Background and shapes
        ctx.fillStyle = SHARE_COLORS.bg;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = SHARE_COLORS.violet;
        ctx.beginPath(); ctx.arc(960, 220, 360, 0, Math.PI * 2); ctx.fill();
        // Shapes stay in the corners, clear of the text.
        ctx.fillStyle = SHARE_COLORS.tomato;
        ctx.save(); ctx.translate(1000, 1900); ctx.rotate(-0.35); roundRect(ctx, -230, -150, 460, 300, 80); ctx.fill(); ctx.restore();
        ctx.fillStyle = SHARE_COLORS.lime;
        ctx.beginPath(); ctx.arc(1090, 1180, 80, 0, Math.PI * 2); ctx.fill();

        // Head
        ctx.fillStyle = SHARE_COLORS.ink;
        ctx.textBaseline = "alphabetic";
        ctx.font = "600 38px " + ui;
        ctx.fillText(fitText(ctx, application_name, 700), 80, 140);
        ctx.font = "800 190px " + display;
        ctx.fillText(yearOf(results), 72, 330);
        ctx.font = "700 58px " + display;
        ctx.fillText(fitText(ctx, pageText("wrapperr_share_card_title"), 920), 80, 420);
        ctx.font = "500 40px " + ui;
        ctx.fillStyle = SHARE_COLORS.muted;
        ctx.fillText(fitText(ctx, displayName(), 920), 80, 480);

        // Hero: poster + numbers
        var top = 560;
        var statsX = 80;
        if (poster) {
            ctx.save();
            roundRect(ctx, 80, top, 400, 600, 28);
            ctx.clip();
            var scale = Math.max(400 / poster.width, 600 / poster.height);
            var pw = poster.width * scale, ph = poster.height * scale;
            ctx.drawImage(poster, 80 + (400 - pw) / 2, top + (600 - ph) / 2, pw, ph);
            ctx.restore();
            statsX = 540;
        }
        var stat = function(label, value, y) {
            ctx.fillStyle = SHARE_COLORS.muted;
            ctx.font = "600 36px " + ui;
            ctx.fillText(fitText(ctx, label, W - statsX - 80), statsX, y);
            ctx.fillStyle = SHARE_COLORS.accent;
            ctx.font = "800 " + (poster ? 112 : 150) + "px " + display;
            ctx.fillText(fitText(ctx, number_with_spaces(value), W - statsX - 80), statsX, y + (poster ? 112 : 150));
        };
        stat(pageText("wrapperr_share_card_minutes"), Math.floor(totals.all / 60), top + 60);
        stat(pageText("wrapperr_share_card_plays"), totals.plays, top + (poster ? 330 : 330));

        // Lists
        var listTop = poster ? top + 700 : top + 560;
        var colW = lists.length > 1 ? 440 : 920;
        lists.forEach(function(list, column) {
            var x = 80 + column * 480;
            ctx.fillStyle = SHARE_COLORS.muted;
            ctx.font = "600 36px " + ui;
            ctx.fillText(fitText(ctx, list.title, colW), x, listTop);
            list.items.forEach(function(item, i) {
                var y = listTop + 78 + i * 74;
                ctx.fillStyle = SHARE_COLORS.accent;
                ctx.font = "800 46px " + display;
                ctx.fillText(String(i + 1), x, y);
                ctx.fillStyle = SHARE_COLORS.ink;
                ctx.font = "650 40px " + ui;
                ctx.fillText(fitText(ctx, item.name, colW - 60), x + 56, y);
            });
        });

        // Foot
        ctx.fillStyle = SHARE_COLORS.ink;
        ctx.font = "700 40px " + display;
        ctx.fillText(fitText(ctx, application_name + " · " + yearOf(results), 700), 80, H - 90);

        return new Promise(function(resolve, reject) {
            canvas.toBlob(function(blob) { if (blob) { resolve(blob); } else { reject(new Error("toBlob failed")); } }, "image/png");
        });
    });
}

function shareCardFileName() {
    var name = (application_name + "-" + yearOf(results) + "-" + displayName()).toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return (name || "wrapped") + ".png";
}

function downloadShareCard(share) {
    var buttons = ["share_card_download", "share_card_share"];
    buttons.forEach(function(id) { setButtonEnabled(id, false); });
    if (story) { setPaused(true); }

    drawShareCard().then(function(blob) {
        var fileName = shareCardFileName();
        if (share && navigator.share) {
            var file = new File([blob], fileName, {type: "image/png"});
            return navigator.share({files: [file], title: application_name}).catch(function(error) {
                if (error && error.name === "AbortError") { return; }
                throw error;
            });
        }
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
        showToast(pageText("wrapperr_share_card_saved"));
    }).catch(function(error) {
        console.log("Share card failed: " + error);
        showToast(pageText("wrapperr_share_card_failed"));
    }).then(function() {
        buttons.forEach(function(id) { setButtonEnabled(id, true); });
    });
}
