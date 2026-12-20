// ======================================
// THEME STUDIO LOGIC
// ======================================
const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let themeConfig = window.TaskFlowTheme.loadTheme();

// Element refs
const presetGrid = document.getElementById("presetGrid");
const modeButtons = document.querySelectorAll(".mode-btn");
const accentSwatches = document.querySelectorAll(".accent-swatch");
const customAccentPicker = document.getElementById("customAccentPicker");
const radiusButtons = document.querySelectorAll(".radius-btn");
const compactToggle = document.getElementById("compactToggle");
const previewThemeLabel = document.getElementById("previewThemeLabel");

function showToastSafe(msg, type) {
    if (window.showTaskFlowToast) {
        window.showTaskFlowToast(msg, type);
    } else {
        alert(msg);
    }
}

// 1. Build Preset Cards
function renderPresets() {
    presetGrid.innerHTML = "";
    const presets = window.TaskFlowTheme.PRESETS;

    Object.keys(presets).forEach(key => {
        const p = presets[key];
        const modeKey = p.naturalMode === "dark" ? "dark" : "light";
        const pal = p[modeKey];

        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "preset-tile" + (themeConfig.preset === key ? " active" : "");
        tile.dataset.preset = key;

        tile.innerHTML = `
            <span class="preset-check"><i class="fas fa-check"></i></span>
            <div class="preset-thumb" style="background:${pal.bgBody}">
                <div class="preset-thumb-side" style="background:${pal.bgCard}"></div>
                <div class="preset-thumb-body" style="background:${pal.bgSurface}">
                    <div class="preset-thumb-line" style="background:${pal.textMain}"></div>
                    <div class="preset-thumb-line short" style="background:${pal.textMuted}"></div>
                    <div class="preset-thumb-line short" style="background:${p.accent}"></div>
                </div>
            </div>
            <span class="preset-name">${p.name}</span>
            <span class="preset-mode-tag">${p.naturalMode === "dark" ? "Dark palette" : "Light palette"}</span>
        `;

        tile.addEventListener("click", () => {
            themeConfig.preset = key;
            themeConfig.accent = p.accent;
            themeConfig.mode = p.naturalMode;
            applyAll();
        });

        presetGrid.appendChild(tile);
    });
}

// 2. Sync UI active states
function syncUI() {
    // Mode buttons
    modeButtons.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.mode === themeConfig.mode);
    });

    // Preset tiles
    document.querySelectorAll(".preset-tile").forEach(tile => {
        tile.classList.toggle("active", tile.dataset.preset === themeConfig.preset);
    });

    // Accent swatches
    accentSwatches.forEach(sw => {
        const match = sw.dataset.accent.toLowerCase() === (themeConfig.accent || "").toLowerCase();
        sw.classList.toggle("active", match);
    });
    if (customAccentPicker) customAccentPicker.value = themeConfig.accent || "#6c5cc7";

    // Radius buttons
    radiusButtons.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.radius === (themeConfig.radius || "soft"));
    });

    // Compact toggle
    if (compactToggle) compactToggle.checked = !!themeConfig.compact;

    // Preview label
    const resolved = window.TaskFlowTheme.resolveTheme(themeConfig);
    if (previewThemeLabel) {
        previewThemeLabel.textContent = `${resolved.preset.name} • ${resolved.mode.charAt(0).toUpperCase() + resolved.mode.slice(1)}`;
    }
}

function applyAll() {
    window.TaskFlowTheme.applyTheme(themeConfig);
    renderPresets();
    syncUI();
}

// 3. Mode controls
modeButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        themeConfig.mode = btn.dataset.mode;
        applyAll();
    });
});

// 4. Accent swatches
accentSwatches.forEach(sw => {
    sw.addEventListener("click", () => {
        themeConfig.accent = sw.dataset.accent;
        applyAll();
    });
});

if (customAccentPicker) {
    customAccentPicker.addEventListener("input", function () {
        themeConfig.accent = this.value;
        applyAll();
    });
}

// 5. Radius options
radiusButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        themeConfig.radius = btn.dataset.radius;
        applyAll();
    });
});

// 6. Compact toggle
if (compactToggle) {
    compactToggle.addEventListener("change", function () {
        themeConfig.compact = this.checked;
        applyAll();
    });
}

// 7. Save Theme
document.getElementById("saveThemeBtn").addEventListener("click", () => {
    window.TaskFlowTheme.saveTheme(themeConfig);
    syncUI();
    showToastSafe("Theme saved successfully! Applied across all pages.", "success");
});

// 8. Reset Default
document.getElementById("resetThemeBtn").addEventListener("click", () => {
    themeConfig = window.TaskFlowTheme.getDefaultTheme();
    window.TaskFlowTheme.saveTheme(themeConfig);
    applyAll();
    showToastSafe("Theme reset to Lavender Mist defaults!", "info");
});

// 9. Load real user info & tasks for live preview (so preview matches actual dashboard)
async function loadRealPreviewData() {
    try {
        const meRes = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (meRes.ok) {
            const me = await meRes.json();
            const navImg = document.getElementById("navProfileImage");
            const prevImg = document.getElementById("previewAvatar");
            if (me.profile_image) {
                const url = `http://127.0.0.1:8000${me.profile_image}?t=${Date.now()}`;
                if (navImg) navImg.src = url;
                if (prevImg) prevImg.src = url;
            }
            const greeting = document.getElementById("previewGreeting");
            if (greeting && me.name) {
                greeting.textContent = `WELCOME BACK, ${me.name.toUpperCase()}!`;
            }
        }

        const taskRes = await fetch(`${API_URL}/tasks`, { headers: authHeaders });
        if (taskRes.ok) {
            const tasks = await taskRes.json();
            const total = tasks.length;
            const progress = tasks.filter(t => (t.status || "todo").toLowerCase() === "progress").length;
            const completed = tasks.filter(t => (t.status || "todo").toLowerCase() === "done").length;

            if (total > 0) {
                document.getElementById("previewTotal").textContent = total;
                document.getElementById("previewProgress").textContent = progress;
                document.getElementById("previewCompleted").textContent = completed;
            }
        }
    } catch (e) {
        console.error("Preview data load skipped:", e);
    }
}

// Init
renderPresets();
syncUI();
loadRealPreviewData();