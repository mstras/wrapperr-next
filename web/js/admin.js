function topFunction() {
  document.body.scrollTop = 0; // For Safari
  document.documentElement.scrollTop = 0; // For Chrome, Firefox, IE and Opera
}

// authHeaderHtml is the top of the sign-in and first-run cards: they are
// shown without the sidebar (STYLE_GUIDE.md §4.2).
function authHeaderHtml(title, note) {
    document.body.classList.add('admin-auth');
    var html = '<div class="auth-head">';
    html += '<img src="' + escapeHtml(assetUrl('logos/mark.svg')) + '" alt="" width="48" height="48">';
    html += '<h2>' + escapeHtml(title) + '</h2>';
    if(note) {
        html += '<p class="form-note">' + escapeHtml(note) + '</p>';
    }
    html += '</div>';
    return html;
}

function login_menu(basic_auth) {
    topFunction();
    var html = authHeaderHtml('Admin login', 'Sign in to manage your Wrapperr server.');
    
    html += '<form id="password_login_form" data-submit="log_in" data-basic-auth="' + (basic_auth === true) + '">'


    if(!basic_auth) {

        html += '<div class="form-group newline">';
        html += '<label for="username" title="The username chosen during first-time setup.">Username:</label>';
        html += '<input type="text" class="form-control" id="username" value="" placeholder="" minlength=4 autocomplete="on" required />';
        html += '</div>';

        html += '<div class="form-group newline">';
        html += '<label for="password" title="The password chosen during first-time setup.">Password:</label>';
        html += '<input type="password" class="form-control" id="password" value="" autocomplete="off" required />';
        html += '</div>';

    } else {

        html += '<div class="form-group newline"><span class="form-note">Your browser will ask for the admin username and password.</span></div>';

    }

    // Show the MFA code field only when the admin account has MFA enabled.
    // With HTTP Basic, the browser prompt carries the password and this
    // field the code.
    if(typeof mfa_enabled !== 'undefined' && mfa_enabled) {
        html += '<div class="form-group newline">';
        html += '<label for="mfa_code" title="The 6-digit code from your authenticator app.">MFA code:</label>';
        html += '<input type="text" class="form-control" id="mfa_code" value="" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" required />';
        html += '</div>';
    }

    html += '<div class="form-group newline">';
    html += '<div class="form-message" id="password_login_form_error"></div>';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += buttonHtml({label: "Log in", icon: "done.svg", id: "log_in_button", type: "submit"});
    html += '</div>';

    html += '</form>';
    document.getElementById("setup").innerHTML = html;
}

function log_in(basic_auth) {

    // Disable button
    document.getElementById("log_in_button").disabled = true;

    // Get variables. With HTTP Basic the browser supplies the username and
    // password after the server's challenge.
    var admin_login_form = {};
    if(!basic_auth) {
        password = document.getElementById('password').value;
        username = document.getElementById('username').value;

        admin_login_form = {"admin_password" : password, "admin_username" : username};
    }

    // Include the MFA code when the login form is showing the field.
    var mfa_field = document.getElementById('mfa_code');
    if(mfa_field) {
        admin_login_form["admin_mfa_code"] = mfa_field.value;
    }

    var admin_login_data = JSON.stringify(admin_login_form);

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {

            try {
                var result= JSON.parse(this.responseText);
            } catch(error) {
                console.log('Failed to parse API response. Response: ' + this.responseText)
                document.getElementById("log_in_button").disabled = false;
                var password_field = document.getElementById('password');
                if(password_field) { password_field.value = ''; }
                return;
            }
            
            if(result.error) {
                try {
                    showFormMessage('password_login_form_error', result.error, 'error');
                    document.getElementById("log_in_button").disabled = false;
                    document.getElementById('password').value = '';
                } catch(e) {
                    console.log("Failed to reset input fields. Error: " + e)
                }
            } else {
                // The server has set the session cookie.
                location.reload();
            }

        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "login/admin");
    xhttp.send(admin_login_data);
    return;
}

function set_password_form() {
    topFunction();
    var html = authHeaderHtml('Create admin', 'First run: choose the account that manages this server.');
    
    html += '<form id="password_form" data-submit="set_password">'

    html += '<div class="form-group newline">';
    html += '<label for="username" title="The username needed to log in as administrator and change the config-file remotely.">Set an admin username:</label>';
    html += '<input type="text" class="form-control" id="username" value="' + escapeHtml(username) + '" placeholder="" minlength=4 autocomplete="on" required />';
    html += '</div>';

    html += '<div class="form-group">';
    html += '<label for="password" title="The password needed to change the config-file remotely.">Set an admin password:</label>';
    html += '<input type="password" class="form-control" id="password" value="' + escapeHtml(password) + '" placeholder="" autocomplete="off" required />';
    html += '</div>';

    html += '<div class="form-group">';
    html += '<label for="password_2" title="The password needed to change the config-file remotely.">Repeat the password:</label>';
    html += '<input type="password" class="form-control" id="password_2" value="' + escapeHtml(password) + '" placeholder="" autocomplete="off" required />';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += '<div class="form-message" id="password_form_error"></div>';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += buttonHtml({label: "Create account", icon: "done.svg", id: "create_admin_button", type: "submit"});
    html += '</div>';

    html += '</form>';
    document.getElementById("setup").innerHTML = html;
}

function set_password() {

    // Disable button
    document.getElementById("create_admin_button").disabled = true;

    // Check password match
    if(document.getElementById('password').value != document.getElementById('password_2').value) {
        showFormMessage('password_form_error', 'The passwords must match.', 'error');
        document.getElementById('password').value = "";
        document.getElementById('password_2').value = "";
        document.getElementById('password').focus();

        document.getElementById("create_admin_button").disabled = false;
        return false;
    } else {
        password = document.getElementById('password').value;
        username = document.getElementById('username').value;
    }

    admin_create_form = {"admin_password" : password, "admin_username" : username};

    var admin_create_data = JSON.stringify(admin_create_form);

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {

            try {
                var result= JSON.parse(this.responseText);
            } catch(error) {
                console.log('Failed to parse API response. Response: ' + this.responseText)
                document.getElementById("create_admin_button").disabled = false;
                return;
            }
            
            if(result.error) {
                showFormMessage('password_form_error', result.error, 'error');
                document.getElementById("create_admin_button").disabled = false;
            } else {
                location.reload();
            }

        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "create/admin");
    xhttp.send(admin_create_data);
    return;
}

function update_password_form() {
    topFunction();
    setAdminPageTitle("Account and MFA", "The admin username, password and multi-factor authentication.");
    setActiveNav("account");

    var html = '<div class="form-group newline"><h3>Admin account</h3></div>';

    html += '<form id="update_password_form">'

    html += '<div class="form-group newline">';
    html += '<label for="username" title="The username needed to log in as administrator and change the config-file remotely.">Update admin username:</label>';
    html += '<input type="text" class="form-control" id="username" value="' + escapeHtml(username) + '" placeholder="" minlength=4 autocomplete="on" required />';
    html += '</div>';

    html += '<div class="form-group">';
    html += '<label for="password" title="The password needed to change the config-file remotely.">Update admin password:</label>';
    html += '<input type="password" class="form-control" id="password" value="" placeholder="" autocomplete="off" required />';
    html += '</div>';

    html += '<div class="form-group">';
    html += '<label for="password_2" title="The password needed to change the config-file remotely.">Repeat the password:</label>';
    html += '<input type="password" class="form-control" id="password_2" value="" placeholder="" autocomplete="off" required />';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += '<label for="password_original" title="The current login password.">Current password:</label>';
    html += '<input type="password" class="form-control" id="password_original" value="" placeholder="" autocomplete="off" required />';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += '<div class="form-message" id="password_form_error"></div>';
    html += '</div>';

    html += '<div class="form-group newline">';
    html += buttonHtml({label: "Update account", icon: "done.svg", id: "update_admin_button", action: "update_password", type: "submit"});
    html += '</div>';

    html += '</form>';

    // Multi-factor authentication (MFA) management. Independent of the password
    // form above; populated/refreshed by loadMfaSection(). Rendered as its own
    // <form> so it inherits the page's flex centering/spacing.
    html += '<div class="form-group newline">';
    html += '<hr>';
    html += '</div>';
    html += '<div class="form-group newline">';
    html += '<h3>Multi-factor authentication</h3>';
    html += '</div>';
    html += '<form id="mfa_section"><div class="form-group newline">Loading...</div></form>';

    document.getElementById("setup").innerHTML = html;

    loadMfaSection();
}

// loadMfaSection fetches the current MFA status and renders either the enable or
// disable controls into #mfa_section.
function loadMfaSection() {
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {
            var section = document.getElementById("mfa_section");
            if(!section) { return; }

            try {
                var result = JSON.parse(this.responseText);
            } catch(error) {
                section.innerHTML = 'Failed to load MFA status.';
                return;
            }

            renderMfaSection(result.mfa === true);
        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "get/admin-state");
    xhttp.send();
}

// renderMfaSection draws the MFA controls based on whether MFA is currently enabled.
function renderMfaSection(enabled) {
    var section = document.getElementById("mfa_section");
    if(!section) { return; }

    var html = '';

    if(enabled) {
        html += '<div class="form-group newline"><span class="form-note">MFA is <b>enabled</b> for the admin account.</span></div>';
        html += '<div class="form-group newline">';
        html += '<label for="mfa_disable_password">Confirm admin password to disable:</label>';
        html += '<input type="password" class="form-control" id="mfa_disable_password" value="" autocomplete="off" />';
        html += '</div>';
        html += '<div class="form-group newline"><div class="form-message" id="mfa_error"></div></div>';
        html += '<div class="form-group newline">';
        html += buttonHtml({label: "Disable MFA", icon: "trash.svg", id: "mfa_disable_button", action: "mfa_disable", type: "button"});
        html += '</div>';
    } else {
        html += '<div class="form-group newline"><span class="form-note">MFA is <b>disabled</b>. Enable it to require a one-time code from an authenticator app at admin login.</span></div>';
        html += '<div class="form-group newline"><div class="form-message" id="mfa_error"></div></div>';
        html += '<div class="form-group newline">';
        html += buttonHtml({label: "Enable MFA", icon: "done.svg", id: "mfa_enroll_button", action: "mfa_enroll", type: "button"});
        html += '</div>';
    }

    section.innerHTML = html;
}

// mfa_enroll requests a new secret + QR code and renders the activation form.
function mfa_enroll() {
    var btn = document.getElementById("mfa_enroll_button");
    if(btn) { btn.disabled = true; }

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {
            try {
                var result = JSON.parse(this.responseText);
            } catch(error) {
                showFormMessage('mfa_error', 'Failed to parse API response.', 'error');
                return;
            }

            if(result.error) {
                showFormMessage('mfa_error', result.error, 'error');
                if(btn) { btn.disabled = false; }
                return;
            }

            renderMfaActivate(result.data);
        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "mfa/enroll");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send();
}

// renderMfaActivate shows the QR code, manual secret, and the code-entry form.
function renderMfaActivate(data) {
    var section = document.getElementById("mfa_section");
    if(!section) { return; }

    var html = '';
    html += '<div class="form-group newline"><span class="form-note">Scan this QR code with your authenticator app, then enter the generated code to activate.</span></div>';
    html += '<div class="form-group newline">';
    html += '<img src="' + data.qr_code_base64 + '" alt="MFA QR code" class="mfa-qr" />';
    html += '</div>';
    html += '<div class="form-group newline"><span class="form-note">Or enter this secret manually:</span><br><code class="mfa-secret">' + escapeHtml(data.secret) + '</code></div>';
    // Keep the secret available for the activation request.
    html += '<input type="hidden" id="mfa_secret" value="' + escapeHtml(data.secret) + '" />';
    html += '<div class="form-group newline">';
    html += '<label for="mfa_activate_code">Authenticator code:</label>';
    html += '<input type="text" class="form-control" id="mfa_activate_code" value="" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" />';
    html += '</div>';
    html += '<div class="form-group newline">';
    html += '<label for="mfa_activate_password">Current admin password:</label>';
    html += '<input type="password" class="form-control" id="mfa_activate_password" value="" autocomplete="current-password" />';
    html += '</div>';
    html += '<div class="form-group newline"><div class="form-message" id="mfa_error"></div></div>';
    html += '<div class="form-group">';
    html += buttonHtml({label: "Activate", icon: "done.svg", id: "mfa_activate_button", action: "mfa_activate", type: "button"});
    html += '</div>';
    html += '<div class="form-group">';
    html += buttonHtml({label: "Cancel", icon: "close.svg", id: "mfa_cancel_button", action: "loadMfaSection", type: "button"});
    html += '</div>';

    section.innerHTML = html;
}

// mfa_activate confirms the enrollment by sending the secret, the code and the
// admin password.
function mfa_activate() {
    var btn = document.getElementById("mfa_activate_button");
    if(btn) { btn.disabled = true; }

    var form = {
        "secret" : document.getElementById('mfa_secret').value,
        "admin_mfa_code" : document.getElementById('mfa_activate_code').value,
        "admin_password" : document.getElementById('mfa_activate_password').value
    };

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {
            try {
                var result = JSON.parse(this.responseText);
            } catch(error) {
                showFormMessage('mfa_error', 'Failed to parse API response.', 'error');
                return;
            }

            if(result.error) {
                showFormMessage('mfa_error', result.error, 'error');
                if(btn) { btn.disabled = false; }
                return;
            }

            loadMfaSection();
        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "mfa/activate");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(JSON.stringify(form));
}

// mfa_disable clears MFA after confirming the admin password.
function mfa_disable() {
    var btn = document.getElementById("mfa_disable_button");
    if(btn) { btn.disabled = true; }

    var form = { "admin_password" : document.getElementById('mfa_disable_password').value };

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {
            try {
                var result = JSON.parse(this.responseText);
            } catch(error) {
                showFormMessage('mfa_error', 'Failed to parse API response.', 'error');
                return;
            }

            if(result.error) {
                showFormMessage('mfa_error', result.error, 'error');
                if(btn) { btn.disabled = false; }
                return;
            }

            loadMfaSection();
        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "mfa/disable");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(JSON.stringify(form));
}

function update_password() {

    // Disable button
    document.getElementById("update_admin_button").disabled = true;

    // Check password match
    if(document.getElementById('password').value != document.getElementById('password_2').value) {
        showFormMessage('password_form_error', 'The passwords must match.', 'error');
        document.getElementById('password').value = "";
        document.getElementById('password_2').value = "";
        document.getElementById('password').focus();

        document.getElementById("update_admin_button").disabled = false;
        return false;
    } else {
        password = document.getElementById('password').value;
        password_original = document.getElementById('password_original').value;
        username = document.getElementById('username').value;
    }

    admin_create_form = {"admin_password" : password, "admin_password_original" : password_original, "admin_username" : username};

    var admin_create_data = JSON.stringify(admin_create_form);

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4) {

            try {
                var result= JSON.parse(this.responseText);
            } catch(error) {
                showFormMessage('password_form_error', 'Failed to parse API response.', 'error');
                console.log('Failed to parse API response. Response: ' + this.responseText)
                document.getElementById("update_admin_button").disabled = false;
                return;
            }
            
            if(result.error) {
                showFormMessage('password_form_error', result.error, 'error');
                document.getElementById("update_admin_button").disabled = false;
            } else {
                // Changing the account ends every admin session, this one
                // included.
                end_session("admin", function() { location.reload(); });
            }

        }
    };
    xhttp.withCredentials = true;
    xhttp.open("post", api_url + "update/admin");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(admin_create_data);
    return;
}

// The overview page (STYLE_GUIDE.md §4.2): setup checklist, status tiles and
// a card per admin page. #account opens the account form instead.
function loadAdminPage() {
    if(window.location.hash === '#account') {
        update_password_form();
        return;
    }

    topFunction();
    setAdminPageTitle("Overview", "Status of your Wrapperr server at a glance.");
    setActiveNav("overview");

    var tautulliReady = !(tautulli[0].tautulli_ip === '' || tautulli[0].tautulli_apikey === '' || tautulli[0].tautulli_length === '' || tautulli[0].tautulli_port == 0 || tautulli[0].tautulli_length == 0);
    var settingsReady = timezone !== '';
    var periodReady = !(wrapped_start === '' || wrapped_end === '');
    var ready = tautulliReady && settingsReady && periodReady;

    var html = '<div class="dash">';

    // Greeting
    html += '<section class="card dash-hero">';
        html += '<div>';
            html += '<p class="dash-kicker">' + (ready ? '<span class="pill pill-ok">Ready</span>' : '<span class="pill pill-bad">Setup needed</span>') + '</p>';
            html += '<h2 class="dash-title">Welcome back' + (username ? ', ' + escapeHtml(username) : '') + '</h2>';
            html += '<p class="dash-sub">' + escapeHtml(periodText()) + '</p>';
        html += '</div>';
        html += '<div class="dash-actions">';
            html += '<a class="btn" href="' + escapeHtml((root || '') + '/') + '" target="_blank" rel="noopener"><img src="' + escapeHtml(assetUrl('external-link.svg')) + '" class="btn_logo" alt=""><span class="btn-label">Open wrapped page</span></a>';
            html += buttonHtml({label: "Cache now", icon: "download.svg", action: "CachingPageRedirect", className: "btn-secondary", disabled: !ready, type: "button"});
        html += '</div>';
    html += '</section>';

    // Checklist while something is missing
    if(!ready) {
        html += '<section class="card">';
        html += '<h3 class="card-title">Finish setting up</h3>';
        html += '<ol class="checklist">';
        html += checklistItem(tautulliReady, "Connect Tautulli", "IP or domain, port and API key.", "TautulliPageRedirect");
        html += checklistItem(settingsReady, "Choose a timezone", "Used to split the history into days.", "SettingsPageRedirect");
        html += checklistItem(periodReady, "Set the wrapped period", "The days the wrapped page covers.", "SettingsPageRedirect");
        html += '</ol>';
        html += '</section>';
    }

    // Status tiles
    var servers = tautulli.map(function(server) { return '<span class="tautulli-server-badge">' + escapeHtml(server.tautulli_name || 'Tautulli') + '</span>'; }).join(' ');
    html += '<div class="stat-grid">';
    html += statTile("Wrapped period", escapeHtml(periodShort()), wrapped_dynamic ? 'Rolling' : 'Fixed dates');
    html += statTile("Tautulli", escapeHtml(String(tautulli.length)) + ' server' + (tautulli.length === 1 ? '' : 's'), servers);
    html += statTile("Sign-in", plex_auth ? 'Plex Auth' : 'Username search', plex_auth ? 'Users sign in with Plex' : 'Anyone can search by name');
    html += statTile("Caching", onOff(use_cache), use_cache ? 'History is kept between visits' : 'Every visit asks Tautulli');
    html += statTile("Share links", onOff(create_share_links), 'Valid for 7 days');
    html += statTile("Posters", onOff(enable_posters), enable_posters ? 'Kept for ' + escapeHtml(poster_cache_max_age_days) + ' days' : 'Illustrations only');
    html += statTile("Timezone", escapeHtml(timezone || '—'), '');
    html += statTile("Log file", onOff(use_logs), '');
    html += '</div>';

    // Pages
    html += '<h3 class="section-title">Manage</h3>';
    html += '<div class="tile-grid">';
    html += pageTile("set_tautulli_settings", "TautulliPageRedirect", "config.svg", "Tautulli", "Servers, API keys, libraries and connection tests.", !tautulliReady, false);
    html += pageTile("set_wrapperr_settings", "SettingsPageRedirect", "config.svg", "Settings", "Wrapped period, timezone, sign-in mode and server options.", !settingsReady || !periodReady, false);
    html += pageTile("set_wrapperr_customization", "CustomizationPageRedirect", "tweak.svg", "Customization", "Which cards show up and every sentence on them.", false, false);
    html += pageTile("caching_menu", "CachingPageRedirect", "download.svg", "Caching", "Download the wrapped period from Tautulli ahead of time.", false, !ready);
    html += pageTile("log_menu", "LogsPageRedirect", "document.svg", "Log", "Recent events from the Wrapperr log file.", false, !use_logs);
    html += pageTile("users_menu", "UsersPageRedirect", "users.svg", "Users", "Who has unwrapped, ignore users, view their wrapped page.", false, false);
    html += '</div>';

    html += '</div>';

    document.getElementById("setup").innerHTML = html;
}

function onOff(value) {
    return value ? '<span class="pill pill-ok">On</span>' : '<span class="pill pill-muted">Off</span>';
}

function statTile(label, value, note) {
    return '<div class="stat-tile"><p class="stat-label">' + escapeHtml(label) + '</p><p class="stat-value">' + value + '</p>' +
        (note ? '<p class="stat-note">' + note + '</p>' : '') + '</div>';
}

function pageTile(id, action, icon, title, description, needsSetup, disabled) {
    return '<button type="button" class="page-tile' + (needsSetup ? ' btn-needs-setup' : '') + '" id="' + id + '" data-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="page-tile-icon"><img src="' + escapeHtml(assetUrl(icon)) + '" alt=""></span>' +
        '<span class="page-tile-text"><span class="page-tile-title">' + escapeHtml(title) + (needsSetup ? ' <span class="pill pill-bad">Needs setup</span>' : '') + '</span>' +
        '<span class="page-tile-desc">' + escapeHtml(description) + '</span></span></button>';
}

function checklistItem(done, title, description, action) {
    return '<li class="checklist-item' + (done ? ' is-done' : '') + '">' +
        '<span class="checklist-mark" aria-hidden="true"></span>' +
        '<span class="checklist-text"><b>' + escapeHtml(title) + '</b><span>' + escapeHtml(description) + '</span></span>' +
        (done ? '<span class="pill pill-ok">Done</span>' : buttonHtml({label: "Open", icon: "config.svg", action: action, className: "btn-compact", type: "button"})) +
        '</li>';
}

function formatAdminDate(date) {
    try {
        return date.toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
    } catch (e) {
        return String(date);
    }
}

function periodShort() {
    if(wrapped_dynamic) {
        return 'Last ' + wrapped_dynamic_days + ' days';
    }
    if(!(wrapped_start instanceof Date) || !(wrapped_end instanceof Date)) {
        return '—';
    }
    return formatAdminDate(wrapped_start) + ' – ' + formatAdminDate(wrapped_end);
}

function periodText() {
    return 'Wrapped period: ' + periodShort() + '.';
}

window.addEventListener('hashchange', function() {
    if(!document.body.classList.contains('admin-auth')) {
        loadAdminPage();
    }
});

registerActions({
    log_in: function(form) { log_in(form.getAttribute("data-basic-auth") === "true"); },
    set_password: function() { set_password(); },
    update_password: function() { update_password(); },
    update_password_form: function() { update_password_form(); },
    loadMfaSection: function() { loadMfaSection(); },
    mfa_activate: function() { mfa_activate(); },
    mfa_disable: function() { mfa_disable(); },
    mfa_enroll: function() { mfa_enroll(); }
});
