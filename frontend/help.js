// ======================================
// HELP & FEEDBACK PAGE LOGIC
// ======================================
const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
};

let currentRating = 5;

// ---------- Load User Info for Navbar + Feedback Name ----------
async function loadUserInfo() {
    try {
        const res = await fetch(`${API_URL}/me`, { headers: authHeaders });
        if (!res.ok) return;
        const me = await res.json();

        const fbName = document.getElementById("fbName");
        if (fbName) fbName.value = me.name || "";

        const navImg = document.getElementById("navProfileImage");
        if (navImg) {
            if (me.profile_image) {
                navImg.src = `http://127.0.0.1:8000${me.profile_image}?t=${Date.now()}`;
                navImg.style.backgroundColor = "transparent";
                navImg.style.padding = "0";
            }
        }
    } catch (e) {
        console.error("Help user info error:", e);
    }
}

// ---------- FAQ Accordion ----------
const faqItems = document.querySelectorAll(".faq-item");
faqItems.forEach(item => {
    const btn = item.querySelector(".faq-question");
    btn.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");
        faqItems.forEach(x => x.classList.remove("open"));
        if (!isOpen) item.classList.add("open");
    });
});

// ---------- Quick Help Category Filter ----------
const quickCards = document.querySelectorAll(".quick-help-card");
const filterBar = document.getElementById("faqFilterBar");
const filterLabel = document.getElementById("faqFilterLabel");
const clearFilterBtn = document.getElementById("clearFaqFilterBtn");
let activeCategory = null;

const categoryNames = {
    "getting-started": "Getting Started",
    "calendar-reminders": "Calendar & Reminders",
    "themes-settings": "Themes & Settings"
};

function applyCategoryFilter(cat) {
    activeCategory = cat;

    quickCards.forEach(card => {
        card.classList.toggle("active", card.dataset.cat === cat);
    });

    faqItems.forEach(item => {
        const show = !cat || item.dataset.cat === cat;
        item.classList.toggle("hidden-item", !show);
    });

    if (cat) {
        filterLabel.textContent = `Showing: ${categoryNames[cat] || cat}`;
        filterBar.classList.remove("d-none");
        // Open first visible FAQ
        const firstVisible = Array.from(faqItems).find(i => !i.classList.contains("hidden-item"));
        faqItems.forEach(x => x.classList.remove("open"));
        if (firstVisible) firstVisible.classList.add("open");
    } else {
        filterBar.classList.add("d-none");
    }
}

quickCards.forEach(card => {
    card.addEventListener("click", () => {
        const cat = card.dataset.cat;
        // Click again to clear filter
        applyCategoryFilter(activeCategory === cat ? null : cat);
    });
});

if (clearFilterBtn) {
    clearFilterBtn.addEventListener("click", () => applyCategoryFilter(null));
}

// ---------- Star Rating ----------
const starBtns = document.querySelectorAll(".star-btn");
const ratingText = document.getElementById("ratingText");

function setRating(val) {
    currentRating = val;
    starBtns.forEach(btn => {
        btn.classList.toggle("active", Number(btn.dataset.value) <= val);
    });
    if (ratingText) ratingText.textContent = `${val} / 5`;
}

starBtns.forEach(btn => {
    btn.addEventListener("click", () => setRating(Number(btn.dataset.value)));
    btn.addEventListener("mouseenter", () => {
        const val = Number(btn.dataset.value);
        starBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.value) <= val));
    });
});

const starWrap = document.getElementById("starRating");
if (starWrap) {
    starWrap.addEventListener("mouseleave", () => setRating(currentRating));
}

// ---------- Feedback Submit ----------
const feedbackForm = document.getElementById("feedbackForm");
const sendBtn = document.getElementById("sendFeedbackBtn");

feedbackForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("fbName").value.trim();
    const category = document.getElementById("fbCategory").value;
    const message = document.getElementById("fbMessage").value.trim();

    if (!name) {
        if (window.showTaskFlowToast) window.showTaskFlowToast("Please enter your name", "error");
        return;
    }
    if (!message) {
        if (window.showTaskFlowToast) window.showTaskFlowToast("Please enter a message", "error");
        return;
    }
    if (message.length > 2000) {
        if (window.showTaskFlowToast) window.showTaskFlowToast("Message is too long (max 2000 chars)", "error");
        return;
    }

    sendBtn.disabled = true;
    sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    // Save locally (demo)
    try {
        const logs = JSON.parse(localStorage.getItem("taskflow_feedback_log") || "[]");
        logs.unshift({
            name,
            category,
            rating: currentRating,
            message,
            sentAt: new Date().toISOString()
        });
        localStorage.setItem("taskflow_feedback_log", JSON.stringify(logs.slice(0, 20)));
    } catch (err) {}

    setTimeout(() => {
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Feedback';

        if (window.showTaskFlowToast) {
            window.showTaskFlowToast("Thank you! Feedback sent successfully.", "success");
        }

        // Reset form (keep name, reset message/category)
        document.getElementById("fbMessage").value = "";
        document.getElementById("fbCategory").value = "Feature Request";
        setRating(5);
    }, 450);
});

// ---------- Init ----------
setRating(5);
loadUserInfo();