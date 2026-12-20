const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let allTasks = [];
let userSettings = {
    date_format: "DD/MM/YYYY",
    default_task_priority: "medium",
    default_task_status: "todo",
    confirm_delete: true
};
let currentFilter = "all";
let searchQuery = "";
let snoozeTargetTaskId = null;

function detectToastType(msg) {
    const m = (msg || "").toLowerCase();
    const err = ["error","failed","invalid","incorrect","cannot","not found","denied","required","empty","wrong","already"];
    const ok = ["success","saved","updated","changed","removed","deleted","created","uploaded","added","done","successfully","completed","snoozed"];
    if (err.some(w => m.includes(w))) return "error";
    if (ok.some(w => m.includes(w))) return "success";
    return "info";
}

function showToast(message, type) {
    if (!type) type = detectToastType(message);
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `custom-toast ${type}`;
    const icon = type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle";
    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => setTimeout(() => toast.classList.add("show"), 30));
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

window.alert = function (message) {
    showToast(message, detectToastType(message));
};

function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseLocalDateKey(str) {
    if (!str) return null;
    const m = String(str).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const d = new Date(str);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function getTaskDueKey(task) {
    if (!task.due_date) return null;
    const d = parseLocalDateKey(task.due_date);
    return d ? toDateKey(d) : null;
}

function formatDateBySetting(dateObj) {
    const day = String(dateObj.getDate()).padStart(2, "0");
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const y = dateObj.getFullYear();
    if (userSettings.date_format === "MM/DD/YYYY") return `${m}/${day}/${y}`;
    if (userSettings.date_format === "YYYY-MM-DD") return `${y}-${m}-${day}`;
    return `${day}/${m}/${y}`;
}

function getRelativeLabel(dueDateObj, diffDays) {
    const formatted = formatDateBySetting(dueDateObj);
    if (diffDays < 0) {
        const n = Math.abs(diffDays);
        return `${formatted} • ${n} day${n === 1 ? "" : "s"} overdue`;
    }
    if (diffDays === 0) return `Due Today • ${formatted}`;
    if (diffDays === 1) return `Due Tomorrow • ${formatted}`;
    return `${formatted} • in ${diffDays} days`;
}

function priorityBadgeHtml(priority) {
    const p = (priority || "medium").toLowerCase();
    return `<span class="rem-badge priority-${p}">${p.charAt(0).toUpperCase() + p.slice(1)}</span>`;
}

function statusBadgeHtml(status) {
    const s = (status || "todo").toLowerCase();
    const label = s === "progress" ? "In Progress" : s === "done" ? "Done" : "To Do";
    return `<span class="rem-badge status-${s}">${label}</span>`;
}

function bucketTagHtml(type) {
    if (type === "overdue") return `<span class="rem-bucket-tag overdue">Overdue</span>`;
    if (type === "today") return `<span class="rem-bucket-tag today">Today</span>`;
    return `<span class="rem-bucket-tag upcoming">Upcoming</span>`;
}

async function loadData() {
    document.getElementById("remSkeleton").classList.remove("d-none");
    document.getElementById("remBoardWrap").classList.add("d-none");
    document.getElementById("remEmptyState").classList.add("d-none");
    document.getElementById("remBanner").classList.add("d-none");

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
        if (taskRes.ok) allTasks = await taskRes.json();

        setTimeout(() => {
            document.getElementById("remSkeleton").classList.add("d-none");
            renderAll();
        }, 200);
    } catch (err) {
        console.error("Reminders load error:", err);
        showToast("Failed to load reminders", "error");
        document.getElementById("remSkeleton").classList.add("d-none");
    }
}

function getBuckets() {
    const today = new Date();
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const candidates = allTasks.filter(t => {
        if ((t.status || "todo").toLowerCase() === "done") return false;
        return !!getTaskDueKey(t);
    });

    const q = searchQuery.toLowerCase().trim();
    const filtered = candidates.filter(t => !q || t.title.toLowerCase().includes(q));

    const overdue = [];
    const todayList = [];
    const upcoming = [];

    filtered.forEach(t => {
        const key = getTaskDueKey(t);
        const d = parseLocalDateKey(key);
        const diff = Math.round((d - todayMid) / 86400000);
        const item = { task: t, dueDate: d, diffDays: diff, dueKey: key };

        if (diff < 0) overdue.push(item);
        else if (diff === 0) todayList.push(item);
        else upcoming.push(item);
    });

    overdue.sort((a, b) => a.dueKey.localeCompare(b.dueKey));
    todayList.sort((a, b) => (a.task.title || "").localeCompare(b.task.title || ""));
    upcoming.sort((a, b) => a.dueKey.localeCompare(b.dueKey));

    return { overdue, todayList, upcoming, totalCandidates: candidates.length };
}

function renderAll() {
    const buckets = getBuckets();

    document.getElementById("cntAll").textContent = buckets.overdue.length + buckets.todayList.length + buckets.upcoming.length;
    document.getElementById("cntOverdue").textContent = buckets.overdue.length;
    document.getElementById("cntToday").textContent = buckets.todayList.length;
    document.getElementById("cntUpcoming").textContent = buckets.upcoming.length;

    if (buckets.totalCandidates === 0 && !searchQuery.trim()) {
        document.getElementById("remBanner").classList.add("d-none");
        document.getElementById("remBoardWrap").classList.add("d-none");
        document.getElementById("remEmptyState").classList.remove("d-none");
        return;
    }

    document.getElementById("remEmptyState").classList.add("d-none");
    document.getElementById("remBoardWrap").classList.remove("d-none");

    renderBanner(buckets);
    renderGrid(buckets);
}

function renderBanner(buckets) {
    const banner = document.getElementById("remBanner");
    const count = buckets.overdue.length;

    if (count > 0 && currentFilter !== "overdue") {
        banner.className = "rem-banner danger";
        banner.innerHTML = `
            <div class="rem-banner-left">
                <div class="rem-banner-icon"><i class="fas fa-exclamation"></i></div>
                <div>
                    <strong>You have ${count} overdue task${count === 1 ? "" : "s"}</strong>
                    <span>Complete or reschedule them to stay on track.</span>
                </div>
            </div>
            <button class="rem-banner-btn" id="showOverdueBtn">Show Overdue</button>
        `;
        banner.classList.remove("d-none");
        document.getElementById("showOverdueBtn").addEventListener("click", () => setFilter("overdue"));
    } else if (count === 0) {
        banner.className = "rem-banner ok";
        banner.innerHTML = `
            <div class="rem-banner-left">
                <div class="rem-banner-icon"><i class="fas fa-check"></i></div>
                <div>
                    <strong>All caught up! No overdue tasks.</strong>
                    <span>You're on top of your deadlines.</span>
                </div>
            </div>
        `;
        banner.classList.remove("d-none");
    } else {
        banner.classList.add("d-none");
    }
}

function buildTaskCard(item, type) {
    const t = item.task;
    const card = document.createElement("div");
    card.className = `rem-card ${type}`;
    card.dataset.taskId = t.id;

    const relLabel = getRelativeLabel(item.dueDate, item.diffDays);

    card.innerHTML = `
        <div class="rem-card-top">
            <p class="rem-card-title">${t.title}</p>
            ${bucketTagHtml(type)}
        </div>
        <div class="rem-meta-row">
            ${priorityBadgeHtml(t.priority)}
            ${statusBadgeHtml(t.status)}
        </div>
        <div class="rem-date-line ${type}">
            <i class="far fa-calendar-alt"></i> ${relLabel}
        </div>
        <div class="rem-actions">
            <button type="button" class="rem-btn done" data-action="done"><i class="fas fa-check"></i> Done</button>
            <button type="button" class="rem-btn snooze" data-action="snooze"><i class="far fa-clock"></i> Snooze</button>
            <button type="button" class="rem-btn edit" data-action="edit"><i class="fas fa-pencil-alt"></i> Edit</button>
            <button type="button" class="rem-btn delete" data-action="delete"><i class="fas fa-trash-alt"></i> Delete</button>
        </div>
    `;

    card.querySelector('[data-action="done"]').addEventListener("click", () => markDone(t.id, card));
    card.querySelector('[data-action="snooze"]').addEventListener("click", (e) => openSnoozePopover(e.currentTarget, t.id));
    card.querySelector('[data-action="edit"]').addEventListener("click", () => openModal(t));
    card.querySelector('[data-action="delete"]').addEventListener("click", () => deleteReminder(t.id));

    return card;
}

function renderGrid(buckets) {
    const board = document.getElementById("remBoard");
    board.innerHTML = "";

    let items = [];
    if (currentFilter === "all") {
        items = [
            ...buckets.overdue.map(x => ({ ...x, type: "overdue" })),
            ...buckets.todayList.map(x => ({ ...x, type: "today" })),
            ...buckets.upcoming.map(x => ({ ...x, type: "upcoming" }))
        ];
    } else if (currentFilter === "overdue") {
        items = buckets.overdue.map(x => ({ ...x, type: "overdue" }));
    } else if (currentFilter === "today") {
        items = buckets.todayList.map(x => ({ ...x, type: "today" }));
    } else if (currentFilter === "upcoming") {
        items = buckets.upcoming.map(x => ({ ...x, type: "upcoming" }));
    }

    if (items.length === 0) {
        const emptyMsg = currentFilter === "overdue"
            ? { t: "No overdue tasks 🎉", p: "You're completely caught up!" }
            : currentFilter === "today"
            ? { t: "Nothing due today", p: "Enjoy your day or plan ahead." }
            : currentFilter === "upcoming"
            ? { t: "No upcoming reminders", p: "Create a reminder with a future due date." }
            : { t: "No reminders found", p: "Try a different search or add a new reminder." };

        board.innerHTML = `
            <div class="rem-filter-empty">
                <i class="far fa-smile"></i>
                <h5>${emptyMsg.t}</h5>
                <p>${emptyMsg.p}</p>
            </div>
        `;
        return;
    }

    items.forEach(item => {
        board.appendChild(buildTaskCard(item, item.type));
    });
}

function setFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll(".rem-pill").forEach(p => {
        p.classList.toggle("active", p.dataset.filter === filter);
    });
    renderAll();
}

document.querySelectorAll(".rem-pill").forEach(pill => {
    pill.addEventListener("click", () => setFilter(pill.dataset.filter));
});

document.getElementById("remSearchInput").addEventListener("input", function () {
    searchQuery = this.value;
    renderAll();
});

async function markDone(taskId, cardEl) {
    try {
        if (cardEl) cardEl.classList.add("removing");
        const res = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: "PUT",
            headers: authHeaders,
            body: JSON.stringify({ status: "done" })
        });
        if (res.ok) {
            showToast("Task completed! 🎉", "success");
            setTimeout(loadData, 250);
        } else {
            if (cardEl) cardEl.classList.remove("removing");
            showToast("Failed to complete task", "error");
        }
    } catch (e) {
        if (cardEl) cardEl.classList.remove("removing");
        showToast("Server error", "error");
    }
}

async function deleteReminder(taskId) {
    if (userSettings.confirm_delete !== false) {
        if (!confirm("Delete this reminder?")) return;
    }
    try {
        const res = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: "DELETE",
            headers: authHeaders
        });
        if (res.ok) {
            showToast("Reminder deleted", "success");
            loadData();
        } else {
            showToast("Failed to delete reminder", "error");
        }
    } catch (e) {
        showToast("Server error", "error");
    }
}

const snoozePopover = document.getElementById("snoozePopover");

function openSnoozePopover(btnEl, taskId) {
    snoozeTargetTaskId = taskId;
    const rect = btnEl.getBoundingClientRect();
    snoozePopover.classList.remove("d-none");

    const top = Math.min(rect.bottom + 6, window.innerHeight - 120);
    const left = Math.min(rect.left, window.innerWidth - 150);
    snoozePopover.style.top = `${top}px`;
    snoozePopover.style.left = `${left}px`;
}

document.querySelectorAll(".snooze-opt").forEach(opt => {
    opt.addEventListener("click", async () => {
        const days = Number(opt.dataset.days);
        const taskId = snoozeTargetTaskId;
        snoozePopover.classList.add("d-none");
        if (!taskId) return;

        const base = new Date();
        const todayMid = new Date(base.getFullYear(), base.getMonth(), base.getDate());
        const newDate = new Date(todayMid);
        newDate.setDate(newDate.getDate() + days);
        const newKey = toDateKey(newDate);

        try {
            const res = await fetch(`${API_URL}/tasks/${taskId}`, {
                method: "PUT",
                headers: authHeaders,
                body: JSON.stringify({ due_date: newKey })
            });
            if (res.ok) {
                const label = days === 1 ? "Tomorrow" : days === 7 ? "Next Week" : `+${days} Days`;
                showToast(`Snoozed to ${label} (${formatDateBySetting(newDate)})`, "info");
                loadData();
            } else {
                showToast("Failed to snooze reminder", "error");
            }
        } catch (e) {
            showToast("Server error", "error");
        }
    });
});

document.addEventListener("click", function (e) {
    if (!snoozePopover.classList.contains("d-none")) {
        if (!e.target.closest("#snoozePopover") && !e.target.closest('[data-action="snooze"]')) {
            snoozePopover.classList.add("d-none");
        }
    }
});

const modalOverlay = document.getElementById("remModalOverlay");

function openModal(task) {
    document.getElementById("remForm").reset();
    if (task) {
        document.getElementById("remModalTitle").textContent = "Edit Reminder";
        document.getElementById("remTaskId").value = task.id;
        document.getElementById("remTitleInput").value = task.title;
        document.getElementById("remDateInput").value = getTaskDueKey(task) || toDateKey(new Date());
        document.getElementById("remPriorityInput").value = (task.priority || "medium").toLowerCase();
        document.getElementById("remStatusInput").value = (task.status || "todo").toLowerCase();
    } else {
        document.getElementById("remModalTitle").textContent = "New Reminder";
        document.getElementById("remTaskId").value = "";
        document.getElementById("remDateInput").value = toDateKey(new Date());
        document.getElementById("remPriorityInput").value = (userSettings.default_task_priority || "medium").toLowerCase();
        document.getElementById("remStatusInput").value = (userSettings.default_task_status || "todo").toLowerCase();
    }
    modalOverlay.classList.add("open");
    setTimeout(() => document.getElementById("remTitleInput").focus(), 50);
}

function closeModal() {
    modalOverlay.classList.remove("open");
}

document.getElementById("newReminderBtn").addEventListener("click", () => openModal(null));
document.getElementById("emptyNewReminderBtn").addEventListener("click", () => openModal(null));
document.getElementById("remModalCloseBtn").addEventListener("click", closeModal);
document.getElementById("remCancelBtn").addEventListener("click", closeModal);
modalOverlay.addEventListener("click", function (e) {
    if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
        closeModal();
        snoozePopover.classList.add("d-none");
    }
});

document.getElementById("remForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    const id = document.getElementById("remTaskId").value;
    const title = document.getElementById("remTitleInput").value.trim();
    const due_date = document.getElementById("remDateInput").value;
    const priority = document.getElementById("remPriorityInput").value;
    const status = document.getElementById("remStatusInput").value;

    if (!title) return showToast("Task title is required", "error");
    if (!due_date) return showToast("Due date is required", "error");

    const saveBtn = document.getElementById("remSaveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    const payload = { title, due_date, priority, status };

    try {
        let res;
        if (id) {
            res = await fetch(`${API_URL}/tasks/${id}`, {
                method: "PUT",
                headers: authHeaders,
                body: JSON.stringify(payload)
            });
        } else {
            res = await fetch(`${API_URL}/tasks`, {
                method: "POST",
                headers: authHeaders,
                body: JSON.stringify(payload)
            });
        }

        if (res.ok) {
            closeModal();
            showToast(id ? "Reminder updated!" : "Reminder added!", "success");
            loadData();
        } else {
            const errData = await res.json().catch(() => ({}));
            showToast("Failed to save: " + (errData.detail || res.status), "error");
        }
    } catch (err) {
        showToast("Server error while saving", "error");
    }

    saveBtn.disabled = false;
    saveBtn.textContent = "Save Reminder";
});

const bellIcon = document.getElementById("bellIcon");
if (bellIcon) {
    const dot = document.createElement("span");
    dot.style.cssText = "position:absolute;top:-2px;right:-3px;width:7px;height:7px;background:#e04d5c;border-radius:50%;border:1.5px solid #f7f6ff;";
    bellIcon.style.position = "relative";
    bellIcon.appendChild(dot);
}

loadData();