let allTabs = [];
let jsonData = {};

// Get all tabs when popup opens
document.addEventListener('DOMContentLoaded', () => {
  loadTabData();
  checkPendingAuth();
});

// Check if there's pending GitHub authentication
async function checkPendingAuth() {
  const result = await chrome.storage.local.get(['pendingGitHubAuth']);
  if (result.pendingGitHubAuth) {
    // Clear the pending flag
    await chrome.storage.local.remove(['pendingGitHubAuth']);
    
    // Show the token input modal
    showTokenInputModal();
  }
}

// Load and display tab data
function loadTabData() {
  chrome.tabs.query({}, (tabs) => {
    allTabs = tabs;
    
    // Update counts
    document.getElementById('tabCount').textContent = tabs.length;
    
    // Count unique windows
    const windows = new Set(tabs.map(tab => tab.windowId));
    document.getElementById('windowCount').textContent = windows.size;
    
    // Count unique domains
    const domains = new Set(tabs.map(tab => {
      try {
        return new URL(tab.url).hostname;
      } catch {
        return 'invalid';
      }
    }));
    document.getElementById('domainCount').textContent = domains.size;
    
    // Generate preview
    generateJSON();
  });
}

// Generate JSON structure
function generateJSON() {
  const includeTitle = document.getElementById('includeTitle').checked;
  const includeMetadata = document.getElementById('includeMetadata').checked;
  const includeTimestamp = document.getElementById('includeTimestamp').checked;
  const groupByWindow = document.getElementById('groupByWindow').checked;
  
  // Create base structure
  jsonData = {
    exportDate: includeTimestamp ? new Date().toISOString() : undefined,
    statistics: {
      totalTabs: allTabs.length,
      totalWindows: new Set(allTabs.map(t => t.windowId)).size,
      uniqueDomains: new Set(allTabs.map(t => {
        try { return new URL(t.url).hostname; } catch { return null; }
      })).size
    }
  };
  
  // Process tabs
  if (groupByWindow) {
    // Group tabs by window
    const windows = {};
    allTabs.forEach(tab => {
      if (!windows[tab.windowId]) {
        windows[tab.windowId] = {
          windowId: tab.windowId,
          tabs: []
        };
      }
      windows[tab.windowId].tabs.push(formatTab(tab, includeTitle, includeMetadata));
    });
    jsonData.windows = Object.values(windows);
  } else {
    // Flat list of tabs
    jsonData.tabs = allTabs.map(tab => formatTab(tab, includeTitle, includeMetadata));
  }
  
  // Clean up undefined values
  jsonData = JSON.parse(JSON.stringify(jsonData));
  
  // Update preview
  updatePreview();
}

// Format individual tab
function formatTab(tab, includeTitle, includeMetadata) {
  const tabData = {
    url: tab.url
  };
  
  if (includeTitle) {
    tabData.title = tab.title || '';
  }
  
  if (includeMetadata) {
    try {
      tabData.domain = new URL(tab.url).hostname;
    } catch {
      tabData.domain = '';
    }
    tabData.windowId = tab.windowId;
    tabData.tabId = tab.id;
    tabData.active = tab.active;
    if (tab.favIconUrl) {
      tabData.favicon = tab.favIconUrl;
    }
  }
  
  return tabData;
}

// Update preview with syntax highlighting
function updatePreview() {
  // Create preview data (limit to 3 tabs for preview)
  let previewData = JSON.parse(JSON.stringify(jsonData));
  
  if (previewData.tabs && previewData.tabs.length > 3) {
    previewData.tabs = previewData.tabs.slice(0, 3);
    previewData.tabs.push({ "...": "showing first 3 of " + jsonData.tabs.length + " tabs" });
  } else if (previewData.windows) {
    // Limit window preview
    let tabCount = 0;
    previewData.windows = previewData.windows.map(window => {
      if (tabCount >= 3) {
        return { "...": "more windows..." };
      }
      const limitedWindow = { ...window };
      limitedWindow.tabs = window.tabs.slice(0, Math.min(3 - tabCount, window.tabs.length));
      tabCount += limitedWindow.tabs.length;
      return limitedWindow;
    }).filter(w => !w["..."]);
  }
  
  // Format with syntax highlighting
  const jsonString = JSON.stringify(previewData, null, 2);
  const highlighted = syntaxHighlight(jsonString);
  
  document.getElementById('previewContent').innerHTML = highlighted;
  document.getElementById('preview').classList.add('show');
}

// Syntax highlighting for JSON
function syntaxHighlight(json) {
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, 
    function (match) {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return '<span class="' + cls + '">' + match + '</span>';
    });
}

// Update preview when options change
document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
  checkbox.addEventListener('change', generateJSON);
});

// Export button click handler
document.getElementById('exportBtn').addEventListener('click', () => {
  exportToJSON();
});

// Gist button click handler
document.getElementById('gistBtn').addEventListener('click', () => {
  saveToGist();
});

// Manage token button click handler
document.getElementById('manageTokenBtn').addEventListener('click', () => {
  manageGitHubToken();
});

// Export tabs to JSON file
function exportToJSON() {
  // Create filename with timestamp
  const date = new Date();
  const dateStr = date.toISOString().split('T')[0];
  const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-');
  const filename = `tabs_${dateStr}_${timeStr}.json`;
  
  // Create blob and download
  const jsonString = JSON.stringify(jsonData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  // Trigger download
  chrome.downloads.download({
    url: url,
    filename: filename,
    saveAs: true // Let user choose location
  }, (downloadId) => {
    // Show success message
    showStatus(`Exported ${allTabs.length} tabs to JSON!`);
    
    // Clean up
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  });
}

// Show status message
function showStatus(message, isError = false) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = isError ? 'status error' : 'status success';
  
  setTimeout(() => {
    status.className = 'status';
  }, 3000);
}

// Save tabs to GitHub Gist
async function saveToGist() {
  try {
    // Get GitHub token
    const token = await getGitHubToken();
    if (!token) {
      showStatus('Authenticating with GitHub...');
      authenticateWithGitHub();
      return; // The function will be called again after authentication
    }
    
    showStatus('Saving URLs to Gist...');
    
    // Create simple filename with date only
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const filename = `tabs_${dateStr}.txt`;
    
    // Extract only URLs from tabs
    const urlsOnly = allTabs.map(tab => tab.url).filter(url => url && url !== 'chrome://newtab/');
    
    // Prepare content - just URLs, one per line (remove duplicates)
    const uniqueUrls = [...new Set(urlsOnly)];
    const content = uniqueUrls.join('\n');
    
    // Check if Gist already exists for today
    const existingGistId = await findExistingGist(filename);
    
    if (existingGistId) {
      // Update existing Gist
      await updateGist(existingGistId, filename, content, date);
      showStatus(`✅ Updated existing Gist with ${urlsOnly.length} URLs`);
    } else {
      // Create new Gist
      await createGist(filename, content, date);
      showStatus(`✅ Created new Gist with ${urlsOnly.length} URLs`);
    }
    
  } catch (error) {
    console.error('Gist operation error:', error);
    showStatus(`❌ Failed to save to Gist: ${error.message}`, true);
  }
}

// Find existing Gist for today
async function findExistingGist(filename) {
  try {
    const token = await getGitHubToken();
    const response = await fetch('https://api.github.com/gists', {
      headers: {
        'Authorization': `token ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });
    
    if (!response.ok) {
      if (response.status === 401) {
        await clearGitHubToken();
        showStatus('Token expired, please authenticate again', true);
        return null;
      }
      throw new Error(`GitHub API error: ${response.status}`);
    }
    
    const gists = await response.json();
    
    // Find Gist with our filename
    for (const gist of gists) {
      if (gist.files && gist.files[filename]) {
        return gist.id;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error finding existing Gist:', error);
    return null;
  }
}

// Create new Gist
async function createGist(filename, content, date) {
  const token = await getGitHubToken();
  const gistData = {
    description: `Tab URLs - ${date.toLocaleDateString()}`,
    public: false,
    files: {
      [filename]: {
        content: content
      }
    }
  };
  
  const response = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      'Authorization': `token ${token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(gistData)
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  const gist = await response.json();
  
  // Open Gist in new tab
  chrome.tabs.create({ url: gist.html_url });
}

// Update existing Gist
async function updateGist(gistId, filename, content, date) {
  const token = await getGitHubToken();
  const gistData = {
    description: `Tab URLs - ${date.toLocaleDateString()}`,
    files: {
      [filename]: {
        content: content
      }
    }
  };
  
  const response = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `token ${token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(gistData)
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  const gist = await response.json();
  
  // Open updated Gist in new tab
  chrome.tabs.create({ url: gist.html_url });
}

// Authenticate with GitHub using OAuth
async function authenticateWithGitHub() {
  return new Promise((resolve) => {
    // Store the callback in chrome.storage so we can access it when popup reopens
    chrome.storage.local.set({ 
      pendingGitHubAuth: true,
      authCallback: 'resolve' // We'll use this to know what to do when popup reopens
    }, () => {
      // Open GitHub token creation page
      chrome.tabs.create({
        url: 'https://github.com/settings/tokens/new?description=Tab%20Exporter%20Extension&scopes=gist'
      });
      
      // Close popup - it will reopen when user clicks extension icon again
      window.close();
    });
  });
}

// Show token input modal
function showTokenInputModal() {
  const modal = document.getElementById('tokenModal');
  const tokenInput = document.getElementById('tokenInput');
  const saveBtn = document.getElementById('saveTokenBtn');
  const cancelBtn = document.getElementById('cancelTokenBtn');
  
  // Show modal
  modal.style.display = 'flex';
  tokenInput.focus();
  
  // Handle save button
  const handleSave = async () => {
    const token = tokenInput.value.trim();
    if (token) {
      // Hide modal
      modal.style.display = 'none';
      // Clear input
      tokenInput.value = '';
      
      // Save the token
      await saveGitHubToken(token);
      showStatus('✅ GitHub token saved successfully!');
      
      // Try to create the Gist now
      setTimeout(() => {
        saveToGist();
      }, 1000);
    } else {
      alert('Please enter a valid GitHub token');
    }
  };
  
  // Handle cancel button
  const handleCancel = () => {
    // Hide modal
    modal.style.display = 'none';
    // Clear input
    tokenInput.value = '';
    showStatus('GitHub authentication cancelled', true);
  };
  
  // Add event listeners
  saveBtn.onclick = handleSave;
  cancelBtn.onclick = handleCancel;
  
  // Handle Enter key in input
  tokenInput.onkeypress = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };
  
  // Handle Escape key
  document.onkeydown = (e) => {
    if (e.key === 'Escape') {
      handleCancel();
    }
  };
}

// Get stored GitHub token
async function getGitHubToken() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['githubToken'], (result) => {
      resolve(result.githubToken || null);
    });
  });
}

// Save GitHub token
async function saveGitHubToken(token) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ githubToken: token }, resolve);
  });
}

// Clear GitHub token
async function clearGitHubToken() {
  return new Promise((resolve) => {
    chrome.storage.local.remove(['githubToken'], resolve);
  });
}

// Manage GitHub token
async function manageGitHubToken() {
  const token = await getGitHubToken();
  
  if (token) {
    const action = confirm(
      'GitHub token is currently stored.\n\n' +
      'What would you like to do?\n\n' +
      '• Click "OK" to revoke and remove the stored token\n' +
      '• Click "Cancel" to open GitHub token management page'
    );
    
    if (action) {
      // Revoke token
      await clearGitHubToken();
      showStatus('✅ GitHub token removed from storage');
    } else {
      // Open GitHub token management
      chrome.tabs.create({
        url: 'https://github.com/settings/tokens'
      });
    }
  } else {
    // No token stored, offer to create one
    const createToken = confirm(
      'No GitHub token is currently stored.\n\n' +
      'Would you like to create a new token now?'
    );
    
    if (createToken) {
      const newToken = await authenticateWithGitHub();
      if (newToken) {
        await saveGitHubToken(newToken);
        showStatus('✅ GitHub token saved successfully');
      }
    }
  }
}