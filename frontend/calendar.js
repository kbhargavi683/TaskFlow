const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let allTasks = [];
let userSettings = {
    language: "en-US",
    date_format: "DD/MM/YYYY",
    week_start: "Monday",
    default_task_priority: "medium",
    default_task_status: "todo"
};

let currentPeriodDate = new Date();
let selectedDate = new Date();
let viewMode = "month";

function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function getTaskDateKey(task) {
    if (task.due_date && /^\d{4}-\d{2}-\d{2}$/.test(task.due_date)) return task.due_date;
    if (task.created_at) {
        const d = new Date(task.created_at);
        if (!isNaN(d.getTime())) return toDateKey(d);
    }
    return toDateKey(new Date());
}

const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const shortMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const weekdayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const shortWeekdays = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function getWeekStartIndex() {
    const idx = weekdayNames.indexOf(userSettings.week_start);
    return idx >= 0 ? idx : 1;
}

function getTasksByDateMap() {
    const map = {};
    allTasks.forEach(t => {
        const key = getTaskDateKey(t);
        if (!map[key]) map[key] = [];
        map[key].push(t);
    });
    return map;
}

function getWeekStartOf(date, startIdx) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day - startIdx + 7) % 7;
    d.setDate(d.getDate() - diff);
    return d;
}

async function loadUserAndTasks() {
    try {
        const resMe = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (resMe.ok) {
            const me = await resMe.json();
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

        const resTasks = await fetch(`${API_URL}/tasks`, { headers: authHeaders });
        if (resTasks.ok) allTasks = await resTasks.json();

        renderAll();
    } catch (err) {
        console.error("Calendar load error:", err);
    }
}

function renderAll() {
    const map = getTasksByDateMap();
    renderPeriodTitle();
    renderCalendarView(map);
    renderSelectedDatePanel(map);
    renderUpcomingTasks();
}

function renderPeriodTitle() {
    const el = document.getElementById("calPeriodTitle");
    const d = currentPeriodDate;
    if (viewMode === "day") {
        el.textContent = `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    } else if (viewMode === "week") {
        const startIdx = getWeekStartIndex();
        const start = getWeekStartOf(d, startIdx);
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        el.textContent = `${start.getDate()} ${shortMonths[start.getMonth()]} – ${end.getDate()} ${shortMonths[end.getMonth()]} ${end.getFullYear()}`;
    } else {
        el.textContent = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    }
}

function renderCalendarView(map) {
    const container = document.getElementById("calendarViewContainer");
    const legend = document.getElementById("calLegend");
    container.innerHTML = "";

    if (viewMode === "month") {
        legend.style.display = "flex";
        renderMonthView(container, map);
    } else if (viewMode === "week") {
        legend.style.display = "none";
        renderWeekView(container, map);
    } else {
        legend.style.display = "none";
        renderDayView(container, map);
    }
}

function renderMonthView(container, map) {
    const startIdx = getWeekStartIndex();

    const wdRow = document.createElement("div");
    wdRow.className = "cal-weekdays-row";
    for (let i = 0; i < 7; i++) {
        const cell = document.createElement("div");
        cell.className = "cal-weekday-cell";
        cell.textContent = shortWeekdays[(startIdx + i) % 7];
        wdRow.appendChild(cell);
    }
    container.appendChild(wdRow);

    const grid = document.createElement("div");
    grid.className = "cal-days-grid";

    const year = currentPeriodDate.getFullYear();
    const month = currentPeriodDate.getMonth();

    const firstOfMonth = new Date(year, month, 1);
    const firstDayIdx = (firstOfMonth.getDay() - startIdx + 7) % 7;
    const gridStart = new Date(year, month, 1 - firstDayIdx);

    const todayKey = toDateKey(new Date());
    const selectedKey = toDateKey(selectedDate);

    for (let i = 0; i < 42; i++) {
        const cellDate = new Date(gridStart);
        cellDate.setDate(gridStart.getDate() + i);
        const key = toDateKey(cellDate);
        const isOtherMonth = cellDate.getMonth() !== month;

        const cell = document.createElement("div");
        cell.className = "cal-day-cell";
        if (isOtherMonth) cell.classList.add("other-month");
        if (key === todayKey) cell.classList.add("today");
        if (key === selectedKey) cell.classList.add("selected");

        const numWrap = document.createElement("div");
        numWrap.className = "cal-day-num-wrap";
        const num = document.createElement("span");
        num.className = "cal-day-num";
        num.textContent = cellDate.getDate();
        numWrap.appendChild(num);
        cell.appendChild(numWrap);

        const dotsWrap = document.createElement("div");
        dotsWrap.className = "cal-day-dots";
        const dayTasks = map[key] || [];
        const statuses = new Set(dayTasks.map(t => (t.status || "todo").toLowerCase()));
        if (statuses.has("todo")) dotsWrap.innerHTML += `<span class="cal-dot todo"></span>`;
        if (statuses.has("progress")) dotsWrap.innerHTML += `<span class="cal-dot progress"></span>`;
        if (statuses.has("done")) dotsWrap.innerHTML += `<span class="cal-dot done"></span>`;
        cell.appendChild(dotsWrap);

        cell.addEventListener("click", () => {
            selectedDate = new Date(cellDate);
            currentPeriodDate = new Date(cellDate);
            renderAll();
        });

        grid.appendChild(cell);
    }

    container.appendChild(grid);
}

function renderWeekView(container, map) {
    const startIdx = getWeekStartIndex();
    const weekStart = getWeekStartOf(selectedDate, startIdx);
    const todayKey = toDateKey(new Date());
    const selectedKey = toDateKey(selectedDate);

    const grid = document.createElement("div");
    grid.className = "week-grid";

    for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        const key = toDateKey(d);

        const col = document.createElement("div");
        col.className = "week-col";
        if (key === todayKey) col.classList.add("today");
        if (key === selectedKey) col.classList.add("selected");

        col.innerHTML = `
            <div class="week-col-header">
                <div class="week-col-day">${shortWeekdays[d.getDay()]}</div>
                <div class="week-col-num">${d.getDate()}</div>
            </div>
        `;

        (map[key] || []).forEach(t => {
            const pill = document.createElement("div");
            pill.className = `week-task-pill ${(t.status || "todo").toLowerCase()}`;
            pill.textContent = t.title;
            pill.title = `${t.title} (${t.priority || "medium"})`;
            col.appendChild(pill);
        });

        col.addEventListener("click", () => {
            selectedDate = new Date(d);
            currentPeriodDate = new Date(d);
            renderAll();
        });

        grid.appendChild(col);
    }

    container.appendChild(grid);
}

function renderDayView(container, map) {
    const key = toDateKey(selectedDate);
    const tasks = map[key] || [];

    const box = document.createElement("div");
    box.className = "day-view-box";

    box.innerHTML = `
        <div class="day-view-header">
            <div class="day-view-date-badge">
                <span>${selectedDate.getDate()}</span>
                <span>${shortMonths[selectedDate.getMonth()]}</span>
            </div>
            <div>
                <h4 class="mb-1" style="font-weight:700;">${weekdayNames[selectedDate.getDay()]}</h4>
                <p class="text-muted mb-0" style="font-size:13px;">${tasks.length} task(s) scheduled</p>
            </div>
        </div>
    `;

    if (tasks.length === 0) {
        box.innerHTML += `<div class="cal-empty-note">No tasks scheduled for this day.</div>`;
    } else {
        tasks.forEach(t => {
            const row = document.createElement("div");
            row.className = "day-task-row";
            const st = (t.status || "todo").toLowerCase();
            const pr = (t.priority || "medium").toLowerCase();
            row.innerHTML = `
                <div>
                    <div class="sd-task-title">${t.title}</div>
                    <div class="sd-task-meta">
                        <span class="badge-pill priority-${pr}">${pr.toUpperCase()}</span>
                        <span class="badge-pill status-${st}">${statusLabel(st)}</span>
                    </div>
                </div>
                <button class="btn-modal-save" style="padding:6px 12px; font-size:12px;" onclick="openEditModal(${t.id})">Edit</button>
            `;
            box.appendChild(row);
        });
    }

    container.appendChild(box);
}

function statusLabel(st) {
    if (st === "progress") return "In Progress";
    if (st === "done") return "Done";
    return "To Do";
}

function renderSelectedDatePanel(map) {
    const key = toDateKey(selectedDate);
    const tasks = map[key] || [];

    document.getElementById("selectedDateTitle").textContent =
        `${selectedDate.getDate()} ${monthNames[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
    document.getElementById("selectedDateSub").textContent =
        `${weekdayNames[selectedDate.getDay()]} • ${tasks.length} Task${tasks.length === 1 ? "" : "s"}`;

    const list = document.getElementById("selectedDateTasks");
    list.innerHTML = "";

    if (tasks.length === 0) {
        list.innerHTML = `<div class="cal-empty-note">No tasks for this date.<br>Click Add Task below to schedule one.</div>`;
        return;
    }

    tasks.forEach(t => {
        const st = (t.status || "todo").toLowerCase();
        const pr = (t.priority || "medium").toLowerCase();

        const item = document.createElement("div");
        item.className = "sd-task-item";
        item.innerHTML = `
            <div class="sd-task-left">
                <button class="task-check-circle ${st === "done" ? "done" : ""}" title="Toggle Done" onclick="toggleTaskDone(${t.id})">
                    <i class="fas fa-check"></i>
                </button>
                <div>
                    <p class="sd-task-title">${t.title}</p>
                    <div class="sd-task-meta">
                        <span class="badge-pill priority-${pr}">${pr.charAt(0).toUpperCase() + pr.slice(1)}</span>
                        <span class="badge-pill status-${st}">${statusLabel(st)}</span>
                    </div>
                </div>
            </div>
            <div class="sd-task-actions">
                <button class="icon-action-btn" title="Edit" onclick="openEditModal(${t.id})"><i class="fas fa-pencil-alt"></i></button>
                <button class="icon-action-btn delete" title="Delete" onclick="deleteTask(${t.id})"><i class="fas fa-trash-alt"></i></button>
            </div>
        `;
        list.appendChild(item);
    });
}

function renderUpcomingTasks() {
    const list = document.getElementById("upcomingTasksList");
    list.innerHTML = "";

    const todayKey = toDateKey(new Date());
    const upcoming = allTasks
        .map(t => ({ ...t, _dateKey: getTaskDateKey(t) }))
        .filter(t => t._dateKey >= todayKey && (t.status || "todo") !== "done")
        .sort((a, b) => a._dateKey.localeCompare(b._dateKey))
        .slice(0, 5);

    if (upcoming.length === 0) {
        list.innerHTML = `<div class="cal-empty-note">No upcoming tasks.</div>`;
        return;
    }

    upcoming.forEach(t => {
        const d = parseKey(t._dateKey);
        const pr = (t.priority || "medium").toLowerCase();
        const item = document.createElement("div");
        item.className = "upcoming-item";
        item.innerHTML = `
            <div class="upcoming-left">
                <div class="up-date-box">
                    <span class="up-day">${d.getDate()}</span>
                    <span class="up-mon">${shortMonths[d.getMonth()]}</span>
                </div>
                <div>
                    <p class="up-task-title">${t.title}</p>
                    <span class="badge-pill priority-${pr}">${pr.charAt(0).toUpperCase() + pr.slice(1)}</span>
                </div>
            </div>
            <i class="fas fa-chevron-right" style="color:#b0adbc; font-size:12px;"></i>
        `;
        item.addEventListener("click", () => {
            selectedDate = new Date(d);
            currentPeriodDate = new Date(d);
            viewMode = "day";
            updateViewButtons();
            renderAll();
        });
        list.appendChild(item);
    });
}

function openAddModal() {
    document.getElementById("modalTitle").textContent = "Add New Task";
    document.getElementById("modalTaskId").value = "";
    document.getElementById("modalTaskTitle").value = "";
    document.getElementById("modalTaskDate").value = toDateKey(selectedDate);
    document.getElementById("modalTaskPriority").value =
        (userSettings.default_task_priority || "medium").toLowerCase();
    document.getElementById("modalTaskStatus").value =
        (userSettings.default_task_status || "todo").toLowerCase();
    document.getElementById("taskModalOverlay").classList.add("open");
}

function openEditModal(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;
    document.getElementById("modalTitle").textContent = "Edit Task";
    document.getElementById("modalTaskId").value = task.id;
    document.getElementById("modalTaskTitle").value = task.title;
    document.getElementById("modalTaskDate").value = getTaskDateKey(task);
    document.getElementById("modalTaskPriority").value = (task.priority || "medium").toLowerCase();
    document.getElementById("modalTaskStatus").value = (task.status || "todo").toLowerCase();
    document.getElementById("taskModalOverlay").classList.add("open");
}

function closeModal() {
    document.getElementById("taskModalOverlay").classList.remove("open");
}

document.getElementById("closeModalBtn").addEventListener("click", closeModal);
document.getElementById("cancelModalBtn").addEventListener("click", closeModal);
document.getElementById("taskModalOverlay").addEventListener("click", function(e) {
    if (e.target === this) closeModal();
});

document.getElementById("calTaskForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    const id = document.getElementById("modalTaskId").value;
    const title = document.getElementById("modalTaskTitle").value.trim();
    const due_date = document.getElementById("modalTaskDate").value;
    const priority = document.getElementById("modalTaskPriority").value;
    const status = document.getElementById("modalTaskStatus").value;

    if (!title || !due_date) return;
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
            await loadUserAndTasks();
        } else {
            const errData = await res.json().catch(() => ({}));
            alert("Failed to save task: " + (errData.detail || res.status));
        }
    } catch (err) {
        alert("Server error while saving task");
    }
});

async function deleteTask(id) {
    if (!confirm("Delete this task?")) return;
    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, {
            method: "DELETE",
            headers: authHeaders
        });
        if (res.ok) await loadUserAndTasks();
    } catch (err) {
        alert("Failed to delete task");
    }
}

async function toggleTaskDone(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;
    const newStatus = (task.status === "done") ? "todo" : "done";
    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, {
            method: "PUT",
            headers: authHeaders,
            body: JSON.stringify({ status: newStatus })
        });
        if (res.ok) await loadUserAndTasks();
    } catch (err) {
        console.error(err);
    }
}

function updateViewButtons() {
    document.querySelectorAll(".view-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.view === viewMode);
    });
}

document.querySelectorAll(".view-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        viewMode = btn.dataset.view;
        updateViewButtons();
        renderAll();
    });
});

document.getElementById("prevPeriodBtn").addEventListener("click", () => {
    if (viewMode === "month") {
        currentPeriodDate.setMonth(currentPeriodDate.getMonth() - 1);
    } else if (viewMode === "week") {
        currentPeriodDate.setDate(currentPeriodDate.getDate() - 7);
        selectedDate = new Date(currentPeriodDate);
    } else {
        currentPeriodDate.setDate(currentPeriodDate.getDate() - 1);
        selectedDate = new Date(currentPeriodDate);
    }
    renderAll();
});

document.getElementById("nextPeriodBtn").addEventListener("click", () => {
    if (viewMode === "month") {
        currentPeriodDate.setMonth(currentPeriodDate.getMonth() + 1);
    } else if (viewMode === "week") {
        currentPeriodDate.setDate(currentPeriodDate.getDate() + 7);
        selectedDate = new Date(currentPeriodDate);
    } else {
        currentPeriodDate.setDate(currentPeriodDate.getDate() + 1);
        selectedDate = new Date(currentPeriodDate);
    }
    renderAll();
});

document.getElementById("todayBtn").addEventListener("click", () => {
    currentPeriodDate = new Date();
    selectedDate = new Date();
    renderAll();
});

document.getElementById("topNewTaskBtn").addEventListener("click", openAddModal);
document.getElementById("addTaskForDateBtn").addEventListener("click", openAddModal);

document.getElementById("calSearchInput").addEventListener("input", function() {
    const q = this.value.toLowerCase().trim();
    if (!q) {
        renderAll();
        return;
    }
    const filtered = allTasks.filter(t => t.title.toLowerCase().includes(q));
    const map = {};
    filtered.forEach(t => {
        const key = getTaskDateKey(t);
        if (!map[key]) map[key] = [];
        map[key].push(t);
    });
    renderSelectedDatePanel(map);
});



loadUserAndTasks();