const API_URL = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("taskflow_token");
if (!token) window.location.href = "/app/login.html";

let currentUser = null;
let selectedFile = null;

// 1. Load User Data (Name and Email only default ga vastayi)
async function loadUserData() {
    try {
        const response = await fetch(`${API_URL}/me`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (response.ok) {
            currentUser = await response.json();
            
            document.getElementById("profileName").textContent = currentUser.name;
            document.getElementById("profileEmail").textContent = currentUser.email;
            document.getElementById("currentEmail").value = currentUser.email;
            
            // Ivi already update chesi unte vastayi, lekapothe empty ga untayi
            document.getElementById("profileFullName").value = currentUser.name || "";
            document.getElementById("profileUsername").value = currentUser.username || "";
            document.getElementById("profileBio").value = currentUser.bio || "";
            document.getElementById("profileTimezone").value = currentUser.timezone || "Asia/Kolkata";

            // Update images
            const imgUrl = currentUser.profile_image ? `http://127.0.0.1:8000${currentUser.profile_image}?t=${new Date().getTime()}` : "https://cdn-icons-png.flaticon.com/512/64/64572.png";
            document.getElementById("navProfileImage").src = imgUrl;
            document.getElementById("profileImagePreview").src = imgUrl;
            
            // Toggle Buttons
            if (currentUser.profile_image) {
                document.getElementById("deleteImageBtn").classList.remove("d-none");
                document.querySelector('label[for="imageUpload"]').classList.add("d-none");
                document.getElementById("openCameraBtn").classList.add("d-none");
            } else {
                document.getElementById("deleteImageBtn").classList.add("d-none");
                document.querySelector('label[for="imageUpload"]').classList.remove("d-none");
                document.getElementById("openCameraBtn").classList.remove("d-none");
            }
        }
    } catch (error) { console.error(error); }
}
loadUserData();

// 2. Save Basic Info
document.getElementById("saveBasicInfoBtn").addEventListener("click", async () => {
    const data = {
        name: document.getElementById("profileFullName").value,
        username: document.getElementById("profileUsername").value,
        bio: document.getElementById("profileBio").value,
        timezone: document.getElementById("profileTimezone").value
    };
    
    const response = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(data)
    });
    
    if (response.ok) alert("Profile updated!");
    else alert("Failed to update profile");
});

// 3. Change Password
document.getElementById("changePasswordBtn").addEventListener("click", async () => {
    const currentPass = document.getElementById("currentPassword").value;
    const newPass = document.getElementById("newPassword").value;
    const confirmPass = document.getElementById("confirmPassword").value;

    if (newPass !== confirmPass) return alert("Passwords do not match!");

    const response = await fetch(`${API_URL}/users/change-password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ current_password: currentPass, new_password: newPass })
    });

    if (response.ok) {
        alert("Password changed successfully!");
        document.getElementById("currentPassword").value = "";
        document.getElementById("newPassword").value = "";
        document.getElementById("confirmPassword").value = "";
    } else {
        alert("Incorrect current password");
    }
});

// 4. Delete Account
document.getElementById("deleteAccountBtn").addEventListener("click", async () => {
    const input = document.getElementById("deleteConfirmInput").value;
    if (input !== "DELETE") return alert("Please type DELETE to confirm.");

    if (confirm("Are you absolutely sure? This cannot be undone.")) {
        const response = await fetch(`${API_URL}/users/delete-account`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (response.ok) {
            localStorage.removeItem("taskflow_token");
            localStorage.removeItem("taskflow_user");
            window.location.href = "/app/login.html";
        }
    }
});

// 5. Image Upload
const imageUpload = document.getElementById("imageUpload");
const uploadBtn = document.getElementById("uploadBtn");
const deleteImageBtn = document.getElementById("deleteImageBtn");
const profileImagePreview = document.getElementById("profileImagePreview");

imageUpload.addEventListener("change", function(e) {
    const file = e.target.files[0];
    if (file) {
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = function(event) { profileImagePreview.src = event.target.result; }
        reader.readAsDataURL(file);
        uploadBtn.classList.remove("d-none");
        deleteImageBtn.classList.add("d-none");
    }
});

uploadBtn.addEventListener("click", async function() {
    if (!selectedFile) return;
    const formData = new FormData();
    formData.append("file", selectedFile);
    uploadBtn.textContent = "Saving...";
    try {
        const response = await fetch(`${API_URL}/users/upload-image`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` },
            body: formData
        });
        if (response.ok) {
            alert("Photo saved!");
            loadUserData(); 
            uploadBtn.classList.add("d-none");
            deleteImageBtn.classList.remove("d-none");
        }
    } catch (error) { alert("Error saving image"); }
    uploadBtn.textContent = "Save";
});

// 6. Live Camera
const openCameraBtn = document.getElementById("openCameraBtn");
const cameraContainer = document.getElementById("cameraContainer");
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const captureBtn = document.getElementById("captureBtn");
const closeCameraBtn = document.getElementById("closeCameraBtn");
let stream = null;

openCameraBtn.addEventListener("click", async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        cameraContainer.classList.remove("d-none");
        openCameraBtn.classList.add("d-none");
    } catch (error) { alert("Camera access denied."); }
});

captureBtn.addEventListener("click", () => {
    const context = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    profileImagePreview.src = canvas.toDataURL("image/jpeg");
    
    canvas.toBlob((blob) => {
        selectedFile = new File([blob], "camera.jpg", { type: "image/jpeg" });
        uploadBtn.classList.remove("d-none");
        deleteImageBtn.classList.add("d-none");
    }, "image/jpeg", 0.9);
    stopCamera();
});

closeCameraBtn.addEventListener("click", stopCamera);
function stopCamera() {
    if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
    cameraContainer.classList.add("d-none");
    openCameraBtn.classList.remove("d-none");
}

// 7. Delete Photo
deleteImageBtn.addEventListener("click", async function() {
    if (!confirm("Remove photo?")) return;
    try {
        const response = await fetch(`${API_URL}/users/delete-image`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (response.ok) {
            alert("Photo removed!");
            loadUserData();
        }
    } catch (error) { alert("Error removing image."); }
});

// 8. Logout
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("taskflow_token");
        localStorage.removeItem("taskflow_user");
        window.location.href = "/app/login.html";
    }
}