let activeTimers = [];

document.getElementById('addTabBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const intervalMinutes = parseInt(document.getElementById('intervalSelect').value);
  const tabIdStr = tab.id.toString();
  
  await chrome.alarms.create(tabIdStr, { periodInMinutes: intervalMinutes });

  chrome.runtime.sendMessage({
    action: "logTabAdded",
    tabId: tab.id,
    tabTitle: tab.title,
    tabUrl: tab.url,
    interval: intervalMinutes
  }, () => {
    renderList();
  });
});

// Clear All handler via direct messaging to background
document.getElementById('clearAllBtn').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: "clearAllTabs" }, () => {
    renderList();
  });
});

// Remove single tab via messaging
function removeTab(tabId) {
  chrome.runtime.sendMessage({ action: "removeSingleTab", tabId: tabId }, () => {
    renderList();
  });
}

async function renderList() {
  activeTimers.forEach(clearInterval);
  activeTimers = [];

  const container = document.getElementById('tabsList');
  container.innerHTML = ''; 

  // Read data directly from local storage instead of getBackgroundPage()
  chrome.storage.local.get({ trackedData: {} }, async (data) => {
    const tabIds = Object.keys(data.trackedData);

    for (const tabIdStr of tabIds) {
      const tabId = parseInt(tabIdStr);
      try {
        const tab = await chrome.tabs.get(tabId);
        const alarm = await chrome.alarms.get(tabIdStr);
        if (!alarm) continue;

        const timeLeftMs = alarm.scheduledTime - Date.now();
        let timeLeftSec = Math.max(0, Math.round(timeLeftMs / 1000));

        const div = document.createElement('div');
        div.className = 'tab-item';

        const infoDiv = document.createElement('div');
        infoDiv.className = 'tab-info';

        const titleSpan = document.createElement('span');
        const tabInterval = data.trackedData[tabIdStr].interval;
        titleSpan.textContent = `${tab.title.substring(0, 14)}... (${tabInterval}m)`;

        const timeSpan = document.createElement('span');
        timeSpan.className = 'time';
        
        const formatTime = (totalSec) => {
          const mins = Math.floor(totalSec / 60);
          const secs = totalSec % 60;
          return `${mins}:${secs.toString().padStart(2, '0')}`;
        };

        timeSpan.textContent = formatTime(timeLeftSec);
        
        const delBtn = document.createElement('button');
        delBtn.className = 'delete-btn';
        delBtn.innerHTML = '✖';
        delBtn.addEventListener('click', () => removeTab(tabId));

        infoDiv.appendChild(titleSpan);
        infoDiv.appendChild(timeSpan);
        div.appendChild(infoDiv);
        div.appendChild(delBtn);
        container.appendChild(div);

        const localTimer = setInterval(() => {
          timeLeftSec--;
          if (timeLeftSec <= 0) {
            clearInterval(localTimer);
            renderList(); 
          } else {
            timeSpan.textContent = formatTime(timeLeftSec);
          }
        }, 1000);

        activeTimers.push(localTimer);

      } catch (e) {
        // Auto-clean if tab was closed
        chrome.runtime.sendMessage({ action: "removeSingleTab", tabId: tabId });
      }
    }
  });
}

// Initial draw
renderList();
