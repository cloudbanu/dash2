// == CATEGORIES MANAGEMENT ==
let categorySelectionIndex = -1;

async function refreshCategories() {
    try {
        const { data, error } = await sb
            .from('categories')
            .select('*')
            .order('name', { ascending: true });

        if (error) throw error;
        categories = data || [];

        populateCategoryDropdowns();
    } catch (error) {
        console.error('Error fetching categories:', error);
        showNotification('Failed to refresh categories', 'error');
    }
}

function populateCategoryDropdowns() {
    categorySelectionIndex = -1;
    const categoryOptions = document.getElementById('categoryOptions');
    if (categoryOptions) {
        categoryOptions.innerHTML = '';
        categories.forEach((category, index) => {
            const div = document.createElement('div');
            div.className = 'dropdown-item uppercase text-sm font-medium category-option';
            div.setAttribute('data-index', index);
            div.onclick = () => selectCategory(category.name);
            div.innerHTML = `
                <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                </svg>
                ${category.name}
            `;
            categoryOptions.appendChild(div);
        });
    }

    const editCategoryDropdown = document.getElementById('editCategoryOptions');
    if (editCategoryDropdown) {
        editCategoryDropdown.innerHTML = '';
        categories.forEach((category, index) => {
            const div = document.createElement('div');
            div.className = 'dropdown-item uppercase text-sm font-medium edit-category-option';
            div.setAttribute('data-index', index);
            div.onclick = () => selectEditCategory(category.name);
            div.innerHTML = `
                <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                </svg>
                ${category.name}
            `;
            editCategoryDropdown.appendChild(div);
        });
    }

    const categoryFilterItems = document.getElementById('categoryFilterItems');
    if (categoryFilterItems) {
        categoryFilterItems.innerHTML = '';
        categories.forEach(category => {
            const div = document.createElement('div');
            div.className = 'dropdown-item uppercase text-sm font-medium';
            div.onclick = () => selectCategoryFilter(category.name);
            div.innerHTML = `
                <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                </svg>
                ${category.name}
            `;
            categoryFilterItems.appendChild(div);
        });
    }
}

function filterCategories(searchTerm) {
    categorySelectionIndex = -1;
    const categoryOptions = document.getElementById('categoryOptions');
    if (!categoryOptions) return;

    const filteredCategories = categories.filter(category =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    categoryOptions.innerHTML = '';
    filteredCategories.forEach((category, index) => {
        const div = document.createElement('div');
        div.className = 'dropdown-item uppercase text-sm font-medium category-option';
        div.setAttribute('data-index', index);
        div.onclick = () => selectCategory(category.name);
        div.innerHTML = `
            <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                </svg>
            ${category.name}
        `;
        categoryOptions.appendChild(div);
    });

    // Auto-select first item if searching
    if (filteredCategories.length > 0 && searchTerm) {
        categorySelectionIndex = 0;
        const options = categoryOptions.querySelectorAll('.category-option');
        updateCategorySelection(options);
    }
}

function handleCategoryKeydown(e) {
    const options = document.querySelectorAll('#categoryOptions .category-option');
    if (options.length === 0) return;

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        categorySelectionIndex++;
        if (categorySelectionIndex >= options.length) categorySelectionIndex = 0;
        updateCategorySelection(options);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        categorySelectionIndex--;
        if (categorySelectionIndex < 0) categorySelectionIndex = options.length - 1;
        updateCategorySelection(options);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        if (categorySelectionIndex >= 0 && categorySelectionIndex < options.length) {
            options[categorySelectionIndex].click();
        } else if (options.length > 0) {
            // If nothing selected but entries exist, select the first one
            options[0].click();
        }
    }
}

function updateCategorySelection(options) {
    options.forEach((option, index) => {
        if (index === categorySelectionIndex) {
            option.classList.remove('bg-white', 'text-gray-700');
            option.classList.add('bg-blue-100', 'text-blue-800', 'font-semibold');
            option.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
            option.classList.add('bg-white', 'text-gray-700');
            option.classList.remove('bg-blue-100', 'text-blue-800', 'font-semibold');
        }
    });
}

function selectCategory(categoryName) {
    document.getElementById('workCategory').value = categoryName;
    const input = document.getElementById('categoryInput');
    if (input) input.value = categoryName;
    const text = document.getElementById('categoryText');
    if (text) text.textContent = categoryName;
    closeAllDropdowns();
    filterCategories('');
}

function selectCategoryFilter(categoryName) {
    currentFilters.category = categoryName;
    document.getElementById('categoryFilterText').textContent = categoryName;
    closeAllDropdowns();
    renderWorks();
}

function showAddCategoryModal() {
    closeAllDropdowns();
    document.getElementById('addCategoryModal').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('newCategoryName').focus();
    }, 100);
}

function toggleEditCategorySearchDropdown(forceOpen) {
    const dropdown = document.getElementById('editCategorySearchDropdown');
    const icon = document.getElementById('editCategoryIcon');

    if (!dropdown) return;

    const isHidden = dropdown.classList.contains('hidden');

    if (typeof closeAllDropdowns === 'function') {
        closeAllDropdowns();
    }

    if (forceOpen || isHidden) {
        dropdown.classList.remove('hidden');
        if (icon) icon.style.transform = 'rotate(180deg)';
        const searchInput = document.getElementById('editCategoryInput');
        if (searchInput) {
            filterEditCategories(searchInput.value || '');
        }
    } else {
        dropdown.classList.add('hidden');
        if (icon) icon.style.transform = 'rotate(0deg)';
    }
}

function filterEditCategories(searchTerm) {
    editCategorySelectionIndex = -1;
    const categoryOptions = document.getElementById('editCategoryOptions');
    if (!categoryOptions) return;

    const filteredCategories = categories.filter(category =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    categoryOptions.innerHTML = '';
    filteredCategories.forEach((category, index) => {
        const div = document.createElement('div');
        div.className = 'dropdown-item uppercase text-sm font-medium edit-category-option';
        div.setAttribute('data-index', index);
        div.onclick = () => selectEditCategory(category.name);
        div.innerHTML = `
            <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
            </svg>
            ${category.name}
        `;
        categoryOptions.appendChild(div);
    });

    // Auto-select first item if searching
    if (filteredCategories.length > 0 && searchTerm) {
        editCategorySelectionIndex = 0;
        const options = categoryOptions.querySelectorAll('.edit-category-option');
        updateEditCategorySelection(options);
    }
}

function handleEditCategoryKeydown(e) {
    const options = document.querySelectorAll('#editCategoryOptions .edit-category-option');
    if (options.length === 0) return;

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        editCategorySelectionIndex++;
        if (editCategorySelectionIndex >= options.length) editCategorySelectionIndex = 0;
        updateEditCategorySelection(options);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        editCategorySelectionIndex--;
        if (editCategorySelectionIndex < 0) editCategorySelectionIndex = options.length - 1;
        updateEditCategorySelection(options);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        if (editCategorySelectionIndex >= 0 && editCategorySelectionIndex < options.length) {
            options[editCategorySelectionIndex].click();
        } else if (options.length > 0) {
            options[0].click();
        }
    }
}

function updateEditCategorySelection(options) {
    options.forEach((option, index) => {
        if (index === editCategorySelectionIndex) {
            option.classList.remove('bg-white', 'text-gray-700');
            option.classList.add('bg-blue-100', 'text-blue-800', 'font-semibold');
            option.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
            option.classList.add('bg-white', 'text-gray-700');
            option.classList.remove('bg-blue-100', 'text-blue-800', 'font-semibold');
        }
    });
}

function selectEditCategory(categoryName) {
    document.getElementById('editWorkCategory').value = categoryName;
    const input = document.getElementById('editCategoryInput');
    if (input) input.value = categoryName;
    const text = document.getElementById('editCategoryText');
    if (text) text.textContent = categoryName;

    // Explicitly close the edit dropdown
    const dropdown = document.getElementById('editCategorySearchDropdown');
    const icon = document.getElementById('editCategoryIcon');
    if (dropdown) dropdown.classList.add('hidden');
    if (icon) icon.style.transform = 'rotate(0deg)';

    closeAllDropdowns();
    filterEditCategories('');
}

function handleEditModalClick(event) {
    event.stopPropagation(); // Keep modal open

    // Logic to close dropdown if clicked outside
    const editDropdown = document.getElementById('editCategorySearchDropdown');
    const editInput = document.getElementById('editCategorySearch');
    const editIcon = document.getElementById('editCategoryIcon');
    const editBtn = document.getElementById('editCategoryButton');

    if (editDropdown && !editDropdown.classList.contains('hidden')) {
        // If click is NOT inside dropdown/button/input, close it.
        // We use .contains to check if clicked element is inside specific containers.
        if (!editDropdown.contains(event.target) &&
            event.target !== editInput &&
            !editBtn.contains(event.target)) {

            editDropdown.classList.add('hidden');
            if (editIcon) editIcon.style.transform = 'rotate(0deg)';
        }
    }
}



// == FORM HANDLERS ==
function setupFormHandlers() {
    const workForm = document.getElementById('workForm');
    if (workForm) {
        workForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const submitBtn = workForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;

            const assignedStaff = document.getElementById('assignStaff').value;
            const matchedStaff = staffList.find(s => s.name === assignedStaff);
            const matchedCreator = staffList.find(s => s.name === currentUser);
            const categoryInputVal = (document.getElementById('categoryInput')?.value || '').trim();
            const workCategoryVal = (document.getElementById('workCategory')?.value || '').trim();
            const rawCategory = categoryInputVal || workCategoryVal;

            if (!assignedStaff) {
                showNotification('Please select a staff member', 'error');
                return;
            }

            if (!rawCategory) {
                showNotification('Please select a category', 'error');
                return;
            }

            // Require category to exist in database (+ Add Category button must be used to create new categories)
            const matchedCategory = categories.find(cat => (cat.name || '').toLowerCase() === rawCategory.toLowerCase());
            if (!matchedCategory) {
                showNotification('Category not found! Click "+ Add Category"', 'error');
                return;
            }

            const category = matchedCategory.name;

            const workData = {
                work_name: document.getElementById('workName').value,
                category: category,
                whatsapp_number: document.getElementById('whatsappNumber').value,
                description: document.getElementById('workDescription').value,
                mrp: parseFloat(document.getElementById('workMrp').value) || null,
                quotation_rate: parseFloat(document.getElementById('workQuotationRate').value) || null,
                assigned_staff: assignedStaff,
                assigned_staff_id: matchedStaff ? matchedStaff.id : null,
                deadline: document.getElementById('workDeadline').value || null,
                deadline_time: document.getElementById('workDeadlineTime').value || null,
                priority: 'Medium',
                status: 'Pending',
                created_by: currentUser,
                created_by_staff_id: matchedCreator ? matchedCreator.id : null,
                images: uploadedImages.map(img => img.url)
            };

            try {
                const { data, error } = await sb
                    .from('works')
                    .insert([workData])
                    .select();

                if (error) throw error;

                // Delete converted enquiry from enquiries table upon successful work creation
                if (convertingEnquiryId) {
                    try {
                        await sb.from('enquiries').delete().eq('id', convertingEnquiryId);
                        convertingEnquiryId = null;
                        await refreshEnquiries();
                    } catch (eErr) {
                        console.error('Error removing converted enquiry:', eErr);
                    }
                }

                resetForm();
                uploadedImages = [];
                updateImagePreview();
                await refreshWorks();
                showTab('works');
                showNotification('Work added successfully!', 'success');

                if (assignedStaff !== currentUser) {
                    await createNotification(
                        assignedStaff,
                        currentUser,
                        data[0].id,
                        'work_assigned',
                        `${currentUser} assigned you a new work`,
                        `"${workData.work_name}" has been assigned to you`,
                        sessionId
                    );
                }

            } catch (error) {
                console.error('Error adding work:', error);
                showNotification('Failed to add work', 'error');
            } finally {
                // Restore button state
                submitBtn.disabled = false;
                submitBtn.classList.remove('opacity-70', 'cursor-not-allowed');
                submitBtn.innerHTML = originalBtnText;
            }
        });
    }

    const addCategoryForm = document.getElementById('addCategoryForm');
    if (addCategoryForm) {
        addCategoryForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const categoryName = document.getElementById('newCategoryName').value.trim();

            if (!categoryName) {
                showNotification('Please enter a category name', 'error');
                return;
            }

            const existingCategory = categories.find(cat =>
                cat.name.toLowerCase() === categoryName.toLowerCase()
            );

            if (existingCategory) {
                showNotification('Category already exists', 'error');
                return;
            }

            try {
                const { data, error } = await sb
                    .from('categories')
                    .insert([{
                        name: categoryName,
                        created_by: currentUser
                    }])
                    .select();

                if (error) throw error;

                await refreshCategories();
                selectCategory(categoryName);

                document.getElementById('addCategoryModal').classList.add('hidden');
                document.getElementById('addCategoryForm').reset();
                showNotification('Category added successfully!', 'success');

            } catch (error) {
                console.error('Error adding category:', error);
                showNotification('Failed to add category', 'error');
            }
        });
    }



    const editWorkForm = document.getElementById('editWorkForm');
    if (editWorkForm) {
        editWorkForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            if (!editingWorkId) return;

            const editCategoryInputVal = (document.getElementById('editCategoryInput')?.value || '').trim();
            const editWorkCategoryVal = (document.getElementById('editWorkCategory')?.value || '').trim();
            const rawCategory = editCategoryInputVal || editWorkCategoryVal;

            if (!rawCategory) {
                showNotification('Please select a category', 'error');
                return;
            }

            const matchedCategory = categories.find(cat => (cat.name || '').toLowerCase() === rawCategory.toLowerCase());
            if (!matchedCategory) {
                showNotification('Category not found! Click "+ Add Category"', 'error');
                return;
            }

            const category = matchedCategory.name;

            const allImages = [...(currentWorkImages || []), ...editUploadedImages.map(img => img.url)];

            const updatedWork = {
                work_name: document.getElementById('editWorkName').value,
                category: category,
                whatsapp_number: document.getElementById('editWhatsappNumber').value,
                description: document.getElementById('editWorkDescription').value,
                assigned_staff: document.getElementById('editAssignStaff').value,
                status: document.getElementById('editWorkStatus').value,
                deadline: document.getElementById('editWorkDeadline').value || null,
                deadline_time: document.getElementById('editWorkDeadlineTime').value || null,
                images: allImages
            };

            const mrpValue = parseFloat(document.getElementById('editWorkMrp').value);
            const quotationValue = parseFloat(document.getElementById('editWorkQuotationRate').value);

            if (!isNaN(mrpValue)) {
                updatedWork.mrp = mrpValue;
            }
            if (!isNaN(quotationValue)) {
                updatedWork.quotation_rate = quotationValue;
            }

            try {
                const { error } = await sb
                    .from('works')
                    .update(updatedWork)
                    .eq('id', editingWorkId);

                if (error) throw error;

                const modal = document.getElementById('editWorkModal');
                if (modal) {
                    modal.classList.add('hidden');
                }
                editingWorkId = null;
                editUploadedImages = [];
                currentWorkImages = [];
                unlockBodyScroll();

                await refreshWorks();
                showNotification('Work updated successfully!', 'success');

            } catch (error) {
                console.error('Error updating work:', error);
                showNotification('❌ Failed to update work', 'error');
            }
        });
    }
}

// == NOTIFICATION SYSTEM ==
async function createNotification(recipientUser, senderUser, workId, type, title, message, senderSessionId) {
    try {
        const { error } = await sb
            .from('notifications')
            .insert([{
                recipient_user: recipientUser,
                sender_user: senderUser,
                work_id: workId,
                notification_type: type,
                title: title,
                message: message,
                session_id: senderSessionId
            }]);

        if (error) throw error;

        console.log('✅ Notification created successfully');
    } catch (error) {
        console.error('Error creating notification:', error);
    }
}

// == DROPDOWN MANAGEMENT ==
function setupDropdownHandlers() {
    document.addEventListener('click', function (event) {
        if (!event.target.closest('.custom-dropdown') &&
            !event.target.closest('.status-dropdown') &&
            !event.target.closest('.profile-dropdown')) {
            closeAllDropdowns();
            closeProfileDropdown(event);
        }
    });
}

function closeAllDropdowns() {
    const dropdowns = [
        { element: 'statusDropdown', icon: 'statusFilterIcon' },
        { element: 'categoryDropdown', icon: 'categoryFilterIcon' },
        { element: 'creatorDropdown', icon: 'creatorFilterIcon' },
        { element: 'assignStaffDropdown', icon: 'assignStaffIcon' },
        { element: 'categorySearchDropdown', icon: 'categoryIcon' }
    ];

    dropdowns.forEach(({ element, icon }) => {
        const dropdown = document.getElementById(element);
        const iconEl = document.getElementById(icon);
        if (dropdown) {
            dropdown.classList.add('hidden');
        }
        if (iconEl) {
            iconEl.style.transform = 'rotate(0deg)';
        }
    });

    document.querySelectorAll('.status-dropdown-menu').forEach(dropdown => {
        dropdown.remove();
    });

    document.querySelectorAll('[id^="statusDropdown-"]').forEach(dropdown => {
        dropdown.classList.add('hidden');
    });
}

function toggleDropdown(dropdownId, iconId) {
    const dropdown = document.getElementById(dropdownId);
    const icon = document.getElementById(iconId);

    if (!dropdown || !icon) return;

    const isHidden = dropdown.classList.contains('hidden');
    closeAllDropdowns();

    if (isHidden) {
        dropdown.classList.remove('hidden');
        icon.style.transform = 'rotate(180deg)';
    }
}

// Toggle filter container
function toggleFilters() {
    const container = document.getElementById('filterContainer');
    if (container) {
        container.classList.toggle('hidden');
    }
}

// Individual dropdown toggle functions
function toggleStatusDropdown() {
    toggleDropdown('statusDropdown', 'statusFilterIcon');
}

function toggleCategoryDropdown() {
    toggleDropdown('categoryDropdown', 'categoryFilterIcon');
}

function toggleCreatorDropdown() {
    toggleDropdown('creatorDropdown', 'creatorFilterIcon');
}

function toggleAssignStaffDropdown() {
    toggleDropdown('assignStaffDropdown', 'assignStaffIcon');
}

function toggleCategorySearchDropdown(forceOpen) {
    const dropdown = document.getElementById('categorySearchDropdown');
    const icon = document.getElementById('categoryIcon');
    if (!dropdown) return;

    const isHidden = dropdown.classList.contains('hidden');

    if (typeof closeAllDropdowns === 'function') {
        closeAllDropdowns();
    }

    if (forceOpen || isHidden) {
        dropdown.classList.remove('hidden');
        if (icon) icon.style.transform = 'rotate(180deg)';
        const searchInput = document.getElementById('categoryInput');
        if (searchInput) {
            filterCategories(searchInput.value || '');
        }
    } else {
        dropdown.classList.add('hidden');
        if (icon) icon.style.transform = 'rotate(0deg)';
    }
}

// == FILTER SELECTION FUNCTIONS ==
function selectStatusFilter(value) {
    currentFilters.status = value;
    document.getElementById('statusFilterText').textContent = value === 'all' ? 'All Status' : value;

    // Toggle historical view modes if specifically selected from dropdown
    if (value === 'Completed') {
        showCompletedWorks = true;
        showUnpaidWorks = false;
    } else if (value === 'Unpaid') {
        showUnpaidWorks = true;
        showCompletedWorks = false;
    } else if (value !== 'all') {
        // If selecting a specific active status, ensure we aren't in history mode
        showCompletedWorks = false;
        showUnpaidWorks = false;
    }

    closeAllDropdowns();
    renderWorks();
    updateMemberTiles();
}

function selectCreatorFilter(value) {
    currentFilters.creator = value;
    document.getElementById('creatorFilterText').textContent = value === 'all' ? 'All Creators' : value;
    closeAllDropdowns();
    renderWorks();
}

function selectAssignStaff(value) {
    const assignStaffInput = document.getElementById('assignStaff');
    const assignStaffText = document.getElementById('assignStaffText');

    if (assignStaffInput && assignStaffText) {
        assignStaffInput.value = value;
        assignStaffText.textContent = value;
    }
    closeAllDropdowns();
}

// == CANCEL ADD WORK ==
function cancelAddWork() {
    resetForm();
    uploadedImages = [];
    updateImagePreview();
    showTab('dashboard');
}

// == CLEAR FILTERS ==
function clearAllFilters() {
    showCompletedWorks = false;
    showUnpaidWorks = false; // UPDATED: Clear unpaid filter
    deepSearchActive = false; // Reset deep search when clearing all filters
    currentFilters = {
        member: 'all',
        status: 'all',
        deadline: 'all',
        creator: 'all',
        category: 'all'
    };

    // Preserve currentSearchTerm and search input value
    // currentSearchTerm = '';
    // document.getElementById('workSearchInput').value = '';

    document.getElementById('statusFilterText').textContent = 'All Status';
    document.getElementById('categoryFilterText').textContent = 'All Categories';
    document.getElementById('creatorFilterText').textContent = 'All Creators';

    selectMemberTile('all');

    closeAllDropdowns();
    renderWorks();
    updateMemberTiles();
    updateStats();
    showNotification('All filters cleared', 'info');
}

// == MEMBER TILES ==
function selectMemberTile(member) {
    document.querySelectorAll('.member-tile').forEach(tile => {
        tile.classList.remove('active');
    });

    const tiles = document.querySelectorAll('.member-tile');
    tiles.forEach(tile => {
        if ((member === 'all' && tile.textContent.includes('All')) ||
            (member !== 'all' && tile.textContent.includes(member))) {
            tile.classList.add('active');
        }
    });

    currentFilters.member = member;
    localStorage.setItem('selectedMemberFilter', member);
    renderWorks();
}

function updateMemberTiles() {
    let baseWorks = works;

    if (currentWorkViewMode === 'active') {
        baseWorks = works.filter(w => w.status !== 'Completed' && w.status !== 'Unpaid' && w.status !== 'Delivery');
        if (currentActiveSubFilter !== 'all') {
            baseWorks = baseWorks.filter(w => w.status === currentActiveSubFilter);
        }
    } else if (currentWorkViewMode === 'delivery') {
        baseWorks = works.filter(w => w.status === 'Delivery');
    } else if (currentWorkViewMode === 'unpaid') {
        baseWorks = works.filter(w => w.status === 'Unpaid');
    } else if (currentWorkViewMode === 'completed') {
        baseWorks = works.filter(w => w.status === 'Completed');
    } else if (currentWorkViewMode === 'all') {
        baseWorks = works;
    }

    let contextWorks = baseWorks;

    // Apply Search to contextWorks
    if (currentSearchTerm) {
        contextWorks = baseWorks.filter(work => getWorkSearchScore(work, currentSearchTerm) > 0);
    }

    // Apply Category & Creator filters
    if (currentFilters.category !== 'all') {
        contextWorks = contextWorks.filter(w => w.category === currentFilters.category);
    }
    if (currentFilters.creator !== 'all') {
        contextWorks = contextWorks.filter(w => w.created_by === currentFilters.creator);
    }

    // Calculate final counts for each staff member tile
    const counts = {
        all: contextWorks.length,
        Irshad: contextWorks.filter(w => w.assigned_staff === 'Irshad').length,
        Niyas: contextWorks.filter(w => w.assigned_staff === 'Niyas').length,
        Muhammed: contextWorks.filter(w => w.assigned_staff === 'Muhammed').length,
        Nihana: contextWorks.filter(w => w.assigned_staff === 'Nihana').length,
        Safvan: contextWorks.filter(w => w.assigned_staff === 'Safvan').length,
        Najil: contextWorks.filter(w => w.assigned_staff === 'Najil').length
    };

    const countElements = [
        { id: 'allCount', count: counts.all },
        { id: 'irshadCount', count: counts.Irshad },
        { id: 'niyasCount', count: counts.Niyas },
        { id: 'muhammedCount', count: counts.Muhammed },
        { id: 'nihanaCount', count: counts.Nihana },
        { id: 'safvanCount', count: counts.Safvan },
        { id: 'najilCount', count: counts.Najil }
    ];

    countElements.forEach(({ id, count }) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = `${count} works`;
        }
    });
}

// == UPDATED: DASHBOARD NAVIGATION WITH UNPAID SUPPORT ==
// == SEGMENTED WORK VIEW TABS CONTROL ==
let currentWorkViewMode = 'active';

function resetMemberFilterToAll() {
    currentFilters.member = 'all';
    localStorage.setItem('selectedMemberFilter', 'all');
    document.querySelectorAll('.member-tile').forEach(tile => {
        tile.classList.remove('active');
        if (tile.textContent.includes('All')) {
            tile.classList.add('active');
        }
    });
}

function setActiveSubFilter(status) {
    currentActiveSubFilter = status;
    updateActiveSubFilterUI();
    renderWorks();
    updateMemberTiles();
}

function updateActiveSubFilterUI() {
    const bar = document.getElementById('activeSubFilterBar');
    if (!bar) return;

    if (currentWorkViewMode !== 'active') {
        bar.classList.add('hidden');
        return;
    }
    bar.classList.remove('hidden');

    const stages = ['all', 'Pending', 'Proof', 'Outsource'];
    const activeStyles = {
        all: ['bg-gray-900', 'text-white', 'shadow-2xs'],
        Pending: ['bg-orange-500', 'text-white', 'shadow-2xs'],
        Proof: ['bg-purple-600', 'text-white', 'shadow-2xs'],
        Outsource: ['bg-blue-600', 'text-white', 'shadow-2xs']
    };
    const inactiveBadgeStyles = {
        all: ['bg-gray-100', 'text-gray-700'],
        Pending: ['bg-orange-100', 'text-orange-700'],
        Proof: ['bg-purple-100', 'text-purple-700'],
        Outsource: ['bg-blue-100', 'text-blue-700']
    };

    // Compute counts for current member / search / category / creator
    let activeBase = works.filter(w => w.status !== 'Completed' && w.status !== 'Unpaid' && w.status !== 'Delivery');
    if (currentSearchTerm) {
        activeBase = activeBase.filter(w => getWorkSearchScore(w, currentSearchTerm) > 0);
    }
    if (currentFilters.member !== 'all') {
        activeBase = activeBase.filter(w => w.assigned_staff === currentFilters.member);
    }
    if (currentFilters.category !== 'all') {
        activeBase = activeBase.filter(w => w.category === currentFilters.category);
    }
    if (currentFilters.creator !== 'all') {
        activeBase = activeBase.filter(w => w.created_by === currentFilters.creator);
    }

    const stageCounts = {
        all: activeBase.length,
        Pending: activeBase.filter(w => w.status === 'Pending').length,
        Proof: activeBase.filter(w => w.status === 'Proof').length,
        Outsource: activeBase.filter(w => w.status === 'Outsource').length
    };

    stages.forEach(st => {
        const btn = document.getElementById(`subFilter-${st}`);
        const badge = document.getElementById(`subCount-${st}`);
        if (!btn) return;
        const isSelected = currentActiveSubFilter === st;

        btn.classList.remove(
            'bg-gray-900', 'bg-orange-500', 'bg-purple-600', 'bg-blue-600',
            'text-white', 'shadow-2xs', 'bg-white', 'border', 'border-gray-200', 'text-gray-600'
        );

        const dot = btn.querySelector('.rounded-full.w-2');
        if (isSelected) {
            btn.classList.add(...activeStyles[st]);
            if (dot) dot.classList.add('bg-white');
            if (badge) {
                badge.classList.remove(...inactiveBadgeStyles[st]);
                badge.classList.add('bg-white/20', 'text-white');
            }
        } else {
            btn.classList.add('bg-white', 'border', 'border-gray-200', 'text-gray-600');
            if (dot) dot.classList.remove('bg-white');
            if (badge) {
                badge.classList.remove('bg-white/20', 'text-white');
                badge.classList.add(...inactiveBadgeStyles[st]);
            }
        }

        if (badge) badge.textContent = isWorksLoaded ? stageCounts[st] : '...';
    });
}

function setWorkViewMode(mode) {
    currentWorkViewMode = mode;
    localStorage.setItem('selectedWorkViewMode', mode);

    if (mode === 'all') {
        showCompletedWorks = true;
        showUnpaidWorks = true;
        currentFilters.status = 'all';
        ensureCompletedWorksLoaded();
    } else if (mode === 'active') {
        showCompletedWorks = false;
        showUnpaidWorks = false;
        currentFilters.status = 'all';
    } else if (mode === 'delivery') {
        showCompletedWorks = false;
        showUnpaidWorks = false;
        currentFilters.status = 'Delivery';
        resetMemberFilterToAll();
    } else if (mode === 'unpaid') {
        showUnpaidWorks = true;
        showCompletedWorks = false;
        currentFilters.status = 'Unpaid';
        resetMemberFilterToAll();
    } else if (mode === 'completed') {
        showCompletedWorks = true;
        showUnpaidWorks = false;
        currentFilters.status = 'Completed';
        ensureCompletedWorksLoaded();
    }

    updateWorkViewTabsUI();
    updateActiveSubFilterUI();
    renderWorks();
    updateMemberTiles();
}

function updateWorkViewTabsUI() {
    const tabConfigs = [
        {
            mode: 'all',
            btn: document.getElementById('viewAllBtn'),
            badge: document.getElementById('allBadgeCount'),
            activeBtnClasses: ['active', 'bg-indigo-600', 'text-white', 'shadow-sm'],
            inactiveIconClass: 'text-indigo-500',
            inactiveBadgeClasses: ['bg-indigo-100', 'text-indigo-700']
        },
        {
            mode: 'active',
            btn: document.getElementById('viewActiveBtn'),
            badge: document.getElementById('activeBadgeCount'),
            activeBtnClasses: ['active', 'bg-blue-600', 'text-white', 'shadow-sm'],
            inactiveIconClass: 'text-blue-500',
            inactiveBadgeClasses: ['bg-blue-100', 'text-blue-700']
        },
        {
            mode: 'delivery',
            btn: document.getElementById('viewDeliveryBtn'),
            badge: document.getElementById('deliveryBadgeCount'),
            activeBtnClasses: ['active', 'bg-teal-600', 'text-white', 'shadow-sm'],
            inactiveIconClass: 'text-teal-500',
            inactiveBadgeClasses: ['bg-teal-100', 'text-teal-700']
        },
        {
            mode: 'unpaid',
            btn: document.getElementById('viewUnpaidBtn'),
            badge: document.getElementById('unpaidBadgeCount'),
            activeBtnClasses: ['active', 'bg-rose-600', 'text-white', 'shadow-sm'],
            inactiveIconClass: 'text-rose-500',
            inactiveBadgeClasses: ['bg-rose-100', 'text-rose-700']
        },
        {
            mode: 'completed',
            btn: document.getElementById('viewCompletedBtn'),
            badge: document.getElementById('completedBadgeCount'),
            activeBtnClasses: ['active', 'bg-emerald-600', 'text-white', 'shadow-sm'],
            inactiveIconClass: 'text-emerald-500',
            inactiveBadgeClasses: ['bg-emerald-100', 'text-emerald-700']
        }
    ];

    tabConfigs.forEach(cfg => {
        if (!cfg.btn) return;
        const icon = cfg.btn.querySelector('svg');
        const isSelected = currentWorkViewMode === cfg.mode;

        // Reset button classes
        cfg.btn.classList.remove(
            'active', 'bg-white', 'text-gray-900', 'shadow-2xs', 'shadow-sm',
            'text-gray-600', 'hover:text-gray-900', 'hover:bg-white/60',
            'bg-indigo-600', 'bg-blue-600', 'bg-teal-600', 'bg-rose-600', 'bg-emerald-600',
            'text-white'
        );

        if (isSelected) {
            cfg.btn.classList.add(...cfg.activeBtnClasses);
            if (icon) {
                icon.classList.remove(cfg.inactiveIconClass);
                icon.classList.add('text-white');
            }
            if (cfg.badge) {
                cfg.badge.classList.remove(...cfg.inactiveBadgeClasses);
                cfg.badge.classList.add('bg-white/20', 'text-white');
            }
        } else {
            cfg.btn.classList.add('text-gray-600', 'hover:text-gray-900', 'hover:bg-white/60');
            if (icon) {
                icon.classList.remove('text-white');
                icon.classList.add(cfg.inactiveIconClass);
            }
            if (cfg.badge) {
                cfg.badge.classList.remove('bg-white/20', 'text-white');
                cfg.badge.classList.add(...cfg.inactiveBadgeClasses);
            }
        }
    });

    const activeCount = works.filter(w => w.status !== 'Completed' && w.status !== 'Unpaid' && w.status !== 'Delivery').length;
    const deliveryCount = works.filter(w => w.status === 'Delivery').length;
    const unpaidCount = works.filter(w => w.status === 'Unpaid').length;
    const completedCount = completedWorksLoaded
        ? works.filter(w => w.status === 'Completed').length
        : completedWorksCount;
    const allCount = completedWorksLoaded
        ? works.length
        : (works.filter(w => w.status !== 'Completed').length + completedCount);

    const allBadge = document.getElementById('allBadgeCount');
    const activeBadge = document.getElementById('activeBadgeCount');
    const deliveryBadge = document.getElementById('deliveryBadgeCount');
    const unpaidBadge = document.getElementById('unpaidBadgeCount');
    const completedBadge = document.getElementById('completedBadgeCount');

    if (allBadge) allBadge.textContent = isWorksLoaded ? allCount : '...';
    if (activeBadge) activeBadge.textContent = isWorksLoaded ? activeCount : '...';
    if (deliveryBadge) deliveryBadge.textContent = isWorksLoaded ? deliveryCount : '...';
    if (unpaidBadge) unpaidBadge.textContent = isWorksLoaded ? unpaidCount : '...';
    if (completedBadge) completedBadge.textContent = isWorksLoaded ? completedCount : '...';
}

function goToWorksWithFilter(filterType) {
    showTab('works');

    if (filterType === 'Completed') {
        setWorkViewMode('completed');
    } else if (filterType === 'Delivery') {
        setWorkViewMode('delivery');
    } else if (filterType === 'Unpaid') {
        setWorkViewMode('unpaid');
    } else if (filterType === 'today') {
        setWorkViewMode('active');
        currentFilters.deadline = 'today';
        renderWorks();
    } else {
        setWorkViewMode('active');
    }
}

// == NOTIFICATION MANAGEMENT ==
async function requestNotificationPermission() {
    if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        notificationsEnabled = permission === 'granted';
        if (notificationsEnabled) {
            console.log('✅ Browser notifications enabled');
        } else {
            console.log('⚠️ Browser notifications denied');
        }
    }
}

function showBrowserNotification(title, options = {}) {
    if (notificationsEnabled && 'Notification' in window) {
        const swOptions = {
            icon: options.icon || 'logo.png',
            body: options.body || '',
            image: options.image,
            badge: 'logo.png',
            tag: options.tag || 'work-update',
            requireInteraction: false,
            vibrate: [100, 50, 100],
            data: {
                url: './'
            },
            ...options
        };

        // Use Service Worker if available (much more stable in background/minimized states)
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, swOptions);
            });
        } else {
            // Fallback to standard client-side Notification
            new Notification(title, swOptions);
        }
    }
}

function toggleNotifications() {
    if (!notificationsEnabled) {
        requestNotificationPermission().then(() => {
            if (notificationsEnabled) {
                showNotification('Browser notifications enabled successfully!', 'success');
            } else {
                showNotification('Notification permission denied', 'error');
            }
        });
    } else {
        showNotification('Notifications are already enabled!', 'info');
    }
}


// == SETUP MEMBER FILTERS ==
function setupMemberFilters() {
    // All staff can see all members' works
}

// == REAL-TIME SUBSCRIPTIONS ==
function subscribeToWorks() {
    sb
        .channel('works-changes')
        .on('postgres_changes',
            { event: '*', schema: 'public', table: 'works' },
            async (payload) => {
                console.log('Works table changed:', payload);
                setTimeout(async () => {
                    await refreshWorks();
                }, 500);
            }
        )
        .subscribe();
}

function subscribeToNotifications() {
    sb
        .channel('notifications-changes')
        .on('postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'notifications' },
            (payload) => {
                const notification = payload.new;
                if (notification.recipient_user === currentUser &&
                    notification.session_id !== sessionId) {
                    showBrowserNotification(notification.title, {
                        body: notification.message,
                        icon: memberAvatars[notification.sender_user],
                        tag: notification.notification_type
                    });
                }
            }
        )
        .subscribe();
}

function subscribeToEnquiries() {
    sb
        .channel('enquiries-changes')
        .on('postgres_changes',
            { event: '*', schema: 'public', table: 'enquiries' },
            async (payload) => {
                console.log('🔄 Enquiries table changed:', payload);
                setTimeout(async () => {
                    await refreshEnquiries();
                }, 500);
            }
        )
        .subscribe();
}

// == WORKS MANAGEMENT ==
async function ensureCompletedWorksLoaded() {
    if (completedWorksLoaded) return;
    if (completedWorksLoadPromise) return completedWorksLoadPromise;

    completedWorksLoadPromise = (async () => {
        try {
            let completedList = [];
            let from = 0;
            const limit = 1000;
            let hasMore = true;

            while (hasMore) {
                const { data, error } = await sb
                    .from('works')
                    .select('*')
                    .eq('status', 'Completed')
                    .order('created_at', { ascending: false })
                    .range(from, from + limit - 1);

                if (error) throw error;
                completedList = completedList.concat(data || []);
                if (!data || data.length < limit) {
                    hasMore = false;
                } else {
                    from += limit;
                }
            }

            const nonCompleted = works.filter(w => w.status !== 'Completed');
            works = [...nonCompleted, ...completedList];
            completedWorksLoaded = true;
            completedWorksCount = completedList.length;
            totalWorksCount = works.length;

            renderWorks();
            updateStats();
            updateMemberTiles();
            updateRecentActivity();
        } catch (err) {
            console.error('Error lazy-loading completed works:', err);
        } finally {
            completedWorksLoadPromise = null;
        }
    })();

    return completedWorksLoadPromise;
}

async function refreshWorks(retries = 3) {
    try {
        const todayStr = new Date().toISOString().split('T')[0];

        // Fast startup: fetch non-Completed works + exact Completed count + top 20 recent Completed for Dashboard
        const [activeRes, completedCountRes, recentCompletedRes] = await Promise.all([
            sb.from('works').select('*').neq('status', 'Completed').order('created_at', { ascending: false }),
            sb.from('works').select('id', { count: 'exact', head: true }).eq('status', 'Completed'),
            sb.from('works').select('*').eq('status', 'Completed').order('created_at', { ascending: false }).limit(20)
        ]);

        if (activeRes.error) throw activeRes.error;
        if (completedCountRes.error) throw completedCountRes.error;

        const nonCompleted = activeRes.data || [];
        const recentCompleted = recentCompletedRes.data || [];
        const exactCompletedCount = completedCountRes.count || 0;

        works = [...nonCompleted, ...recentCompleted];
        completedWorksLoaded = exactCompletedCount <= 20;
        completedWorksLoadPromise = null;

        totalWorksCount = nonCompleted.length + exactCompletedCount;
        activeWorksCount = nonCompleted.filter(w => ['Pending', 'Outsource', 'Proof'].includes(w.status)).length;
        unpaidWorksCount = nonCompleted.filter(w => w.status === 'Unpaid').length;
        completedWorksCount = exactCompletedCount;
        dueTodayWorksCount = nonCompleted.filter(w => w.deadline === todayStr && !['Delivery', 'Unpaid'].includes(w.status)).length;
        isWorksLoaded = true;

        renderWorks();
        updateStats();
        updateMemberTiles();
        updateRecentActivity();

        if (!completedWorksLoaded) {
            if (currentWorkViewMode === 'all' || currentWorkViewMode === 'completed' || deepSearchActive) {
                ensureCompletedWorksLoaded();
            } else {
                // Silent background prefetch so Completed/All/Deep Search are ready without blocking startup
                setTimeout(() => {
                    if (!completedWorksLoaded) ensureCompletedWorksLoaded();
                }, 2000);
            }
        }
    } catch (error) {
        console.error('Error fetching works:', error);
        if (retries > 1) {
            // Retry silently after short delay — don't bother user
            await new Promise(r => setTimeout(r, 1500));
            return refreshWorks(retries - 1);
        }
        showNotification('Failed to load works. Please check connection.', 'error');
    }
}

// == UPDATED: FILTER WORKS WITH PERFORMANCE OPTIMIZATION ==
let foundHiddenMatchesCount = 0;

function filterWorks() {
    let filteredWorks = [...works];

    // Handle view mode filter first
    if (currentWorkViewMode === 'active') {
        filteredWorks = filteredWorks.filter(work => work.status !== 'Completed' && work.status !== 'Unpaid' && work.status !== 'Delivery');
        if (currentActiveSubFilter !== 'all') {
            filteredWorks = filteredWorks.filter(work => work.status === currentActiveSubFilter);
        }
    } else if (currentWorkViewMode === 'delivery') {
        filteredWorks = filteredWorks.filter(work => work.status === 'Delivery');
    } else if (currentWorkViewMode === 'unpaid') {
        filteredWorks = filteredWorks.filter(work => work.status === 'Unpaid');
    } else if (currentWorkViewMode === 'completed') {
        filteredWorks = filteredWorks.filter(work => work.status === 'Completed');
    } else if (currentWorkViewMode === 'all') {
        // Show all works across all statuses
    }

    // Apply search filter (Listary-style fuzzy & out-of-order)
    const searchScores = new Map();
    if (currentSearchTerm) {
        filteredWorks = filteredWorks.filter(work => {
            const score = getWorkSearchScore(work, currentSearchTerm);
            if (score > 0) {
                searchScores.set(work.id, score);
                return true;
            }
            return false;
        });
    }

    // Member filter (staff tiles)
    if (currentFilters.member !== 'all') {
        filteredWorks = filteredWorks.filter(work => work.assigned_staff === currentFilters.member);
    }
    if (currentFilters.category !== 'all') {
        filteredWorks = filteredWorks.filter(work => work.category === currentFilters.category);
    }
    if (currentFilters.creator !== 'all') {
        filteredWorks = filteredWorks.filter(work => work.created_by === currentFilters.creator);
    }

    if (currentFilters.deadline !== 'all') {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        filteredWorks = filteredWorks.filter(work => {
            if (!work.deadline) return false;

            const workDeadline = new Date(work.deadline);
            workDeadline.setHours(0, 0, 0, 0);

            if (currentFilters.deadline === 'today') {
                return workDeadline.getTime() === today.getTime();
            } else if (currentFilters.deadline === 'overdue') {
                return workDeadline.getTime() < today.getTime();
            } else if (currentFilters.deadline === 'upcoming') {
                return workDeadline.getTime() > today.getTime();
            }
            return true;
        });
    }

    // Sort by search relevance first when searching, then overdue/pending/date
    filteredWorks.sort((a, b) => {
        if (currentSearchTerm) {
            const diff = (searchScores.get(b.id) || 0) - (searchScores.get(a.id) || 0);
            if (diff !== 0) return diff;
        }

        const aOverdue = isOverdue(a);
        const bOverdue = isOverdue(b);
        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;

        const aPending = a.status === 'Pending';
        const bPending = b.status === 'Pending';
        if (aPending && !bPending) return -1;
        if (!aPending && bPending) return 1;

        return new Date(b.created_at) - new Date(a.created_at);
    });

    return filteredWorks;
}

let currentRenderLimit = 50;

window.loadMoreWorks = function () {
    currentRenderLimit += 50;
    renderWorks(false);
};

function renderWorks(resetLimit = true) {
    if (resetLimit) {
        currentRenderLimit = 50;
    }

    const container = document.getElementById('worksCardsContainer');
    const noWorks = document.getElementById('noWorks');

    if (!container) return;

    // == FLIP ANIMATION: FIRST (Capture Positions) ==
    const oldPositions = new Map();
    container.querySelectorAll('.work-card').forEach(card => {
        const id = card.getAttribute('data-work-id');
        if (id) {
            oldPositions.set(id, card.getBoundingClientRect());
        }
    });

    const filteredWorks = filterWorks();

    // Clean up deep search toggle if it exists
    const existingToggle = document.getElementById('deepSearchToggle');
    if (existingToggle) existingToggle.remove();

    if (!isWorksLoaded || ((currentWorkViewMode === 'completed' || currentWorkViewMode === 'all') && !completedWorksLoaded)) {
        container.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center py-20 text-gray-500">
                <svg class="w-10 h-10 animate-spin text-indigo-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <p class="font-medium animate-pulse">${!isWorksLoaded ? 'Loading workspace...' : 'Loading completed works...'}</p>
            </div>
        `;
        if (noWorks) noWorks.classList.add('hidden');
        return;
    }

    if (filteredWorks.length === 0 && foundHiddenMatchesCount === 0) {
        container.innerHTML = '';
        if (noWorks) noWorks.classList.remove('hidden');
        return;
    }

    if (noWorks) noWorks.classList.add('hidden');

    // Slice for performance
    const worksToRender = filteredWorks.slice(0, currentRenderLimit);

    // == UPDATE DOM ==
    container.innerHTML = worksToRender.map(work => createWorkCard(work)).join('');

    // Ensure staff counts and sub-filter counts are updated based on the current view mode
    updateMemberTiles();
    updateActiveSubFilterUI();

    // Add Load More Button
    if (filteredWorks.length > currentRenderLimit) {
        const loadMoreDiv = document.createElement('div');
        loadMoreDiv.className = 'col-span-full flex justify-center mt-6 mb-8';
        loadMoreDiv.innerHTML = `
            <button onclick="loadMoreWorks()" class="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-bold shadow-sm flex items-center gap-2 cursor-pointer active:scale-95">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                Load More (${filteredWorks.length - currentRenderLimit} remaining)
            </button>
        `;
        container.appendChild(loadMoreDiv);
    }

    // Add Deep Search Toggle if hidden matches exist
    if (foundHiddenMatchesCount > 0 && !deepSearchActive) {
        const toggleDiv = document.createElement('div');
        toggleDiv.id = 'deepSearchToggle';
        toggleDiv.className = 'col-span-full mt-4 mb-8'; // Added margin for spacing
        toggleDiv.innerHTML = `
            <button onclick="toggleDeepSearch()" class="w-full py-4 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all flex items-center justify-center gap-2 group">
                <svg class="w-5 h-5 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
                <span class="font-medium">Found ${foundHiddenMatchesCount} more matches in History. <span class="underline">Search Everywhere?</span></span>
            </button>
        `;
        container.appendChild(toggleDiv);
    }

    // == FLIP ANIMATION: LAST, INVERT, PLAY ==
    container.querySelectorAll('.work-card').forEach(newCard => {
        const id = newCard.getAttribute('data-work-id');
        const oldPos = oldPositions.get(id);

        if (oldPos) {
            const newPos = newCard.getBoundingClientRect();
            const deltaX = oldPos.left - newPos.left;
            const deltaY = oldPos.top - newPos.top;

            // Only animate if the element actually moved
            if (Math.abs(deltaX) > 0.5 || Math.abs(deltaY) > 0.5) {
                // INVERT: Move it back to where it was
                newCard.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
                newCard.style.transition = 'none';
                newCard.style.zIndex = '10'; // Ensure it slides over others

                // PLAY: Animate to new position
                requestAnimationFrame(() => {
                    // Force reflow
                    newCard.offsetHeight;

                    // Disable hover effects during animation to prevent conflict/stutter
                    newCard.style.pointerEvents = 'none';

                    newCard.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
                    newCard.style.transform = '';

                    // Cleanup z-index and re-enable pointer events
                    setTimeout(() => {
                        newCard.style.zIndex = '';
                        newCard.style.pointerEvents = '';
                    }, 500);
                });
            }
        } else if (oldPositions.size > 0) {
            // Entry animation for new cards (if list wasn't empty)
            newCard.style.opacity = '0';
            newCard.style.transform = 'translateY(10px)'; // Minimal slide up
            newCard.style.transition = 'none';

            requestAnimationFrame(() => {
                newCard.offsetHeight; // Reflow
                newCard.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'; // Faster, smoother
                newCard.style.opacity = '1';
                newCard.style.transform = 'translateY(0)';
            });
        }
    });
}

// == UPDATED: WORK CARD SCRIPT ==
function createWorkCard(work) {
    const isOverdueWork = isOverdue(work);
    const deadlineText = formatDeadline(work);
    const staffName = (work.assigned_staff || '').trim();
    const avatar = memberAvatars[staffName] || 'default-avatar.jpg';
    const isUnassigned = !staffName || staffName.toLowerCase() === 'unassigned';

    // Better Staff Display Logic for Work Cards
    const staffAvatarHtml = isUnassigned
        ? `<div class="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center ring-2 ring-gray-50 shadow-sm">
             <svg class="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>
           </div>`
        : `<div class="relative w-6 h-6">
               <img src="${avatar}" alt="${staffName}" class="w-full h-full rounded-full object-cover ring-2 ring-gray-50 shadow-sm" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
               <div class="hidden absolute inset-0 w-6 h-6 rounded-full bg-indigo-50 flex items-center justify-center ring-2 ring-gray-50 shadow-sm"><span class="text-[9px] font-bold text-indigo-600">${staffName[0]}</span></div>
           </div>`;

    const statusColors = {
        'Pending': 'bg-orange-100 text-orange-800',
        'Outsource': 'bg-blue-100 text-blue-800',
        'Proof': 'bg-purple-100 text-purple-800',
        'Delivery': 'bg-teal-100 text-teal-800',
        'Unpaid': 'bg-red-100 text-red-800',
        'Completed': 'bg-green-100 text-green-800'
    };

    const statusRingColors = {
        'Pending': 'hover:ring-orange-200',
        'Outsource': 'hover:ring-blue-200',
        'Proof': 'hover:ring-purple-200',
        'Delivery': 'hover:ring-teal-200',
        'Unpaid': 'hover:ring-red-200',
        'Completed': 'hover:ring-green-200'
    };

    const isUpdating = statusUpdateInProgress.has(work.id);

    // Filter out year from deadlineText (User request)
    const cleanDeadlineText = deadlineText.replace(/, \d{4}/, '');

    // Bottom-Left Image Thumbnail Logic
    const imageThumbnail = work.images && work.images.length > 0 ? `
        <div class="relative group/image mr-2">
            <img src="${work.images[0]}" alt="Work image" class="w-10 h-10 object-cover rounded-md border border-gray-200 shadow-sm cursor-pointer hover:opacity-90 transition-opacity" onclick="event.stopPropagation(); viewImage('${work.images[0]}')">
            ${work.images.length > 1 ? `
                <div class="absolute -top-1.5 -right-1.5 bg-gray-900 text-white text-[9px] font-bold w-4 h-4 flex items-center justify-center rounded-full border border-white shadow-sm pointer-events-none">
                    +${work.images.length - 1}
                </div>
            ` : ''}
        </div>
    ` : '';

    return `
        <div data-work-id="${work.id}" class="work-card group p-5 bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-300 border border-gray-100 min-w-0 flex flex-col h-full" onclick="showWorkDetails(${work.id})">
            
            <div class="flex justify-between items-start mb-2">
                <div class="flex items-center gap-1.5 min-w-0 max-w-[60%]">
                    ${isOverdueWork ? '<span class="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" title="Overdue"></span>' : ''}
                    <span class="text-xs font-semibold tracking-wide uppercase text-gray-500 bg-gray-50 px-2 py-0.5 rounded-md truncate">${work.category || 'No Category'}</span>
                </div>
                
                 <button class="status-button flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all ${statusColors[work.status] || 'bg-gray-100 text-gray-700'} ${isUpdating ? 'opacity-50' : `hover:ring-2 hover:ring-offset-1 ${statusRingColors[work.status] || 'hover:ring-gray-200'}`}" 
                        onclick="event.stopPropagation(); ${!isUpdating ? `showStatusDropdown(${work.id}, '${work.status}', this)` : ''}"
                        ${isUpdating ? 'disabled' : ''}>
                    <span>${work.status}</span>
                    ${!isUpdating ? `<svg class="w-3 h-3 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>` : ''}
                </button>
            </div>

            <h3 class="font-semibold text-gray-900 text-lg leading-snug mb-3 line-clamp-2" title="${work.work_name || 'Untitled Work'}">${work.work_name || 'Untitled Work'}</h3>

            <div class="flex flex-wrap items-center gap-y-2 gap-x-3 mb-3">
                <div class="flex items-center gap-2">
                    ${staffAvatarHtml}
                    <span class="text-sm font-medium ${isUnassigned ? 'text-gray-400 italic' : 'text-gray-700'} mt-1 truncate max-w-[100px]">${isUnassigned ? 'Unassigned' : staffName}</span>
                </div>
                
                <div class="flex items-center gap-1.5 px-2 py-1 rounded-md ${isOverdueWork ? 'bg-red-100/50 text-red-700' : 'bg-gray-50 text-gray-600'}">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                    <span class="text-xs font-medium">${cleanDeadlineText}</span>
                </div>
            </div>

            <div class="mt-auto"></div>
            
            <div class="h-px bg-gray-50 mb-3"></div>

            <div class="flex items-center justify-between h-10">
                <div class="flex items-center gap-2">
                    ${imageThumbnail}
                    <span class="text-xs text-gray-400 whitespace-nowrap">${formatRelativeTime(work.created_at)}</span>
                </div>

                <div class="flex items-center gap-1 pl-2">
                    ${work.whatsapp_number ? `
                        <button onclick="event.stopPropagation(); copyToClipboard('${work.whatsapp_number}', this)" 
                            class="text-emerald-500 hover:text-emerald-600 p-1.5 rounded-lg hover:bg-emerald-50 transition-colors flex items-center gap-1" title="WhatsApp">
                            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.394"></path></svg>
                            <span class="text-xs font-medium">${work.whatsapp_number}</span>
                        </button>
                    ` : ''}
                    
                    <button onclick="event.stopPropagation(); window.duplicateWork(${work.id})" class="text-gray-400 hover:text-violet-600 p-1.5 transition-colors" title="Duplicate Work">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                    </button>

                    <button onclick="event.stopPropagation(); window.editWork(${work.id})" class="text-gray-400 hover:text-indigo-600 p-1.5 transition-colors" title="Edit Work">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    
                    <button onclick="event.stopPropagation(); showDeleteConfirmation(${work.id}, '${work.work_name}')" class="text-gray-400 hover:text-red-600 p-1.5 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
        </div>
    `;
}




// == STATUS DROPDOWN ==
function showStatusDropdown(workId, currentStatus, buttonElement) {
    // Use modern status modal instead of old dropdown
    if (typeof showModernStatusModal === 'function') {
        showModernStatusModal(workId, currentStatus, buttonElement);
    } else {
        // Fallback to old method if modern-ui.js not loaded
        document.querySelectorAll('.status-dropdown-menu').forEach(dropdown => {
            dropdown.remove();
        });

        const statusOptions = [
            { value: 'Pending', color: 'bg-orange-100 text-orange-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>' },
            { value: 'Proof', color: 'bg-purple-100 text-purple-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>' },
            { value: 'Outsource', color: 'bg-blue-100 text-blue-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>' },
            { value: 'Delivery', color: 'bg-teal-100 text-teal-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>' },
            { value: 'Unpaid', color: 'bg-red-100 text-red-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>' },
            { value: 'Completed', color: 'bg-green-100 text-green-800', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>' }
        ];

        const dropdown = document.createElement('div');
        dropdown.className = 'status-dropdown-menu animate-slide-down';

        dropdown.innerHTML = statusOptions.map(option => `
            <button onclick="changeWorkStatusOnly(${workId}, '${option.value}'); this.closest('.status-dropdown-menu').remove();" 
                    class="w-full text-left hover:bg-gray-50 transition-colors ${option.value === currentStatus ? 'bg-gray-100 font-medium' : ''}">
                <span>${option.icon}</span>
                <span class="px-2 py-1 rounded-full text-xs ${option.color}">${option.value}</span>
            </button>
        `).join('');

        const container = buttonElement.closest('.status-dropdown');
        container.appendChild(dropdown);

        setTimeout(() => {
            const closeHandler = (e) => {
                if (!dropdown.contains(e.target) && e.target !== buttonElement) {
                    dropdown.remove();
                    document.removeEventListener('click', closeHandler);
                }
            };
            document.addEventListener('click', closeHandler);
        }, 100);
    }
}

// == STATUS CHANGE FUNCTION ==
async function changeWorkStatusOnly(workId, newStatus) {
    if (statusUpdateInProgress.has(workId)) return;

    statusUpdateInProgress.add(workId);

    try {
        const { error } = await sb
            .from('works')
            .update({ status: newStatus })
            .eq('id', workId);

        if (error) throw error;

        const workIndex = works.findIndex(w => w.id === workId);
        if (workIndex !== -1) {
            works[workIndex].status = newStatus;
            works[workIndex].updated_at = new Date().toISOString();
        }

        statusUpdateInProgress.delete(workId);

        renderWorks();
        const updatedBadge = document.querySelector(`.work-card[data-work-id="${workId}"] .status-button`);
        if (updatedBadge) {
            updatedBadge.classList.add('status-badge-updated');
            setTimeout(() => updatedBadge.classList.remove('status-badge-updated'), 400);
        }
        updateStats();
        updateMemberTiles();
        updateMemberTiles();
        updateRecentActivity();

        showNotification(`Status updated to ${newStatus}`, 'success');

        const work = works.find(w => w.id === workId);
        if (work) {
            showBrowserNotification('Status Updated', {
                body: `"${work.work_name}" is now ${newStatus}`,
                tag: 'status-change'
            });
        }

        setTimeout(async () => {
            await refreshWorks();
        }, 1000);

    } catch (error) {
        console.error('Error updating work status:', error);
        showNotification('Failed to update status', 'error');
        await refreshWorks();
    } finally {
        statusUpdateInProgress.delete(workId);
    }
}

function showWorkDetails(workId) {
    const work = works.find(w => w.id === workId);
    if (!work) return;

    currentWorkId = workId;
    const avatar = memberAvatars[work.assigned_staff] || 'default-avatar.jpg';
    const creatorAvatar = memberAvatars[work.created_by] || 'default-avatar.jpg';

    const statusColors = {
        'Pending': 'bg-orange-100 text-orange-800',
        'Outsource': 'bg-blue-100 text-blue-800',
        'Proof': 'bg-purple-100 text-purple-800',
        'Delivery': 'bg-teal-100 text-teal-800',
        'Unpaid': 'bg-red-100 text-red-800',
        'Completed': 'bg-green-100 text-green-800'
    };

    const statusRingColors = {
        'Pending': 'hover:ring-orange-200',
        'Outsource': 'hover:ring-blue-200',
        'Proof': 'hover:ring-purple-200',
        'Delivery': 'hover:ring-teal-200',
        'Unpaid': 'hover:ring-red-200',
        'Completed': 'hover:ring-green-200'
    };

    const isOverdueWork = isOverdue(work);
    const deadlineText = formatDeadline(work);

    const imagesSection = work.images && work.images.length > 0 ? `
        <div class="mt-4">
            <h4 class="text-xs font-semibold text-gray-500 uppercase mb-2">Images (${work.images.length})</h4>
            <div class="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                ${work.images.map(img => `
                    <div class="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border border-gray-200 cursor-pointer">
                        <img src="${img}" alt="Work image" class="w-full h-full object-cover" onclick="viewImage('${img}')">
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '';

    const content = `
        <div class="space-y-4">
            <!-- Header -->
            <div class="flex justify-between items-start">
                <div class="flex-1 pr-12">
                     <h3 class="text-xl font-bold text-gray-800 leading-tight mb-2">${work.work_name}</h3>
                     <span class="px-2 py-1 rounded-full text-xs font-medium ${statusColors[work.status]} mb-2 inline-block">${work.status}</span>
                     ${isOverdueWork ? '<span class="ml-2 px-2 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full animate-pulse">⚠️ Overdue</span>' : ''}
                     <p class="text-sm text-gray-500 mt-1 uppercase tracking-wide font-medium">${work.category || 'No Category'}</p>
                </div>

            </div>

            <!-- Description (Compact) -->
            ${work.description ? `
                <div class="bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <h4 class="text-xs font-bold text-gray-400 uppercase mb-1">Description</h4>
                    <p class="text-gray-700 text-sm whitespace-pre-wrap selectable-text ${work.description.length > 100 ? 'line-clamp-2' : ''}" id="desc_${work.id}">${work.description}</p>
                    ${work.description.length > 100 ? `<button onclick="this.previousElementSibling.classList.toggle('line-clamp-2'); this.textContent = this.previousElementSibling.classList.contains('line-clamp-2') ? 'See more' : 'See less'" class="text-blue-600 text-xs mt-1 font-medium hover:underline focus:outline-none">See more</button>` : ''}
                </div>
            ` : ''}

            ${imagesSection}

            <!-- Key Details Grid -->
            <div class="grid grid-cols-2 gap-x-4 gap-y-4 bg-white rounded-xl border border-gray-100 p-4">
                 <div>
                    <span class="text-gray-400 text-xs font-medium block uppercase tracking-wider">Assigned To</span>
                    <div class="flex items-center gap-2 mt-1">
                        <div class="relative w-8 h-8">
                            <img src="${avatar}" class="w-8 h-8 rounded-full object-cover ring-2 ring-gray-100" 
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div class="hidden absolute inset-0 w-8 h-8 rounded-full bg-indigo-50 items-center justify-center ring-2 ring-indigo-100">
                                <span class="text-[10px] font-bold text-indigo-600">${(work.assigned_staff || 'U')[0]}</span>
                            </div>
                        </div>
                        <div class="text-sm font-semibold text-gray-700">${work.assigned_staff || 'Unassigned'}</div>
                    </div>
                 </div>
                 <div>
                    <span class="text-gray-400 text-xs font-medium block uppercase tracking-wider">Deadline</span>
                    <div class="mt-1 flex items-center text-sm font-medium ${isOverdueWork ? 'text-red-600' : 'text-gray-700'}">
                        ${isOverdueWork ? '⚠️ ' : '📅 '}${deadlineText}
                    </div>
                 </div>
                 
                 ${work.mrp ? `
                 <div class="border-t border-gray-50 pt-3">
                    <span class="text-gray-400 text-xs font-medium block uppercase tracking-wider">MRP</span>
                    <span class="font-bold text-gray-800 mt-1 block">₹${work.mrp}</span>
                 </div>` : ''}
                 
                 ${work.quotation_rate ? `
                 <div class="border-t border-gray-50 pt-3">
                    <span class="text-gray-400 text-xs font-medium block uppercase tracking-wider">Quotation Rate</span>
                    <span class="font-bold text-gray-800 mt-1 block">₹${work.quotation_rate}</span>
                 </div>` : ''}
             </div>

             <!-- Metadata Footer -->
             <div class="flex items-center justify-between text-xs text-gray-400 pt-2 px-1">
                 <div><span class="text-[10px] text-gray-400 font-bold uppercase tracking-wider mr-1">Added by</span><span class="font-medium text-gray-700">${work.created_by}</span></div>
                 <div>${formatRelativeTime(work.created_at)}</div>
             </div>

             <div class="flex gap-2 pt-4 border-t border-gray-100 mt-2">
                 ${work.whatsapp_number ? `
                     <button onclick="copyToClipboard('${work.whatsapp_number}', this)" 
                             class="w-1/2 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl transition-colors font-medium text-sm flex items-center justify-center gap-2">
                         <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                             <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.394"></path>
                         </svg>
                         <span class="truncate">${work.whatsapp_number}</span>
                     </button>
                 ` : ''}

                <button onclick="closeWorkDetailsModal(); duplicateWork(${work.id});" 
                        class="px-3 py-2 bg-violet-50 text-violet-700 border border-violet-100 rounded-xl hover:bg-violet-100 transition-colors flex items-center justify-center gap-1.5 font-medium shadow-sm" title="Duplicate Work">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                    </svg>
                    <span>Repeat</span>
                </button>
                <button onclick="closeWorkDetailsModal(); editWork(${work.id});" 
                        class="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium shadow-md shadow-blue-200">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                    <span>Edit</span>
                </button>
                <button onclick="showDeleteConfirmation(${work.id}, '${work.work_name}'); closeWorkDetailsModal();" 
                        class="px-3 py-2 bg-white text-red-500 border border-red-100 rounded-xl hover:bg-red-50 transition-colors flex items-center justify-center gap-2 shadow-sm">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;

    const modalContent = document.getElementById('workDetailsContent');
    if (modalContent) {
        modalContent.innerHTML = content;
        document.getElementById('workDetailsModal').classList.remove('hidden');
        document.body.classList.add('overflow-hidden');
    }
}

function duplicateWork(workId) {
    const work = works.find(w => w.id === workId);
    if (!work) return;

    showTab('add');
    resetForm();

    const nameEl = document.getElementById('workName');
    if (nameEl) nameEl.value = work.work_name || '';

    const catInput = document.getElementById('categoryInput');
    const workCat = document.getElementById('workCategory');
    const catText = document.getElementById('categoryText');
    if (catInput) catInput.value = work.category || '';
    if (workCat) workCat.value = work.category || '';
    if (catText) catText.textContent = work.category || 'Select Category';

    const waEl = document.getElementById('whatsappNumber');
    if (waEl) waEl.value = work.whatsapp_number || '';

    const descEl = document.getElementById('workDescription');
    if (descEl) descEl.value = work.description || '';

    const mrpEl = document.getElementById('workMrp');
    if (mrpEl) mrpEl.value = work.mrp || '';

    const quoteEl = document.getElementById('workQuotationRate');
    if (quoteEl) quoteEl.value = work.quotation_rate || '';

    const staffName = work.assigned_staff || '';
    const staffInput = document.getElementById('assignStaff');
    if (staffInput) staffInput.value = staffName;
    if (typeof window.selectStaffOption === 'function') {
        window.selectStaffOption(staffName, 'assignStaffContainer', 'assignStaff');
    } else if (typeof selectStaffOption === 'function') {
        selectStaffOption(staffName, 'assignStaffContainer', 'assignStaff');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    showNotification('Work copied! Set deadline and click Add Work.', 'info');
}

function editWork(workId) {
    const work = works.find(w => w.id === workId);
    if (!work) return;

    editingWorkId = workId;
    currentWorkImages = work.images ? [...work.images] : [];
    editUploadedImages = [];

    document.getElementById('editWorkName').value = work.work_name || '';
    document.getElementById('editWorkCategory').value = work.category || '';
    const editCategoryInput = document.getElementById('editCategoryInput');
    if (editCategoryInput) {
        editCategoryInput.value = work.category || '';
    }
    const categoryText = document.getElementById('editCategoryText');
    if (categoryText) {
        categoryText.textContent = work.category || 'Select Category';
    }
    document.getElementById('editWhatsappNumber').value = work.whatsapp_number || '';
    document.getElementById('editWorkDescription').value = work.description || '';
    document.getElementById('editWorkMrp').value = work.mrp || '';
    document.getElementById('editWorkQuotationRate').value = work.quotation_rate || '';

    // Update Staff Selection
    const assignedStaff = work.assigned_staff || '';
    document.getElementById('editAssignStaff').value = assignedStaff;
    if (typeof window.selectStaffOption === 'function') {
        window.selectStaffOption(assignedStaff, 'editAssignStaffContainer', 'editAssignStaff');
    } else if (typeof selectStaffOption === 'function') {
        selectStaffOption(assignedStaff, 'editAssignStaffContainer', 'editAssignStaff');
    }

    document.getElementById('editWorkStatus').value = work.status || 'Pending';
    const deadlineDate = work.deadline || '';
    document.getElementById('editWorkDeadline').value = deadlineDate;
    if (typeof window.updateDateButtons === 'function') {
        window.updateDateButtons(deadlineDate, 'editWorkDateButtons');
    } else if (typeof updateDateButtons === 'function') {
        updateDateButtons(deadlineDate, 'editWorkDateButtons');
    }

    document.getElementById('editWorkDeadlineTime').value = work.deadline_time || '';
    if (typeof window.selectTimeOption === 'function') {
        window.selectTimeOption(work.deadline_time || '', 'editWorkDeadlineTimeContainer', true);
    } else if (typeof selectTimeOption === 'function') {
        selectTimeOption(work.deadline_time || '', 'editWorkDeadlineTimeContainer', true);
    }
    updateEditImagePreview();
    document.getElementById('editWorkModal').classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
}

async function executeDeleteWork(workId) {
    try {
        const { error } = await sb
            .from('works')
            .delete()
            .eq('id', workId);

        if (error) throw error;

        const detailsModal = document.getElementById('workDetailsModal');
        if (detailsModal) detailsModal.classList.add('hidden');

        unlockBodyScroll();

        await refreshWorks();
        showNotification('Work deleted successfully!', 'success');

    } catch (error) {
        console.error('Error deleting work:', error);
        showNotification('Failed to delete work', 'error');
        unlockBodyScroll();
    }
}

// == UTILITY FUNCTIONS ==
function isOverdue(work) {
    if (!work.deadline || ['Completed', 'Delivery', 'Unpaid'].includes(work.status)) return false;

    const today = new Date();
    const deadline = new Date(work.deadline);

    if (work.deadline_time) {
        const [hours, minutes] = work.deadline_time.split(':');
        deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        return deadline < today;
    } else {
        deadline.setHours(23, 59, 59, 999);
        return deadline < today;
    }
}

function formatDeadline(work) {
    if (!work.deadline) return 'No deadline';

    const deadline = new Date(work.deadline);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(0, 0, 0, 0);
    const todayDate = new Date(today);
    todayDate.setHours(0, 0, 0, 0);
    const tomorrowDate = new Date(tomorrow);
    tomorrowDate.setHours(0, 0, 0, 0);

    let dateText;
    if (deadlineDate.getTime() === todayDate.getTime()) {
        dateText = 'Today';
    } else if (deadlineDate.getTime() === tomorrowDate.getTime()) {
        dateText = 'Tomorrow';
    } else {
        dateText = deadline.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: deadline.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
        });
    }

    if (work.deadline_time) {
        const time = new Date(`2000-01-01T${work.deadline_time}`).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        return `${dateText} at ${time}`;
    }

    return dateText;
}

function formatRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours}h ago`;
    }

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (yesterday.toDateString() === date.toDateString()) return 'Yesterday';

    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

function updateDateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    const dateString = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    });

    const element = document.getElementById('currentDateTime');
    if (element) {
        element.textContent = `${dateString} • ${timeString}`;
    }
}

// == UPDATED: STATS WITH ACTIVE WORKS AND UNPAID ==
function updateStats() {
    const totalWorksElement = document.getElementById('totalWorks');
    const activeWorksElement = document.getElementById('activeWorks');
    const unpaidWorksElement = document.getElementById('unpaidWorks');
    const completedWorksElement = document.getElementById('completedWorks');
    const dueTodayWorksElement = document.getElementById('dueTodayWorks');

    const loaderHTML = `<svg class="w-6 h-6 animate-spin mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>`;

    if (totalWorksElement) totalWorksElement.innerHTML = isWorksLoaded ? totalWorksCount : loaderHTML;
    if (activeWorksElement) activeWorksElement.innerHTML = isWorksLoaded ? activeWorksCount : loaderHTML;
    if (unpaidWorksElement) unpaidWorksElement.innerHTML = isWorksLoaded ? unpaidWorksCount : loaderHTML;
    if (completedWorksElement) completedWorksElement.innerHTML = isWorksLoaded ? completedWorksCount : loaderHTML;
    if (dueTodayWorksElement) dueTodayWorksElement.innerHTML = isWorksLoaded ? dueTodayWorksCount : loaderHTML;

    updateWorkViewTabsUI();
}

function updateRecentActivity() {
    const recentActivityElement = document.getElementById('recentActivity');
    if (!recentActivityElement) return;

    // Filter to show only 20 most recently created works
    const recentWorks = works
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 20);

    if (recentWorks.length === 0) {
        recentActivityElement.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full py-8 text-gray-400">
                <svg class="w-12 h-12 mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <p class="text-sm">No recent activity</p>
            </div>
        `;
        return;
    }

    recentActivityElement.innerHTML = recentWorks.map(work => {
        const avatar = memberAvatars[work.assigned_staff] || 'default-avatar.jpg';
        const statusColors = {
            'Pending': 'bg-orange-100 text-orange-800',
            'Outsource': 'bg-blue-100 text-blue-800',
            'Proof': 'bg-purple-100 text-purple-800',
            'Delivery': 'bg-teal-100 text-teal-800',
            'Unpaid': 'bg-red-100 text-red-800',
            'Completed': 'bg-green-100 text-green-800'
        };

        const creator = work.created_by === currentUser ? 'You' : work.created_by;

        return `
            <div class="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group" onclick="showWorkDetails(${work.id})">
                <div class="relative w-9 h-9">
                    <img src="${avatar}" alt="${work.assigned_staff}" class="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow-sm"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="hidden absolute inset-0 w-9 h-9 rounded-full bg-indigo-50 items-center justify-center ring-2 ring-white shadow-sm">
                        <span class="text-xs font-bold text-indigo-600">${(work.assigned_staff || 'U')[0]}</span>
                    </div>
                </div>
                
                <div class="flex-1 min-w-0">
                    <div class="font-semibold text-gray-800 text-sm truncate group-hover:text-primary transition-colors">${work.work_name}</div>
                    <div class="text-xs text-gray-500 flex items-center gap-1">
                        <span>Added by <span class="font-medium text-gray-700">${creator}</span></span>
                    </div>
                </div>
                
                <div class="flex flex-col items-end justify-center min-w-[70px]">
                     <span class="text-xs font-bold text-gray-500">${formatRelativeTime(work.created_at)}</span>
                </div>
            </div>
        `;
    }).join('');
}

function resetForm() {
    convertingEnquiryId = null;
    const form = document.getElementById('workForm');
    if (form) {
        form.reset();
    }

    const categoryText = document.getElementById('categoryText');
    if (categoryText) categoryText.textContent = 'Select Category';

    const priorityText = document.getElementById('priorityText');
    if (priorityText) priorityText.textContent = 'Medium';

    const categoryInput = document.getElementById('categoryInput');
    if (categoryInput) {
        categoryInput.value = '';
        filterCategories('');
    }

    const workCategory = document.getElementById('workCategory');
    if (workCategory) workCategory.value = '';

    const assignStaff = document.getElementById('assignStaff');
    if (assignStaff) assignStaff.value = '';

    // Reset Staff Selection
    const staffContainer = document.getElementById('assignStaffContainer');
    if (staffContainer) {
        staffContainer.querySelectorAll('.staff-option').forEach(option => {
            const img = option.querySelector('img');
            const checkIcon = option.querySelector('.check-icon');
            const label = option.querySelector('span');

            if (img) {
                img.classList.add('ring-transparent', 'grayscale');
                img.classList.remove('ring-indigo-500', 'ring-offset-2');
            }
            if (checkIcon) checkIcon.classList.add('opacity-0');
            if (label) {
                label.classList.remove('text-indigo-600', 'font-bold');
                label.classList.add('text-gray-500');
            }
        });
    }

    document.getElementById('workDeadline').value = '';
    updateDateButtons('', 'workDateButtons');

    // Reset Deadline Time
    document.getElementById('workDeadlineTime').value = '';
    const timeContainer = document.getElementById('workDeadlineTimeContainer');
    if (timeContainer) {
        timeContainer.querySelectorAll('.time-option').forEach(option => {
            option.classList.remove('selected');
        });
    }
}

function showTab(tabName) {
    if (tabName) {
        localStorage.setItem('activeTab', tabName);
    }
    if (tabName !== 'works') {
        currentSearchTerm = '';
        deepSearchActive = false;
        const searchInput = document.getElementById('workSearchInput');
        if (searchInput) {
            searchInput.value = '';
        }
    }

    if (tabName !== 'dashboard') {
        showCompletedWorks = false;
        showUnpaidWorks = false;
    }

    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('bg-white', 'text-indigo-600', 'shadow-sm', 'ring-1', 'ring-black/5');
        tab.classList.add('text-gray-500', 'hover:text-gray-900', 'hover:bg-gray-100');
    });

    const activeTabs = document.querySelectorAll(`[data-tab="${tabName}"]`);
    activeTabs.forEach(activeTab => {
        activeTab.classList.add('bg-white', 'text-indigo-600', 'shadow-sm', 'ring-1', 'ring-black/5');
        activeTab.classList.remove('text-gray-500', 'hover:text-gray-900', 'hover:bg-gray-100');
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    const activeContent = document.getElementById(tabName + 'Content');
    if (activeContent) {
        activeContent.classList.remove('hidden');
    }

    if (tabName === 'works') {
        renderWorks();
        updateMemberTiles();
    } else if (tabName === 'dashboard') {
        updateStats();
        updateRecentActivity();
    } else if (tabName === 'enquiries') {
        refreshEnquiries();
    }
}

// == MY WORKS NAVIGATION ==
function showMyWorks() {
    if (currentUser) {
        currentFilters.member = currentUser;
        localStorage.setItem('selectedMemberFilter', currentUser);

        // Update member tiles visual state
        document.querySelectorAll('.member-tile').forEach(tile => {
            tile.classList.remove('active');
            if (tile.textContent.includes(currentUser)) {
                tile.classList.add('active');
            }
        });

        showTab('works');
    } else {
        showTab('works');
    }
}

