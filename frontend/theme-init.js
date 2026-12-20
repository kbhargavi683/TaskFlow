// ======================================
// TASKFLOW GLOBAL THEME ENGINE (v11)
// Applies saved theme across ALL pages
// ======================================
(function () {
    const THEME_KEY = "taskflow_theme";

    const PRESETS = {
        "lavender-mist": {
            name: "Lavender Mist",
            naturalMode: "light",
            accent: "#6c5cc7",
            light: {
                bgBody: "#d8d0ff",
                bgSurface: "#f7f6ff",
                bgCard: "#ffffff",
                bgInput: "#fcfbff",
                textMain: "#29283a",
                textMuted: "#777486",
                border: "#eeedf3",
                accentSoft: "#f0edff",
                accentHover: "#5544b2"
            },
            dark: {
                bgBody: "#0e0c1a",
                bgSurface: "#161328",
                bgCard: "#211d38",
                bgInput: "#2a2547",
                textMain: "#f3f1ff",
                textMuted: "#b3aed4",
                border: "#332d54",
                accentSoft: "#2e2752",
                accentHover: "#7c6be0"
            }
        },
        "midnight-violet": {
            name: "Midnight Violet",
            naturalMode: "dark",
            accent: "#8c7ae6",
            light: {
                bgBody: "#e4def7",
                bgSurface: "#f6f4fc",
                bgCard: "#ffffff",
                bgInput: "#faf8ff",
                textMain: "#1f1b33",
                textMuted: "#6e6888",
                border: "#e5dff5",
                accentSoft: "#f0edff",
                accentHover: "#6c5cc7"
            },
            dark: {
                bgBody: "#0b0914",
                bgSurface: "#131022",
                bgCard: "#1c1832",
                bgInput: "#252042",
                textMain: "#f1eeff",
                textMuted: "#b0aacf",
                border: "#2e2850",
                accentSoft: "#2a2350",
                accentHover: "#a08eff"
            }
        },
        "ocean-breeze": {
            name: "Ocean Breeze",
            naturalMode: "light",
            accent: "#398acb",
            light: {
                bgBody: "#cfe6fa",
                bgSurface: "#f2f8ff",
                bgCard: "#ffffff",
                bgInput: "#f8fbff",
                textMain: "#16293b",
                textMuted: "#5c748b",
                border: "#e1eef9",
                accentSoft: "#e6f3ff",
                accentHover: "#2a72ad"
            },
            dark: {
                bgBody: "#08131c",
                bgSurface: "#0f1f2d",
                bgCard: "#162b3d",
                bgInput: "#1e374d",
                textMain: "#eaf6ff",
                textMuted: "#a0bfd6",
                border: "#244056",
                accentSoft: "#1b3b54",
                accentHover: "#55a8e8"
            }
        },
        "rose-quartz": {
            name: "Rose Quartz",
            naturalMode: "light",
            accent: "#e04d5c",
            light: {
                bgBody: "#f7d6df",
                bgSurface: "#fff5f8",
                bgCard: "#ffffff",
                bgInput: "#fff9fb",
                textMain: "#3d1f2a",
                textMuted: "#8f6977",
                border: "#f3e2e8",
                accentSoft: "#ffe8ec",
                accentHover: "#c43b49"
            },
            dark: {
                bgBody: "#190b10",
                bgSurface: "#25121a",
                bgCard: "#321a24",
                bgInput: "#3f222e",
                textMain: "#ffeff4",
                textMuted: "#d4aab8",
                border: "#4a2936",
                accentSoft: "#4a2330",
                accentHover: "#f26b79"
            }
        },
        "emerald-night": {
            name: "Emerald Night",
            naturalMode: "dark",
            accent: "#24a77c",
            light: {
                bgBody: "#d4efe5",
                bgSurface: "#f2fbf7",
                bgCard: "#ffffff",
                bgInput: "#f7fdfa",
                textMain: "#143328",
                textMuted: "#5a7d70",
                border: "#dff0e8",
                accentSoft: "#e4f8ef",
                accentHover: "#1c8864"
            },
            dark: {
                bgBody: "#071611",
                bgSurface: "#0e241d",
                bgCard: "#163329",
                bgInput: "#1f4437",
                textMain: "#eafff6",
                textMuted: "#a0c9ba",
                border: "#264f41",
                accentSoft: "#1c4034",
                accentHover: "#34c494"
            }
        },
        "warm-sunset": {
            name: "Warm Sunset",
            naturalMode: "light",
            accent: "#e6951a",
            light: {
                bgBody: "#f5e2c8",
                bgSurface: "#fff9f0",
                bgCard: "#ffffff",
                bgInput: "#fffcf7",
                textMain: "#3d2811",
                textMuted: "#8f7252",
                border: "#f0e1cc",
                accentSoft: "#fff2dc",
                accentHover: "#c47a0e"
            },
            dark: {
                bgBody: "#191107",
                bgSurface: "#261b0e",
                bgCard: "#332515",
                bgInput: "#42311d",
                textMain: "#fff6e8",
                textMuted: "#d4b796",
                border: "#4d3a22",
                accentSoft: "#4a3519",
                accentHover: "#f5a838"
            }
        }
    };

    function getDefaultTheme() {
        return {
            preset: "lavender-mist",
            mode: "light",
            accent: "#6c5cc7",
            radius: "soft",
            compact: false
        };
    }

    function loadTheme() {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            if (!saved) return getDefaultTheme();
            const parsed = JSON.parse(saved);
            const merged = Object.assign({}, getDefaultTheme(), parsed);
            // Migrate old "system" mode to preset's naturalMode
            if (merged.mode === "system" || (merged.mode !== "light" && merged.mode !== "dark")) {
                const preset = PRESETS[merged.preset] || PRESETS["lavender-mist"];
                merged.mode = preset.naturalMode || "light";
            }
            return merged;
        } catch (e) {
            return getDefaultTheme();
        }
    }

    function hexToSoftBg(hex, mode) {
        const h = (hex || "#6c5cc7").replace("#", "");
        const full = h.length === 3 ? h.split("").map(x => x + x).join("") : h;
        const r = parseInt(full.substring(0, 2), 16) || 108;
        const g = parseInt(full.substring(2, 4), 16) || 92;
        const b = parseInt(full.substring(4, 6), 16) || 199;
        return mode === "dark" ? `rgba(${r},${g},${b},0.22)` : `rgba(${r},${g},${b},0.12)`;
    }

    function resolveTheme(cfg) {
        const preset = PRESETS[cfg.preset] || PRESETS["lavender-mist"];
        const effectiveMode = cfg.mode === "dark" ? "dark" : "light";
        const palette = effectiveMode === "dark" ? preset.dark : preset.light;
        const accent = cfg.accent || preset.accent;
        const radiusMap = { sharp: "6px", soft: "12px", rounded: "18px" };
        const radiusVal = radiusMap[cfg.radius || "soft"] || "12px";
        return {
            mode: effectiveMode,
            presetId: cfg.preset,
            preset: preset,
            accent: accent,
            accentSoft: hexToSoftBg(accent, effectiveMode),
            accentHover: palette.accentHover,
            radius: cfg.radius || "soft",
            radiusVal: radiusVal,
            compact: !!cfg.compact,
            colors: palette
        };
    }

    function injectOverrideCSS() {
        let style = document.getElementById("tf-theme-overrides");
        if (!style) {
            style = document.createElement("style");
            style.id = "tf-theme-overrides";
            document.head.appendChild(style);
        }
        const isDark = document.documentElement.getAttribute("data-theme-mode") === "dark";
        const dangerHeading = isDark ? "#ff8a94" : "#e04d5c";
        const dangerBorder = isDark ? "rgba(224,77,92,0.45)" : "#ffcccc";
        const dangerBg = isDark ? "rgba(224,77,92,0.10)" : "#fffcfc";

        style.textContent = `
            html body {
                background-color: var(--bg-body) !important;
                color: var(--text-main) !important;
            }
            .dashboard-wrapper { background-color: transparent !important; }
            .dashboard {
                background-color: var(--bg-surface) !important;
                border-radius: var(--radius-lg) !important;
            }
            .sidebar {
                background-color: var(--bg-card) !important;
                border-right-color: var(--border-color) !important;
                border-radius: var(--radius-lg) 0 0 var(--radius-lg) !important;
            }
            .logo, .logo i { color: var(--accent) !important; }
            .menu-item { color: var(--text-muted) !important; }
            .menu-item:hover, .menu-item.active {
                color: var(--accent) !important;
                background-color: var(--accent-soft) !important;
            }
            .sidebar hr, .sidebar-menu hr { border-color: var(--border-color) !important; }
            .sidebar-promo {
                background: var(--bg-surface) !important;
                border-color: var(--border-color) !important;
            }
            .sidebar-promo .promo-icon { background: var(--accent) !important; }
            .sidebar-promo .promo-text { color: var(--text-main) !important; }
            .sidebar-promo::after { background: ${isDark ? "rgba(255,255,255,0.06)" : "#d8ccff"} !important; }

            .main-content { background-color: transparent !important; }
            .search-container, .top-search {
                background-color: var(--bg-card) !important;
                border-color: var(--border-color) !important;
            }
            .search-container input, .top-search input {
                color: var(--text-main) !important;
                background: transparent !important;
            }
            .search-container input::placeholder, .top-search input::placeholder,
            input::placeholder, textarea::placeholder {
                color: var(--text-muted) !important;
            }
            .top-icons { color: var(--text-muted) !important; }

            .welcome-text { color: var(--accent) !important; }
            h1, h2, h3, h4, h5, h6 { color: var(--text-main) !important; }
            p, label, .stat-label, .sd-sub, .sd-label, .welcome-description,
            .text-muted, .brand-col p, .footer-quote, .control-hint {
                color: var(--text-muted) !important;
            }
            .today-date {
                background-color: var(--bg-card) !important;
                border: 1px solid var(--border-color) !important;
                color: var(--text-muted) !important;
            }

            .summary-card, .create-task-section, .task-column, .task-card,
            .calendar-card, .productivity-card, .profile-card, .profile-header-card,
            .info-card, .settings-card, .prod-card, .prod-stat-card, .cal-main-card,
            .selected-date-card, .upcoming-card, .rem-column, .rem-card,
            .rem-empty-card, .rem-modal, .task-modal, .calendar-full-card,
            .general-card, .settings-card, .preview-card, .live-preview-card,
            .sd-task-item, .recent-item, .rem-filter-empty, .cal-weekdays-row,
            .cal-day-cell, .cal-days-grid, .calendar-date, .calendar-day {
                background-color: var(--bg-card) !important;
                border-color: var(--border-color) !important;
                border-radius: var(--radius-md) !important;
                color: var(--text-main) !important;
            }
            .cal-day-cell.other-month, .calendar-date.empty {
                background-color: var(--bg-surface) !important;
                color: var(--text-muted) !important;
            }
            .cal-day-cell.selected, .cal-day-cell:hover {
                background-color: var(--accent-soft) !important;
            }
            .task-card {
                border-left-width: 5px !important;
                border-left-style: solid !important;
            }
            .task-card.priority-high { border-left-color: #e04d5c !important; }
            .task-card.priority-medium { border-left-color: #398acb !important; }
            .task-card.priority-low { border-left-color: #24a77c !important; }

            .rem-card {
                border-left-width: 5px !important;
                border-left-style: solid !important;
            }
            .rem-card.overdue { border-left-color: #e04d5c !important; }
            .rem-card.today { border-left-color: #f0a638 !important; }
            .rem-card.upcoming { border-left-color: var(--accent) !important; }

            .task-form input, .form-control, .setting-select, .prod-filter-select,
            .modal-field input, .modal-field select, .rem-field input, .rem-field select,
            .task-status-select, .task-priority-select, textarea.form-control {
                background-color: var(--bg-input) !important;
                border-color: var(--border-color) !important;
                color: var(--text-main) !important;
                border-radius: var(--radius-sm) !important;
            }
            .task-status-select option, .task-priority-select option,
            select option { background-color: var(--bg-card) !important; color: var(--text-main) !important; }

            .add-todo-button, .btn-save, .btn-new-task-top, .btn-new-reminder,
            .btn-save-settings, .btn-update, .btn-modal-save, .rem-btn-save, .btn-empty-add,
            .btn-apply-range, .btn-new-task, .cta-btn, .logout-btn {
                background-color: var(--accent) !important;
                color: #ffffff !important;
                border-radius: var(--radius-sm) !important;
            }
            .add-todo-button:hover, .btn-save:hover, .btn-new-task-top:hover,
            .btn-new-reminder:hover, .btn-save-settings:hover, .btn-update:hover {
                background-color: var(--accent-hover) !important;
            }

            .back-btn, .btn-add-task-date, .rem-btn.snooze {
                background-color: var(--accent-soft) !important;
                color: var(--accent) !important;
                border-color: transparent !important;
                border-radius: var(--radius-sm) !important;
            }
            .back-btn:hover, .btn-add-task-date:hover {
                background-color: var(--accent) !important;
                color: #fff !important;
            }
            .btn-outline, .btn-reset {
                background-color: transparent !important;
                color: var(--accent) !important;
                border-color: var(--accent) !important;
                border-radius: var(--radius-sm) !important;
            }
            .btn-outline:hover, .btn-reset:hover {
                background-color: var(--accent-soft) !important;
            }
            .btn-danger-outline, .rem-btn.delete, .delete-account-btn {
                background-color: transparent !important;
                color: ${isDark ? "#ff8a94" : "#e04d5c"} !important;
                border-color: ${isDark ? "#ff8a94" : "#e04d5c"} !important;
            }
            .btn-danger-outline:hover, .rem-btn.delete:hover {
                background-color: rgba(224,77,92,0.15) !important;
            }
            .rem-btn.edit {
                background-color: var(--accent-soft) !important;
                color: var(--text-main) !important;
            }
            .rem-btn.done {
                background-color: #e7f8ef !important;
                color: #24a77c !important;
            }
            .rem-pill, .view-btn, .trend-btn, .radius-btn, .mode-btn {
                background-color: transparent !important;
                color: var(--text-muted) !important;
                border-color: var(--border-color) !important;
                border-radius: var(--radius-sm) !important;
            }
            .rem-pill:hover, .view-btn:hover {
                color: var(--accent) !important;
                border-color: var(--accent) !important;
            }
            .rem-pill.active, .view-btn.active, .trend-btn.active, .radius-btn.active, .mode-btn.active {
                background-color: var(--accent) !important;
                border-color: var(--accent) !important;
                color: #fff !important;
            }
            .pill-count {
                background-color: var(--accent-soft) !important;
                color: var(--accent) !important;
            }
            .rem-pill.active .pill-count {
                background: rgba(255,255,255,0.25) !important;
                color: #fff !important;
            }

            /* DANGER ZONE CARD FIX (Critical) */
            .danger-zone-card {
                background-color: ${dangerBg} !important;
                border: 1px solid ${dangerBorder} !important;
                border-radius: var(--radius-md) !important;
                color: var(--text-main) !important;
            }
            .danger-zone-card h5 {
                color: ${dangerHeading} !important;
            }
            .danger-zone-card p {
                color: var(--text-muted) !important;
            }
            .danger-zone-card label {
                color: var(--text-muted) !important;
            }
            .danger-zone-card input {
                background-color: var(--bg-input) !important;
                border-color: ${dangerBorder} !important;
                color: var(--text-main) !important;
            }

            .pro-footer, .footer-top {
                background-color: var(--bg-surface) !important;
                border-color: var(--border-color) !important;
            }
            .footer-logo, .footer-col a:hover { color: var(--accent) !important; }
            .footer-col h5, .copy-col p, .footer-col a { color: var(--text-main) !important; }
            .footer-quote, .brand-col p { color: var(--text-muted) !important; }
            .footer-wave svg path { fill: ${isDark ? "rgba(140,122,230,0.18)" : "#e1d9ff"} !important; }

            .calendar-date.today, .cal-day-cell.today .cal-day-num {
                background-color: var(--accent) !important;
                color: #fff !important;
            }

            /* Reminders banner colors */
            .rem-banner.danger {
                background: ${isDark ? "rgba(224,77,92,0.16)" : "#fff1f2"} !important;
                border-color: ${isDark ? "rgba(224,77,92,0.4)" : "#ffd1d6"} !important;
            }
            .rem-banner.ok {
                background: ${isDark ? "rgba(36,167,124,0.16)" : "#eefaf4"} !important;
                border-color: ${isDark ? "rgba(36,167,124,0.4)" : "#c7eedc"} !important;
            }
            .rem-banner strong { color: var(--text-main) !important; }
            .rem-banner span { color: var(--text-muted) !important; }

            .profile-img {
                border-color: var(--border-color) !important;
                background-color: var(--bg-input) !important;
            }
            .profile-img-wrapper img { background: var(--bg-input) !important; }

            .prod-stat-card, .prod-card, .rem-column, .rem-card, .info-card,
            .summary-card, .task-column, .create-task-section, .profile-header-card,
            .settings-card, .general-card, .cal-main-card, .selected-date-card,
            .upcoming-card, .calendar-card, .productivity-card {
                box-shadow: 0 6px 22px rgba(0,0,0,${isDark ? "0.35" : "0.04"}) !important;
            }

            input[type="date"], input[type="color"] {
                background-color: var(--bg-input) !important;
                color: var(--text-main) !important;
            }
            .chart-empty-note {
                background: ${isDark ? "rgba(22,19,40,0.82)" : "rgba(255,255,255,0.78)"} !important;
                color: var(--text-muted) !important;
            }
            .donut-center-overlay strong { color: var(--text-main) !important; }
            .donut-center-overlay span { color: var(--text-muted) !important; }

            html[data-compact="true"] .main-content { padding: 16px !important; }
            html[data-compact="true"] .task-column { padding: 10px !important; }
            html[data-compact="true"] .task-card,
            html[data-compact="true"] .rem-card,
            html[data-compact="true"] .prod-card,
            html[data-compact="true"] .summary-card { padding: 10px 12px !important; }
            html[data-compact="true"] .task-list { gap: 8px !important; }
        `;
    }

    function applyTheme(cfg) {
        const resolved = resolveTheme(cfg);
        const c = resolved.colors;
        const root = document.documentElement;

        root.style.setProperty("--bg-body", c.bgBody);
        root.style.setProperty("--bg-surface", c.bgSurface);
        root.style.setProperty("--bg-card", c.bgCard);
        root.style.setProperty("--bg-input", c.bgInput);
        root.style.setProperty("--text-main", c.textMain);
        root.style.setProperty("--text-muted", c.textMuted);
        root.style.setProperty("--border-color", c.border);
        root.style.setProperty("--accent", resolved.accent);
        root.style.setProperty("--accent-hover", resolved.accentHover);
        root.style.setProperty("--accent-soft", resolved.accentSoft);
        root.style.setProperty("--radius-sm", resolved.radius === "sharp" ? "5px" : resolved.radius === "rounded" ? "14px" : "8px");
        root.style.setProperty("--radius-md", resolved.radiusVal);
        root.style.setProperty("--radius-lg", resolved.radius === "sharp" ? "10px" : resolved.radius === "rounded" ? "24px" : "16px");

        root.setAttribute("data-theme-mode", resolved.mode);
        root.setAttribute("data-theme-preset", resolved.presetId);
        root.setAttribute("data-theme-radius", resolved.radius);
        root.setAttribute("data-compact", resolved.compact ? "true" : "false");

        injectOverrideCSS();
        return resolved;
    }

    window.TaskFlowTheme = {
        PRESETS,
        getDefaultTheme,
        loadTheme,
        resolveTheme,
        applyTheme,
        saveTheme: function (cfg) {
            if (cfg.mode === "system" || (cfg.mode !== "light" && cfg.mode !== "dark")) {
                const preset = PRESETS[cfg.preset] || PRESETS["lavender-mist"];
                cfg.mode = preset.naturalMode || "light";
            }
            localStorage.setItem(THEME_KEY, JSON.stringify(cfg));
            return applyTheme(cfg);
        }
    };

    applyTheme(loadTheme());
})();