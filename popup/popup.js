document.addEventListener("DOMContentLoaded", () => {
  const running = document.getElementById("switch-component");
  const new_shortcut_btn = document.getElementById("new_shortcut_btn");
  const my_shortcut_btn = document.getElementById("my_shortcut_btn");
  const new_shortcut_view = document.getElementById("new_shortcut_view");
  const my_shortcut_view = document.getElementById("my_shortcut_view");
  const text_btn = document.getElementById("text_btn");
  const link_btn = document.getElementById("link_btn");
  const title_input = document.getElementById("title_input");
  const text_input = document.getElementById("text_input");
  const shortcutInput = document.getElementById("shortcut_input");
  const recordButton = document.getElementById("record_btn");
  const save_shortcut_btn = document.getElementById("save_btn");
  const list = document.getElementById("list");

  let is_text = true;
  let isRecording = false;

  // Load the enabled state from storage and set the toggle switch
  chrome.storage.sync.get("extensionEnabled", ({ extensionEnabled }) => {
    running.checked = !!extensionEnabled;
  });

  // Save the enabled state to storage when toggled
  running.onclick = () => {
    chrome.storage.sync.set({ extensionEnabled: running.checked });
  };

  text_btn.onclick = () => { is_text = true; text_btn.classList.remove("is-outlined"); link_btn.classList.add("is-outlined"); };
  link_btn.onclick = () => { is_text = false; link_btn.classList.remove("is-outlined"); text_btn.classList.add("is-outlined"); };
  new_shortcut_btn.onclick = () => { new_shortcut_view.classList.remove("hidden"); my_shortcut_view.classList.add("hidden"); new_shortcut_btn.classList.remove("is-outlined"); my_shortcut_btn.classList.add("is-outlined"); };
  my_shortcut_btn.onclick = () => { new_shortcut_view.classList.add("hidden"); my_shortcut_view.classList.remove("hidden"); my_shortcut_btn.classList.remove("is-outlined"); new_shortcut_btn.classList.add("is-outlined"); loadSnippets(); };

  recordButton.addEventListener("click", () => {
    if (isRecording) return;
    isRecording = true;
    recordButton.textContent = "Recording...";
    shortcutInput.value = "Press keys...";
    window.addEventListener("keydown", captureShortcut);
  });

  // Simplified and corrected the shortcut recording function
  function captureShortcut(e) {
    e.preventDefault();
    const combo = [
      e.ctrlKey ? "CTRL" : "",
      e.shiftKey ? "SHIFT" : "",
      e.altKey ? "ALT" : "",
      // Ignore modifier keys themselves, only capture non-modifier keys
      !["Control", "Shift", "Alt", "Meta"].includes(e.key) ? e.key.toUpperCase() : ""
    ].filter(Boolean).join("+");

    // Only update if a non-modifier key was pressed
    if (combo.split('+').length > 1 || !["CTRL", "SHIFT", "ALT"].includes(combo)) {
        shortcutInput.value = combo;
        isRecording = false;
        recordButton.textContent = "Record";
        window.removeEventListener("keydown", captureShortcut);
    }
  }

  save_shortcut_btn.addEventListener("click", () => {
    const title = title_input.value.trim();
    const content = text_input.value.trim();
    const shortcutKey = shortcutInput.value.trim();

    if (!title || !content || !shortcutKey || shortcutKey === "Press keys...") {
      alert("Please fill all fields and record a shortcut!");
      return;
    }
    chrome.storage.sync.get({ snippets: {} }, ({ snippets }) => {
      snippets[shortcutKey] = { title, content, type: is_text ? "Text" : "Link" };
      chrome.storage.sync.set({ snippets }, () => {
        title_input.value = ""; text_input.value = ""; shortcutInput.value = "";
        alert("Shortcut saved!");
        loadSnippets();
      });
    });
  });

  function loadSnippets() {
    list.innerHTML = "";
    chrome.storage.sync.get({ snippets: {} }, ({ snippets }) => {
      if (Object.keys(snippets).length === 0) {
        list.innerHTML = `<p class="text-center text-gray-500">No shortcuts saved.</p>`;
        return;
      }
      for (const [key, data] of Object.entries(snippets)) {
        const item = document.createElement("div");
        item.className = "box p-3 flex justify-between items-center";
        item.innerHTML = `
          <div>
            <p class="font-bold">${data.title} (${data.type})</p>
            <p class="text-sm text-gray-600">Shortcut: <b class="text-blue-600">${key}</b></p>
          </div>
          <button class="button is-danger is-small delete-btn" data-key="${key}">X</button>
        `;
        list.appendChild(item);
      }
      document.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const key = e.target.dataset.key;
          delete snippets[key];
          chrome.storage.sync.set({ snippets }, loadSnippets);
        });
      });
    });
  }

  loadSnippets();
});