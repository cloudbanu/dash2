// == IMAGE UPLOAD FUNCTIONALITY ==
function setupImageUpload() {
    const uploadArea = document.getElementById('imageUploadArea');
    const editUploadArea = document.getElementById('editImageUploadArea');

    if (uploadArea) {
        uploadArea.addEventListener('dragover', handleDragOver);
        uploadArea.addEventListener('dragleave', handleDragLeave);
        uploadArea.addEventListener('drop', (e) => handleDrop(e, false));
    }

    if (editUploadArea) {
        editUploadArea.addEventListener('dragover', handleDragOver);
        editUploadArea.addEventListener('dragleave', handleDragLeave);
        editUploadArea.addEventListener('drop', (e) => handleDrop(e, true));
    }

    // Global Ctrl+V image paste for Add Work and Edit Work
    document.addEventListener('paste', (e) => {
        const editModal = document.getElementById('editWorkModal');
        const addTab = document.getElementById('addContent');
        const isEditOpen = editModal && !editModal.classList.contains('hidden');
        const isAddOpen = addTab && !addTab.classList.contains('hidden');

        if (!isEditOpen && !isAddOpen) return;

        const items = e.clipboardData?.items;
        if (!items) return;

        const imageFiles = [];
        for (const item of items) {
            if (item.type && item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) imageFiles.push(file);
            }
        }

        if (imageFiles.length > 0) {
            e.preventDefault();
            processImages(imageFiles, isEditOpen);
        }
    });
}

async function pasteImageFromClipboard(isEdit = false) {
    try {
        if (!navigator.clipboard || !navigator.clipboard.read) {
            showNotification('Use Ctrl+V to paste an image here', 'info');
            return;
        }
        const clipboardItems = await navigator.clipboard.read();
        const imageFiles = [];
        for (const item of clipboardItems) {
            const imgType = item.types.find(t => t.startsWith('image/'));
            if (imgType) {
                const blob = await item.getType(imgType);
                const ext = imgType.split('/')[1] || 'png';
                const file = new File([blob], `pasted-${Date.now()}.${ext}`, { type: imgType });
                imageFiles.push(file);
            }
        }
        if (imageFiles.length > 0) {
            await processImages(imageFiles, isEdit);
        } else {
            showNotification('No image found in clipboard', 'warning');
        }
    } catch (err) {
        console.warn('Clipboard image paste failed:', err);
        showNotification('Press Ctrl+V to paste image', 'info');
    }
}
window.pasteImageFromClipboard = pasteImageFromClipboard;

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover', 'border-indigo-500', 'bg-indigo-50/50');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover', 'border-indigo-500', 'bg-indigo-50/50');
}

function handleDrop(e, isEdit = false) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover', 'border-indigo-500', 'bg-indigo-50/50');
    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    processImages(files, isEdit);
}

function handleImageUpload(event) {
    const files = Array.from(event.target.files);
    processImages(files, false);
    event.target.value = '';
}

function handleEditImageUpload(event) {
    const files = Array.from(event.target.files);
    processImages(files, true);
    event.target.value = '';
}

async function processImages(files, isEdit = false) {
    if (files.length === 0) return;

    const progressContainer = document.getElementById('uploadProgress');
    const progressBar = document.getElementById('uploadProgressBar');

    if (progressContainer && progressBar) {
        progressContainer.classList.remove('hidden');
        progressBar.style.width = '0%';
    }

    const totalFiles = files.length;
    let processedFiles = 0;

    for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
            showNotification('File too large. Maximum size is 10MB', 'error');
            continue;
        }

        try {
            const compressedFile = await compressImage(file, 0.6);
            const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${file.name.split('.').pop()}`;

            const { data, error } = await sb.storage
                .from('work-images')
                .upload(fileName, compressedFile);

            if (error) throw error;

            const { data: { publicUrl } } = sb.storage
                .from('work-images')
                .getPublicUrl(fileName);

            const imageData = {
                url: publicUrl,
                name: file.name,
                fileName: fileName
            };

            if (isEdit) {
                editUploadedImages.push(imageData);
                updateEditImagePreview();
            } else {
                uploadedImages.push(imageData);
                updateImagePreview();
            }

        } catch (error) {
            console.error('Error uploading image:', error);
            showNotification('Failed to upload image: ' + file.name, 'error');
        }

        processedFiles++;
        if (progressBar) {
            progressBar.style.width = `${(processedFiles / totalFiles) * 100}%`;
        }
    }

    if (progressContainer) {
        setTimeout(() => {
            progressContainer.classList.add('hidden');
        }, 1000);
    }

    showNotification(`${processedFiles} image(s) uploaded successfully`, 'success');
}

function compressImage(file, quality) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            const maxWidth = 1920;
            const maxHeight = 1080;
            let { width, height } = img;

            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }

            if (height > maxHeight) {
                width = (width * maxHeight) / height;
                height = maxHeight;
            }

            canvas.width = width;
            canvas.height = height;

            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob(resolve, 'image/jpeg', quality);
        };

        img.src = URL.createObjectURL(file);
    });
}

function updateImagePreview() {
    const container = document.getElementById('imagePreviewContainer');
    if (!container) return;

    if (uploadedImages.length === 0) {
        container.innerHTML = '';
        container.classList.add('hidden');
        return;
    }

    container.classList.remove('hidden');
    container.innerHTML = uploadedImages.map((image, index) => `
        <div class="image-item">
            <img src="${image.url}" alt="${image.name}" onclick="viewImage('${image.url}')">
            <button type="button" class="image-remove-btn" title="Remove image" onclick="event.preventDefault(); event.stopPropagation(); removeImage(${index}, false)">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
        </div>
    `).join('');
}

function updateEditImagePreview() {
    const container = document.getElementById('editImagePreviewContainer');
    if (!container) return;

    const allImages = [...(currentWorkImages || []), ...editUploadedImages];

    if (allImages.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = allImages.map((image, index) => {
        const isExisting = index < (currentWorkImages?.length || 0);
        return `
            <div class="image-item">
                <img src="${image.url || image}" alt="${image.name || 'Work image'}" onclick="viewImage('${image.url || image}')">
                <button type="button" class="image-remove-btn" title="Remove image" onclick="event.preventDefault(); event.stopPropagation(); removeImage(${index}, true, ${isExisting})">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
        `;
    }).join('');
}

function removeImage(index, isEdit = false, isExisting = false) {
    if (isEdit) {
        if (isExisting) {
            if (currentWorkImages) {
                currentWorkImages.splice(index, 1);
            }
        } else {
            const newIndex = index - (currentWorkImages?.length || 0);
            editUploadedImages.splice(newIndex, 1);
        }
        updateEditImagePreview();
    } else {
        uploadedImages.splice(index, 1);
        updateImagePreview();
    }
}

function viewImage(url) {
    const modal = document.getElementById('imageViewerModal');
    const img = document.getElementById('imageViewerImg');
    if (modal && img) {
        img.src = url;
        modal.classList.remove('hidden');
    }
}

// Track where mousedown started to prevent drag-selection from closing modals
let modalMousedownTarget = null;
document.addEventListener('mousedown', (e) => {
    modalMousedownTarget = e.target;
});

function closeImageViewer() {
    const modal = document.getElementById('imageViewerModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

async function downloadImage() {
    const img = document.getElementById('imageViewerImg');
    if (!img || !img.src) return;

    try {
        // Fetch the image as a blob
        const response = await fetch(img.src);
        const blob = await response.blob();

        // Create a download link
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;

        // Extract filename from URL or use timestamp
        const urlParts = img.src.split('/');
        const filename = urlParts[urlParts.length - 1] || `image_${Date.now()}.jpg`;
        a.download = filename;

        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        showNotification('Image downloaded successfully', 'success');
    } catch (error) {
        console.error('Download failed:', error);
        showNotification('Failed to download image', 'error');
    }
}

async function copyImage() {
    const img = document.getElementById('imageViewerImg');
    if (!img || !img.src) return;

    try {
        // Try to fetch the image as a blob
        const response = await fetch(img.src);
        const blob = await response.blob();

        // Copy to clipboard using the Clipboard API
        await navigator.clipboard.write([
            new ClipboardItem({
                [blob.type]: blob
            })
        ]);

        showNotification('Image copied to clipboard', 'success');
    } catch (error) {
        console.error('Copy failed:', error);

        // Fallback: Use canvas to copy the image
        try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Create a new image to avoid CORS issues
            const image = new Image();
            image.crossOrigin = 'anonymous';

            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = reject;
                image.src = img.src;
            });

            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            ctx.drawImage(image, 0, 0);

            // Convert canvas to blob
            const canvasBlob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/png');
            });

            // Copy the blob to clipboard
            await navigator.clipboard.write([
                new ClipboardItem({
                    'image/png': canvasBlob
                })
            ]);

            showNotification('Image copied to clipboard', 'success');
        } catch (canvasError) {
            console.error('Canvas copy failed:', canvasError);
            showNotification('Failed to copy image. Try downloading instead.', 'error');
        }
    }
}


// == INLINE DESCRIPTION CALCULATOR (AI GHOST TEXT + SMART SHOP ALGORITHM) ==
function setupDescriptionCalculator(textareaId, chipId, valueId, overlayId) {
    const textarea = document.getElementById(textareaId);
    const chip = document.getElementById(chipId);
    const valueEl = document.getElementById(valueId);
    const overlay = overlayId ? document.getElementById(overlayId) : null;
    if (!textarea || !chip || !valueEl) return;

    let pendingCalc = null;

    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function formatNumberResult(num) {
        if (typeof num !== 'number' || !Number.isFinite(num)) return null;
        return Number.isInteger(num) ? String(num) : String(parseFloat(num.toFixed(2)));
    }

    // Safe recursive-descent math parser (no eval / Function, CSP-safe)
    function parseArithmetic(expr) {
        const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
        if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) return null;

        let pos = 0;

        function parseExpression() {
            let left = parseTerm();
            if (left === null) return null;
            while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
                const op = tokens[pos++];
                const right = parseTerm();
                if (right === null) return null;
                left = op === '+' ? left + right : left - right;
            }
            return left;
        }

        function parseTerm() {
            let left = parseFactor();
            if (left === null) return null;
            while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
                const op = tokens[pos++];
                const right = parseFactor();
                if (right === null) return null;
                if (op === '/' && right === 0) return null;
                left = op === '*' ? left * right : left / right;
            }
            return left;
        }

        function parseFactor() {
            if (pos >= tokens.length) return null;
            const tok = tokens[pos];
            if (tok === '(') {
                pos++;
                const val = parseExpression();
                if (val === null || tokens[pos] !== ')') return null;
                pos++;
                return val;
            }
            if (tok === '-') {
                pos++;
                const val = parseFactor();
                return val === null ? null : -val;
            }
            if (/^\d+(?:\.\d+)?$/.test(tok)) {
                pos++;
                return parseFloat(tok);
            }
            return null;
        }

        const result = parseExpression();
        if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
        return result;
    }

    function evaluateShopExpression(rawExpr, hasEquals) {
        const withoutUnits = rawExpr.replace(/(\d+(?:\.\d+)?)\s+[A-Za-z]{1,15}(?=\s*[xX*×])/g, '$1');
        const normalized = withoutUnits.replace(/[xX×]/g, '*');

        if (!/^[0-9+\-*/().\s]+$/.test(normalized)) return null;
        if (!/[+\-*/]/.test(normalized)) return null;

        const compactRaw = withoutUnits.replace(/\s+/g, '');

        if (!hasEquals) {
            if (/^\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?$/.test(compactRaw)) return null;
            if (/^\d{4}-\d{2,4}$/.test(compactRaw)) return null;
            const smallSizeMatch = withoutUnits.trim().match(/^(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)$/);
            if (smallSizeMatch) {
                const a = parseFloat(smallSizeMatch[1]);
                const b = parseFloat(smallSizeMatch[2]);
                if (Math.max(a, b) <= 10) return null;
            }
        }

        const result = parseArithmetic(normalized);
        if (result === null) return null;
        if (!hasEquals && result < 0) return null;

        return formatNumberResult(result);
    }

    // Extract line amount for AI-style TOTAL / BALANCE calculation
    function extractLineAmount(line) {
        const trimmed = line.trim();
        if (!trimmed) return null;

        // Ignore dates, phone-like lines, and pure dimension lines
        const cleaned = trimmed
            .replace(/\b\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?\b/g, ' ')
            .replace(/\b\d{4}-\d{2,4}\b/g, ' ')
            .replace(/(?:\+?\d[\d\s-]{7,}\d)/g, (m) => (m.replace(/\D/g, '').length >= 7 ? ' ' : m));

        // 1. Explicit "= <amount>" at end of line (e.g. "BOOK 2250X2=4500", "THUHFA = 55")
        const eqMatch = cleaned.match(/=\s*(\d+(?:\.\d+)?)\s*(?:\/-)?\s*$/);
        if (eqMatch) return parseFloat(eqMatch[1]);

        // 2. Trailing arithmetic expression on the line (e.g. "2250X2", "200 Mem X 4", "500+400+200")
        const exprMatch = cleaned.match(
            /(?:^|[\s:,(])(\(?\d+(?:\.\d+)?(?:\s+[A-Za-z]{1,15}(?=\s*[xX*×]))?(?:\s*[+\-*/xX×]\s*\(?\d+(?:\.\d+)?(?:\s+[A-Za-z]{1,15}(?=\s*[xX*×]))?\)?)+)\s*$/
        );
        if (exprMatch) {
            const evalRes = evaluateShopExpression(exprMatch[1].trim(), false);
            if (evalRes !== null) return parseFloat(evalRes);
        }

        // 3. Price/amount at end or start with "/-" or after separator "-" (e.g., "NOTICE - 400", "200/- PAID", "KITHAB 130")
        const withoutUnits = cleaned
            .replace(/\b\d+(?:\.\d+)?\s*[xX×*]\s*\d+(?:\.\d+)?\b/g, ' ')
            .replace(/\b\d+(?:\.\d+)?\s*(?:cm|mm|inch|in|ft|feet|gsm|sheet|sheets|nos|copy|copies|pc|pcs|qty|page|pages|book|books|boards|micron|am|pm)\b/gi, ' ');

        const slashDashMatch = withoutUnits.match(/(\d+(?:\.\d+)?)\s*\/-/);
        if (slashDashMatch) return parseFloat(slashDashMatch[1]);

        const tailNumberMatch = withoutUnits.match(/(?:^|[\s\-:])(\d+(?:\.\d+)?)\s*$/);
        if (tailNumberMatch) {
            const val = parseFloat(tailNumberMatch[1]);
            if (val >= 10) return val;
        }

        // 4. Number right before PAID / ADVANCE / G PAY (e.g., "1000 PAID", "200 Advance")
        const paidBeforeMatch = withoutUnits.match(/\b(\d+(?:\.\d+)?)\s*(?:paid|advance|adv|g\s*pay|gpay)\b/i);
        if (paidBeforeMatch) return parseFloat(paidBeforeMatch[1]);

        return null;
    }

    function computeSmartKeyword(textBeforeCurrentLine, currentLine) {
        const totalMatch = currentLine.match(/^\s*total\s*([=:\-]?)\s*$/i);
        const balMatch = currentLine.match(/^\s*(?:bal|balance)\s*([=:\-]?)\s*$/i);
        if (!totalMatch && !balMatch) return null;

        const lines = textBeforeCurrentLine.split('\n');
        let itemSum = 0;
        let itemCount = 0;
        let explicitTotal = null;
        let paidSum = 0;

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;

            // Handle comma-separated entries on one line (e.g., "1000 PAID, 600 BALANCE")
            const subParts = line.split(',');
            for (const part of subParts) {
                const p = part.trim();
                if (!p) continue;

                const isTotalLine = /^\s*total\b/i.test(p);
                const isBalanceLine = /\bbalance\b|\bbal\b/i.test(p) && !/old\s*balance/i.test(p);
                const isPaidLine = /\b(?:paid|advance|adv|ad|g\s*pay|gpay)\b/i.test(p);

                if (isBalanceLine) continue;

                const amt = extractLineAmount(p);
                if (amt === null) continue;

                if (isTotalLine) {
                    explicitTotal = amt;
                } else if (isPaidLine) {
                    paidSum += amt;
                } else {
                    itemSum += amt;
                    itemCount++;
                }
            }
        }

        if (totalMatch) {
            if (itemCount < 2) return null;
            return {
                resultStr: formatNumberResult(itemSum),
                sep: totalMatch[1]
            };
        }

        if (balMatch) {
            const baseTotal = explicitTotal !== null ? explicitTotal : (itemCount > 0 ? itemSum : null);
            if (baseTotal === null || paidSum <= 0) return null;
            const balance = baseTotal - paidSum;
            if (balance < 0) return null;
            return {
                resultStr: formatNumberResult(balance),
                sep: balMatch[1]
            };
        }

        return null;
    }

    function syncOverlayStyles() {
        if (!overlay) return;
        const cs = window.getComputedStyle(textarea);
        overlay.style.width = `${textarea.clientWidth}px`;
        overlay.style.fontFamily = cs.fontFamily;
        overlay.style.fontSize = cs.fontSize;
        overlay.style.fontWeight = cs.fontWeight;
        overlay.style.lineHeight = cs.lineHeight;
        overlay.style.letterSpacing = cs.letterSpacing;
        overlay.style.paddingTop = cs.paddingTop;
        overlay.style.paddingRight = cs.paddingRight;
        overlay.style.paddingBottom = cs.paddingBottom;
        overlay.style.paddingLeft = cs.paddingLeft;
        overlay.scrollTop = textarea.scrollTop;
    }

    function hideSuggestions() {
        pendingCalc = null;
        chip.classList.add('hidden');
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.innerHTML = '';
        }
    }

    function updateCalcSuggestion() {
        const cursorPos = textarea.selectionStart;
        if (textarea.selectionEnd !== cursorPos) {
            hideSuggestions();
            return;
        }

        const textBeforeCursor = textarea.value.substring(0, cursorPos);
        const textAfterCursor = textarea.value.substring(cursorPos);
        const lastNewline = textBeforeCursor.lastIndexOf('\n');
        const textBeforeCurrentLine = lastNewline >= 0 ? textBeforeCursor.substring(0, lastNewline) : '';
        const currentLine = textBeforeCursor.substring(lastNewline + 1);
        const nextNewline = textAfterCursor.indexOf('\n');
        const restOfLine = nextNewline >= 0 ? textAfterCursor.substring(0, nextNewline) : textAfterCursor;

        let resultStr = null;
        let exprEndInText = null;
        let insertedText = null;
        let ghostDisplay = null;

        // Priority 1: Smart TOTAL / BALANCE calculation across previous lines
        const smartRes = computeSmartKeyword(textBeforeCurrentLine, currentLine);
        if (smartRes && smartRes.resultStr !== null) {
            resultStr = smartRes.resultStr;
            const sep = smartRes.sep;
            exprEndInText = textBeforeCursor.replace(/\s*[=:\-]?\s*$/, '').length;
            insertedText = sep === '-' ? ` - ${resultStr}` : (sep === ':' ? `: ${resultStr}` : ` = ${resultStr}`);
            ghostDisplay = sep ? `${currentLine.endsWith(' ') ? '' : ' '}${resultStr}` : ` = ${resultStr}`;
        } else {
            // Priority 2: Inline arithmetic / shop multiplication ("300 Mem x 2", "2250X2", "500+400+200")
            const match = currentLine.match(
                /(?:^|[\s:,(])(\(?\d+(?:\.\d+)?(?:\s+[A-Za-z]{1,15}(?=\s*[xX*×]))?(?:\s*[+\-*/xX×]\s*\(?\d+(?:\.\d+)?(?:\s+[A-Za-z]{1,15}(?=\s*[xX*×]))?\)?)+)\s*(=?)\s*$/
            );
            if (match) {
                const rawExpr = match[1].trim();
                const hasEquals = match[2] === '=';
                resultStr = evaluateShopExpression(rawExpr, hasEquals);
                if (resultStr !== null) {
                    exprEndInText = textBeforeCursor.replace(/\s*=?\s*$/, '').length;
                    insertedText = ` = ${resultStr}`;
                    ghostDisplay = hasEquals ? `${currentLine.endsWith(' ') ? '' : ' '}${resultStr}` : ` = ${resultStr}`;
                }
            }
        }

        if (resultStr === null) {
            hideSuggestions();
            return;
        }

        pendingCalc = {
            cursorPos,
            exprEndInText,
            insertedText
        };

        // Update mobile/fallback tap chip
        valueEl.textContent = `= ${resultStr}`;
        chip.classList.remove('hidden');

        // Render AI-style inline ghost text right at the cursor when nothing follows on the same line
        if (overlay && restOfLine.trim().length === 0) {
            syncOverlayStyles();
            overlay.innerHTML =
                `<span style="color: transparent;">${escapeHtml(textBeforeCursor)}</span>` +
                `<span class="text-indigo-400/90 font-normal">${escapeHtml(ghostDisplay)}</span>` +
                `<span class="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-500 border border-indigo-200/80 leading-none align-baseline">Tab</span>`;
            overlay.classList.remove('hidden');
            overlay.scrollTop = textarea.scrollTop;
        } else if (overlay) {
            overlay.classList.add('hidden');
            overlay.innerHTML = '';
        }
    }

    function acceptCalcSuggestion() {
        if (!pendingCalc) return;
        const { cursorPos, exprEndInText, insertedText } = pendingCalc;
        const val = textarea.value;
        const before = val.substring(0, exprEndInText);
        const after = val.substring(cursorPos);

        textarea.value = before + insertedText + after;
        const newCursor = before.length + insertedText.length;
        textarea.focus();
        textarea.setSelectionRange(newCursor, newCursor);

        hideSuggestions();
    }

    textarea.addEventListener('input', updateCalcSuggestion);
    textarea.addEventListener('click', updateCalcSuggestion);
    textarea.addEventListener('scroll', () => {
        if (overlay && !overlay.classList.contains('hidden')) {
            overlay.scrollTop = textarea.scrollTop;
        }
    });
    textarea.addEventListener('keyup', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            updateCalcSuggestion();
        }
    });

    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' && pendingCalc && !chip.classList.contains('hidden')) {
            e.preventDefault();
            acceptCalcSuggestion();
        }
    });

    textarea.addEventListener('blur', () => {
        setTimeout(() => {
            hideSuggestions();
        }, 150);
    });

    chip.addEventListener('mousedown', (e) => {
        e.preventDefault();
    });

    chip.addEventListener('click', (e) => {
        e.preventDefault();
        acceptCalcSuggestion();
    });
}


// == UPDATED: WHATSAPP COPY WITH NOTIFICATION ==
// == PASTE HELPER FOR INPUT FIELDS (ESPECIALLY ON MOBILE) ==
async function pasteToInput(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    try {
        if (navigator.clipboard && navigator.clipboard.readText) {
            const clipText = await navigator.clipboard.readText();
            if (clipText && clipText.trim()) {
                input.value = clipText.trim();
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                if (typeof showNotification === 'function') {
                    showNotification('Number pasted successfully!', 'success');
                }
                return;
            }
        }
    } catch (err) {
        console.warn('Clipboard read error or permission denied:', err);
    }

    input.focus();
    if (typeof input.select === 'function') {
        input.select();
    }
}
window.pasteToInput = pasteToInput;

function copyToClipboard(text, buttonElement) {
    navigator.clipboard.writeText(text).then(() => {
        // Show simple "Copied!" near the button
        const copiedText = document.createElement('div');
        copiedText.textContent = 'Copied!';
        copiedText.className = 'absolute -top-8 left-1/2 transform -translate-x-1/2 bg-green-600 text-white text-xs px-2 py-1 rounded shadow-lg z-50';
        buttonElement.appendChild(copiedText);

        // Remove after 2 seconds
        setTimeout(() => {
            if (copiedText.parentNode) {
                copiedText.remove();
            }
        }, 2000);

        // Also show the toast notification
        showNotification('WhatsApp number copied to clipboard!', 'success');
    }).catch(() => {
        showNotification('Failed to copy to clipboard', 'error');
    });
}



function setDeadlineDate(type, inputId, containerId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    // Use current date for Today to ensure correct local date calculation
    const today = new Date();
    let targetDate;

    if (type === 'today') {
        targetDate = today;
    } else if (type === 'tomorrow') {
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        targetDate = tomorrow;
    }

    // Format YYYY-MM-DD
    const yyyy = targetDate.getFullYear();
    const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
    const dd = String(targetDate.getDate()).padStart(2, '0');
    const dateString = `${yyyy}-${mm}-${dd}`;

    input.value = dateString;
    updateDateButtons(dateString, containerId);
}

window.setDeadlineDate = setDeadlineDate;

function updateDateButtons(dateValue, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const yyyyToday = today.getFullYear();
    const mmToday = String(today.getMonth() + 1).padStart(2, '0');
    const ddToday = String(today.getDate()).padStart(2, '0');
    const todayString = `${yyyyToday}-${mmToday}-${ddToday}`;

    const yyyyTom = tomorrow.getFullYear();
    const mmTom = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const ddTom = String(tomorrow.getDate()).padStart(2, '0');
    const tomString = `${yyyyTom}-${mmTom}-${ddTom}`;

    let activeType = null;
    if (dateValue === todayString) activeType = 'today';
    else if (dateValue === tomString) activeType = 'tomorrow';

    container.querySelectorAll('button').forEach(btn => {
        const type = btn.getAttribute('data-value');
        if (type === activeType) {
            btn.classList.add('bg-white', 'text-indigo-600', 'shadow-sm', 'border', 'border-gray-100');
            btn.classList.remove('bg-primary', 'text-white', 'border-primary', 'bg-transparent', 'text-gray-500');
        } else {
            btn.classList.remove('bg-white', 'text-indigo-600', 'shadow-sm', 'border', 'border-gray-100', 'bg-primary', 'text-white', 'border-primary');
            btn.classList.add('bg-transparent', 'text-gray-500', 'hover:text-gray-900');
        }
    });

    // Update custom calendar display label
    const displayId = containerId.includes('edit') ? 'editWorkDeadlineDisplay' : 'workDeadlineDisplay';
    const displayEl = document.getElementById(displayId);
    if (displayEl) {
        if (dateValue) {
            const parts = dateValue.split('-');
            if (parts.length === 3) {
                const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                displayEl.textContent = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                displayEl.classList.remove('text-gray-400');
                displayEl.classList.add('text-gray-800', 'font-semibold');
            } else {
                displayEl.textContent = dateValue;
            }
        } else {
            displayEl.textContent = 'Select date';
            displayEl.classList.add('text-gray-400');
            displayEl.classList.remove('text-gray-800', 'font-semibold');
        }
    }
}

window.updateDateButtons = updateDateButtons;

// == CUSTOM MODERN CALENDAR PICKER ==
let customCalendarState = {
    inputId: null,
    containerId: null,
    viewYear: new Date().getFullYear(),
    viewMonth: new Date().getMonth()
};

function openCustomCalendar(inputId, containerId) {
    const input = document.getElementById(inputId);
    const currentVal = input ? input.value : '';

    const baseDate = currentVal ? (() => {
        const [y, m, d] = currentVal.split('-').map(Number);
        return new Date(y, m - 1, d);
    })() : new Date();

    customCalendarState = {
        inputId,
        containerId,
        viewYear: baseDate.getFullYear(),
        viewMonth: baseDate.getMonth()
    };

    let modal = document.getElementById('customCalendarModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'customCalendarModal';
        modal.className = 'fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs transition-opacity duration-200';
        modal.onclick = (e) => {
            if (e.target === modal) closeCustomCalendar();
        };
        document.body.appendChild(modal);
    }

    modal.classList.remove('hidden');
    renderCustomCalendar();
}

function closeCustomCalendar() {
    const modal = document.getElementById('customCalendarModal');
    if (modal) {
        modal.classList.add('hidden');
    }
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
}

function changeCalendarMonth(delta) {
    customCalendarState.viewMonth += delta;
    if (customCalendarState.viewMonth > 11) {
        customCalendarState.viewMonth = 0;
        customCalendarState.viewYear++;
    } else if (customCalendarState.viewMonth < 0) {
        customCalendarState.viewMonth = 11;
        customCalendarState.viewYear--;
    }
    renderCustomCalendar();
}

function selectCalendarDate(dateString) {
    const { inputId, containerId } = customCalendarState;
    const input = document.getElementById(inputId);
    if (input) {
        input.value = dateString;
        updateDateButtons(dateString, containerId);
    }
    closeCustomCalendar();
}

function renderCustomCalendar() {
    const modal = document.getElementById('customCalendarModal');
    if (!modal) return;

    const { viewYear, viewMonth, inputId, containerId } = customCalendarState;
    const selectedVal = document.getElementById(inputId)?.value || '';

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    let daysHtml = '';
    for (let i = 0; i < firstDayIndex; i++) {
        daysHtml += `<div></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSelected = dateStr === selectedVal;
        const isToday = dateStr === todayStr;

        let btnClass = 'w-9 h-9 mx-auto rounded-xl text-sm font-semibold flex items-center justify-center transition-all cursor-pointer ';
        if (isSelected) {
            btnClass += 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105';
        } else if (isToday) {
            btnClass += 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300 hover:bg-indigo-100';
        } else {
            btnClass += 'text-gray-700 hover:bg-gray-100 hover:text-indigo-600';
        }

        daysHtml += `<button type="button" onclick="selectCalendarDate('${dateStr}')" class="${btnClass}">${day}</button>`;
    }

    modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-xs overflow-hidden animate-slide-down" onclick="event.stopPropagation()">
            <!-- Header -->
            <div class="bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3.5 text-white flex items-center justify-between">
                <button type="button" onclick="changeCalendarMonth(-1)" class="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"></path></svg>
                </button>
                <div class="text-sm font-bold tracking-wide">${monthNames[viewMonth]} ${viewYear}</div>
                <button type="button" onclick="changeCalendarMonth(1)" class="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"></path></svg>
                </button>
            </div>

            <!-- Weekdays & Days -->
            <div class="p-4">
                <div class="grid grid-cols-7 gap-1 mb-2 text-center">
                    <span class="text-[11px] font-bold text-rose-500">Su</span>
                    <span class="text-[11px] font-bold text-gray-400">Mo</span>
                    <span class="text-[11px] font-bold text-gray-400">Tu</span>
                    <span class="text-[11px] font-bold text-gray-400">We</span>
                    <span class="text-[11px] font-bold text-gray-400">Th</span>
                    <span class="text-[11px] font-bold text-gray-400">Fr</span>
                    <span class="text-[11px] font-bold text-gray-400">Sa</span>
                </div>
                <div class="grid grid-cols-7 gap-1">
                    ${daysHtml}
                </div>
            </div>

            <!-- Footer Shortcuts -->
            <div class="px-4 py-3 bg-gray-50 flex items-center justify-between gap-2">
                <div class="flex gap-1.5">
                    <button type="button" onclick="selectCalendarDate('${todayStr}')" class="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-white shadow-2xs text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer">Today</button>
                    <button type="button" onclick="selectCalendarDate('${tomorrowStr}')" class="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-white shadow-2xs text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer">Tomorrow</button>
                </div>
                <button type="button" onclick="selectCalendarDate('')" class="px-2.5 py-1.5 text-xs font-semibold rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer">Clear</button>
            </div>
        </div>
    `;
}

window.openCustomCalendar = openCustomCalendar;
window.closeCustomCalendar = closeCustomCalendar;
window.changeCalendarMonth = changeCalendarMonth;
window.selectCalendarDate = selectCalendarDate;

