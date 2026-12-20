// ======================================
// TEAMS PAGE LOGIC
// ======================================
const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let teams = [];
let currentUser = null;

function showToastSafe(msg, type) {
    if (window.showTaskFlowToast) {
        window.showTaskFlowToast(msg, type);
    } else {
        alert(msg);
    }
}

function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, s => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[s]);
}

// ---------- Load ----------
async function loadTeamsPage() {
    document.getElementById("teamsSkeleton").classList.remove("d-none");
    document.getElementById("teamsListWrap").classList.add("d-none");
    document.getElementById("teamsEmptyState").classList.add("d-none");

    try {
        const meRes = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (meRes.ok) {
            currentUser = await meRes.json();
            const navImg = document.getElementById("navProfileImage");
            if (navImg && currentUser.profile_image) {
                navImg.src = `http://127.0.0.1:8000${currentUser.profile_image}?t=${Date.now()}`;
                navImg.style.backgroundColor = "transparent";
                navImg.style.padding = "0";
            }
        }

        const teamsRes = await fetch(`${API_URL}/teams`, { headers: authHeaders });
        if (teamsRes.ok) teams = await teamsRes.json();

        setTimeout(() => {
            document.getElementById("teamsSkeleton").classList.add("d-none");
            renderAll();
        }, 250);
    } catch (err) {
        console.error("Teams load error:", err);
        showToastSafe("Failed to load teams", "error");
        document.getElementById("teamsSkeleton").classList.add("d-none");
    }
}

function renderAll() {
    const search = (document.getElementById("teamSearchInput").value || "").toLowerCase().trim();
    const filtered = teams.filter(t => !search || t.name.toLowerCase().includes(search));

    // Stats (use all teams, not filtered)
    let totalMembers = 0, totalTasks = 0;
    teams.forEach(t => {
        totalMembers += t.stats.total_members;
        totalTasks += t.stats.total_tasks;
    });
    document.getElementById("statTotalTeams").textContent = teams.length;
    document.getElementById("statTotalMembers").textContent = totalMembers;
    document.getElementById("statTotalTasks").textContent = totalTasks;

    document.getElementById("teamsCountLabel").textContent = `${filtered.length} team${filtered.length === 1 ? "" : "s"}`;

    if (teams.length === 0) {
        document.getElementById("teamsEmptyState").classList.remove("d-none");
        document.getElementById("teamsListWrap").classList.add("d-none");
        return;
    }

    document.getElementById("teamsEmptyState").classList.add("d-none");
    document.getElementById("teamsListWrap").classList.remove("d-none");

    const list = document.getElementById("teamsList");
    list.innerHTML = "";

    if (filtered.length === 0) {
        list.innerHTML = `<div class="teams-empty-card"><h3>No teams match your search</h3><p>Try a different team name.</p></div>`;
        return;
    }

    filtered.forEach(team => list.appendChild(buildTeamCard(team)));
}

function buildTeamCard(team) {
    const card = document.createElement("div");
    card.className = "team-card";
    card.dataset.teamId = team.id;

    // Members chips
    const memberChips = team.members.map(m => {
        const canRemove = team.is_leader && m.user_id !== team.leader_id;
        return `
            <span class="team-member-chip ${m.role}">
                <span class="role-dot"></span>
                ${escapeHtml(m.name)} ${m.role === "leader" ? "(Leader)" : ""}
                ${canRemove ? `<button class="remove-member-btn" data-member-id="${m.user_id}" title="Remove member"><i class="fas fa-times"></i></button>` : ""}
            </span>
        `;
    }).join("");

    // Progress rows
    const progressRows = team.progress.map(p => {
        const total = p.total || 0;
        const done = p.done || 0;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return `
            <div class="progress-row">
                <span class="pr-name">${escapeHtml(p.name)}</span>
                <div class="pr-track"><div class="pr-fill" style="width:${pct}%;"></div></div>
                <span class="pr-count">${done}/${total}</span>
            </div>
        `;
    }).join("") || `<div class="text-muted" style="font-size:12px;">No tasks assigned yet</div>`;

    const actionButtons = team.is_leader ? `
        <button class="team-action-btn primary" data-action="add-member"><i class="fas fa-user-plus"></i> Add Member</button>
        <button class="team-action-btn soft" data-action="assign-task"><i class="fas fa-paper-plane"></i> Assign Task</button>
        <button class="team-action-btn danger" data-action="delete-team"><i class="fas fa-trash-alt"></i> Delete Team</button>
    ` : `
        <span class="text-muted" style="font-size:12px; font-style:italic;">You are a member of this team. See assigned tasks on your Dashboard.</span>
    `;

    card.innerHTML = `
        <div class="team-card-head">
            <div class="team-card-title-block">
                <h3 class="team-card-name"><i class="fas fa-users"></i> ${escapeHtml(team.name)}</h3>
                <span class="team-role-badge ${team.is_leader ? "leader" : "member"}">${team.is_leader ? "Leader" : "Member"}</span>
            </div>
            <span class="team-id-pill" data-copy-id="${team.id}" title="Click to copy Team ID"><i class="far fa-copy"></i> Team ID: ${team.id}</span>
        </div>
        <div class="team-meta-line">
            ${team.stats.total_members} member${team.stats.total_members === 1 ? "" : "s"} • ${team.stats.total_tasks} task${team.stats.total_tasks === 1 ? "" : "s"} (${team.stats.done_tasks} done)
        </div>
        <div class="team-members-block">
            <span class="team-members-label">Members</span>
            <div class="team-members-list">${memberChips}</div>
        </div>
        <div class="team-progress-block">
            <div class="team-progress-title">Member Progress <span>${team.stats.done_tasks}/${team.stats.total_tasks} done</span></div>
            ${progressRows}
        </div>
        <div class="team-actions">${actionButtons}</div>
    `;

    // Copy team ID
    const idPill = card.querySelector("[data-copy-id]");
    if (idPill) {
        idPill.addEventListener("click", () => {
            navigator.clipboard.writeText(String(team.id)).then(() => {
                showToastSafe(`Team ID ${team.id} copied to clipboard`, "success");
            }).catch(() => {
                showToastSafe(`Team ID: ${team.id}`, "info");
            });
        });
    }

    // Remove member
    card.querySelectorAll(".remove-member-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const memberId = Number(btn.dataset.memberId);
            removeMember(team.id, memberId);
        });
    });

    // Action buttons
    const addBtn = card.querySelector('[data-action="add-member"]');
    const assignBtn = card.querySelector('[data-action="assign-task"]');
    const delBtn = card.querySelector('[data-action="delete-team"]');

    if (addBtn) addBtn.addEventListener("click", () => openAddMemberModal(team));
    if (assignBtn) assignBtn.addEventListener("click", () => openAssignTaskModal(team));
    if (delBtn) delBtn.addEventListener("click", () => deleteTeam(team.id, team.name));

    return card;
}

// ---------- Create Team ----------
document.getElementById("createTeamForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("teamNameInput");
    const name = nameInput.value.trim();
    if (!name) return;

    try {
        const res = await fetch(`${API_URL}/teams`, {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({ name })
        });
        const data = await res.json();
        if (res.ok) {
            showToastSafe(`Team "${name}" created! Team ID: ${data.team_id}`, "success");
            nameInput.value = "";
            loadTeamsPage();
        } else {
            showToastSafe(data.detail || "Failed to create team", "error");
        }
    } catch (err) {
        showToastSafe("Server error while creating team", "error");
    }
});

// ---------- Add Member Modal ----------
function openAddMemberModal(team) {
    document.getElementById("addMemberTeamId").value = team.id;
    document.getElementById("addMemberTeamLabel").textContent = `Team: ${team.name}`;
    document.getElementById("memberEmailInput").value = "";
    document.getElementById("addMemberModal").classList.add("open");
    setTimeout(() => document.getElementById("memberEmailInput").focus(), 50);
}

document.getElementById("addMemberForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const teamId = document.getElementById("addMemberTeamId").value;
    const email = document.getElementById("memberEmailInput").value.trim();
    if (!email) return;

    try {
        const res = await fetch(`${API_URL}/teams/${teamId}/members`, {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (res.ok) {
            showToastSafe(data.message || "Member added", "success");
            closeModal("addMemberModal");
            loadTeamsPage();
        } else {
            showToastSafe(data.detail || "Failed to add member", "error");
        }
    } catch (err) {
        showToastSafe("Server error", "error");
    }
});

// ---------- Assign Task Modal ----------
function openAssignTaskModal(team) {
    document.getElementById("assignTeamId").value = team.id;
    document.getElementById("assignTaskTeamLabel").textContent = `Team: ${team.name}`;
    document.getElementById("assignTitleInput").value = "";
    document.getElementById("assignDueDate").value = toDateKey(new Date());
    document.getElementById("assignPriority").value = "medium";

    // Populate members select (leader cannot be assigned tasks by themselves? Actually they can - allow all)
    const sel = document.getElementById("assignMemberSelect");
    sel.innerHTML = "";
    team.members.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m.user_id;
        opt.textContent = `${m.name} (${m.email})${m.role === "leader" ? " — Leader" : ""}`;
        sel.appendChild(opt);
    });

    document.getElementById("assignTaskModal").classList.add("open");
    setTimeout(() => document.getElementById("assignTitleInput").focus(), 50);
}

document.getElementById("assignTaskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const teamId = Number(document.getElementById("assignTeamId").value);
    const title = document.getElementById("assignTitleInput").value.trim();
    const assigned_to = Number(document.getElementById("assignMemberSelect").value);
    const due_date = document.getElementById("assignDueDate").value;
    const priority = document.getElementById("assignPriority").value;

    if (!title || !assigned_to || !due_date) {
        showToastSafe("Please fill all required fields", "error");
        return;
    }

    try {
        const res = await fetch(`${API_URL}/tasks`, {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
                title,
                team_id: teamId,
                assigned_to,
                due_date,
                priority,
                status: "todo"
            })
        });
        const data = await res.json();
        if (res.ok) {
            showToastSafe("Task assigned successfully!", "success");
            closeModal("assignTaskModal");
            loadTeamsPage();
        } else {
            showToastSafe(data.detail || "Failed to assign task", "error");
        }
    } catch (err) {
        showToastSafe("Server error", "error");
    }
});

// ---------- Remove Member ----------
async function removeMember(teamId, memberUserId) {
    if (!confirm("Remove this member from the team? Their assigned tasks will be unassigned.")) return;
    try {
        const res = await fetch(`${API_URL}/teams/${teamId}/members/${memberUserId}`, {
            method: "DELETE",
            headers: authHeaders
        });
        const data = await res.json();
        if (res.ok) {
            showToastSafe("Member removed", "success");
            loadTeamsPage();
        } else {
            showToastSafe(data.detail || "Failed to remove member", "error");
        }
    } catch (err) {
        showToastSafe("Server error", "error");
    }
}

// ---------- Delete Team ----------
async function deleteTeam(teamId, teamName) {
    if (!confirm(`Delete team "${teamName}"? Team tasks will be unlinked but kept on member dashboards.`)) return;
    try {
        const res = await fetch(`${API_URL}/teams/${teamId}`, {
            method: "DELETE",
            headers: authHeaders
        });
        const data = await res.json();
        if (res.ok) {
            showToastSafe("Team deleted", "success");
            loadTeamsPage();
        } else {
            showToastSafe(data.detail || "Failed to delete team", "error");
        }
    } catch (err) {
        showToastSafe("Server error", "error");
    }
}

// ---------- Modal close helpers ----------
function closeModal(id) {
    document.getElementById(id).classList.remove("open");
}

document.querySelectorAll(".teams-modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", function (e) {
        if (e.target === this) this.classList.remove("open");
    });
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        document.querySelectorAll(".teams-modal-overlay").forEach(o => o.classList.remove("open"));
    }
});

// Search
document.getElementById("teamSearchInput").addEventListener("input", renderAll);

// Init
loadTeamsPage();