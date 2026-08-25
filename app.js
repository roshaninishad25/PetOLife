/**
 * app.js
 * View layer + glue. No framework — keeps the MVP a zero-build static bundle
 * (SRS §7.5). Production swaps this file for Next.js/React components
 * consuming the same insights.js / chat.js modules unchanged.
 */

// Storage helpers
const STORAGE_PREFIX = "petolife_";

function getStorage(key, defaultVal) {
  const v = localStorage.getItem(STORAGE_PREFIX + key);
  if (v === null || v === undefined) return defaultVal;
  try {
    return JSON.parse(v);
  } catch (e) {
    return defaultVal;
  }
}

function setStorage(key, val) {
  localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
}

let currentUser = getStorage("current_user", null);
let pets = [];
let currentPet = null;
let records = [];
let activeTab = "home";
let activeWindow = 30;
let chatLog = [];

let authTab = "login"; // "login" or "signup"
let authError = "";

let addSheetOpen = false;
let addType = "weight";

let petManagerOpen = false;
let petFormOpen = false;
let petFormMode = "add"; // "add" or "edit"
let editingPetId = null;

let selectedEmoji = "🐕";

const $app = document.getElementById("app");

function fmt(d) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function relTime(d) {
  const days = Math.round((new Date() - new Date(d)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1) return `${days} days ago`;
  if (days === -1) return "Tomorrow";
  return `In ${-days} days`;
}

function severityLabel(sev) {
  return { high: "Urgent", medium: "Worth a look", low: "FYI" }[sev] || "FYI";
}

function ageFromDob(dob) {
  const years = ((new Date() - new Date(dob)) / (365.25 * 86400000)).toFixed(1);
  return `${years} yrs`;
}

function loadUserData() {
  if (!currentUser) {
    pets = [];
    currentPet = null;
    records = [];
    return;
  }
  pets = getStorage(`pets_${currentUser}`, []);
  records = getStorage(`records_${currentUser}`, []);
  const activePetId = getStorage(`active_pet_id_${currentUser}`, null);
  currentPet = pets.find(p => p.id === activePetId) || pets[0] || null;
  
  if (chatLog.length === 0 || (chatLog[0] && chatLog[0].text.indexOf("Ask me anything about") === -1 && chatLog[0].text.indexOf("Add a pet") === -1)) {
    resetChatLog();
  }
}

function resetChatLog() {
  chatLog = [
    { role: "assistant", text: currentPet ? `Ask me anything about ${currentPet.name}'s health — vaccinations, weight, symptoms, medications, or vet visits.` : "Add a pet to start chatting." }
  ];
}

function seedUserData(username) {
  const defaultPet = {
    id: "pet_bruno_" + Math.random().toString(36).slice(2, 8),
    name: "Bruno",
    species: "Dog",
    breed: "Labrador Retriever",
    sex: "Male",
    dob: "2021-03-14",
    avatarEmoji: "🐕",
  };
  
  // Clone RECORDS with the new petId
  const seededRecords = RECORDS.map(r => ({
    ...r,
    id: "r_" + Math.random().toString(36).slice(2, 8),
    petId: defaultPet.id
  }));
  
  setStorage(`pets_${username}`, [defaultPet]);
  setStorage(`records_${username}`, seededRecords);
  setStorage(`active_pet_id_${username}`, defaultPet.id);
}

function render() {
  if (!currentUser) {
    $app.innerHTML = renderAuth();
    bindAuthEvents();
    return;
  }
  
  loadUserData();
  
  if (pets.length === 0) {
    $app.innerHTML = renderAddFirstPet();
    bindAddFirstPetEvents();
    return;
  }

  // Filter records by the current pet
  const petRecords = records.filter(r => r.petId === currentPet.id);
  const insights = computeInsights(petRecords, activeWindow);
  const narrative = generateNarrative(currentPet.name, insights);

  $app.innerHTML = `
    ${renderHeader()}
    <main class="screen">
      ${activeTab === "home" ? renderHome(insights, narrative) : ""}
      ${activeTab === "timeline" ? renderTimeline(petRecords) : ""}
      ${activeTab === "story" ? renderStory(insights, narrative) : ""}
      ${activeTab === "ask" ? renderAsk() : ""}
    </main>
    ${renderTabBar()}
    ${renderAddSheet()}
    ${renderPetManagerSheet()}
    ${renderPetFormSheet()}
  `;
  bindEvents(petRecords);
}

function renderAuth() {
  return `
    <div class="auth-screen">
      <div class="auth-card">
        <h1 class="auth-title">PetOLife</h1>
        <p class="auth-subtitle">AI Health Timeline</p>
        
        <div class="auth-tabs">
          <button class="auth-tab ${authTab === "login" ? "active" : ""}" id="tabLogin">Login</button>
          <button class="auth-tab ${authTab === "signup" ? "active" : ""}" id="tabSignup">Sign Up</button>
        </div>
        
        ${authError ? `<div class="auth-error">${authError}</div>` : ""}
        
        <form id="authForm" class="auth-form">
          <label>
            Username
            <input type="text" name="username" required placeholder="Enter username" autocomplete="username" />
          </label>
          <label>
            Password
            <input type="password" name="password" required placeholder="Enter password" autocomplete="current-password" />
          </label>
          ${authTab === "signup" ? `
            <label>
              Confirm Password
              <input type="password" name="confirmPassword" required placeholder="Confirm password" autocomplete="new-password" />
            </label>
            <div class="checkbox-label">
              <input type="checkbox" id="seedDataCheckbox" checked />
              <label for="seedDataCheckbox">Pre-load Bruno's sample history (Recommended)</label>
            </div>
          ` : ""}
          <button type="submit" class="primary-btn auth-submit-btn">
            ${authTab === "login" ? "Login" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  `;
}

function renderAddFirstPet() {
  return `
    <div class="auth-screen">
      <div class="auth-card">
        <h1 class="auth-title">Add your pet</h1>
        <p class="auth-subtitle">To start tracking health stories, please add a pet first.</p>
        
        <form id="firstPetForm" class="add-form">
          <label>Pet Name <input name="name" required placeholder="e.g. Bruno" /></label>
          <div class="emoji-selector-label">Avatar Emoji</div>
          <div class="emoji-picker">
            <button type="button" class="emoji-opt active" data-emoji="🐕">🐕</button>
            <button type="button" class="emoji-opt" data-emoji="🐈">🐈</button>
            <button type="button" class="emoji-opt" data-emoji="🐇">🐇</button>
            <button type="button" class="emoji-opt" data-emoji="🦜">🦜</button>
            <button type="button" class="emoji-opt" data-emoji="🦎">🦎</button>
            <button type="button" class="emoji-opt" data-emoji="🐠">🐠</button>
          </div>
          <label>Or custom emoji <input name="customEmoji" id="customEmojiInput" placeholder="e.g. 🐕" maxlength="2" style="width: 80px;" /></label>
          <label>Species 
            <select name="species" required>
              <option value="Dog">Dog</option>
              <option value="Cat">Cat</option>
              <option value="Rabbit">Rabbit</option>
              <option value="Bird">Bird</option>
              <option value="Reptile">Reptile</option>
              <option value="Fish">Fish</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label>Breed <input name="breed" required placeholder="e.g. Labrador Retriever" /></label>
          <label>Sex
            <select name="sex" required>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Unknown">Unknown</option>
            </select>
          </label>
          <label>Date of Birth <input name="dob" type="date" required /></label>
          
          <button type="submit" class="primary-btn">Save Pet</button>
          <button type="button" id="firstPetLogout" class="link-btn" style="align-self: center; margin-top: 10px;">Logout</button>
        </form>
      </div>
    </div>
  `;
}

function renderHeader() {
  return `
    <header class="topbar">
      <div class="pet-chip clickable" id="openPetManager" role="button" aria-label="Open pet switcher">
        <span class="pet-avatar">${currentPet.avatarEmoji}</span>
        <div>
          <div class="pet-name">${currentPet.name} <span class="arrow-down">▾</span></div>
          <div class="pet-sub">${currentPet.breed} · ${ageFromDob(currentPet.dob)}</div>
        </div>
      </div>
      <button class="icon-btn" id="openAdd" aria-label="Add record">+</button>
    </header>
  `;
}

function renderHome(insights, narrative) {
  const attention = insights.attention;
  return `
    <section class="section">
      <h2 class="eyebrow">Today</h2>
      ${
        attention.length === 0
          ? `<div class="card calm"><span class="calm-dot"></span> Nothing needs attention right now — ${currentPet.name} is on track.</div>`
          : attention
              .map(
                (a) => `
        <div class="card attention sev-${a.severity}">
          <span class="pill sev-${a.severity}">${severityLabel(a.severity)}</span>
          <p>${attentionText(a)}</p>
        </div>`
              )
              .join("")
      }
    </section>

    <section class="section">
      <h2 class="eyebrow">Health story, last ${activeWindow} days</h2>
      <div class="card story-preview">
        <p><strong>What happened:</strong> ${narrative.happened}</p>
        <p><strong>What changed:</strong> ${narrative.changed}</p>
        <button class="link-btn" data-tab="story">Read the full story →</button>
      </div>
    </section>

    <section class="section">
      <h2 class="eyebrow">Recent activity</h2>
      ${insights.happened.slice(0, 4).map(renderRecordCard).join("") || `<div class="card muted">No entries in this window.</div>`}
    </section>
  `;
}

function attentionText(a) {
  if (a.kind === "vaccination_due") return `${a.vaccine} booster due in ${a.daysUntil} day${a.daysUntil === 1 ? "" : "s"}.`;
  if (a.kind === "unresolved_recurring_symptom") return `"${a.symptom}" has recurred ${a.count}× and isn't marked resolved yet.`;
  if (a.kind === "checkup_overdue") return `${a.daysSince} days since the last wellness visit.`;
  if (a.kind === "weight_trend_flag") return `Weight shifted ${a.pct > 0 ? "up" : "down"} ${Math.abs(a.pct)}% recently.`;
  return "";
}

function renderTimeline(petRecords) {
  const grouped = {};
  petRecords
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach((r) => {
      const monthKey = new Date(r.date).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      grouped[monthKey] = grouped[monthKey] || [];
      grouped[monthKey].push(r);
    });

  return `
    <section class="section">
      <h2 class="eyebrow">Timeline</h2>
      <div class="filter-row" id="filterRow">
        <button class="chip active" data-filter="all">All</button>
        ${Object.keys(CATEGORY_META)
          .map((k) => `<button class="chip" data-filter="${k}">${CATEGORY_META[k].icon} ${CATEGORY_META[k].label}</button>`)
          .join("")}
      </div>
      <div class="spine">
        ${Object.entries(grouped)
          .map(
            ([month, items]) => `
          <div class="month-group">
            <div class="month-label">${month}</div>
            ${items.map(renderRecordCard).join("")}
          </div>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderRecordCard(r) {
  const meta = CATEGORY_META[r.type];
  const isFuture = new Date(r.date) > new Date();
  return `
    <article class="record-card" data-type="${r.type}" style="--cat-color:${meta.color}">
      <div class="record-marker">${meta.icon}</div>
      <div class="record-body">
        <div class="record-top">
          <span class="record-cat">${meta.label}</span>
          <span class="record-date">${isFuture ? relTime(r.date) : fmt(r.date)}</span>
        </div>
        <h3 class="record-title">${r.title}</h3>
        <p class="record-detail">${r.detail}</p>
        ${r.vet ? `<p class="record-vet">— ${r.vet}</p>` : ""}
      </div>
    </article>
  `;
}

function renderStory(insights, narrative) {
  return `
    <section class="section">
      <h2 class="eyebrow">Health story</h2>
      <div class="window-row">
        ${[7, 30, 90]
          .map((w) => `<button class="chip ${w === activeWindow ? "active" : ""}" data-window="${w}">${w} days</button>`)
          .join("")}
      </div>

      <div class="story-card">
        <div class="story-label">What happened</div>
        <p>${narrative.happened}</p>
      </div>
      <div class="story-card">
        <div class="story-label">What changed</div>
        <p>${narrative.changed}</p>
      </div>
      <div class="story-card">
        <div class="story-label">What patterns exist</div>
        <p>${narrative.patterns}</p>
        ${insights.patterns
          .map(
            (p) => `<div class="pattern-tag">🔁 "${p.symptom}" × ${p.count} in ${p.spanDays} days</div>`
          )
          .join("")}
      </div>
      <div class="story-card attention-card">
        <div class="story-label">What may need attention</div>
        <p>${narrative.attention}</p>
      </div>

      <details class="prompt-reveal">
        <summary>See the exact payload a live LLM would receive</summary>
        <pre>${JSON.stringify(buildLLMPrompt(currentPet.name, insights), null, 2)}</pre>
      </details>
    </section>
  `;
}

function renderAsk() {
  const chips = ["When's the next booster due?", "How's the weight trending?", "Any recurring symptoms?", "What happened at the last vet visit?"];
  return `
    <section class="section ask-section">
      <h2 class="eyebrow">Ask about ${currentPet.name}</h2>
      <div class="chat-log" id="chatLog">
        ${chatLog.map((m) => `<div class="chat-bubble ${m.role}">${m.text}</div>`).join("")}
      </div>
      <div class="chip-row">
        ${chips.map((c) => `<button class="chip suggest">${c}</button>`).join("")}
      </div>
      <form id="chatForm" class="chat-form">
        <input id="chatInput" type="text" placeholder="Type a question…" autocomplete="off" />
        <button type="submit" aria-label="Send">↑</button>
      </form>
    </section>
  `;
}

function renderTabBar() {
  const tabs = [
    { key: "home", label: "Home", icon: "🏠" },
    { key: "timeline", label: "Timeline", icon: "📜" },
    { key: "story", label: "Story", icon: "✨" },
    { key: "ask", label: "Ask", icon: "💬" },
  ];
  return `
    <nav class="tabbar">
      ${tabs
        .map(
          (t) => `
        <button class="tab ${activeTab === t.key ? "active" : ""}" data-tab="${t.key}">
          <span>${t.icon}</span>
          <span class="tab-label">${t.label}</span>
        </button>`
        )
        .join("")}
    </nav>
  `;
}

function renderAddSheet() {
  if (!addSheetOpen) return "";
  return `
    <div class="sheet-backdrop" id="sheetBackdrop">
      <div class="sheet">
        <div class="sheet-handle"></div>
        <h3>Add a record</h3>
        <div class="filter-row">
          ${Object.keys(CATEGORY_META)
            .map((k) => `<button class="chip ${addType === k ? "active" : ""}" data-addtype="${k}">${CATEGORY_META[k].icon} ${CATEGORY_META[k].label}</button>`)
            .join("")}
        </div>
        <form id="addForm" class="add-form">
          <label>Title <input name="title" required placeholder="e.g. Scratching left ear" /></label>
          <label>Detail <textarea name="detail" placeholder="Optional notes"></textarea></label>
          ${addType === "weight" ? `<label>Weight (kg) <input name="kg" type="number" step="0.1" required /></label>` : ""}
          <button type="submit" class="primary-btn">Save record</button>
        </form>
      </div>
    </div>
  `;
}

function renderPetManagerSheet() {
  if (!petManagerOpen) return "";
  
  return `
    <div class="sheet-backdrop" id="petManagerBackdrop">
      <div class="sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h3>Manage Pets</h3>
          <button class="close-btn" id="closePetManager">×</button>
        </div>
        
        <div class="user-info-bar">
          <span>Logged in as <strong>${currentUser}</strong></span>
          <button class="logout-btn" id="logoutBtn">Logout</button>
        </div>
        
        <div class="pet-list">
          ${pets.map(p => {
            const isActive = p.id === currentPet.id;
            return `
              <div class="pet-item ${isActive ? "active" : ""}">
                <div class="pet-item-left">
                  <span class="pet-avatar">${p.avatarEmoji}</span>
                  <div>
                    <div class="pet-item-name">${p.name} ${isActive ? '<span class="active-badge">Active</span>' : ""}</div>
                    <div class="pet-item-sub">${p.breed} · ${ageFromDob(p.dob)}</div>
                  </div>
                </div>
                <div class="pet-item-actions">
                  ${!isActive ? `<button class="pet-action-btn select-pet-btn" data-id="${p.id}">Switch</button>` : ""}
                  <button class="pet-action-btn edit-pet-btn" data-id="${p.id}">Edit</button>
                  <button class="pet-action-btn delete-pet-btn" data-id="${p.id}" ${pets.length === 1 ? "disabled" : ""}>Delete</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        
        <button class="primary-btn secondary-style-btn" id="addPetBtn" style="margin-top: 12px; width: 100%;">+ Add new pet</button>
      </div>
    </div>
  `;
}

function renderPetFormSheet() {
  if (!petFormOpen) return "";
  
  const editingPet = petFormMode === "edit" ? pets.find(p => p.id === editingPetId) : null;
  const title = petFormMode === "edit" ? `Edit ${editingPet.name}` : "Add new pet";
  
  return `
    <div class="sheet-backdrop" id="petFormBackdrop">
      <div class="sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h3>${title}</h3>
          <button class="close-btn" id="closePetForm">×</button>
        </div>
        
        <form id="petForm" class="add-form">
          <label>Pet Name <input name="name" required placeholder="e.g. Bruno" value="${editingPet ? editingPet.name : ""}" /></label>
          <div class="emoji-selector-label">Avatar Emoji</div>
          <div class="emoji-picker">
            ${["🐕", "🐈", "🐇", "🦜", "🦎", "🐠"].map(em => `
              <button type="button" class="emoji-opt ${((editingPet && editingPet.avatarEmoji === em) || (!editingPet && em === "🐕")) ? "active" : ""}" data-emoji="${em}">${em}</button>
            `).join("")}
          </div>
          <label>Or custom emoji <input name="customEmoji" id="formCustomEmojiInput" placeholder="e.g. 🐕" maxlength="2" style="width: 80px;" value="${editingPet && !["🐕", "🐈", "🐇", "🦜", "🦎", "🐠"].includes(editingPet.avatarEmoji) ? editingPet.avatarEmoji : ""}" /></label>
          
          <label>Species 
            <select name="species" required>
              <option value="Dog" ${editingPet && editingPet.species === "Dog" ? "selected" : ""}>Dog</option>
              <option value="Cat" ${editingPet && editingPet.species === "Cat" ? "selected" : ""}>Cat</option>
              <option value="Rabbit" ${editingPet && editingPet.species === "Rabbit" ? "selected" : ""}>Rabbit</option>
              <option value="Bird" ${editingPet && editingPet.species === "Bird" ? "selected" : ""}>Bird</option>
              <option value="Reptile" ${editingPet && editingPet.species === "Reptile" ? "selected" : ""}>Reptile</option>
              <option value="Fish" ${editingPet && editingPet.species === "Fish" ? "selected" : ""}>Fish</option>
              <option value="Other" ${editingPet && editingPet.species === "Other" ? "selected" : ""}>Other</option>
            </select>
          </label>
          <label>Breed <input name="breed" required placeholder="e.g. Labrador Retriever" value="${editingPet ? editingPet.breed : ""}" /></label>
          <label>Sex
            <select name="sex" required>
              <option value="Male" ${editingPet && editingPet.sex === "Male" ? "selected" : ""}>Male</option>
              <option value="Female" ${editingPet && editingPet.sex === "Female" ? "selected" : ""}>Female</option>
              <option value="Unknown" ${editingPet && editingPet.sex === "Unknown" ? "selected" : ""}>Unknown</option>
            </select>
          </label>
          <label>Date of Birth <input name="dob" type="date" required value="${editingPet ? editingPet.dob : ""}" /></label>
          
          <button type="submit" class="primary-btn">Save Pet</button>
          <button type="button" id="cancelPetForm" class="primary-btn secondary-style-btn" style="margin-top: 8px;">Cancel</button>
        </form>
      </div>
    </div>
  `;
}

function bindAuthEvents() {
  const tabLogin = document.getElementById("tabLogin");
  const tabSignup = document.getElementById("tabSignup");
  const authForm = document.getElementById("authForm");
  
  if (tabLogin) tabLogin.addEventListener("click", () => {
    authTab = "login";
    authError = "";
    render();
  });
  
  if (tabSignup) tabSignup.addEventListener("click", () => {
    authTab = "signup";
    authError = "";
    render();
  });
  
  if (authForm) {
    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(authForm);
      const username = fd.get("username").trim();
      const password = fd.get("password");
      
      if (!username || !password) {
        authError = "Please fill in all fields.";
        render();
        return;
      }
      
      const users = getStorage("users", {});
      
      if (authTab === "login") {
        if (!users[username] || users[username].password !== password) {
          authError = "Invalid username or password.";
          render();
          return;
        }
        currentUser = username;
        setStorage("current_user", currentUser);
        authError = "";
        render();
      } else {
        const confirmPassword = fd.get("confirmPassword");
        if (password !== confirmPassword) {
          authError = "Passwords do not match.";
          render();
          return;
        }
        if (users[username]) {
          authError = "Username already exists.";
          render();
          return;
        }
        
        // Register user
        users[username] = { password };
        setStorage("users", users);
        
        // Seed data if checked
        const seedChecked = document.getElementById("seedDataCheckbox")?.checked;
        if (seedChecked) {
          seedUserData(username);
        } else {
          setStorage(`pets_${username}`, []);
          setStorage(`records_${username}`, []);
        }
        
        currentUser = username;
        setStorage("current_user", currentUser);
        authError = "";
        render();
      }
    });
  }
}

function bindAddFirstPetEvents() {
  const emojiOpts = document.querySelectorAll(".emoji-opt");
  const customEmojiInput = document.getElementById("customEmojiInput");
  
  emojiOpts.forEach(btn => {
    btn.addEventListener("click", () => {
      emojiOpts.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedEmoji = btn.dataset.emoji;
      if (customEmojiInput) customEmojiInput.value = "";
    });
  });
  
  if (customEmojiInput) {
    customEmojiInput.addEventListener("input", () => {
      const val = customEmojiInput.value.trim();
      if (val) {
        emojiOpts.forEach(b => b.classList.remove("active"));
        selectedEmoji = val;
      }
    });
  }
  
  const firstPetLogout = document.getElementById("firstPetLogout");
  if (firstPetLogout) {
    firstPetLogout.addEventListener("click", () => {
      currentUser = null;
      setStorage("current_user", null);
      render();
    });
  }
  
  const form = document.getElementById("firstPetForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const newPet = {
        id: "pet_" + Math.random().toString(36).slice(2, 8),
        name: fd.get("name"),
        species: fd.get("species"),
        breed: fd.get("breed"),
        sex: fd.get("sex"),
        dob: fd.get("dob"),
        avatarEmoji: selectedEmoji,
      };
      
      const userPets = [newPet];
      setStorage(`pets_${currentUser}`, userPets);
      setStorage(`active_pet_id_${currentUser}`, newPet.id);
      
      render();
    });
  }
}

function bindEvents(petRecords) {
  // Navigation tabs
  document.querySelectorAll("[data-tab]").forEach((el) =>
    el.addEventListener("click", () => {
      activeTab = el.dataset.tab;
      render();
    })
  );

  // Time window chips in Health Story
  document.querySelectorAll("[data-window]").forEach((el) =>
    el.addEventListener("click", () => {
      activeWindow = +el.dataset.window;
      render();
    })
  );

  // Filter chips in Timeline
  document.querySelectorAll("[data-filter]").forEach((el) =>
    el.addEventListener("click", () => {
      document.querySelectorAll("[data-filter]").forEach((c) => c.classList.remove("active"));
      el.classList.add("active");
      const f = el.dataset.filter;
      document.querySelectorAll(".record-card").forEach((card) => {
        card.style.display = f === "all" || card.dataset.type === f ? "" : "none";
      });
    })
  );

  // Add Record sheet
  const openAdd = document.getElementById("openAdd");
  if (openAdd) openAdd.addEventListener("click", () => { addSheetOpen = true; render(); });

  const backdrop = document.getElementById("sheetBackdrop");
  if (backdrop) backdrop.addEventListener("click", (e) => { if (e.target === backdrop) { addSheetOpen = false; render(); } });

  document.querySelectorAll("[data-addtype]").forEach((el) =>
    el.addEventListener("click", () => { addType = el.dataset.addtype; render(); })
  );

  const addForm = document.getElementById("addForm");
  if (addForm) {
    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(addForm);
      const newRecord = {
        id: "r" + Math.random().toString(36).slice(2, 8),
        petId: currentPet.id, // Scoped to active pet!
        date: new Date().toISOString().slice(0, 10),
        type: addType,
        title: fd.get("title"),
        detail: fd.get("detail") || "",
        fields: addType === "weight" ? { kg: parseFloat(fd.get("kg")) } : { symptom: fd.get("title").toLowerCase(), severity: "mild", resolved: false, status: "started", name: fd.get("title") },
      };
      records.push(newRecord);
      setStorage(`records_${currentUser}`, records); // Persist!
      addSheetOpen = false;
      activeTab = "home";
      render();
    });
  }

  // Ask / Chat
  const chatForm = document.getElementById("chatForm");
  if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("chatInput");
      const q = input.value.trim();
      if (!q) return;
      chatLog.push({ role: "user", text: q });
      const res = answerQuestion(q, petRecords); // Answer from active pet records!
      chatLog.push({ role: "assistant", text: res.text });
      input.value = "";
      render();
      setTimeout(() => {
        document.getElementById("chatInput")?.focus();
        const log = document.getElementById("chatLog");
        if (log) log.scrollTop = log.scrollHeight;
      }, 0);
    });
  }

  document.querySelectorAll(".chip.suggest").forEach((el) =>
    el.addEventListener("click", () => {
      chatLog.push({ role: "user", text: el.textContent });
      const res = answerQuestion(el.textContent, petRecords); // Answer from active pet records!
      chatLog.push({ role: "assistant", text: res.text });
      render();
    })
  );
  
  // Pet Switcher Click
  const openPetManager = document.getElementById("openPetManager");
  if (openPetManager) openPetManager.addEventListener("click", () => { petManagerOpen = true; render(); });

  // Close Pet Manager Sheet
  const closePetManager = document.getElementById("closePetManager");
  const petManagerBackdrop = document.getElementById("petManagerBackdrop");
  if (closePetManager) closePetManager.addEventListener("click", () => { petManagerOpen = false; render(); });
  if (petManagerBackdrop) petManagerBackdrop.addEventListener("click", (e) => { if (e.target === petManagerBackdrop) { petManagerOpen = false; render(); } });

  // Logout button inside Pet Manager
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", () => {
    currentUser = null;
    setStorage("current_user", null);
    petManagerOpen = false;
    render();
  });

  // Switch pet action
  document.querySelectorAll(".select-pet-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const petId = btn.dataset.id;
      setStorage(`active_pet_id_${currentUser}`, petId);
      petManagerOpen = false;
      loadUserData();
      resetChatLog();
      render();
    });
  });

  // Edit pet click (open form)
  document.querySelectorAll(".edit-pet-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      editingPetId = btn.dataset.id;
      petFormMode = "edit";
      petManagerOpen = false;
      petFormOpen = true;
      render();
    });
  });

  // Delete pet click
  document.querySelectorAll(".delete-pet-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const petId = btn.dataset.id;
      const petToDelete = pets.find(p => p.id === petId);
      if (confirm(`Are you sure you want to delete ${petToDelete.name} and all their records?`)) {
        // Remove pet
        pets = pets.filter(p => p.id !== petId);
        setStorage(`pets_${currentUser}`, pets);
        
        // Remove records
        records = records.filter(r => r.petId !== petId);
        setStorage(`records_${currentUser}`, records);
        
        // If deleted was active, switch
        if (currentPet.id === petId) {
          const nextPet = pets[0] || null;
          setStorage(`active_pet_id_${currentUser}`, nextPet ? nextPet.id : null);
        }
        
        loadUserData();
        resetChatLog();
        render();
      }
    });
  });

  // Add pet click (open form)
  const addPetBtn = document.getElementById("addPetBtn");
  if (addPetBtn) addPetBtn.addEventListener("click", () => {
    petFormMode = "add";
    editingPetId = null;
    petManagerOpen = false;
    petFormOpen = true;
    render();
  });

  // Close Pet Form Sheet
  const closePetForm = document.getElementById("closePetForm");
  const cancelPetForm = document.getElementById("cancelPetForm");
  const petFormBackdrop = document.getElementById("petFormBackdrop");
  
  const closeFormAction = () => {
    petFormOpen = false;
    petManagerOpen = true; // Go back to manager list
    render();
  };
  if (closePetForm) closePetForm.addEventListener("click", closeFormAction);
  if (cancelPetForm) cancelPetForm.addEventListener("click", closeFormAction);
  if (petFormBackdrop) petFormBackdrop.addEventListener("click", (e) => { if (e.target === petFormBackdrop) closeFormAction(); });

  // Pet form emoji options
  let formSelectedEmoji = "🐕";
  const formEmojiOpts = document.querySelectorAll("#petForm .emoji-opt");
  const formCustomEmojiInput = document.getElementById("formCustomEmojiInput");
  
  if (formEmojiOpts.length) {
    const activeOpt = document.querySelector("#petForm .emoji-opt.active");
    if (activeOpt) formSelectedEmoji = activeOpt.dataset.emoji;
    
    formEmojiOpts.forEach(btn => {
      btn.addEventListener("click", () => {
        formEmojiOpts.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        formSelectedEmoji = btn.dataset.emoji;
        if (formCustomEmojiInput) formCustomEmojiInput.value = "";
      });
    });
  }
  
  if (formCustomEmojiInput) {
    formCustomEmojiInput.addEventListener("input", () => {
      const val = formCustomEmojiInput.value.trim();
      if (val) {
        formEmojiOpts.forEach(b => b.classList.remove("active"));
        formSelectedEmoji = val;
      }
    });
  }

  // Submit Pet Form (Add or Edit)
  const petForm = document.getElementById("petForm");
  if (petForm) {
    petForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(petForm);
      
      const customEmoji = formCustomEmojiInput ? formCustomEmojiInput.value.trim() : "";
      const emojiToUse = customEmoji || formSelectedEmoji || "🐕";

      if (petFormMode === "add") {
        const newPet = {
          id: "pet_" + Math.random().toString(36).slice(2, 8),
          name: fd.get("name"),
          species: fd.get("species"),
          breed: fd.get("breed"),
          sex: fd.get("sex"),
          dob: fd.get("dob"),
          avatarEmoji: emojiToUse,
        };
        pets.push(newPet);
        setStorage(`pets_${currentUser}`, pets);
        setStorage(`active_pet_id_${currentUser}`, newPet.id);
      } else {
        const index = pets.findIndex(p => p.id === editingPetId);
        if (index !== -1) {
          pets[index] = {
            ...pets[index],
            name: fd.get("name"),
            species: fd.get("species"),
            breed: fd.get("breed"),
            sex: fd.get("sex"),
            dob: fd.get("dob"),
            avatarEmoji: emojiToUse,
          };
          setStorage(`pets_${currentUser}`, pets);
        }
      }
      
      petFormOpen = false;
      petManagerOpen = false;
      loadUserData();
      resetChatLog();
      render();
    });
  }
}

render();
