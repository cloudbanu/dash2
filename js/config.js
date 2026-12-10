// == CONFIGURATION ==
const SUPABASE_URL = 'https://icmlxulaxsacuvlkghlz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljbWx4dWxheHNhY3V2bGtnaGx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMxMTk0MTgsImV4cCI6MjA2ODY5NTQxOH0.zVGLqIpCIlMoSQAInaCybz9bY1zq82IL9DC5uMs1tFQ';

// Member avatars mapping (Supabase Storage URLs)
const memberAvatars = {
    'Irshad': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/irshad.jpg',
    'Niyas': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/niyas.jpg',
    'Muhammed': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/muhammed.jpg',
    'Noora': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/noora.jpg',
    'Nihana': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/Nihana.jpg',
    'Najil': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/najil.jpg',
    'Safvan': 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/safvan.jpg'
};

// == Initialize Supabase ==
// == Initialize Supabase ==
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// == Global State ==
let currentUser = null;
let currentUserRole = null;
let sessionId = null;
let totalWorksCount = 0;
let activeWorksCount = 0;
let unpaidWorksCount = 0;
let completedWorksCount = 0;
let dueTodayWorksCount = 0;
let works = [];
let isWorksLoaded = false;
let completedWorksLoaded = false;
let completedWorksLoadPromise = null;
let currentActiveSubFilter = 'all';
let categories = [];
let staffList = [];
let enquiries = [];
let currentWorkId = null;
let currentCreatorFilter = 'all';
let deleteWorkId = null;
let deleteEnquiryId = null;
let convertingEnquiryId = null;
let statusUpdateInProgress = new Set();
let showUnpaidWorks = false; // UPDATED: New state for unpaid works
let showCompletedWorks = false;
let currentFilters = {
    member: 'all',
    status: 'all',
    deadline: 'all',
    creator: 'all',
    category: 'all'
};
let notificationsEnabled = false;
let currentSearchTerm = '';
let searchDebounceTimer = null;
let deepSearchActive = false;
let editCategorySelectionIndex = -1;

// Image upload variables
let uploadedImages = [];
let editUploadedImages = [];
let currentWorkImages = [];

// == UPDATED: NOTIFICATION SYSTEM ==
function showNotification(message, type = 'info', duration = 3000) {
    const container = document.getElementById('notificationContainer');
    if (!container) return;

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification-toast ${type}`;

    // Determine icon based on type (Simplified icons for pill style)
    let icon = '';
    switch (type) {
        case 'success':
            icon = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>';
            break;
        case 'error':
            icon = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12"></path></svg>';
            break;
        case 'warning':
            icon = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path></svg>';
            break;
        default: // info
            icon = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
    }

    notification.innerHTML = `
        <div class="notification-icon-wrapper">
            ${icon}
        </div>
        <div class="notification-message">${message}</div>
        <div class="notification-progress" style="animation-duration: ${duration}ms"></div>
    `;

    // Add click to dismiss (Immediate fade)
    notification.onclick = () => {
        notification.style.transition = 'opacity 0.2s ease';
        notification.style.opacity = '0';
        setTimeout(() => notification.remove(), 200);
    };

    // Add to container
    container.appendChild(notification);

    // Auto remove: Start fading when 25% time remains
    const fadeStart = duration * 0.75;
    const fadeDuration = duration * 0.25;

    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.transition = `opacity ${fadeDuration}ms ease-out`;
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), fadeDuration);
        }
    }, fadeStart);
}


// == SESSION MANAGEMENT ==
function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

