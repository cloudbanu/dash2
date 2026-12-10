// == ENQUIRIES FUNCTIONALITY ==
let currentEnquirySearch = '';
let currentEnquiryStatusFilter = 'all';

async function refreshEnquiries() {
    try {
        const { data, error } = await sb
            .from('enquiries')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        enquiries = data || [];

        renderEnquiries();
    } catch (error) {
        console.error('Error fetching enquiries:', error);
        showNotification('Failed to refresh enquiries', 'error');
    }
}



function handleEnquirySearch(term) {
    currentEnquirySearch = (term || '').trim().toLowerCase();
    renderEnquiries();
}

function filterEnquiriesByStatus(status) {
    currentEnquiryStatusFilter = status;

    // Update active tab buttons
    document.querySelectorAll('.enquiry-status-filter').forEach(btn => {
        btn.classList.remove('bg-violet-600', 'text-white', 'shadow-sm');
        btn.classList.add('text-gray-600', 'hover:bg-gray-100');
    });

    const activeTabKey = status === 'In Progress' ? 'InProgress' : status;
    const activeBtn = document.getElementById(`enquiryTab-${activeTabKey}`);
    if (activeBtn) {
        activeBtn.classList.remove('text-gray-600', 'hover:bg-gray-100');
        activeBtn.classList.add('bg-violet-600', 'text-white', 'shadow-sm');
    }

    renderEnquiries();
}

function getFilteredEnquiries() {
    return enquiries.filter(e => {
        // Status filter
        if (currentEnquiryStatusFilter !== 'all') {
            const eStatus = e.status || 'New';
            if (eStatus !== currentEnquiryStatusFilter) return false;
        }

        // Search term filter (Listary-style multi-token & partial/fuzzy)
        if (currentEnquirySearch) {
            const score = getListarySearchScore(currentEnquirySearch, [
                { text: e.customer_name, weight: 3 },
                { text: e.description, weight: 1.5 },
                { text: e.assigned_staff, weight: 1.5 },
                { text: e.whatsapp_number, weight: 2.5, isPhone: true }
            ]);
            if (score <= 0) return false;
        }

        return true;
    });
}

function renderEnquiries() {
    const container = document.getElementById('enquiriesContainer');
    if (!container) return;

    container.innerHTML = '';

    const filtered = getFilteredEnquiries();

    if (filtered.length === 0) {
        document.getElementById('noEnquiries')?.classList.remove('hidden');
        return;
    }

    document.getElementById('noEnquiries')?.classList.add('hidden');

    filtered.forEach(enquiry => {
        const enquiryCard = createEnquiryCard(enquiry);
        container.appendChild(enquiryCard);
    });
}

function openWhatsAppChat(phoneNumber, event) {
    if (event) event.stopPropagation();
    if (!phoneNumber) return;
    const cleanNum = phoneNumber.replace(/[^0-9]/g, '');
    if (!cleanNum) return;
    window.open(`https://wa.me/${cleanNum}`, '_blank');
}

function createEnquiryCard(enquiry) {
    const div = document.createElement('div');

    // Status config
    const statusConfig = {
        'New': { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-600', dot: 'bg-blue-500', bar: 'bg-blue-500' },
        'In Progress': { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-600', dot: 'bg-amber-500', bar: 'bg-amber-500' },
        'Converted': { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-600', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
        'Cancelled': { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-600', dot: 'bg-rose-500', bar: 'bg-rose-500' }
    };

    const config = statusConfig[enquiry.status || 'New'] || statusConfig['New'];
    const initial = (enquiry.customer_name || 'C').charAt(0).toUpperCase();

    div.className = 'bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-xl hover:border-violet-100 transition-all duration-300 flex flex-col h-full group relative overflow-hidden';
    div.innerHTML = `
        <div class="absolute top-0 left-0 right-0 h-1.5 ${config.bar}"></div>

        <div class="flex items-start justify-between gap-3 mb-4 pt-1">
            <div class="min-w-0">
                <h3 class="font-bold text-gray-900 text-base leading-tight truncate group-hover:text-violet-600 transition-colors">${enquiry.customer_name}</h3>
                <p class="text-[11px] text-gray-400 font-medium tracking-wide">
                    ${(() => {
            const created = new Date(enquiry.created_at);
            if (isNaN(created)) return '';
            const now = new Date();
            const isToday = now.toDateString() === created.toDateString();
            return isToday ? 'Today' : created.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        })()}
                </p>
            </div>

            <div class="flex items-center gap-1.5 flex-shrink-0">
                <div class="relative group/status">
                    <button onclick="event.stopPropagation(); toggleEnquiryStatusDropdown(${enquiry.id})" class="px-2.5 py-1 ${config.bg} ${config.text} border rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 hover:opacity-90 transition-all shadow-2xs">
                        <span class="w-1.5 h-1.5 rounded-full ${config.dot} animate-pulse"></span>
                        ${enquiry.status || 'New'}
                        <svg class="w-3 h-3 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M19 9l-7 7-7-7"></path></svg>
                    </button>
                    <div id="statusDropdown-${enquiry.id}" class="hidden absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-xl border border-gray-100 z-30 py-1.5 overflow-hidden">
                        ${['New', 'In Progress', 'Converted', 'Cancelled'].map(s => `
                            <button onclick="updateEnquiryStatus(${enquiry.id}, '${s}')" class="w-full text-left px-3 py-2 text-[11px] font-bold uppercase tracking-tight text-gray-600 hover:bg-gray-50 flex items-center gap-2">
                                <span class="w-1.5 h-1.5 rounded-full ${statusConfig[s].dot}"></span>
                                ${s}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <button onclick="showEditEnquiryModal(${enquiry.id})" class="text-gray-300 hover:text-violet-600 p-1.5 rounded-lg hover:bg-violet-50 transition-colors" title="Edit Lead">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>

                <button onclick="deleteEnquiry(${enquiry.id})" class="text-gray-300 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Delete Lead">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </div>
        
        <div class="bg-gray-50/80 rounded-xl p-3.5 mb-4 flex-1 border border-gray-100/60">
            <p class="text-xs text-gray-600 leading-relaxed italic line-clamp-3">
                ${enquiry.description ? `"${enquiry.description}"` : '<span class="text-gray-400 not-italic">No requirement specified</span>'}
            </p>
        </div>
        
        <div class="grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-gray-100">
            ${enquiry.status !== 'Converted' ? `
                <button onclick="convertEnquiryToWork(${enquiry.id})" class="flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-sm shadow-emerald-100 active:scale-95">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                    Add to Work
                </button>
            ` : `
                <button class="flex items-center justify-center gap-1.5 py-2.5 bg-gray-100 text-gray-400 rounded-xl text-xs font-bold cursor-not-allowed">
                    <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"></path></svg>
                    Converted
                </button>
            `}
            
            ${enquiry.whatsapp_number ? `
                <button onclick="copyToClipboard('${enquiry.whatsapp_number}', this)" class="flex items-center justify-center gap-1.5 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-all border border-emerald-100">
                    <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"></path></svg>
                    <span>${enquiry.whatsapp_number}</span>
                </button>
            ` : `
                <button class="flex items-center justify-center gap-1.5 py-2.5 bg-gray-50 text-gray-400 rounded-xl text-[10px] font-bold border border-gray-100 cursor-default opacity-60">
                    <svg class="w-3.5 h-3.5 grayscale opacity-50" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"></path></svg>
                    <span>No Number</span>
                </button>
            `}
        </div>
    `;

    return div;
}

function toggleEnquiryStatusDropdown(enquiryId) {
    const dropdown = document.getElementById(`statusDropdown-${enquiryId}`);
    const isHidden = dropdown.classList.contains('hidden');

    // Close all other status dropdowns first
    document.querySelectorAll('[id^="statusDropdown-"]').forEach(d => d.classList.add('hidden'));

    if (isHidden) {
        dropdown.classList.remove('hidden');
    }
}

async function updateEnquiryStatus(enquiryId, status) {
    try {
        const { error } = await sb
            .from('enquiries')
            .update({ status: status })
            .eq('id', enquiryId);

        if (error) throw error;

        showNotification(`Lead moved to ${status}`, 'success');
        refreshEnquiries();
    } catch (error) {
        console.error('Error updating enquiry status:', error);
        showNotification('Failed to update status', 'error');
    }
}

async function convertEnquiryToWork(enquiryId) {
    const enquiry = enquiries.find(e => e.id === enquiryId);
    if (!enquiry) return;

    convertingEnquiryId = enquiryId;

    // Show Add Work Tab
    showTab('add');

    // Pre-fill fields with clean customer name
    document.getElementById('workName').value = enquiry.customer_name || '';
    document.getElementById('whatsappNumber').value = enquiry.whatsapp_number || '';
    document.getElementById('workDescription').value = enquiry.description || '';

    // Set Assigned Staff if any
    if (enquiry.assigned_staff) {
        if (typeof window.selectStaffOption === 'function') {
            window.selectStaffOption(enquiry.assigned_staff, 'assignStaffContainer', 'assignStaff');
        } else if (typeof selectStaffOption === 'function') {
            selectStaffOption(enquiry.assigned_staff, 'assignStaffContainer', 'assignStaff');
        }
    }

    showNotification('Converted enquiry details. Review and save!', 'info');
}

async function deleteEnquiry(enquiryId) {
    const { data: enquiry, error } = await sb
        .from('enquiries')
        .select('customer_name')
        .eq('id', enquiryId)
        .single();

    if (error) {
        console.error('Error fetching enquiry for delete:', error);
        return;
    }

    deleteEnquiryId = enquiryId;
    document.getElementById('enquiryDeleteConfirmText').textContent =
        `Are you sure you want to delete the enquiry from "${enquiry.customer_name}"? This action cannot be undone.`;

    const confirmBtn = document.getElementById('confirmEnquiryDeleteBtn');
    confirmBtn.onclick = () => executeDeleteEnquiry(enquiryId);

    document.getElementById('enquiryDeleteConfirmModal').classList.remove('hidden');
}

function closeEnquiryDeleteModal() {
    document.getElementById('enquiryDeleteConfirmModal').classList.add('hidden');
    deleteEnquiryId = null;
}

async function executeDeleteEnquiry(enquiryId) {
    try {
        const { error } = await sb
            .from('enquiries')
            .delete()
            .eq('id', enquiryId);

        if (error) throw error;

        showNotification('Lead deleted successfully', 'success');
        refreshEnquiries();
        closeEnquiryDeleteModal();
    } catch (error) {
        console.error('Error deleting lead:', error);
        showNotification('Failed to delete lead', 'error');
    }
}

function showEditEnquiryModal(enquiryId) {
    const enquiry = enquiries.find(e => e.id === enquiryId);
    if (!enquiry) return;

    document.getElementById('editEnquiryId').value = enquiry.id;
    document.getElementById('editEnquiryCustomerName').value = enquiry.customer_name || '';
    document.getElementById('editEnquiryWhatsapp').value = enquiry.whatsapp_number || '';
    document.getElementById('editEnquiryDescription').value = enquiry.description || '';

    document.getElementById('editEnquiryModal').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('editEnquiryCustomerName').focus();
    }, 100);
}

function closeEditEnquiryModal() {
    document.getElementById('editEnquiryModal').classList.add('hidden');
    document.getElementById('editEnquiryForm').reset();
}

async function handleEditEnquirySubmit(event) {
    event.preventDefault();
    const id = document.getElementById('editEnquiryId').value;
    const customerName = document.getElementById('editEnquiryCustomerName')?.value.trim();
    const whatsapp = document.getElementById('editEnquiryWhatsapp')?.value.trim() || '';
    const description = document.getElementById('editEnquiryDescription')?.value.trim();

    if (!id || !customerName || !description) {
        showNotification('Please fill in Customer Name and Description', 'warning');
        return;
    }

    try {
        const { error } = await sb
            .from('enquiries')
            .update({
                customer_name: customerName,
                whatsapp_number: whatsapp,
                description: description
            })
            .eq('id', id);

        if (error) throw error;

        closeEditEnquiryModal();
        showNotification('Enquiry updated successfully!', 'success');
        refreshEnquiries();
    } catch (error) {
        console.error('Error updating enquiry:', error);
        showNotification('Failed to update enquiry', 'error');
    }
}

function showAddEnquiryModal() {
    resetEnquiryForm();
    document.getElementById('addEnquiryModal').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('enquiryCustomerName').focus();
    }, 100);
}

function closeAddEnquiryModal() {
    document.getElementById('addEnquiryModal').classList.add('hidden');
    resetEnquiryForm();
}

function resetEnquiryForm() {
    const form = document.getElementById('addEnquiryForm');
    if (form) form.reset();
}

async function handleEnquirySubmit(event) {
    event.preventDefault();
    const customerName = document.getElementById('enquiryCustomerName')?.value.trim();
    const whatsapp = document.getElementById('enquiryWhatsapp')?.value.trim() || '';
    const description = document.getElementById('enquiryDescription')?.value.trim();

    if (!customerName || !description) {
        showNotification('Please fill in Customer Name and Description', 'warning');
        return;
    }

    try {
        const { error } = await sb
            .from('enquiries')
            .insert([{
                customer_name: customerName,
                whatsapp_number: whatsapp,
                description: description,
                created_by: currentUser
            }]);

        if (error) throw error;

        closeAddEnquiryModal();
        showNotification('New enquiry added!', 'success');
        refreshEnquiries();
    } catch (error) {
        console.error('Error adding enquiry:', error);
        showNotification('Failed to add enquiry: ' + (error.message || error), 'error');
    }
}

