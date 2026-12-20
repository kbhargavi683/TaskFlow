const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let allTasks = [];
let filteredTasks = [];
let prevPeriodTasks = [];
let userSettings = {
    date_format: "DD/MM/YYYY",
    week_start: "Monday"
};
let currentFilter = "this_month";
let currentTrendMode = "weekly";
let searchQuery = "";

let trendChartInstance = null;
let statusChartInstance = null;
let dailyChartInstance = null;

const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const shortMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const weekdayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const shortWeekdays = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseSafeDate(str) {
    if (!str) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const [y, m, d] = str.split("-").map(Number);
        return new Date(y, m - 1, d);
    }
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
}

function getTaskDueOrCreatedDate(t) {
    return parseSafeDate(t.due_date) || parseSafeDate(t.created_at) || new Date();
}

function getTaskCompletedDate(t) {
    return parseSafeDate(t.completed_at) || parseSafeDate(t.due_date) || parseSafeDate(t.created_at) || new Date();
}

function getWeekStartIndex() {
    const idx = weekdayNames.indexOf(userSettings.week_start);
    return idx >= 0 ? idx : 1;
}

function formatDateBySetting(d) {
    if (!d || isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const y = d.getFullYear();
    if (userSettings.date_format === "MM/DD/YYYY") return `${m}/${day}/${y}`;
    if (userSettings.date_format === "YYYY-MM-DD") return `${y}-${m}-${day}`;
    return `${day}/${m}/${y}`;
}

function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `custom-toast ${type}`;
    const icon = type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle";
    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        setTimeout(() => toast.classList.add("show"), 30);
    });

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

async function initProductivity() {
    document.getElementById("prodSkeleton").classList.remove("d-none");
    document.getElementById("prodMainContent").classList.add("d-none");
    document.getElementById("prodEmptyState").classList.add("d-none");

    try {
        const meRes = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (meRes.ok) {
            const me = await meRes.json();
            userSettings = { ...userSettings, ...me };

            const navImg = document.getElementById("navProfileImage");
            if (navImg) {
                if (me.profile_image) {
                    navImg.src = `http://127.0.0.1:8000${me.profile_image}?t=${Date.now()}`;
                    navImg.style.backgroundColor = "transparent";
                    navImg.style.padding = "0";
                } else {
                    navImg.src = "https://cdn-icons-png.flaticon.com/512/64/64572.png";
                }
            }
        }

        const taskRes = await fetch(`${API_URL}/tasks`, { headers: authHeaders });
        if (taskRes.ok) {
            allTasks = await taskRes.json();
        }

        setTimeout(() => {
            document.getElementById("prodSkeleton").classList.add("d-none");
            applyFilterAndRender();
        }, 250);

    } catch (err) {
        console.error("Productivity init error:", err);
        showToast("Failed to load productivity data", "error");
        document.getElementById("prodSkeleton").classList.add("d-none");
    }
}

function getFilterRange(filter = currentFilter) {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const startIdx = getWeekStartIndex();

    if (filter === "today") {
        const prevStart = new Date(start);
        prevStart.setDate(prevStart.getDate() - 1);
        const prevEnd = new Date(end);
        prevEnd.setDate(prevEnd.getDate() - 1);
        return { start, end, prevStart, prevEnd, prevLabel: "vs yesterday" };
    }

    if (filter === "this_week") {
        const day = now.getDay();
        const diff = (day - startIdx + 7) % 7;
        start.setDate(start.getDate() - diff);
        const prevStart = new Date(start);
        prevStart.setDate(prevStart.getDate() - 7);
        const prevEnd = new Date(start);
        prevEnd.setDate(prevEnd.getDate() - 1);
        prevEnd.setHours(23, 59, 59, 999);
        return { start, end, prevStart, prevEnd, prevLabel: "vs last week" };
    }

    if (filter === "this_month") {
        start.setDate(1);
        const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        return { start, end, prevStart, prevEnd, prevLabel: "vs last month" };
    }

    if (filter === "last_3_months") {
        start.setMonth(start.getMonth() - 3);
        const prevStart = new Date(start);
        prevStart.setMonth(prevStart.getMonth() - 3);
        const prevEnd = new Date(start);
        prevEnd.setDate(prevEnd.getDate() - 1);
        prevEnd.setHours(23, 59, 59, 999);
        return { start, end, prevStart, prevEnd, prevLabel: "vs prior 3 months" };
    }

    if (filter === "custom") {
        const fromVal = document.getElementById("customFromDate").value;
        const toVal = document.getElementById("customToDate").value;
        const s = fromVal ? parseSafeDate(fromVal) : new Date(2020, 0, 1);
        const e = toVal ? parseSafeDate(toVal) : new Date(2099, 11, 31);
        e.setHours(23, 59, 59, 999);
        const span = e - s;
        const prevStart = new Date(s.getTime() - span);
        const prevEnd = new Date(s.getTime() - 1);
        return { start: s, end: e, prevStart, prevEnd, prevLabel: "vs previous range" };
    }

    return {
        start: new Date(2020, 0, 1),
        end: new Date(2099, 11, 31),
        prevStart: null,
        prevEnd: null,
        prevLabel: "all time"
    };
}

function filterTasks() {
    const { start, end, prevStart, prevEnd, prevLabel } = getFilterRange();
    const q = searchQuery.toLowerCase().trim();

    filteredTasks = allTasks.filter(t => {
        const d = getTaskDueOrCreatedDate(t);
        const inRange = d >= start && d <= end;
        const matchesSearch = !q || t.title.toLowerCase().includes(q);
        return inRange && matchesSearch;
    });

    if (prevStart && prevEnd) {
        prevPeriodTasks = allTasks.filter(t => {
            const d = getTaskDueOrCreatedDate(t);
            return d >= prevStart && d <= prevEnd;
        });
    } else {
        prevPeriodTasks = [];
    }

    ["cmpTotalLabel", "cmpCompletedLabel", "cmpPendingLabel", "cmpInProgressLabel"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = prevStart ? prevLabel : "all time";
    });
}

function applyFilterAndRender() {
    filterTasks();

    if (allTasks.length === 0) {
        document.getElementById("prodMainContent").classList.add("d-none");
        document.getElementById("prodEmptyState").classList.remove("d-none");
        return;
    }

    document.getElementById("prodEmptyState").classList.add("d-none");
    document.getElementById("prodMainContent").classList.remove("d-none");

    renderStatsWithComparison();
    renderInsightBanner();
    renderOverallRing();
    renderTrendChart();
    renderStatusChart();
    renderDailyChart();
    renderPriorityBreakdown();
    renderRecentlyCompleted();
}

function calcStats(list) {
    const total = list.length;
    const completed = list.filter(t => t.status === "done").length;
    const progress = list.filter(t => t.status === "progress").length;
    const pending = list.filter(t => t.status === "todo").length;
    return { total, completed, progress, pending };
}

function setComparison(elId, current, previous, hasPrev) {
    const el = document.getElementById(elId);
    if (!el) return;

    if (!hasPrev || previous === 0) {
        if (current === 0) {
            el.className = "kpi-cmp flat";
            el.textContent = "— 0%";
        } else {
            el.className = "kpi-cmp up";
            el.textContent = "↑ New";
        }
        return;
    }

    const diff = current - previous;
    const pct = Math.round((Math.abs(diff) / previous) * 100);

    if (diff > 0) {
        el.className = "kpi-cmp up";
        el.textContent = `↑ ${pct}%`;
    } else if (diff < 0) {
        el.className = "kpi-cmp down";
        el.textContent = `↓ ${pct}%`;
    } else {
        el.className = "kpi-cmp flat";
        el.textContent = "— 0%";
    }
}

function renderStatsWithComparison() {
    const cur = calcStats(filteredTasks);
    const prev = calcStats(prevPeriodTasks);
    const hasPrev = prevPeriodTasks.length > 0;

    document.getElementById("statTotal").textContent = cur.total;
    document.getElementById("statCompleted").textContent = cur.completed;
    document.getElementById("statPending").textContent = cur.pending;
    document.getElementById("statInProgress").textContent = cur.progress;

    setComparison("cmpTotal", cur.total, prev.total, hasPrev);
    setComparison("cmpCompleted", cur.completed, prev.completed, hasPrev);
    setComparison("cmpPending", cur.pending, prev.pending, hasPrev);
    setComparison("cmpInProgress", cur.progress, prev.progress, hasPrev);
}

function renderInsightBanner() {
    const banner = document.getElementById("insightBanner");
    const completedTasks = filteredTasks.filter(t => t.status === "done");

    if (completedTasks.length === 0) {
        banner.classList.add("d-none");
        return;
    }

    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    completedTasks.forEach(t => {
        const d = getTaskCompletedDate(t);
        dayCounts[d.getDay()]++;
    });

    let bestDayIdx = 0;
    let bestDayCount = -1;
    dayCounts.forEach((c, idx) => {
        if (c > bestDayCount) {
            bestDayCount = c;
            bestDayIdx = idx;
        }
    });

    const bestDayName = weekdayNames[bestDayIdx];
    document.getElementById("insightBestDay").textContent =
        `Your most productive day was ${bestDayName} (${bestDayCount} task${bestDayCount === 1 ? "" : "s"})`;

    const weekCounts = {};
    completedTasks.forEach(t => {
        const d = getTaskCompletedDate(t);
        const startIdx = getWeekStartIndex();
        const tmp = new Date(d);
        const diff = (tmp.getDay() - startIdx + 7) % 7;
        tmp.setDate(tmp.getDate() - diff);
        const wkKey = toDateKey(tmp);
        if (!weekCounts[wkKey]) weekCounts[wkKey] = { count: 0, start: new Date(tmp) };
        weekCounts[wkKey].count++;
    });

    let bestWk = null;
    Object.values(weekCounts).forEach(w => {
        if (!bestWk || w.count > bestWk.count) bestWk = w;
    });

    const bestWeekEl = document.getElementById("insightBestWeek");
    if (bestWk) {
        const end = new Date(bestWk.start);
        end.setDate(end.getDate() + 6);
        const startStr = `${bestWk.start.getDate()} ${shortMonths[bestWk.start.getMonth()]}`;
        const endStr = `${end.getDate()} ${shortMonths[end.getMonth()]}`;
        bestWeekEl.textContent =
            `Best week: ${startStr} – ${endStr} (${bestWk.count} task${bestWk.count === 1 ? "" : "s"} completed)`;
    } else {
        bestWeekEl.textContent = "Keep completing tasks to build your streak!";
    }

    banner.classList.remove("d-none");
}

function renderOverallRing() {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter(t => t.status === "done").length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;

    const ring = document.getElementById("ringProgress");
    ring.style.strokeDasharray = `${circumference}`;
    ring.style.strokeDashoffset = offset;

    document.getElementById("overallPercent").textContent = `${percent}%`;
    document.getElementById("overallDesc").textContent = `You have completed ${completed} out of ${total} tasks.`;
    document.getElementById("completionBadge").textContent = `${percent}% Completed`;
}

function renderTrendChart() {
    const ctx = document.getElementById("trendChart").getContext("2d");
    const emptyNote = document.getElementById("trendEmptyNote");
    const completedTasks = filteredTasks.filter(t => t.status === "done");

    let labels = [];
    let values = [];

    if (currentTrendMode === "daily") {
        const now = new Date();
        const map = {};
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const k = toDateKey(d);
            labels.push(shortWeekdays[d.getDay()]);
            map[k] = 0;
        }
        completedTasks.forEach(t => {
            const k = toDateKey(getTaskCompletedDate(t));
            if (map[k] !== undefined) map[k]++;
        });
        values = Object.values(map);

    } else if (currentTrendMode === "weekly") {
        const now = new Date();
        const startIdx = getWeekStartIndex();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const buckets = [];
        for (let w = 3; w >= 0; w--) {
            const start = new Date(today);
            const day = start.getDay();
            const diff = (day - startIdx + 7) % 7;
            start.setDate(start.getDate() - diff - w * 7);
            const end = new Date(start);
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);

            labels.push(`W${4 - w}`);
            buckets.push({ start, end, count: 0 });
        }

        completedTasks.forEach(t => {
            const d = getTaskCompletedDate(t);
            buckets.forEach((b, idx) => {
                if (d >= b.start && d <= b.end) buckets[idx].count++;
            });
        });
        values = buckets.map(b => b.count);

    } else {
        const now = new Date();
        const map = {};
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${d.getMonth()}`;
            labels.push(shortMonths[d.getMonth()]);
            map[key] = 0;
        }
        completedTasks.forEach(t => {
            const d = getTaskCompletedDate(t);
            const key = `${d.getFullYear()}-${d.getMonth()}`;
            if (map[key] !== undefined) map[key]++;
        });
        values = Object.values(map);
    }

    const totalPoints = values.reduce((a, b) => a + b, 0);
    if (totalPoints === 0) {
        emptyNote.classList.remove("d-none");
    } else {
        emptyNote.classList.add("d-none");
    }

    const maxVal = Math.max(...values, 0);
    const suggestedMax = Math.max(5, maxVal + 2);

    if (trendChartInstance) trendChartInstance.destroy();

    trendChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Completed Tasks",
                data: values,
                borderColor: "#6c5cc7",
                backgroundColor: "rgba(108, 92, 199, 0.14)",
                fill: true,
                tension: 0.35,
                pointBackgroundColor: "#ffffff",
                pointBorderColor: "#6c5cc7",
                pointBorderWidth: 2,
                pointRadius: 4.5,
                borderWidth: 2.5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (ctx) => `Completed: ${ctx.parsed.y}` } }
            },
            scales: {
                y: { beginAtZero: true, suggestedMax, ticks: { precision: 0, color: "#898797" }, grid: { color: "#f2f0f9" } },
                x: { ticks: { color: "#898797" }, grid: { display: false } }
            }
        }
    });
}

function renderStatusChart() {
    const canvas = document.getElementById("statusChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const completed = filteredTasks.filter(t => t.status === "done").length;
    const progress = filteredTasks.filter(t => t.status === "progress").length;
    const pending = filteredTasks.filter(t => t.status === "todo").length;
    const total = filteredTasks.length;

    document.getElementById("donutTotalCount").textContent = total;
    document.getElementById("breakdownCompleted").textContent = completed;
    document.getElementById("breakdownPending").textContent = pending;
    document.getElementById("breakdownProgress").textContent = progress;

    if (statusChartInstance) statusChartInstance.destroy();

    statusChartInstance = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Pending", "In Progress"],
            datasets: [{
                data: [completed, pending, progress],
                backgroundColor: ["#24a77c", "#f0a638", "#398acb"],
                borderWidth: 3,
                borderColor: "#ffffff",
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            layout: { padding: 6 },
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.parsed}` } }
            }
        }
    });
}

function renderDailyChart() {
    const ctx = document.getElementById("dailyChart").getContext("2d");
    const emptyNote = document.getElementById("dailyEmptyNote");
    const startIdx = getWeekStartIndex();

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = (today.getDay() - startIdx + 7) % 7;
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - diff);

    const dayKeys = {};
    const labels = [];
    const counts = [];

    for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        dayKeys[toDateKey(d)] = i;
        labels.push(shortWeekdays[d.getDay()]);
        counts.push(0);
    }

    filteredTasks.forEach(t => {
        if (t.status === "done") {
            const k = toDateKey(getTaskCompletedDate(t));
            if (dayKeys[k] !== undefined) counts[dayKeys[k]]++;
        }
    });

    const totalThisWeek = counts.reduce((a, b) => a + b, 0);
    if (totalThisWeek === 0) {
        emptyNote.classList.remove("d-none");
    } else {
        emptyNote.classList.add("d-none");
    }

    const maxVal = Math.max(...counts, 0);
    const suggestedMax = Math.max(5, maxVal + 2);

    if (dailyChartInstance) dailyChartInstance.destroy();

    dailyChartInstance = new Chart(ctx, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Tasks Completed",
                data: counts,
                backgroundColor: "#6c5cc7",
                hoverBackgroundColor: "#5544b2",
                borderRadius: 6,
                barThickness: 26
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (ctx) => `Completed: ${ctx.parsed.y}` } }
            },
            scales: {
                y: { beginAtZero: true, suggestedMax, ticks: { precision: 0, color: "#898797" }, grid: { color: "#f2f0f9" } },
                x: { ticks: { color: "#898797" }, grid: { display: false } }
            }
        }
    });
}

function renderPriorityBreakdown() {
    const total = filteredTasks.length;
    const high = filteredTasks.filter(t => (t.priority || "medium").toLowerCase() === "high").length;
    const medium = filteredTasks.filter(t => (t.priority || "medium").toLowerCase() === "medium").length;
    const low = filteredTasks.filter(t => (t.priority || "medium").toLowerCase() === "low").length;

    const pct = (n) => total > 0 ? Math.round((n / total) * 100) : 0;

    document.getElementById("prioBarHigh").style.width = `${pct(high)}%`;
    document.getElementById("prioBarMedium").style.width = `${pct(medium)}%`;
    document.getElementById("prioBarLow").style.width = `${pct(low)}%`;

    document.getElementById("prioCountHigh").textContent = `${high} task${high === 1 ? "" : "s"}`;
    document.getElementById("prioCountMedium").textContent = `${medium} task${medium === 1 ? "" : "s"}`;
    document.getElementById("prioCountLow").textContent = `${low} task${low === 1 ? "" : "s"}`;
}

function renderRecentlyCompleted() {
    const container = document.getElementById("recentCompletedList");
    container.innerHTML = "";

    const q = searchQuery.toLowerCase().trim();

    const completed = filteredTasks
        .filter(t => t.status === "done")
        .filter(t => !q || t.title.toLowerCase().includes(q))
        .sort((a, b) => getTaskCompletedDate(b) - getTaskCompletedDate(a))
        .slice(0, 5);

    if (completed.length === 0) {
        container.innerHTML = `<div class="empty-prod-note">No completed tasks in this period.</div>`;
        return;
    }

    completed.forEach(t => {
        const d = getTaskCompletedDate(t);
        const formattedDate = formatDateBySetting(d);

        const item = document.createElement("div");
        item.className = "recent-item";
        item.innerHTML = `
            <div class="recent-left">
                <div class="recent-check"><i class="fas fa-check"></i></div>
                <div>
                    <p class="recent-title">${t.title}</p>
                    <span class="recent-meta">Completed ${formattedDate}</span>
                </div>
            </div>
            <span class="recent-status-pill">Done</span>
        `;
        container.appendChild(item);
    });
}

document.getElementById("prodDateFilter").addEventListener("change", function() {
    currentFilter = this.value;
    const customBox = document.getElementById("customRangeBox");
    if (currentFilter === "custom") {
        customBox.classList.remove("d-none");
        return;
    }
    customBox.classList.add("d-none");
    applyFilterAndRender();
});

document.getElementById("applyCustomRangeBtn").addEventListener("click", () => {
    currentFilter = "custom";
    applyFilterAndRender();
});

document.querySelectorAll(".trend-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".trend-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentTrendMode = btn.dataset.trend;
        renderTrendChart();
    });
});

document.getElementById("prodSearchInput").addEventListener("input", function() {
    searchQuery = this.value;
    applyFilterAndRender();
});



initProductivity();