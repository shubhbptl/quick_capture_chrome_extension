
let extensionEnabled = false;
let snippets = {};

const loadState = () => {
  chrome.storage.sync.get(["extensionEnabled", "snippets"], (result) => {
    extensionEnabled = result.extensionEnabled ?? true;
    snippets = result.snippets ?? {};
    // This message confirms that your saved shortcuts have been loaded
    console.log("DEBUG: State loaded by content script. Extension enabled:", extensionEnabled, "Snippets:", snippets);
  });
};

loadState();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && (changes.extensionEnabled || changes.snippets)) {
    loadState();
  }
});


document.addEventListener("keydown", (e) => {
  // This message confirms the script is listening for your key presses
  console.log("DEBUG: Key pressed:", e.key);

  if (!extensionEnabled) {
    console.log("DEBUG: Aborting because extension is disabled in settings.");
    return;
  }

  const combo = [
    e.ctrlKey ? "CTRL" : "",
    e.shiftKey ? "SHIFT" : "",
    e.altKey ? "ALT" : "",
    // We only want to add the final key, not the modifiers themselves
    !['Control', 'Shift', 'Alt', 'Meta'].includes(e.key) ? e.key.toUpperCase() : ''
  ].filter(Boolean).join("+");

  console.log("DEBUG: Generated combo string:", `"${combo}"`);

  if (snippets[combo]) {
    console.log(`%cDEBUG: Shortcut FOUND for "${combo}"`, 'color: green; font-weight: bold;');
    e.preventDefault();
    e.stopPropagation();

    const textToPaste = snippets[combo].content;
    const activeEl = document.activeElement;
    
    console.log(`DEBUG: Attempting to paste: "${textToPaste}" into <${activeEl.tagName}>`);

    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
      const start = activeEl.selectionStart, end = activeEl.selectionEnd;
      activeEl.value = activeEl.value.substring(0, start) + textToPaste + activeEl.value.substring(end);
      activeEl.selectionStart = activeEl.selectionEnd = start + textToPaste.length;
      activeEl.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    } else if (activeEl && activeEl.isContentEditable) {
      document.execCommand('insertText', false, textToPaste);
    } else {
      console.log("DEBUG: No text field focused. Falling back to clipboard copy.");
      navigator.clipboard.writeText(textToPaste);
    }
  }
}, true);

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "insert-text") {
    pasteText(msg.content);
  }
});

function pasteText(textToPaste) {
  const activeEl = document.activeElement;
  if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
    const start = activeEl.selectionStart;
    const end = activeEl.selectionEnd;
    activeEl.value = activeEl.value.substring(0, start) + textToPaste + activeEl.value.substring(end);
    activeEl.selectionStart = activeEl.selectionEnd = start + textToPaste.length;
    activeEl.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (activeEl && activeEl.isContentEditable) {
    document.execCommand('insertText', false, textToPaste);
  } else {
    navigator.clipboard.writeText(textToPaste);
  }
}