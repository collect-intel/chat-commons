document.addEventListener('DOMContentLoaded', async function () {
    const loader = document.getElementById('loader');
    const mainContent = document.getElementById('main-content');
    document.body.classList.add('no-transition');

    const statusText = document.getElementById('status-text');
    const actionsArea = document.getElementById('actions-area');
    const configArea = document.querySelector('.config-area');
    const accessLevelArea = document.querySelector('.access-level-area');
    const popupTitle = document.getElementById('popup-title');
    const syncStatus = document.getElementById('sync-status');
    const syncActive = document.getElementById('sync-active');
    const syncActiveList = document.getElementById('sync-active-list');
    const syncRecent = document.getElementById('sync-recent');
    const syncRecentList = document.getElementById('sync-recent-list');

    console.log('Chat Commons Popup Initializing with APP_ORIGIN:', typeof APP_ORIGIN !== 'undefined' ? APP_ORIGIN : 'NOT FOUND');

    // --- Main Initialization ---
    try {
      if (ENABLE_CONVERSATION_FEATURES) {
        const saveButton = document.getElementById('save-button');
        const viewButton = document.getElementById('view-button');
        const accessLevelRadios = document.querySelectorAll('input[name="accessLevel"]');
        const autoShareToggle = document.getElementById('auto-share-toggle');
        const showContributeWholeToggle = null;
        const statusArea = document.getElementById('status-area');
        const errorArea = document.getElementById('error-area');
        const errorText = document.getElementById('error-text');

        function showParsingError(message) {
            statusArea.classList.add('hidden');
            actionsArea.classList.add('hidden');
            if(configArea) configArea.classList.add('hidden');
            if(accessLevelArea) accessLevelArea.classList.add('hidden');

            errorText.textContent = message;
            errorArea.classList.remove('hidden');
            popupTitle.textContent = 'Error';
        }

        function updateUIForSaved(conversationUrl) {
            popupTitle.textContent = 'Conversation Saved';
            statusText.textContent = 'This conversation has already been saved to Chat Commons.';
            actionsArea.innerHTML = ''; // Clear old buttons
            
            const link = document.createElement('a');
            link.href = conversationUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Open Conversation';
            link.className = 'btn btn-primary';
            
            actionsArea.appendChild(link);
            actionsArea.classList.remove('hidden');

            // Hide config options
            if(configArea) configArea.classList.add('hidden');
            if(accessLevelArea) accessLevelArea.classList.add('hidden');
        }

        function updateUIForSettings(settings) {
            // Handle auto-share toggle state and visibility of the save button
            const autoShareEnabled = settings.autoShare === true; // Default OFF
            autoShareToggle.checked = autoShareEnabled;
            if (autoShareEnabled) {
                actionsArea.classList.add('hidden');
                if (syncStatus) syncStatus.classList.remove('hidden');
                // Kick off immediate refresh of sync status
                void refreshSyncStatus();
            } else {
                actionsArea.classList.remove('hidden');
                if (syncStatus) syncStatus.classList.add('hidden');
            }

            // Handle access level
            const savedLevel = settings.accessLevel || 'cip'; // Default to 'cip'
            const radioToCheck = document.querySelector(`input[name="accessLevel"][value="${savedLevel}"]`);
            if (radioToCheck) {
                radioToCheck.checked = true;
            }

            // No contribute-whole toggle when feature disabled

        }

        const settings = await browser.storage.local.get(['parsingStatus', 'errorMessage', 'accessLevel', 'autoShare']);

        if (settings.parsingStatus === 'error' && settings.errorMessage) {
            showParsingError(settings.errorMessage);
        } else {
            const tabs = await browser.tabs.query({ active: true, currentWindow: true });
            const currentUrl = tabs[0]?.url;

            if (!currentUrl || (!currentUrl.startsWith('http://') && !currentUrl.startsWith('https://'))) {
                updateUIForSettings(settings);
            } else {
                const lookupUrl = new URL(`${APP_ORIGIN}/api/conversations/lookup`);
                lookupUrl.searchParams.set('sourceUrl', currentUrl);

                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 3000); // 3-second timeout

                try {
                    const response = await fetch(lookupUrl.toString(), { signal: controller.signal });
                    clearTimeout(timeoutId);

                    if (response.status === 404) {
                        updateUIForSettings(settings);
                    } else if (!response.ok) {
                        throw new Error(`Network response was not ok: ${response.statusText}`);
                    } else {
                        const data = await response.json();
                        if (data.found && data.conversationUrl) {
                            updateUIForSaved(data.conversationUrl);
                        } else {
                            updateUIForSettings(settings);
                        }
                    }
                } catch (error) {
                    console.error("Chat Commons: Error checking conversation status:", error);
                    updateUIForSettings(settings); // Fallback to default UI on error
                }
            }
        }

      // Keep the "Learn More" link functional in both modes, as it links to the options page
      // where theme and data access level can still be set.
      const learnMoreLink = document.getElementById('learn-more-link');
      if (learnMoreLink) {
          learnMoreLink.addEventListener('click', (event) => {
              event.preventDefault();
              browser.runtime.openOptionsPage();
          });
      }

      // Save access level to storage on change
      accessLevelRadios.forEach(radio => {
          radio.addEventListener('change', (event) => {
              browser.storage.local.set({ accessLevel: event.target.value });
          });
      });

      // Save auto-share setting to storage on change
      autoShareToggle.addEventListener('change', (event) => {
          const isEnabled = event.target.checked;
          browser.storage.local.set({ autoShare: isEnabled }).then(() => {
              browser.storage.local.get(['accessLevel', 'autoShare']).then(updateUIForSettings);
          });
      });

      if (showContributeWholeToggle) {
        showContributeWholeToggle.addEventListener('change', (event) => {
            const isEnabled = event.target.checked;
            browser.storage.local.set({ showContributeWhole: isEnabled }).then(() => {
                browser.storage.local.get(['accessLevel', 'autoShare', 'showContributeWhole']).then(updateUIForSettings);
            });
        });
      }


      saveButton.addEventListener('click', () => {
          statusText.textContent = 'Saving...';
          saveButton.disabled = true;
          saveButton.style.opacity = '0.7';
          saveButton.style.cursor = 'not-allowed';

          const selectedAccessLevel = document.querySelector('input[name="accessLevel"]:checked').value;

          // Message to background script to initiate the save
          browser.runtime.sendMessage({
              action: 'send-to-captures',
              payload: {
                  saveMode: 'full',
                  accessLevel: selectedAccessLevel,
              }
          }).then(response => {
              if (response && response.status === 'success' && response.conversationUrl) {
                  statusText.textContent = 'Conversation Saved!';
                  viewButton.href = response.conversationUrl;
                  viewButton.classList.remove('hidden');
                  saveButton.classList.add('hidden');
              } else {
                  statusText.textContent = response?.message || 'Error: Could not save.';
                  saveButton.disabled = false;
                  saveButton.style.opacity = '1';
                  saveButton.style.cursor = 'pointer';
              }
          }).catch(error => {
              console.error('Chat Commons Error:', error);
              statusText.textContent = 'An error occurred.';
              saveButton.disabled = false;
              saveButton.style.opacity = '1';
              saveButton.style.cursor = 'pointer';
          });
      });

      // ---------------------------------------------------------------------------------
      // Sync status rendering
      // ---------------------------------------------------------------------------------
      function renderSyncLists(data) {
        try {
          const active = Array.isArray(data?.active) ? data.active : [];
          const recent = Array.isArray(data?.recent) ? data.recent : [];

          if (syncActive) syncActive.classList.toggle('hidden', active.length === 0);
          if (syncRecent) syncRecent.classList.toggle('hidden', recent.length === 0);

          if (syncActiveList) {
            syncActiveList.innerHTML = '';
            active.slice(0, 10).forEach(item => {
              const li = document.createElement('li');
              const startedAgo = Math.max(0, Math.floor((Date.now() - (item.startedAt || Date.now())) / 1000));
              li.textContent = `${item.url} • ${startedAgo}s ago`;
              syncActiveList.appendChild(li);
            });
          }
          if (syncRecentList) {
            syncRecentList.innerHTML = '';
            recent.slice(0, 10).forEach(item => {
              const finishedAgo = Math.max(0, Math.floor((Date.now() - (item.finishedAt || Date.now())) / 1000));
              const status = item.success ? '✓' : '×';
              const label = item.conversationUrl ? 'open' : '';
              const li = document.createElement('li');
              if (item.conversationUrl) {
                const a = document.createElement('a');
                a.href = item.conversationUrl;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.textContent = item.url;
                li.appendChild(a);
                const meta = document.createElement('span');
                meta.textContent = ` • ${status} • ${finishedAgo}s ago`;
                li.appendChild(meta);
              } else {
                li.textContent = `${item.url} • ${status} • ${finishedAgo}s ago`;
              }
              syncRecentList.appendChild(li);
            });
          }
        } catch {}
      }

      async function refreshSyncStatus() {
        try {
          const res = await browser.runtime.sendMessage({ action: 'get-sync-status' });
          renderSyncLists(res || {});
        } catch {}
      }

      // Periodic refresh while popup open
      const syncInterval = setInterval(() => { void refreshSyncStatus(); }, 2000);
      window.addEventListener('unload', () => { try { clearInterval(syncInterval); } catch {} });

      } else {
        // Capture-focused UI
        popupTitle.textContent = 'Chat Commons';
        // statusText.innerHTML = '';
        if (actionsArea) actionsArea.classList.add('hidden');
        // Keep configuration visible even in capture-only mode
        if (configArea) configArea.classList.remove('hidden');
        if (accessLevelArea) accessLevelArea.classList.remove('hidden');

        // Initialize toggles in capture-only mode as well
        try {
          const autoShareToggle = document.getElementById('auto-share-toggle');
          const showContributeWholeToggle = document.getElementById('show-contribute-whole-toggle');
          const accessLevelRadios = document.querySelectorAll('input[name="accessLevel"]');

          const settings = await browser.storage.local.get(['autoShare', 'accessLevel', 'showContributeWhole']);

          // Apply settings
          if (autoShareToggle) {
            autoShareToggle.checked = settings.autoShare === true;
          }
          const savedLevel = settings.accessLevel || 'cip';
          const radioToCheck = document.querySelector(`input[name="accessLevel"][value="${savedLevel}"]`);
          if (radioToCheck) {
            radioToCheck.checked = true;
          }
          if (showContributeWholeToggle) {
            const defaultOn = true;
            showContributeWholeToggle.checked = (typeof settings.showContributeWhole === 'boolean') ? settings.showContributeWhole : defaultOn;
          }

          // Listeners
          if (autoShareToggle) {
            autoShareToggle.addEventListener('change', (event) => {
              const isEnabled = event.target.checked;
              browser.storage.local.set({ autoShare: isEnabled });
            });
          }
          accessLevelRadios.forEach(radio => {
            radio.addEventListener('change', (event) => {
              browser.storage.local.set({ accessLevel: event.target.value });
            });
          });
          // no-op
        } catch {}

        // Open Options link
        const openOptions = () => { try { browser.runtime.openOptionsPage(); } catch {} };
        setTimeout(() => {
          const a = document.getElementById('open-options-link');
          if (a) a.addEventListener('click', (e) => { e.preventDefault(); openOptions(); });
        }, 0);
      }

    } catch (e) {
        console.error("Chat Commons: Fatal error during popup initialization:", e);
        // ... (existing error handling)
    } finally {
        loader.classList.add('hidden');
        mainContent.classList.remove('hidden');
        setTimeout(() => {
            document.body.classList.remove('no-transition');
        }, 50);
    }
});
