// == INITIALIZATION ==
document.addEventListener('DOMContentLoaded', async function () {
    updateDateTime();
    setInterval(updateDateTime, 1000);

    sessionId = generateSessionId();

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(err => console.log('SW registration failed'));
    }

    requestNotificationPermission(); // Do not await, let it run in background
    setupKeyboardEventListeners();
    setupImageUpload();

    const savedUser = localStorage.getItem('currentUser');
    const savedRole = localStorage.getItem('currentUserRole');
    const savedMemberFilter = localStorage.getItem('selectedMemberFilter');
    const savedViewMode = localStorage.getItem('selectedWorkViewMode');

    const cachedAvatars = localStorage.getItem('memberAvatarsCache');
    if (cachedAvatars) {
        try {
            Object.assign(memberAvatars, JSON.parse(cachedAvatars));
        } catch (e) { }
    }

    const DEFAULT_INITIAL_STAFF = [
        { id: '1', name: 'Irshad', role: 'Administrator', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/irshad.jpg', is_active: true },
        { id: '2', name: 'Niyas', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/niyas.jpg', is_active: true },
        { id: '3', name: 'Muhammed', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/muhammed.jpg', is_active: true },
        { id: '4', name: 'Noora', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/noora.jpg', is_active: false },
        { id: '5', name: 'Nihana', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/Nihana.jpg', is_active: false },
        { id: '6', name: 'Najil', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/najil.jpg', is_active: false },
        { id: '7', name: 'Safvan', role: 'Staff', avatar: 'https://icmlxulaxsacuvlkghlz.supabase.co/storage/v1/object/public/staff-avatars/safvan.jpg', is_active: true }
    ];

    const cachedStaffList = localStorage.getItem('staffListCache');
    if (cachedStaffList) {
        try {
            const parsed = JSON.parse(cachedStaffList);
            if (Array.isArray(parsed) && parsed.length > 0) {
                staffList = getSortedStaffList(parsed);
            }
        } catch (e) { }
    }

    if (!staffList || staffList.length === 0) {
        staffList = DEFAULT_INITIAL_STAFF;
    }

    // Restore persisted work view mode and staff filter
    if (savedViewMode && ['all', 'active', 'delivery', 'unpaid', 'completed'].includes(savedViewMode)) {
        currentWorkViewMode = savedViewMode;
        showCompletedWorks = (savedViewMode === 'all' || savedViewMode === 'completed');
        showUnpaidWorks = (savedViewMode === 'all' || savedViewMode === 'unpaid');
    }
    if (savedMemberFilter) {
        const isActiveMember = savedMemberFilter === 'all' || staffList.some(s => s.name === savedMemberFilter && s.is_active !== false);
        currentFilters.member = isActiveMember ? savedMemberFilter : 'all';
    }

    // Always fetch latest staff list and render login profiles immediately
    refreshStaffList();
    renderLoginProfiles();
    renderMemberTiles();
    if (typeof updateWorkViewTabsUI === 'function') updateWorkViewTabsUI();
    if (typeof updateActiveSubFilterUI === 'function') updateActiveSubFilterUI();

    if (savedUser && savedRole) {
        currentUser = savedUser;
        currentUserRole = savedRole;
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        updateHeaderUserProfile();

        // Show app UI and active tab immediately so user isn't stuck waiting
        const savedTab = localStorage.getItem('activeTab') || 'dashboard';
        showTab(savedTab);
        renderWorks();
        updateStats();

        // Fetch background data
        refreshCategories();
        refreshWorks();
        refreshEnquiries();

        setupMemberFilters();
        subscribeToWorks();
        subscribeToNotifications();
        subscribeToEnquiries();
    }

    setupDropdownHandlers();
    setupFormHandlers();
    setupStaffSelection();
    setupDescriptionCalculator('workDescription', 'workDescCalcChip', 'workDescCalcValue', 'workDescGhostOverlay');
    setupDescriptionCalculator('editWorkDescription', 'editWorkDescCalcChip', 'editWorkDescCalcValue', 'editWorkDescGhostOverlay');

    // Disable right-click context menu except for inputs and textareas
    document.addEventListener('contextmenu', event => {
        const target = event.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
            return; // Allow native context menu / paste on mobile and desktop
        }
        event.preventDefault();
    });

    // Prevent mouse wheel from accidentally changing number inputs
    document.addEventListener('wheel', event => {
        if (document.activeElement && document.activeElement.type === 'number') {
            document.activeElement.blur();
        }
    }, { passive: true });
});


// == PROFILE DROPDOWN ==
function toggleProfileDropdown() {
    const dropdown = document.getElementById('profileDropdownMenu');
    if (dropdown.classList.contains('hidden')) {
        dropdown.classList.remove('hidden');
        setTimeout(() => {
            document.addEventListener('click', closeProfileDropdown);
        }, 100);
    } else {
        dropdown.classList.add('hidden');
    }
}

function closeProfileDropdown(event) {
    const dropdown = document.getElementById('profileDropdownMenu');
    const profileArea = event.target.closest('.profile-dropdown');

    if (!profileArea) {
        dropdown.classList.add('hidden');
        document.removeEventListener('click', closeProfileDropdown);
    }
}


// == KEYBOARD EVENT LISTENERS ==
function setupKeyboardEventListeners() {
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            const calModal = document.getElementById('customCalendarModal');
            if (calModal && !calModal.classList.contains('hidden')) {
                closeCustomCalendar();
                return;
            }
            // Check image viewer first (highest priority)
            if (!document.getElementById('imageViewerModal').classList.contains('hidden')) {
                closeImageViewer();
            } else if (!document.getElementById('workDetailsModal').classList.contains('hidden')) {
                closeWorkDetailsModal();
            } else if (!document.getElementById('editWorkModal').classList.contains('hidden')) {
                closeEditModal();
            } else if (!document.getElementById('addCategoryModal').classList.contains('hidden')) {
                closeAddCategoryModal();
            } else if (!document.getElementById('deleteConfirmModal').classList.contains('hidden')) {
                closeDeleteConfirmModal();
            } else if (!document.getElementById('logoutConfirmModal').classList.contains('hidden')) {
                closeLogoutConfirmModal();
            } else if (!document.getElementById('enquiryDeleteConfirmModal').classList.contains('hidden')) {
                closeEnquiryDeleteModal();
            } else {
                closeAllDropdowns();
                // Also close edit category dropdown explicitly if it exists
                const editDropdown = document.getElementById('editCategorySearchDropdown');
                if (editDropdown && !editDropdown.classList.contains('hidden')) {
                    editDropdown.classList.add('hidden');
                }
                closeProfileDropdown({ target: document.body });
            }
        }
    });

    // Close Edit Category Dropdown when clicking outside
    document.addEventListener('click', function (e) {
        const editDropdown = document.getElementById('editCategorySearchDropdown');
        const editInput = document.getElementById('editCategorySearch');
        const editIcon = document.getElementById('editCategoryIcon');

        if (editDropdown && !editDropdown.classList.contains('hidden')) {
            if (!editDropdown.contains(e.target) &&
                e.target !== editInput &&
                (!editIcon || !editIcon.contains(e.target))) {
                editDropdown.classList.add('hidden');
            }
        }
    });
}

// == MODAL CLOSE HANDLERS ==
function unlockBodyScroll() {
    document.body.classList.remove('overflow-hidden');
    document.body.style.top = '';
    document.body.style.position = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
}

function closeWorkDetailsModal(event) {
    if (event && event.type === 'click' && modalMousedownTarget !== event.currentTarget) return;
    if (event && event.target !== event.currentTarget) return;

    if (window.getSelection) {
        window.getSelection().removeAllRanges();
    }

    const modal = document.getElementById('workDetailsModal');
    if (modal) {
        modal.classList.add('hidden');
    }
    unlockBodyScroll();
}

function closeDetailsModal(event) {
    closeWorkDetailsModal(event);
}

function closeEditModal(event) {
    if (event && event.type === 'click' && modalMousedownTarget !== event.currentTarget) return;
    if (event && event.target !== event.currentTarget) return;

    if (window.getSelection) {
        window.getSelection().removeAllRanges();
    }

    const modal = document.getElementById('editWorkModal');
    if (modal) {
        modal.classList.add('hidden');
    }
    editingWorkId = null;
    editUploadedImages = [];
    currentWorkImages = [];
    unlockBodyScroll();
}

function closeAddCategoryModal(event) {
    if (event && event.target !== event.currentTarget) return;

    const modal = document.getElementById('addCategoryModal');
    if (modal) {
        modal.classList.add('hidden');
    }
    document.getElementById('addCategoryForm').reset();
}

// == CONFIRMATION MODALS ==
function showDeleteConfirmation(workId, workName) {
    deleteWorkId = workId;
    document.getElementById('deleteConfirmText').textContent =
        `Are you sure you want to delete "${workName}"? This action cannot be undone.`;
    document.getElementById('deleteConfirmModal').classList.remove('hidden');
}

function closeDeleteConfirmModal() {
    document.getElementById('deleteConfirmModal').classList.add('hidden');
    deleteWorkId = null;
}

function confirmDelete() {
    if (deleteWorkId) {
        executeDeleteWork(deleteWorkId);
    }
    closeDeleteConfirmModal();
}

function showLogoutConfirmation() {
    document.getElementById('logoutConfirmModal').classList.remove('hidden');
}

function closeLogoutConfirmModal() {
    document.getElementById('logoutConfirmModal').classList.add('hidden');
}

function confirmLogout() {
    closeLogoutConfirmModal();
    executeLogout();
}


// == USER AUTHENTICATION ==
function loginUser(name, role) {
    try {
        currentUser = name;
        currentUserRole = role;

        localStorage.setItem('currentUser', name);
        localStorage.setItem('currentUserRole', role);

        const loginScreen = document.getElementById('loginScreen');
        if (loginScreen) loginScreen.classList.add('hidden');

        const mainApp = document.getElementById('mainApp');
        if (mainApp) mainApp.classList.remove('hidden');

        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.textContent = name;

        updateHeaderUserProfile();

        // Sequential load — avoids network race on login
        if (typeof refreshCategories === 'function') refreshCategories();
        if (typeof refreshWorks === 'function') refreshWorks();
        if (typeof refreshEnquiries === 'function') refreshEnquiries();

        if (typeof setupMemberFilters === 'function') setupMemberFilters();
        if (typeof subscribeToWorks === 'function') subscribeToWorks();
        if (typeof subscribeToNotifications === 'function') subscribeToNotifications();
        if (typeof subscribeToEnquiries === 'function') subscribeToEnquiries();

        if (typeof renderWorks === 'function') renderWorks();
        if (typeof updateStats === 'function') updateStats();
        if (typeof updateMemberTiles === 'function') updateMemberTiles();
        if (typeof showTab === 'function') showTab('dashboard');

        if (typeof showNotification === 'function') showNotification(`Welcome back, ${name}!`, 'success');
    } catch (err) {
        console.error('Error during login:', err);
    }
}

function executeLogout() {
    closeLogoutConfirmModal();

    localStorage.removeItem('currentUser');
    localStorage.removeItem('currentUserRole');
    localStorage.removeItem('selectedMemberFilter');
    localStorage.removeItem('selectedWorkViewMode');

    currentUser = null;
    currentUserRole = null;
    sessionId = null;
    works = [];
    categories = [];
    showCompletedWorks = false;
    showUnpaidWorks = false;
    uploadedImages = [];
    editUploadedImages = [];
    currentWorkImages = [];

    document.getElementById('mainApp').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');

    resetForm();

    showNotification('Logged out successfully', 'info');
}


// == EXPOSE FUNCTIONS TO GLOBAL SCOPE ==
window.loginUser = loginUser;
window.showMyWorks = showMyWorks;
window.showTab = showTab;
window.showWorkDetails = showWorkDetails;
window.editWork = editWork;
window.duplicateWork = duplicateWork;
window.executeDeleteWork = executeDeleteWork;
window.changeWorkStatusOnly = changeWorkStatusOnly;
window.showStatusDropdown = showStatusDropdown;
window.copyToClipboard = copyToClipboard;
window.toggleNotifications = toggleNotifications;
window.showLogoutConfirmation = showLogoutConfirmation;
window.closeLogoutConfirmModal = closeLogoutConfirmModal;
window.confirmLogout = confirmLogout;
// == EXPOSE FUNCTIONS TO GLOBAL SCOPE (CONTINUED) ==
window.showDeleteConfirmation = showDeleteConfirmation;
window.closeDeleteConfirmModal = closeDeleteConfirmModal;
window.confirmDelete = confirmDelete;
window.closeWorkDetailsModal = closeWorkDetailsModal;
window.closeEditModal = closeEditModal;
window.closeAddCategoryModal = closeAddCategoryModal;
window.showAddCategoryModal = showAddCategoryModal;
window.selectCategory = selectCategory;
window.filterCategories = filterCategories;
window.selectAssignStaff = selectAssignStaff;
window.cancelAddWork = cancelAddWork;
window.clearAllFilters = clearAllFilters;
window.selectMemberTile = selectMemberTile;
window.toggleFilters = toggleFilters;
window.setWorkViewMode = setWorkViewMode;
window.setActiveSubFilter = setActiveSubFilter;
window.goToWorksWithFilter = goToWorksWithFilter;
window.selectStatusFilter = selectStatusFilter;
window.selectCategoryFilter = selectCategoryFilter;
window.selectCreatorFilter = selectCreatorFilter;
window.toggleStatusDropdown = toggleStatusDropdown;
window.toggleCategoryDropdown = toggleCategoryDropdown;
window.toggleCreatorDropdown = toggleCreatorDropdown;
window.toggleAssignStaffDropdown = toggleAssignStaffDropdown;
window.toggleCategorySearchDropdown = toggleCategorySearchDropdown;
window.toggleProfileDropdown = toggleProfileDropdown;
window.handleRealtimeSearch = handleRealtimeSearch;
window.clearSearch = clearSearch;
window.toggleDeepSearch = toggleDeepSearch;

// Quick tasks functions (Removed due to missing implementation)

// Enquiry exports

// Image functions
window.handleImageUpload = handleImageUpload;
window.handleEditImageUpload = handleEditImageUpload;
window.removeImage = removeImage;
window.viewImage = viewImage;
window.closeImageViewer = closeImageViewer;
window.downloadImage = downloadImage;
window.copyImage = copyImage;


// Edit Work Category Dropdown Exports
window.toggleEditCategorySearchDropdown = toggleEditCategorySearchDropdown;
window.filterEditCategories = filterEditCategories;
window.handleEditCategoryKeydown = handleEditCategoryKeydown;
window.selectEditCategory = selectEditCategory;

window.handleEditModalClick = handleEditModalClick;


// == UPDATE NOTES MODAL ==
function showUpdateNotes() {
    // Remove existing modal if any (to force update content)
    const existingModal = document.getElementById('updateNotesModal');
    if (existingModal) { existingModal.remove(); }

    const modal = document.createElement('div');
    modal.id = 'updateNotesModal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';
    modal.innerHTML = `
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onclick="closeUpdateNotes()"></div>
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg transform scale-95 transition-transform duration-300 overflow-hidden relative z-10">
            <div class="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 text-white relative overflow-hidden">
                <div class="absolute top-0 right-0 p-4 opacity-10">
                    <svg class="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                </div>
                <div class="relative z-10">
                    <span class="inline-block py-1 px-3 rounded-full bg-white/20 text-xs font-bold tracking-wider mb-3 backdrop-blur-md border border-white/20 shadow-sm">MAJOR UPDATE</span>
                    <h2 class="text-3xl font-extrabold mb-2 tracking-tight">Welcome to v6.0</h2>
                    <p class="text-indigo-100 font-medium">Experience the new standard of productivity.</p>
                </div>
                <button onclick="closeUpdateNotes()" class="absolute top-4 right-4 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2 rounded-full cursor-pointer">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            <div class="p-0 max-h-[60vh] overflow-y-auto custom-scrollbar bg-white">
                <div class="divide-y divide-gray-100">
                    <div class="p-6 hover:bg-gray-50 transition-colors group">
                        <div class="flex gap-4">
                            <div class="flex-shrink-0 w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7"/></svg>
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-900 text-lg">Full Database Loader</h3>
                                <p class="text-gray-600 text-sm mt-1 leading-relaxed">No more truncated lists. We load all 2400+ works dynamically, making older entries (like Najil's completed works) instantly searchable.</p>
                            </div>
                        </div>
                    </div>

                    <div class="p-6 hover:bg-gray-50 transition-colors group">
                        <div class="flex gap-4">
                            <div class="flex-shrink-0 w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-900 text-lg">Background Notifications</h3>
                                <p class="text-gray-600 text-sm mt-1 leading-relaxed">PWA Service Worker integration ensures you get real-time browser alerts even when the app is minimized to the taskbar.</p>
                            </div>
                        </div>
                    </div>

                    <div class="p-6 hover:bg-gray-50 transition-colors group">
                        <div class="flex gap-4">
                            <div class="flex-shrink-0 w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-900 text-lg">Native Date Calendar</h3>
                                <p class="text-gray-600 text-sm mt-1 leading-relaxed">No more clicking on the tiny calendar icon. Clicking anywhere on the deadline date field now opens the calendar picker immediately.</p>
                            </div>
                        </div>
                    </div>

                    <div class="p-6 hover:bg-gray-50 transition-colors group">
                        <div class="flex gap-4">
                            <div class="flex-shrink-0 w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-900 text-lg">Streamlined Workspace</h3>
                                <p class="text-gray-600 text-sm mt-1 leading-relaxed">Cleaned up the interface by removing redundant filters and clear buttons, making the workspace extremely tidy and focused.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="p-6 bg-gray-50 border-t border-gray-100">
                <button onclick="closeUpdateNotes()" class="w-full py-4 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold shadow-lg shadow-gray-200 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer">Explore v6.0 Features</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Animate in
    setTimeout(() => {
        modal.classList.remove('opacity-0', 'pointer-events-none');
        modal.querySelector('.transform').classList.remove('scale-95');
        modal.querySelector('.transform').classList.add('scale-100');
    }, 10);
}

function closeUpdateNotes() {
    const modal = document.getElementById('updateNotesModal');
    if (modal) {
        modal.querySelector('.transform').classList.remove('scale-100');
        modal.querySelector('.transform').classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('opacity-0', 'pointer-events-none');
        }, 300);
    }
}

window.showUpdateNotes = showUpdateNotes;
window.closeUpdateNotes = closeUpdateNotes;

// Expose Enquiry Functions Globally
window.showAddEnquiryModal = showAddEnquiryModal;
window.closeAddEnquiryModal = closeAddEnquiryModal;
window.handleEnquirySubmit = handleEnquirySubmit;
window.filterEnquiriesByStatus = filterEnquiriesByStatus;
window.handleEnquirySearch = handleEnquirySearch;
window.openWhatsAppChat = openWhatsAppChat;
window.showEditEnquiryModal = showEditEnquiryModal;
window.closeEditEnquiryModal = closeEditEnquiryModal;
window.handleEditEnquirySubmit = handleEditEnquirySubmit;
window.convertEnquiryToWork = convertEnquiryToWork;
window.deleteEnquiry = deleteEnquiry;
window.closeEnquiryDeleteModal = closeEnquiryDeleteModal;
window.toggleEnquiryStatusDropdown = toggleEnquiryStatusDropdown;
window.updateEnquiryStatus = updateEnquiryStatus;


// == GLOBAL ESCAPE HANDLER (FIX Z-ORDER) ==
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        const calModal = document.getElementById('customCalendarModal');
        if (calModal && !calModal.classList.contains('hidden')) {
            closeCustomCalendar();
            event.stopImmediatePropagation();
            event.preventDefault();
            return;
        }

        const imageModal = document.getElementById('imageViewerModal');

        // Priority 1: Image Viewer (Highest Z-Index)
        if (imageModal && !imageModal.classList.contains('hidden')) {
            // Close Image Viewer specifically
            if (typeof closeImageViewer === 'function') {
                closeImageViewer();
            } else if (typeof window.closeImageViewer === 'function') {
                window.closeImageViewer();
            } else {
                // Fallback manual close
                imageModal.classList.add('hidden');
            }
            // CRITICAL: Stop propagation so underlying Listeners (Work Details) don't receive this event
            event.stopImmediatePropagation();
            event.preventDefault();
        }
        unlockBodyScroll();
    }
}, true); // Capture Phase: True



function refreshAppData(btn) {
    if (btn) {
        const svg = btn.querySelector('svg');
        if (svg) svg.classList.add('animate-spin');
    }
    setTimeout(() => {
        window.location.reload();
    }, 150);
}
window.refreshAppData = refreshAppData;
