const INTERVAL_MINUTES = 5;
let activeTimers = []; // Array to track active local setInterval instances

document.getElementById('addTabBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const tabIdStr = tab.id.toString();
  await chrome.alarms.create(tabIdStr, { periodInMinutes: INTERVAL_MINUTES });

  chrome.storage.local.get({ trackedTabs: [] }, (data) => {
    if (!data.trackedTabs.includes(tab.id)) {
      data.trackedTabs.push(tab.id);
      
      chrome.storage.local.set({ trackedTabs: data.trackedTabs }, () => {
        // Send a message to background.js to log the action
        chrome.runtime.sendMessage({
          action: "logTabAdded",
          tabId: tab.id,
          tabTitle: tab.title,
          tabUrl: tab.url
        });
        
        // Rerender the list immediately after logging
        renderList();
      });
    }
  });
});

// Function to remove a tab from tracking
async function removeTab(tabId) {
  // 1. Clear the Chrome alarm
  await chrome.alarms.clear(tabId.toString());

  // 2. Remove from local storage and trigger rerender
  chrome.storage.local.get({ trackedTabs: [] }, (data) => {
    const updated = data.trackedTabs.filter(id => id !== tabId);
    chrome.storage.local.set({ trackedTabs: updated }, renderList);
  });
}

async function renderList() {
  // Clear all running interval timers to avoid memory leaks
  activeTimers.forEach(clearInterval);
  activeTimers = [];

  const container = document.getElementById('tabsList');
  container.innerHTML = ''; 
  
  chrome.storage.local.get({ trackedTabs: [] }, async (data) => {
    for (const tabId of data.trackedTabs) {
      try {
        const tab = await chrome.tabs.get(tabId);
        const alarm = await chrome.alarms.get(tabId.toString());
        if (!alarm) continue;

        const timeLeftMs = alarm.scheduledTime - Date.now();
        let timeLeftSec = Math.max(0, Math.round(timeLeftMs / 1000));

        // Create DOM structure
        const div = document.createElement('div');
        div.className = 'tab-item';

        const infoDiv = document.createElement('div');
        infoDiv.className = 'tab-info';

        const titleSpan = document.createElement('span');
        titleSpan.textContent = tab.title.substring(0, 18) + '...';

        const timeSpan = document.createElement('span');
        timeSpan.className = 'time';
        
        const formatTime = (totalSec) => {
          const mins = Math.floor(totalSec / 60);
          const secs = totalSec % 60;
          return `${mins}:${secs.toString().padStart(2, '0')}`;
        };

        timeSpan.textContent = formatTime(timeLeftSec);
        
        // Delete button (cross icon)
        const delBtn = document.createElement('button');
        delBtn.className = 'delete-btn';
        delBtn.innerHTML = '✖';
        delBtn.title = 'Remove from auto-reload';
        delBtn.addEventListener('click', () => removeTab(tabId));

        // Assemble DOM tree
        infoDiv.appendChild(titleSpan);
        infoDiv.appendChild(timeSpan);
        div.appendChild(infoDiv);
        div.appendChild(delBtn);
        container.appendChild(div);

        // Lightweight local countdown timer for UI updates
        const localTimer = setInterval(() => {
          timeLeftSec--;
          if (timeLeftSec <= 0) {
            clearInterval(localTimer);
            renderList(); // Rerender when the tab physically reloads
          } else {
            timeSpan.textContent = formatTime(timeLeftSec);
          }
        }, 1000);

        activeTimers.push(localTimer);

      } catch (e) {
        // If the tab was closed by the user directly inside Chrome
        await chrome.alarms.clear(tabId.toString());
      }
    }
  });
}

// Initial render when the popup opens
renderList();
