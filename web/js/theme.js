// Light / dark / system theme (STYLE_GUIDE.md §2.1, §5.15).
//
// Loaded in <head> before the stylesheets apply, so the chosen theme is set
// before the first paint. The choice is kept per browser in localStorage;
// "system" (the default) removes data-theme so prefers-color-scheme decides.
(function() {
    var KEY = "wrapperr-theme";

    function readChoice() {
        try {
            var value = window.localStorage.getItem(KEY);
            return (value === "light" || value === "dark") ? value : "system";
        } catch (e) {
            return "system";
        }
    }

    function apply(choice) {
        var root = document.documentElement;
        if (choice === "light" || choice === "dark") {
            root.setAttribute("data-theme", choice);
        } else {
            root.removeAttribute("data-theme");
        }
        document.querySelectorAll("[data-theme-choice]").forEach(function(button) {
            button.setAttribute("aria-pressed", button.getAttribute("data-theme-choice") === choice ? "true" : "false");
        });
    }

    function save(choice) {
        try {
            if (choice === "system") {
                window.localStorage.removeItem(KEY);
            } else {
                window.localStorage.setItem(KEY, choice);
            }
        } catch (e) { /* storage blocked: the choice lasts for this page only */ }
    }

    var ICONS = {
        light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        system: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
        dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
    };
    var LABELS = { light: "Light theme", system: "System theme", dark: "Dark theme" };

    // Fills every [data-theme-toggle] element with the three-way toggle.
    function mountToggles() {
        document.querySelectorAll("[data-theme-toggle]").forEach(function(holder) {
            if (holder.getAttribute("data-mounted")) {
                return;
            }
            holder.setAttribute("data-mounted", "true");
            holder.classList.add("theme-toggle");
            holder.setAttribute("role", "group");
            holder.setAttribute("aria-label", "Theme");
            ["light", "system", "dark"].forEach(function(choice) {
                var button = document.createElement("button");
                button.type = "button";
                button.setAttribute("data-theme-choice", choice);
                button.setAttribute("title", LABELS[choice]);
                button.setAttribute("aria-label", LABELS[choice]);
                button.innerHTML = ICONS[choice];
                button.addEventListener("click", function() {
                    save(choice);
                    apply(choice);
                });
                holder.appendChild(button);
            });
        });
        apply(readChoice());
    }

    apply(readChoice());

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountToggles);
    } else {
        mountToggles();
    }

    window.wrapperrTheme = { mount: mountToggles, current: readChoice };
})();

// showToast shows a short note at the bottom of the screen (§7). Used for
// results that have no form next to them, like "Image saved".
function showToast(text) {
    var toast = document.getElementById("wrapperr_toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "wrapperr_toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add("toast-shown");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function() { toast.classList.remove("toast-shown"); }, 2600);
}
