# 🐾 PetOLife — AI Health Timeline

> **What happened → What changed → What patterns exist → What may need attention.**

PetOLife is an **AI-powered pet health timeline** that transforms scattered pet health records into an understandable health story.

Built for the **PetOLife AI Code-a-Thon — Intern Screening Challenge**.

---

## ✨ Features

* 🔐 **User Authentication** — Sign up, login, logout and separate user data
* 🐶 **Multi-Pet Management** — Add, edit, delete and switch between pets
* 📋 **Health Timeline** — Track vet visits, symptoms, medications, vaccinations, weight and observations
* 🧠 **AI Health Story** — Analyze health history across 7/30/90-day periods
* 📈 **Trend Detection** — Identify weight changes and recurring symptoms
* ⚠️ **Attention Flags** — Detect upcoming care and potentially important patterns
* 💬 **Ask** — Ask questions about a pet's health history using grounded record retrieval
* 💾 **Local Persistence** — Data is stored locally using browser LocalStorage
* ⚡ **Zero Build Setup** — Runs as a lightweight client-side application

---

## 🧠 How the AI Works

PetOLife uses a **two-layer AI architecture**:

```text
Pet Health Records
        ↓
┌──────────────────┐
│   Rules Layer    │
│   insights.js    │
└────────┬─────────┘
         ↓
Health Facts & Patterns
         ↓
┌──────────────────┐
│  Language Layer  │
│ Narrative Engine │
└────────┬─────────┘
         ↓
  Health Story
```

### Rules Layer

The rules engine performs deterministic analysis such as:

* Weight trend calculations
* Symptom recurrence
* Date and due-date logic
* Health pattern detection
* Attention flags

### Language Layer

The current prototype converts these structured results into a readable narrative using templates.

The architecture is designed so a hosted LLM can later replace the narrative generator **without allowing the model to determine the underlying health facts**.

> **Core principle: The model narrates the data; it does not decide the facts.**

---

## 💬 Ask — Grounded Q&A

Users can ask questions such as:

* *"When's the next booster due?"*
* *"How is the weight trending?"*
* *"When was the last vet visit?"*
* *"Has this symptom appeared before?"*

The system retrieves relevant records and generates answers based on the available pet history.

This provides a lightweight **RAG-style approach** without requiring external embedding services.

---

## 🛠️ Tech Stack

| Technology              | Purpose                 |
| ----------------------- | ----------------------- |
| HTML5                   | Application structure   |
| CSS3                    | Responsive UI           |
| JavaScript              | Application logic       |
| LocalStorage            | Client-side persistence |
| JavaScript Rules Engine | Health analysis         |
| Keyword Retrieval       | Grounded Q&A            |
| Python HTTP Server      | Local development       |

---

## 📁 Project Structure

```text
PetOLife/
│
├── index.html
├── styles.css
├── data.js
├── insights.js
├── chat.js
├── app.js
│
├── docs/
│   └── SRS.md
│
└── README.md
```

| File          | Purpose                              |
| ------------- | ------------------------------------ |
| `index.html`  | App shell                            |
| `app.js`      | UI, authentication, pets and records |
| `data.js`     | Sample pet and health data           |
| `insights.js` | AI/rules analysis                    |
| `chat.js`     | Grounded Q&A                         |
| `styles.css`  | UI and responsive design             |
| `docs/SRS.md` | Full system specification            |

---

## ▶️ Run Locally

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd PetOLife
```

### 2. Start the server

```bash
python3 -m http.server 8000
```

### 3. Open

```text
http://localhost:8000
```

No build tools or API keys are required.

---

## 🧪 Quick Demo

For the best first-time experience:

1. Create an account.
2. Keep **"Pre-load Bruno's sample history"** enabled.
3. Explore **Home → Timeline → Story → Ask**.
4. Add a new health record.
5. Return to **Story** and see the insights update.
6. Add another pet and test the pet switcher.

---

## 🔮 Future Scope

* 📱 Native Android/iOS application
* ☁️ PostgreSQL cloud synchronization
* 🔔 Medication and vaccination reminders
* 📷 Veterinary document scanning + OCR
* 🧠 Embedding-based semantic search
* 🤖 LLM-powered grounded narratives
* 📊 Advanced health visualizations
* 🔐 Secure cloud authentication

---

## 📚 Documentation

For the complete Software Requirements & System Design Specification:

**`docs/SRS.md`**

---

## ⚠️ Disclaimer

PetOLife is a prototype for demonstration purposes and **does not replace professional veterinary diagnosis or treatment**.

---

## ⭐ Project

**PetOLife — AI Health Timeline**

*Turning scattered pet records into a story that pet owners can understand.*
