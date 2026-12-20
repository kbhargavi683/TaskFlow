// ======================================
// 1. CONFIGURATION & AUTH CHECK
// ======================================
const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");

if (!token) {
    window.location.href = "/app/login.html";
}

const userStr = localStorage.getItem("taskflow_user");
const user = userStr ? JSON.parse(userStr) : null;

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let userSettings = {
    language: "en-US",
    date_format: "DD/MM/YYYY",
    week_start: "Monday",
    default_task_status: "todo",
    task_sorting: "due_date",
    sorting_order: "asc",
    default_task_priority: "medium",
    auto_save: true,
    confirm_delete: true,
    show_completed: true
};

// ======================================
// 2. GET HTML ELEMENTS
// ======================================
const todoForm = document.getElementById("todoForm");
const todoUserInput = document.getElementById("todoUserInput");
const todoPriorityInput = document.getElementById("todoPriorityInput");
const todoItemsContainer = document.getElementById("todoItemsContainer");
const inProgressContainer = document.getElementById("inProgressContainer");
const doneContainer = document.getElementById("doneContainer");
const searchInput = document.getElementById("searchInput");
const addTaskBtn = document.getElementById("addTaskBtn");

let todoList = [];

// ======================================
// 3. TRANSLATIONS
// ======================================
const translations = {
    "en-US": {
        welcomeBack: "WELCOME BACK", myDashboard: "My Dashboard",
        welcomeDesc: "Organize your day and get things done.",
        totalTasks: "Total Tasks", inProgress: "In Progress", completed: "Completed",
        createNewTask: "Create New Task", createTaskSub: "Add something you want to accomplish today.",
        taskPlaceholder: "What needs to be done?", defaultPriority: "Default Priority",
        add: "Add", toDo: "To Do", done: "Done", calendar: "Calendar",
        productivity: "Productivity", completedTasksSub: "Your completed tasks",
        noTodo: "No tasks to do", noProgress: "No tasks in progress", noDone: "No completed tasks",
        personalTask: "Personal productivity task",
        startCompleting: "Start completing your tasks!",
        greatProgress: "Great progress! Keep going!",
        amazingAll: "Amazing! All tasks completed!",
        deleteConfirm: "Are you sure you want to delete this task?"
    },
    "te-IN": {
        welcomeBack: "తిరిగి స్వాగతం", myDashboard: "నా డాష్‌బోర్డ్",
        welcomeDesc: "మీ రోజును ప్లాన్ చేయండి, పనులు పూర్తి చేయండి.",
        totalTasks: "మొత్తం పనులు", inProgress: "జరుగుతున్నవి", completed: "పూర్తయినవి",
        createNewTask: "కొత్త పని సృష్టించండి", createTaskSub: "ఈ రోజు చేయాల్సిన పనిని జోడించండి.",
        taskPlaceholder: "ఏమి చేయాలి?", defaultPriority: "డిఫాల్ట్ ప్రాధాన్యత",
        add: "జోడించు", toDo: "చేయాల్సినవి", done: "పూర్తయింది", calendar: "క్యాలెండర్",
        productivity: "ఉత్పాదకత", completedTasksSub: "మీరు పూర్తి చేసిన పనులు",
        noTodo: "చేయాల్సిన పనులు లేవు", noProgress: "జరుగుతున్న పనులు లేవు", noDone: "పూర్తయిన పనులు లేవు",
        personalTask: "వ్యక్తిగత ఉత్పాదకత పని",
        startCompleting: "మీ పనులను పూర్తి చేయడం ప్రారంభించండి!",
        greatProgress: "మంచి ప్రగతి! కొనసాగించండి!",
        amazingAll: "అద్భుతం! అన్ని పనులు పూర్తయ్యాయి!",
        deleteConfirm: "ఈ పనిని తొలగించాలని ఖచ్చితంగా అనుకుంటున్నారా?"
    },
    "hi-IN": {
        welcomeBack: "वापसी पर स्वागत है", myDashboard: "मेरा डैशबोर्ड",
        welcomeDesc: "अपने दिन की योजना बनाएं और काम पूरा करें।",
        totalTasks: "कुल कार्य", inProgress: "प्रगति में", completed: "पूर्ण",
        createNewTask: "नया कार्य बनाएं", createTaskSub: "आज कुछ पूरा करने के लिए जोड़ें।",
        taskPlaceholder: "क्या करना है?", defaultPriority: "डिफ़ॉल्ट प्राथमिकता",
        add: "जोड़ें", toDo: "करना है", done: "हो गया", calendar: "कैलेंडर",
        productivity: "उत्पादकता", completedTasksSub: "आपके पूर्ण किए गए कार्य",
        noTodo: "कोई कार्य नहीं", noProgress: "कोई कार्य प्रगति में नहीं", noDone: "कोई पूर्ण कार्य नहीं",
        personalTask: "व्यक्तिगत उत्पादकता कार्य",
        startCompleting: "अपने कार्य पूरे करना शुरू करें!",
        greatProgress: "बढ़िया प्रगति! जारी रखें!",
        amazingAll: "शानदार! सभी कार्य पूर्ण!",
        deleteConfirm: "क्या आप वाकई इस कार्य को हटाना चाहते हैं?"
    }
};

function t(key) {
    const lang = userSettings.language || "en-US";
    return (translations[lang] && translations[lang][key]) || translations["en-US"][key] || key;
}

function applyTranslations() {
    const welcomeEl = document.getElementById("welcomeText") || document.querySelector(".welcome-text");
    if (welcomeEl && user) welcomeEl.textContent = `${t("welcomeBack")}, ${user.name.toUpperCase()}!`;

    const titleEl = document.getElementById("welcomeTitle") || document.querySelector(".welcome-section h2");
    if (titleEl) titleEl.textContent = t("myDashboard");

    const descEl = document.getElementById("welcomeDesc") || document.querySelector(".welcome-description");
    if (descEl) descEl.textContent = t("welcomeDesc");

    const summaryLabels = document.querySelectorAll(".summary-card p");
    if (summaryLabels.length >= 3) {
        summaryLabels[0].textContent = t("totalTasks");
        summaryLabels[1].textContent = t("inProgress");
        summaryLabels[2].textContent = t("completed");
    }

    const createTitle = document.querySelector(".create-task-section .section-title h4");
    if (createTitle) createTitle.textContent = t("createNewTask");
    const createSub = document.querySelector(".create-task-section .section-title p");
    if (createSub) createSub.textContent = t("createTaskSub");

    if (todoUserInput) todoUserInput.placeholder = t("taskPlaceholder");
    if (addTaskBtn) addTaskBtn.innerHTML = `<i class="fas fa-plus"></i> ${t("add")}`;

    const colHeadings = document.querySelectorAll(".column-heading h5");
    if (colHeadings.length >= 3) {
        colHeadings[0].textContent = t("toDo");
        colHeadings[1].textContent = t("inProgress");
        colHeadings[2].textContent = t("done");
    }

    const calTitle = document.querySelector(".calendar-card h5");
    if (calTitle) calTitle.textContent = t("calendar");
    const prodTitle = document.querySelector(".productivity-card h5");
    if (prodTitle) prodTitle.textContent = t("productivity");
    const prodSub = document.querySelector(".productivity-card p");
    if (prodSub) prodSub.textContent = t("completedTasksSub");
}

// ======================================
// 4. LOAD SETTINGS & NAVBAR IMAGE
// ======================================
async function loadUserSettings() {
    const localSettings = localStorage.getItem("taskflow_settings");
    if (localSettings) {
        try { userSettings = { ...userSettings, ...JSON.parse(localSettings) }; } catch (e) {}
    }

    try {
        const response = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (response.ok) {
            const data = await response.json();
            userSettings = {
                ...userSettings,
                language: data.language || userSettings.language,
                date_format: data.date_format || userSettings.date_format,
                week_start: data.week_start || userSettings.week_start,
                default_task_status: data.default_task_status || userSettings.default_task_status,
                task_sorting: data.task_sorting || userSettings.task_sorting,
                sorting_order: data.sorting_order || userSettings.sorting_order,
                default_task_priority: data.default_task_priority || userSettings.default_task_priority,
                auto_save: data.auto_save !== false,
                confirm_delete: data.confirm_delete !== false,
                show_completed: data.show_completed !== false
            };
            localStorage.setItem("taskflow_settings", JSON.stringify(userSettings));

            const navImg = document.getElementById("navProfileImage");
            if (navImg) {
                if (data.profile_image) {
                    navImg.src = `http://127.0.0.1:8000${data.profile_image}?t=${Date.now()}`;
                    navImg.style.backgroundColor = "transparent";
                    navImg.style.padding = "0";
                } else {
                    navImg.src = "https://cdn-icons-png.flaticon.com/512/64/64572.png";
                    navImg.style.backgroundColor = "#f0edff";
                    navImg.style.padding = "3px";
                }
            }
        }
    } catch (error) { console.error("Failed to load settings:", error); }

    applyTranslations();
    updateDefaultPriorityUI();
}

function updateDefaultPriorityUI() {
    if (!todoPriorityInput) return;
    const defPrio = (userSettings.default_task_priority || "medium").toLowerCase();
    const firstOption = todoPriorityInput.querySelector('option[value=""]');
    if (firstOption) firstOption.textContent = `${t("defaultPriority")} (${defPrio.charAt(0).toUpperCase() + defPrio.slice(1)})`;
    todoPriorityInput.classList.remove("default-low", "default-medium", "default-high");
    todoPriorityInput.classList.add(`default-${defPrio}`);
}

// ======================================
// 5. DATE FORMAT & SORTING
// ======================================
function formatUserDate(dateStr) {
    if (!dateStr) return "";
    let d;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))) {
        const [y, m, day] = String(dateStr).split("-").map(Number);
        d = new Date(y, m - 1, day);
    } else {
        d = new Date(dateStr);
    }
    if (isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    if (userSettings.date_format === "MM/DD/YYYY") return `${month}/${day}/${year}`;
    if (userSettings.date_format === "YYYY-MM-DD") return `${year}-${month}-${day}`;
    return `${day}/${month}/${year}`;
}

function sortTasksBySettings(tasks) {
    const prioRank = { high: 3, medium: 2, low: 1 };
    const dir = userSettings.sorting_order === "desc" ? -1 : 1;
    return [...tasks].sort((a, b) => {
        if (userSettings.task_sorting === "priority") {
            const pa = prioRank[(a.priority || "medium").toLowerCase()] || 2;
            const pb = prioRank[(b.priority || "medium").toLowerCase()] || 2;
            return (pa - pb) * dir;
        }
        if (userSettings.task_sorting === "title") return a.title.localeCompare(b.title) * dir;
        if (userSettings.task_sorting === "due_date") {
            const da = a.due_date || "9999-12-31";
            const db = b.due_date || "9999-12-31";
            return da.localeCompare(db) * dir;
        }
        return (new Date(a.created_at) - new Date(b.created_at)) * dir;
    });
}

// ======================================
// 6. FETCH TASKS
// ======================================
async function fetchTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`, { headers: authHeaders });
        if (response.status === 401) {
            localStorage.removeItem("taskflow_token");
            window.location.href = "/app/login.html";
            return;
        }
        todoList = await response.json();
        displayTodos();
    } catch (error) {
        console.error("Error fetching tasks:", error);
    }
}

// ======================================
// 7. CREATE TASK CARD
// ======================================
function createAndAppendTodo(todo, mode) {
    mode = mode || "own";
    const isAssignedToMe = mode === "assigned-to-me";
    const isAssignedByMe = mode === "assigned-by-me";
    const isTeamTask = isAssignedToMe || isAssignedByMe;

    const prio = (todo.priority || "medium").toLowerCase();

    const taskCard = document.createElement("div");
    taskCard.classList.add("task-card", `priority-${prio}`);
    if (isAssignedByMe) taskCard.classList.add("assigned-by-me-card");
    if (isAssignedToMe) taskCard.classList.add("assigned-to-me-card");

    const taskHeader = document.createElement("div");
    taskHeader.classList.add("task-card-header");

    const taskHeading = document.createElement("h6");
    taskHeading.textContent = todo.title;
    taskHeader.appendChild(taskHeading);

    if (!isAssignedToMe) {
        const deleteButton = document.createElement("button");
        deleteButton.classList.add("delete-task");
        deleteButton.innerHTML = '<i class="fas fa-trash-alt"></i>';
        deleteButton.onclick = () => deleteTodo(todo.id);
        taskHeader.appendChild(deleteButton);
    }

    taskCard.appendChild(taskHeader);

    if (todo.team_name || isTeamTask) {
        const teamBadge = document.createElement("div");
        teamBadge.className = "team-task-badge-row";
        let badgeHtml = "";
        if (todo.team_name) badgeHtml += `<span class="team-task-badge"><i class="fas fa-users"></i> ${todo.team_name}</span>`;
        if (isAssignedToMe && todo.assigned_by_name) badgeHtml += `<span class="assigned-by-line"><i class="fas fa-user-edit"></i> Assigned by ${todo.assigned_by_name}</span>`;
        if (isAssignedByMe && todo.assigned_to_name) badgeHtml += `<span class="assigned-to-line"><i class="fas fa-user-check"></i> Assigned to ${todo.assigned_to_name}</span>`;
        teamBadge.innerHTML = badgeHtml;
        taskCard.appendChild(teamBadge);
    }

    // Completion status pill (leader view only)
    if (isAssignedByMe) {
        const st = (todo.status || "todo").toLowerCase();
        const statusPill = document.createElement("div");
        statusPill.className = "assigned-task-status-row";
        const stLabel = st === "done" ? "Completed" : st === "progress" ? "In Progress" : "Not Started";
        statusPill.innerHTML = `<span class="assigned-status-pill ${st}">${stLabel}</span>`;
        taskCard.appendChild(statusPill);
    }

    const prioRow = document.createElement("div");
    prioRow.className = "task-priority-row";

    const priorityBadge = document.createElement("span");
    priorityBadge.classList.add("priority-badge", prio);
    priorityBadge.innerHTML = `<i class="fas fa-flag"></i> ${prio.toUpperCase()}`;
    prioRow.appendChild(priorityBadge);

    const prioSelect = document.createElement("select");
    prioSelect.className = `task-priority-select ${prio}`;
    [{ value: "low", text: "Low" }, { value: "medium", text: "Medium" }, { value: "high", text: "High" }].forEach(opt => {
        const optionElement = document.createElement("option");
        optionElement.value = opt.value;
        optionElement.textContent = opt.text;
        if (prio === opt.value) optionElement.selected = true;
        prioSelect.appendChild(optionElement);
    });
    prioSelect.onchange = (e) => updateTaskPriority(todo.id, e.target.value);
    prioRow.appendChild(prioSelect);
    taskCard.appendChild(prioRow);

    const taskDescription = document.createElement("p");
    taskDescription.classList.add("task-description");
    taskDescription.textContent = isAssignedToMe
        ? "Team task assigned to you"
        : isAssignedByMe
        ? "Task you assigned to a team member"
        : t("personalTask");
    taskCard.appendChild(taskDescription);

    const statusSelect = document.createElement("select");
    statusSelect.classList.add("task-status-select");
    [{ value: "todo", text: t("toDo") }, { value: "progress", text: t("inProgress") }, { value: "done", text: t("done") }].forEach(opt => {
        const optionElement = document.createElement("option");
        optionElement.value = opt.value;
        optionElement.textContent = opt.text;
        if (todo.status === opt.value) optionElement.selected = true;
        statusSelect.appendChild(optionElement);
    });
    statusSelect.onchange = (e) => updateTaskStatus(todo.id, e.target.value);
    taskCard.appendChild(statusSelect);

    const taskDate = document.createElement("p");
    taskDate.classList.add("task-date");
    const dateForDisplay = todo.due_date || todo.created_at;
    taskDate.innerHTML = `<i class="far fa-calendar-alt"></i> ${formatUserDate(dateForDisplay)}`;
    taskCard.appendChild(taskDate);

    return taskCard;
}

// ======================================
// 8. DISPLAY TASKS (SPLIT LOGIC)
// ======================================
function displayTodos() {
    todoItemsContainer.innerHTML = "";
    inProgressContainer.innerHTML = "";
    doneContainer.innerHTML = "";

    const teamContainer = document.getElementById("teamTasksContainer");
    const teamSection = document.getElementById("teamTasksSection");
    const assignedByMeContainer = document.getElementById("assignedByMeContainer");
    const assignedByMeSection = document.getElementById("assignedByMeSection");
    if (teamContainer) teamContainer.innerHTML = "";
    if (assignedByMeContainer) assignedByMeContainer.innerHTML = "";

    let todoCount = 0, progressCount = 0, doneCount = 0;
    const searchValue = (searchInput ? searchInput.value : "").toLowerCase().trim();
    const sortedTasks = sortTasksBySettings(todoList);

    const myId = user ? Number(user.id) : null;

    const ownTasks = sortedTasks.filter(t => {
        const uid = Number(t.user_id);
        const aid = t.assigned_to ? Number(t.assigned_to) : null;
        return uid === myId && (!aid || aid === myId);
    });

    const assignedToMe = sortedTasks.filter(t => {
        const uid = Number(t.user_id);
        const aid = t.assigned_to ? Number(t.assigned_to) : null;
        return aid === myId && uid !== myId;
    });

    const assignedByMe = sortedTasks.filter(t => {
        const uid = Number(t.user_id);
        const aid = t.assigned_to ? Number(t.assigned_to) : null;
        return uid === myId && aid && aid !== myId;
    });

    ownTasks.forEach(todo => {
        if (!todo.title.toLowerCase().includes(searchValue)) return;
        if (userSettings.show_completed === false && todo.status === "done") return;

        const taskCard = createAndAppendTodo(todo, "own");
        if (todo.status === "todo") { todoItemsContainer.appendChild(taskCard); todoCount++; }
        else if (todo.status === "progress") { inProgressContainer.appendChild(taskCard); progressCount++; }
        else if (todo.status === "done") { doneContainer.appendChild(taskCard); doneCount++; }
    });

    if (todoCount === 0) showEmptyMessage(todoItemsContainer, t("noTodo"));
    if (progressCount === 0) showEmptyMessage(inProgressContainer, t("noProgress"));
    if (doneCount === 0) showEmptyMessage(doneContainer, t("noDone"));

    if (teamContainer && teamSection) {
        const filtered = assignedToMe.filter(t => {
            if (!t.title.toLowerCase().includes(searchValue)) return false;
            if (userSettings.show_completed === false && t.status === "done") return false;
            return true;
        });
        if (filtered.length > 0) {
            teamSection.classList.remove("d-none");
            filtered.forEach(todo => teamContainer.appendChild(createAndAppendTodo(todo, "assigned-to-me")));
        } else {
            teamSection.classList.add("d-none");
        }
    }

    if (assignedByMeContainer && assignedByMeSection) {
        const filtered = assignedByMe.filter(t => {
            if (!t.title.toLowerCase().includes(searchValue)) return false;
            if (userSettings.show_completed === false && t.status === "done") return false;
            return true;
        });
        if (filtered.length > 0) {
            assignedByMeSection.classList.remove("d-none");
            filtered.forEach(todo => assignedByMeContainer.appendChild(createAndAppendTodo(todo, "assigned-by-me")));
        } else {
            assignedByMeSection.classList.add("d-none");
        }
    }

    const boardTasks = [...ownTasks, ...assignedToMe];
    const boardProgress = boardTasks.filter(x => x.status === "progress").length;
    const boardDone = boardTasks.filter(x => x.status === "done").length;

    document.getElementById("todoCount").textContent = todoCount;
    document.getElementById("inProgressCount").textContent = progressCount;
    document.getElementById("doneCount").textContent = doneCount;
    document.getElementById("totalCount").textContent = boardTasks.length;
    document.getElementById("progressCount").textContent = boardProgress;
    document.getElementById("completedCount").textContent = boardDone;

    updateProductivity(boardTasks);
}

function showEmptyMessage(container, message) {
    const emptyMessage = document.createElement("p");
    emptyMessage.classList.add("task-empty");
    emptyMessage.textContent = message;
    container.appendChild(emptyMessage);
}

// ======================================
// 9. ADD NEW TASK
// ======================================
todoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = todoUserInput.value.trim();
    if (!title) return;

    const bodyData = { title: title };
    if (todoPriorityInput && todoPriorityInput.value) bodyData.priority = todoPriorityInput.value;

    try {
        const response = await fetch(`${API_URL}/tasks`, {
            method: "POST", headers: authHeaders, body: JSON.stringify(bodyData)
        });
        if (response.ok) {
            todoUserInput.value = "";
            if (todoPriorityInput) todoPriorityInput.value = "";
            fetchTasks();
        }
    } catch (error) { alert("Failed to add task"); }
});

// ======================================
// 10. DELETE, UPDATE STATUS/PRIORITY
// ======================================
async function deleteTodo(todoId) {
    if (userSettings.confirm_delete !== false) {
        if (!confirm(t("deleteConfirm"))) return;
    }
    try {
        const response = await fetch(`${API_URL}/tasks/${todoId}`, { method: "DELETE", headers: authHeaders });
        if (response.ok) fetchTasks();
        else alert("You can only delete tasks you created");
    } catch (error) { alert("Failed to delete task"); }
}

async function updateTaskStatus(todoId, newStatus) {
    try {
        const response = await fetch(`${API_URL}/tasks/${todoId}`, {
            method: "PUT", headers: authHeaders, body: JSON.stringify({ status: newStatus })
        });
        if (response.ok) fetchTasks();
    } catch (error) { alert("Failed to update task"); }
}

async function updateTaskPriority(todoId, newPriority) {
    try {
        const response = await fetch(`${API_URL}/tasks/${todoId}`, {
            method: "PUT", headers: authHeaders, body: JSON.stringify({ priority: newPriority })
        });
        if (response.ok) fetchTasks();
    } catch (error) { alert("Failed to update priority"); }
}

// ======================================
// 11. SEARCH & PRODUCTIVITY
// ======================================
if (searchInput) searchInput.addEventListener("input", () => displayTodos());

function updateProductivity(boardTasksArg) {
    const boardTasks = Array.isArray(boardTasksArg) ? boardTasksArg : todoList;
    const total = boardTasks.length;
    const completed = boardTasks.filter(item => item.status === "done").length;
    let percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById("productivityBar").style.width = percentage + "%";
    document.getElementById("productivityPercentage").textContent = percentage + "%";

    const message = document.getElementById("productivityMessage");
    if (percentage === 100 && total > 0) message.textContent = t("amazingAll");
    else if (percentage >= 50) message.textContent = t("greatProgress");
    else message.textContent = t("startCompleting");
}

// ======================================
// 12. CALENDAR & INIT
// ======================================
const calendarGrid = document.getElementById("calendarGrid");
const calendarMonth = document.getElementById("calendarMonth");
let currentCalendarDate = new Date();

function getWeekStartIndex() {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const idx = days.indexOf(userSettings.week_start);
    return idx >= 0 ? idx : 1;
}

function displayCalendar() {
    if (!calendarGrid) return;
    calendarGrid.innerHTML = "";
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    calendarMonth.textContent = currentCalendarDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    const dayNames = ["S", "M", "T", "W", "T", "F", "S"];
    const startIdx = getWeekStartIndex();
    for (let i = 0; i < 7; i++) {
        const el = document.createElement("div");
        el.classList.add("calendar-day");
        el.textContent = dayNames[(startIdx + i) % 7];
        calendarGrid.appendChild(el);
    }

    const firstDay = new Date(year, month, 1).getDay();
    const offset = (firstDay - startIdx + 7) % 7;
    const totalDays = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < offset; i++) {
        const el = document.createElement("div");
        el.classList.add("calendar-date", "empty");
        calendarGrid.appendChild(el);
    }

    for (let day = 1; day <= totalDays; day++) {
        const el = document.createElement("div");
        el.classList.add("calendar-date");
        el.textContent = day;
        const today = new Date();
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) el.classList.add("today");
        calendarGrid.appendChild(el);
    }
}

document.getElementById("previousMonth").onclick = () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    displayCalendar();
};
document.getElementById("nextMonth").onclick = () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    displayCalendar();
};

(async function initDashboard() {
    await loadUserSettings();
    const todayDateEl = document.getElementById("todayDate");
    if (todayDateEl) todayDateEl.textContent = formatUserDate(new Date());
    await fetchTasks();
    displayCalendar();
})();