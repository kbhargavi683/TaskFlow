document.addEventListener("DOMContentLoaded", function() {
    const mainContent = document.querySelector('.main-content');
    
    if (mainContent) {
        const footerHTML = `
            <footer class="pro-footer">
                <div class="footer-top">
                    <!-- Brand -->
                    <div class="footer-col">
                        <h3 class="footer-logo"><i class="fas fa-tasks"></i> TaskFlow</h3>
                        <p class="text-muted">Plan better. Get things done.</p>
                    </div>
                    
                    <!-- Explore -->
                    <div class="footer-col">
                        <h5>Explore</h5>
                        <a href="/app/index.html">Dashboard</a>
                        <a href="/app/index.html">My Tasks</a>
                        <a href="/app/calendar.html">Calendar</a>
                        <a href="/app/index.html">Completed Tasks</a>
                    </div>
                    
                    <!-- Support -->
                    <div class="footer-col">
                        <h5>Support</h5>
                        <a href="#">Help & Support</a>
                        <a href="#">FAQs</a>
                        <a href="#">Send Feedback</a>
                    </div>
                    
                    <!-- Copyright -->
                    <div class="footer-col copy-col">
                        <p>© 2026 TaskFlow. All rights reserved.</p>
                        <p class="footer-quote">A simpler way to stay on top of your day.</p>
                    </div>
                </div>
                
                <!-- Wave Design -->
                <div class="footer-wave">
                    <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
                        <path d="M0,64L80,69.3C160,75,320,85,480,80C640,75,800,53,960,48C1120,43,1280,53,1360,58.7L1440,64L1440,120L1360,120C1280,120,1120,120,960,120C800,120,640,120,480,120C320,120,160,120,80,120L0,120Z" fill="#e1d9ff"></path>
                    </svg>
                </div>
            </footer>
        `;
        
        mainContent.insertAdjacentHTML('beforeend', footerHTML);
    }
});