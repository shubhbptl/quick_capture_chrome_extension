chrome.tabs.sendMessage(tab.id, { action: "insert-text", content: msg.content });

// Listen for messages from popup.js
chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.action === "paste-shortcut") {
    // Send message to active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, {
        action: "insert-text",
        content: msg.content
      });
    }
  }
});

// Listen for keyboard events dynamically
chrome.commands.onCommand.addListener(async (command) => {
  const { snippets } = await chrome.storage.sync.get({ snippets: {} });
  if (snippets[command]) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.tabs.sendMessage(tab.id, {
      action: "insert-text",
      content: snippets[command].content
    });
  }
});
