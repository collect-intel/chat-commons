document.addEventListener('DOMContentLoaded', async function () {
    document.body.classList.add('no-transition');

    const autoShareToggle = document.getElementById('auto-share-toggle');
    const ownerTokenInput = document.getElementById('owner-token-input');
    const copyOwnerTokenBtn = document.getElementById('copy-owner-token');
    const manageLink = document.getElementById('manage-link');
    const loadItemsBtn = document.getElementById('load-items');
    const deleteAllBtn = document.getElementById('delete-all');
    const itemsList = document.getElementById('items-list');
    const statusEl = document.getElementById('owner-items-status');
    const accessLevelRadios = document.querySelectorAll('input[name="accessLevel"]');
    const devSettings = document.getElementById('developer-settings');
    const themeSelect = document.getElementById('theme-select');
    const autoShareCard = document.getElementById('auto-share-card');
    const liveReactionsCheckbox = document.getElementById('live-reactions');
    const debugCheckbox = document.getElementById('debug');
    const loadMoreBtn = document.getElementById('load-more');
    const paginationControls = document.getElementById('pagination-controls');
    const itemsCount = document.getElementById('items-count');

    let currentPage = 1;
    let totalCounts = { captures: 0, conversations: 0 };

    if (!ENABLE_CONVERSATION_FEATURES) {
        if(autoShareCard) autoShareCard.style.display = 'none';
    }

    async function getOwnerToken() {
        try {
            const res = await browser.storage.local.get('ownerToken');
            if (res && typeof res.ownerToken === 'string' && res.ownerToken.length > 0) return res.ownerToken;
        } catch {}
        // If missing, generate a new token and persist
        try {
            const bytes = new Uint8Array(32);
            crypto.getRandomValues(bytes);
            const token = btoa(String.fromCharCode.apply(null, Array.from(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
            await browser.storage.local.set({ ownerToken: token });
            return token;
        } catch {
            const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
            try { await browser.storage.local.set({ ownerToken: token }); } catch {}
            return token;
        }
    }

    function updateUI(settings) {
        // Set auto-share toggle state
        autoShareToggle.checked = settings.autoShare === true; // Default OFF

        // Set access level radio button
        const savedLevel = settings.accessLevel || 'cip'; // Default to 'cip'
        const radioToCheck = document.querySelector(`input[name="accessLevel"][value="${savedLevel}"]`);
        if (radioToCheck) {
            radioToCheck.checked = true;
        }

        
        // Theme setting: default to 'retro' if not set
        themeSelect.value = settings.selectedTheme || 'retro';
    }

    try {
        const settings = await browser.storage.local.get(['autoShare', 'accessLevel', 'devMode', 'selectedTheme']);
        const updates = {};
        if (typeof settings.autoShare !== 'boolean') updates['autoShare'] = false;
        if (!settings.selectedTheme) updates['selectedTheme'] = 'retro';
        if (Object.keys(updates).length > 0) await browser.storage.local.set(updates);
        updateUI(settings);
        // Initialize owner token UI
        const token = await getOwnerToken();
        if (ownerTokenInput) ownerTokenInput.value = token;
        if (manageLink) {
            const origin = (typeof APP_ORIGIN !== 'undefined' && APP_ORIGIN) ? APP_ORIGIN : 'http://localhost:8886';
            manageLink.href = origin + '/manage';
        }
    } finally {
        setTimeout(() => {
            document.body.classList.remove('no-transition');
        }, 50);
    }

    // Save auto-share setting to storage on change
    autoShareToggle.addEventListener('change', (event) => {
        browser.storage.local.set({ autoShare: event.target.checked });
    });

    // Save access level to storage on change
    accessLevelRadios.forEach(radio => {
        radio.addEventListener('change', (event) => {
            if (event.target.checked) {
                browser.storage.local.set({ accessLevel: event.target.value });
            }
        });
    });


    // Save theme setting to storage on change
    themeSelect.addEventListener('change', (event) => {
        browser.storage.local.set({ selectedTheme: event.target.value });
    });

    if (copyOwnerTokenBtn && ownerTokenInput) {
        copyOwnerTokenBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(ownerTokenInput.value || '');
                copyOwnerTokenBtn.textContent = 'Copied';
                setTimeout(() => { copyOwnerTokenBtn.textContent = 'Copy'; }, 1200);
            } catch {}
        });
    }

    function showStatus(message, kind = 'info') {
        if (!statusEl) return;
        statusEl.textContent = message || '';
        statusEl.classList.remove('hidden', 'error', 'success');
        if (!message) {
            statusEl.classList.add('hidden');
            return;
        }
        if (kind === 'error') statusEl.classList.add('error');
        else if (kind === 'success') statusEl.classList.add('success');
    }

    function clearLists() {
        if (itemsList) itemsList.innerHTML = '';
        ensureEmptyState();
    }

    function ensureEmptyState() {
        if (itemsList && itemsList.children.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'item-empty';
            empty.textContent = 'No items yet. Start capturing!';
            itemsList.appendChild(empty);
        }
    }

    function updatePaginationUI() {
        const totalItems = totalCounts.captures + totalCounts.conversations;
        const currentlyShown = itemsList ? itemsList.querySelectorAll('.item-row').length : 0;

        if (itemsCount) {
            itemsCount.textContent = `Showing ${currentlyShown} of ${totalItems}`;
        }

        if (paginationControls) {
            if (currentlyShown < totalItems) {
                paginationControls.classList.remove('hidden');
            } else {
                paginationControls.classList.add('hidden');
            }
        }
    }

    function renderItemLI({ type, sourceUrl, viewUrl, turnCount, badge, id, onDelete }) {
        const li = document.createElement('li');
        li.className = 'item-row';

        const left = document.createElement('div');
        left.className = 'item-info';

        // Source URL (compact hostname/path)
        const urlDiv = document.createElement('div');
        urlDiv.className = 'item-url-line';

        const sourceLink = document.createElement('a');
        sourceLink.href = sourceUrl || '#';
        sourceLink.target = '_blank';
        sourceLink.rel = 'noreferrer';
        sourceLink.textContent = getDisplayUrl(sourceUrl);
        sourceLink.className = 'item-source-url';
        sourceLink.title = 'View original on ' + (sourceUrl ? new URL(sourceUrl).hostname : '');

        urlDiv.appendChild(sourceLink);

        // Badge (turn count + type)
        if (badge) {
            const badgeSpan = document.createElement('span');
            badgeSpan.className = type === 'capture' ? 'item-badge badge-capture' : 'item-badge badge-auto';
            badgeSpan.textContent = badge;
            urlDiv.appendChild(badgeSpan);
        }

        left.appendChild(urlDiv);

        // View link
        const viewLink = document.createElement('a');
        viewLink.href = viewUrl;
        viewLink.target = '_blank';
        viewLink.rel = 'noreferrer';
        viewLink.textContent = type === 'capture' ? '🔗 View capture' : '🔗 View conversation';
        viewLink.className = 'item-view-link';
        left.appendChild(viewLink);

        // Delete button
        const del = document.createElement('button');
        del.textContent = 'Delete';
        del.className = 'btn btn-danger btn-sm';
        del.addEventListener('click', onDelete);

        li.appendChild(left);
        li.appendChild(del);
        return li;
    }

    function getDisplayUrl(url) {
        if (!url) return '(no URL)';
        try {
            const parsed = new URL(url);
            return parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
        } catch {
            return url;
        }
    }

    async function fetchOwnerItems(token, origin, page = 1) {
        const res = await fetch(origin + `/api/owner/items?page=${page}&pageSize=25`, {
            headers: { 'X-Owner-Token': token }
        });
        if (!res.ok) throw new Error('Fetch failed');
        return await res.json();
    }

    async function loadItems(page = 1, append = false) {
        const originalLoadText = loadItemsBtn.textContent;
        try {
            loadItemsBtn.disabled = true;
            if (deleteAllBtn) deleteAllBtn.disabled = true;
            loadItemsBtn.textContent = 'Loading…';
            showStatus('Loading items…', 'info');

            const token = ownerTokenInput?.value || await getOwnerToken();
            const origin = (typeof APP_ORIGIN !== 'undefined' && APP_ORIGIN) ? APP_ORIGIN : 'http://localhost:8886';

            if (!append) clearLists();

            const data = await fetchOwnerItems(token, origin, page);
            const captures = Array.isArray(data.captures) ? data.captures : [];
            const conversations = Array.isArray(data.conversations) ? data.conversations : [];
            totalCounts = data.counts || { captures: 0, conversations: 0 };

            // Merge and sort by createdAt (newest first)
            const allItems = [
                ...captures.map(c => ({ ...c, type: 'capture', createdAt: new Date(c.createdAt) })),
                ...conversations.map(c => ({ ...c, type: 'conversation', createdAt: new Date(c.createdAt) }))
            ].sort((a, b) => b.createdAt - a.createdAt);

            if (allItems.length === 0 && !append) {
                ensureEmptyState();
                showStatus('No items found for your Owner Token.', 'info');
            } else {
                const totalItems = totalCounts.captures + totalCounts.conversations;
                showStatus(`Showing ${Math.min(page * 25, totalItems)} of ${totalItems} items.`, 'success');
            }

            allItems.forEach(item => {
                const isCapture = item.type === 'capture';
                // For captures: meta might have turn info; for convos: we don't have turn count yet
                const badge = isCapture ? '1 turn' : 'auto-saved';

                const li = renderItemLI({
                    type: item.type,
                    sourceUrl: item.sourceUrl,
                    viewUrl: origin + (isCapture ? '/c/' : '/conversation/') + item.publicId,
                    badge: badge,
                    id: item.publicId,
                    onDelete: async (event) => {
                        const btn = event && event.currentTarget ? event.currentTarget : null;
                        const confirmMsg = isCapture
                            ? 'Delete this capture? This will remove it from public view.'
                            : 'Delete this conversation? This cannot be undone.';
                        if (!confirm(confirmMsg)) return;

                        try {
                            if (btn) { btn.disabled = true; btn.textContent = 'Deleting…'; }
                            const endpoint = isCapture ? '/api/captures/' : '/api/conversations/';
                            const resp = await fetch(origin + endpoint + item.publicId, {
                                method: 'DELETE',
                                headers: { 'X-Owner-Token': token }
                            });
                            if (resp.ok) {
                                li.remove();
                                showStatus('Item deleted.', 'success');
                                totalCounts[isCapture ? 'captures' : 'conversations']--;
                                ensureEmptyState();
                                updatePaginationUI();
                            } else {
                                showStatus('Failed to delete item.', 'error');
                                if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
                            }
                        } catch (err) {
                            console.error('Delete error', err);
                            showStatus('Delete failed due to a network error.', 'error');
                            if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
                        }
                    },
                });
                itemsList && itemsList.appendChild(li);
            });

            updatePaginationUI();

        } catch (e) {
            console.error('Load items error', e);
            showStatus('Failed to load items. Is the API running?', 'error');
        } finally {
            loadItemsBtn.disabled = false;
            if (deleteAllBtn) deleteAllBtn.disabled = false;
            loadItemsBtn.textContent = originalLoadText;
        }
    }

    if (loadItemsBtn) {
        loadItemsBtn.addEventListener('click', async () => {
            currentPage = 1;
            await loadItems(currentPage, false);
        });
    }

    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', async () => {
            currentPage++;
            await loadItems(currentPage, true);
        });
    }

    if (deleteAllBtn) {
        deleteAllBtn.addEventListener('click', async () => {
            const originalText = deleteAllBtn.textContent;
            try {
                const token = ownerTokenInput?.value || await getOwnerToken();
                const origin = (typeof APP_ORIGIN !== 'undefined' && APP_ORIGIN) ? APP_ORIGIN : 'http://localhost:8886';
                if (!confirm('Delete ALL your items? This cannot be undone.')) return;

                deleteAllBtn.disabled = true;
                if (loadItemsBtn) loadItemsBtn.disabled = true;
                deleteAllBtn.textContent = 'Deleting…';
                showStatus('Deleting all items…', 'info');

                const res = await fetch(origin + '/api/owner/delete-all', { method: 'POST', headers: { 'X-Owner-Token': token } });
                if (res.ok) {
                    clearLists();
                    showStatus('All items deleted.', 'success');
                } else {
                    showStatus('Failed to delete all items.', 'error');
                }
            } catch (e) {
                console.error('Delete all error', e);
                showStatus('Failed to delete all items due to a network error.', 'error');
            } finally {
                deleteAllBtn.disabled = false;
                if (loadItemsBtn) loadItemsBtn.disabled = false;
                deleteAllBtn.textContent = originalText;
            }
        });
    }

    if (liveReactionsCheckbox) {
      browser.storage.local.get('liveReactions').then((result) => {
        liveReactionsCheckbox.checked = result.liveReactions === true; // disabled by default
      });

      liveReactionsCheckbox.addEventListener('change', () => {
        browser.storage.local.set({ liveReactions: liveReactionsCheckbox.checked });
      });
    }

    if (debugCheckbox) {
      browser.storage.local.get('debug').then((result) => {
        debugCheckbox.checked = result.debug === true; // disabled by default
      });

      debugCheckbox.addEventListener('change', () => {
        browser.storage.local.set({ debug: debugCheckbox.checked });
      });
    }
});
