// ======================================
// UNIVERSAL TOAST + SMART BELL
// Bell click: tasks unte -> Reminders page | 0 tasks -> Toast
// ======================================
(function () {
    if (window.__tfToastLoaded) return;
    window.__tfToastLoaded = true;

    const API_URL = "http://127.0.0.1:8000/api";

    if (!document.getElementById("tfToastStyles")) {
        const style = document.createElement("style");
        style.id = "tfToastStyles";
        style.innerHTML = `
            .toast-container { position: fixed; top: 20px; right: 20px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; }
            .custom-toast { min-width: 240px; max-width: 360px; background: linear-gradient(135deg,#6c5cc7 0%,#8c7ae6 100%); color: #fff; padding: 13px 18px; border-radius: 12px; font-size: 13.5px; font-weight: 500; display: flex; align-items: center; gap: 10px; box-shadow: 0 8px 24px rgba(108,92,199,.35); transform: translateX(120%); opacity: 0; transition: transform .3s ease, opacity .3s ease; font-family: "Roboto", sans-serif; }
            .custom-toast.show { transform: translateX(0); opacity: 1; }
            .custom-toast.error { background: linear-gradient(135deg,#e04d5c 0%,#f07a86 100%); }
            .custom-toast.success { background: linear-gradient(135deg,#24a77c 0%,#4ad6a6 100%); }
            .top-icons .fa-bell, #bellIcon { position: relative; display: inline-block; cursor: pointer; }
            .bell-dot { position: absolute; top: -2px; right: -3px; width: 7px; height: 7px; background: #e04d5c; border-radius: 50%; border: 1.5px solid #f7f6ff; pointer-events: none; }
        `;
        document.head.appendChild(style);
    }

    function getContainer() {
        let c = document.getElementById("toastContainer");
        if (!c) {
            c = document.createElement("div");
            c.id = "toastContainer";
            c.className = "toast-container";
            document.body.appendChild(c);
        }
        return c;
    }

    window.showTaskFlowToast = function (message, type = "info") {
        const container = getContainer();
        const toast = document.createElement("div");
        toast.className = `custom-toast ${type}`;
        const icon = type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle";
        toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);
        requestAnimationFrame(() => setTimeout(() => toast.classList.add("show"), 30));
        setTimeout(() => { toast.classList.remove("show"); setTimeout(() => toast.remove(), 300); }, 3000);
    };

    function detectType(msg) {
        const m = (msg || "").toLowerCase();
        const err = ["error","failed","invalid","incorrect","cannot","not found","denied","required","empty","wrong","already"];
        const ok = ["success","saved","updated","changed","removed","deleted","created","uploaded","added","done","successfully","completed","snoozed"];
        if (err.some(w => m.includes(w))) return "error";
        if (ok.some(w => m.includes(w))) return "success";
        return "info";
    }

    window.alert = function (message) {
        window.showTaskFlowToast(message, detectType(message));
    };

    // SMART BELL CLICK
    document.addEventListener("click", async function (e) {
        const bell = e.target.closest(".top-icons .fa-bell, #bellIcon");
        if (!bell) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const token = localStorage.getItem("taskflow_token");
        if (!token) {
            window.showTaskFlowToast("Please login first", "error");
            return;
        }

        try {
            const res = await fetch(`${API_URL}/tasks`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (!res.ok) {
                window.showTaskFlowToast("Session expired. Please login again.", "error");
                return;
            }
            const tasks = await res.json();

            if (tasks.length === 0) {
                window.showTaskFlowToast("No tasks yet! Create a task first.", "info");
                return;
            }

            if (window.location.pathname.includes("reminders.html")) {
                window.showTaskFlowToast(`You have ${tasks.length} task${tasks.length === 1 ? "" : "s"}`, "info");
            } else {
                window.location.href = "/app/reminders.html";
            }
        } catch (err) {
            window.showTaskFlowToast("Could not load tasks. Check server.", "error");
        }
    }, true);

    // Bell red dot
    async function updateBellDots() {
        const token = localStorage.getItem("taskflow_token");
        if (!token) return;
        try {
            const res = await fetch(`${API_URL}/tasks`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (!res.ok) return;
            const tasks = await res.json();
            const hasTasks = tasks.length > 0;

            document.querySelectorAll(".top-icons .fa-bell, #bellIcon").forEach(bell => {
                let dot = bell.querySelector(".bell-dot");
                if (hasTasks) {
                    if (!dot) {
                        dot = document.createElement("span");
                        dot.className = "bell-dot";
                        bell.appendChild(dot);
                    }
                } else if (dot) {
                    dot.remove();
                }
            });
        } catch (e) {}
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", updateBellDots);
    } else {
        updateBellDots();
    }

    window.toastSuccess = (m) => window.showTaskFlowToast(m, "success");
    window.toastError = (m) => window.showTaskFlowToast(m, "error");
    window.toastInfo = (m) => window.showTaskFlowToast(m, "info");
})();