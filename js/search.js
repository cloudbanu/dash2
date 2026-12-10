// == UPDATED: REAL-TIME SEARCH FUNCTIONALITY WITH DEBOUNCE ==
function handleRealtimeSearch(searchTerm) {
    const clearBtn = document.getElementById('searchClearBtn');
    const searchInput = document.getElementById('workSearchInput');
    const searchIcon = document.getElementById('workSearchIcon');

    // Retain active input styling whenever text exists in the search bar
    if (searchInput) {
        if (searchTerm.trim()) {
            searchInput.classList.add('bg-white', 'border-indigo-500', 'ring-4', 'ring-indigo-500/10');
            searchInput.classList.remove('bg-gray-100', 'border-gray-200');
            if (searchIcon) searchIcon.classList.add('text-indigo-600');
        } else {
            searchInput.classList.remove('bg-white', 'border-indigo-500', 'ring-4', 'ring-indigo-500/10');
            searchInput.classList.add('bg-gray-100', 'border-gray-200');
            if (searchIcon) searchIcon.classList.remove('text-indigo-600');
        }
    }

    // Immediate UI feedback for clear button
    if (clearBtn) {
        if (searchTerm.trim()) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
    }

    // Debounce the actual search and render
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
        currentSearchTerm = searchTerm.toLowerCase().trim();
        if (currentSearchTerm && (currentWorkViewMode === 'all' || currentWorkViewMode === 'completed' || deepSearchActive)) {
            if (typeof ensureCompletedWorksLoaded === 'function') ensureCompletedWorksLoaded();
        }
        renderWorks();
        updateMemberTiles();
    }, 250);
}

// == LISTARY-STYLE FUZZY & OUT-OF-ORDER SEARCH ==
function isWordSubsequence(token, word) {
    if (token.length < 2 || word.length < token.length) return false;
    // Short 2-char fuzzy tokens must start at word beginning (e.g., "bd" -> "boards")
    if (token.length === 2 && word[0] !== token[0]) return false;

    let ti = 0;
    let firstMatch = -1;
    let lastMatch = -1;
    for (let wi = 0; wi < word.length && ti < token.length; wi++) {
        if (word[wi] === token[ti]) {
            if (firstMatch === -1) firstMatch = wi;
            lastMatch = wi;
            ti++;
        }
    }
    if (ti !== token.length) return false;
    // Ensure characters aren't spread too sparsely inside a long word
    const span = lastMatch - firstMatch + 1;
    return firstMatch === 0 || span <= Math.ceil(token.length * 2.2);
}

function getListarySearchScore(query, fields) {
    const cleanQuery = (query || '').toLowerCase().trim();
    if (!cleanQuery) return 1;

    const tokens = cleanQuery.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return 1;

    const queryNoSpace = cleanQuery.replace(/\s+/g, '');

    // Fast path: check full phone match without spaces
    for (const f of fields) {
        if (f.isPhone && f.text) {
            const phoneClean = String(f.text).replace(/\s+/g, '').toLowerCase();
            if (queryNoSpace.length >= 3 && phoneClean.includes(queryNoSpace)) {
                return 100 * (f.weight || 2);
            }
        }
    }

    let totalScore = 0;
    const preparedFields = fields.map(f => {
        const raw = String(f.text || '').toLowerCase();
        const clean = f.isPhone ? raw.replace(/\s+/g, '') : raw;
        return {
            text: clean,
            weight: f.weight || 1,
            words: null // lazy-split only when needed for fuzzy matching
        };
    });

    for (const tok of tokens) {
        let bestTokenScore = 0;

        // 1. Direct substring / prefix check (fastest)
        for (const pf of preparedFields) {
            if (!pf.text) continue;
            const idx = pf.text.indexOf(tok);
            if (idx !== -1) {
                const isWordStart = idx === 0 || /[\s\-_./,(:+]/.test(pf.text[idx - 1]);
                const score = (isWordStart ? 60 : 35) * pf.weight;
                if (score > bestTokenScore) bestTokenScore = score;
            }
        }

        // 2. Listary-style partial/subsequence check within words (e.g., "narikuni", "mmnt", "brd")
        if (bestTokenScore === 0 && tok.length >= 2) {
            for (const pf of preparedFields) {
                if (!pf.text) continue;
                if (!pf.words) {
                    pf.words = pf.text.split(/[\s\-_./,():+]+/).filter(Boolean);
                }
                for (const w of pf.words) {
                    if (isWordSubsequence(tok, w)) {
                        const startsSame = w[0] === tok[0];
                        const score = (startsSame ? 18 : 10) * pf.weight;
                        if (score > bestTokenScore) bestTokenScore = score;
                    }
                }
            }
        }

        // Every token must match somewhere (AND logic, any order)
        if (bestTokenScore === 0) return 0;
        totalScore += bestTokenScore;
    }

    // Bonus if the exact full query appears in order in any field
    for (const pf of preparedFields) {
        if (pf.text && pf.text.includes(cleanQuery)) {
            totalScore += 50 * pf.weight;
            break;
        }
    }

    return totalScore;
}

function getWorkSearchScore(work, query) {
    return getListarySearchScore(query, [
        { text: work.work_name, weight: 3 },
        { text: work.category, weight: 2 },
        { text: work.description, weight: 1.5 },
        { text: work.whatsapp_number, weight: 2.5, isPhone: true },
        { text: work.assigned_staff, weight: 1.5 }
    ]);
}

function toggleDeepSearch() {
    deepSearchActive = !deepSearchActive;

    // Clear staff filter to ensure true global search
    if (deepSearchActive) {
        currentFilters.member = 'all';
        localStorage.setItem('selectedMemberFilter', 'all');
        // Update UI tiles
        document.querySelectorAll('.member-tile').forEach(tile => {
            tile.classList.remove('active');
            if (tile.textContent.includes('All')) {
                tile.classList.add('active');
            }
        });
        if (typeof ensureCompletedWorksLoaded === 'function') {
            ensureCompletedWorksLoaded();
        }
    }

    renderWorks();
}

function clearSearch() {
    const searchInput = document.getElementById('workSearchInput');
    const searchIcon = document.getElementById('workSearchIcon');
    const clearBtn = document.getElementById('searchClearBtn');

    if (searchInput) {
        searchInput.value = '';
        searchInput.classList.remove('bg-white', 'border-indigo-500', 'ring-4', 'ring-indigo-500/10');
        searchInput.classList.add('bg-gray-100', 'border-gray-200');
    }
    if (searchIcon) {
        searchIcon.classList.remove('text-indigo-600');
    }

    currentSearchTerm = '';

    if (clearBtn) {
        clearBtn.classList.add('hidden');
    }

    renderWorks();
    updateMemberTiles();
}

