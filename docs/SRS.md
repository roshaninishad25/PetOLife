# 🐾 PetOLife — AI Health Timeline

## Software Requirements & System Design Specification (SRS)

**Prepared for:** PetOLife AI Code-a-Thon — Intern Screening Challenge
**Version:** 1.2
**Author:** Roshani Nishad

---

# 1. Problem Statement

Pet parents often have health information scattered across veterinary visits, vaccination records, medications, weight checks, and symptom observations.

Most pet health applications simply store these records chronologically. This answers:

> **"What happened?"**

but leaves the pet parent to manually determine:

> **"What changed? What patterns exist? What may need attention?"**

### Design Thesis

PetOLife transforms a traditional health record into an understandable **health story**:

```text
What happened
      ↓
What changed
      ↓
What patterns exist
      ↓
What may need attention
```

---

# 2. Objectives

PetOLife aims to:

* Convert pet health records into an easy-to-understand timeline.
* Detect meaningful health changes and recurring patterns.
* Identify proactive care and attention items.
* Provide pet-specific conversational Q&A.
* Support multiple pets under one account.
* Keep health analysis deterministic and explainable.
* Provide a clear architecture for future LLM integration.
* Deliver a mobile-first experience suitable for future native apps.

---

# 3. MVP Scope

The **Minimum Viable Product (MVP)** focuses on demonstrating the core value of PetOLife:

> **Turning a pet's historical records into an explainable health story.**

### MVP Features

| Feature                      | Status    |
| ---------------------------- | --------- |
| User signup/login/logout     | ✅         |
| Local account persistence    | ✅         |
| Multi-pet management         | ✅         |
| Add/edit/delete/switch pets  | ✅         |
| Pet-specific health records  | ✅         |
| Chronological timeline       | ✅         |
| Category filtering           | ✅         |
| Weight tracking              | ✅         |
| Symptom tracking             | ✅         |
| Medication records           | ✅         |
| Vaccination records          | ✅         |
| Vet visit records            | ✅         |
| Four-layer Health Story      | ✅         |
| 7/30/90-day analysis         | ✅         |
| Weight trend detection       | ✅         |
| Symptom recurrence detection | ✅         |
| Proactive attention flags    | ✅         |
| Grounded Ask/Q&A             | ✅         |
| Live insight updates         | ✅         |
| Template-based AI narrative  | ✅         |
| Live hosted LLM              | 🔮 Future |
| Cloud database               | 🔮 Future |
| Push notifications           | 🔮 Future |
| OCR/document scanning        | 🔮 Future |
| Native Android/iOS app       | 🔮 Future |

### MVP User Flow

```text
Signup / Login
      ↓
Select / Create Pet
      ↓
Home Dashboard
      ↓
Timeline
      ↓
Health Story
      ↓
Ask
      ↓
Add New Record
      ↓
Insights Recalculate
      ↓
Updated Health Story
```

---

# 4. User Personas

| Persona              | Need                | Example                             |
| -------------------- | ------------------- | ----------------------------------- |
| First-time owner     | Simple explanations | "Has this symptom happened before?" |
| Multi-pet owner      | Long-term trends    | "Has my dog's weight stabilized?"   |
| Occasional caregiver | Quick context       | "What does this pet need today?"    |

---

# 5. User Journey

### 1. Authentication

Users can sign up, log in, and log out. New users can optionally preload Bruno's sample 14-month history.

### 2. Home

The dashboard shows the active pet, recent activity, and proactive attention items.

### 3. Pet Management

Users can add, edit, delete, and switch between pets.

### 4. Timeline

Health records are displayed chronologically and can be filtered by category.

### 5. Health Story

The system analyzes the active pet across 7, 30, or 90 days.

### 6. Ask

Users can ask questions grounded in the active pet's records.

### 7. Add Record

New health records immediately trigger insight recalculation without a page reload.

---

# 6. Functional Requirements

| ID   | Requirement                                                       |
| ---- | ----------------------------------------------------------------- |
| FR1  | Store structured health records for each pet.                     |
| FR2  | Display records as a chronological timeline.                      |
| FR3  | Filter records by category.                                       |
| FR4  | Generate a "What Happened" summary for 7/30/90-day windows.       |
| FR5  | Detect meaningful changes such as weight and medication changes.  |
| FR6  | Detect recurring symptoms and repeated events.                    |
| FR7  | Generate proactive attention flags.                               |
| FR8  | Answer natural-language questions using the active pet's records. |
| FR9  | Reference records used to answer questions.                       |
| FR10 | Allow users to add new health records.                            |
| FR11 | Update insights immediately after a new record is added.          |
| FR12 | Support multiple pets per account.                                |
| FR13 | Isolate records and insights between pets.                        |
| FR14 | Support pet profile CRUD operations.                              |
| FR15 | Persist application state between sessions.                       |
| FR16 | Provide a mobile-first responsive interface.                      |

### Supported Record Types

```text
Vet Visit
Vaccination
Medication
Symptom
Weight
Lab Result
Grooming
```

---

# 7. Non-Functional Requirements

### Explainability

Insights should be traceable to the underlying health records.

### Performance

For the demo dataset:

* Timeline rendering should feel instantaneous.
* Insight generation target: **<150 ms**.
* New records should update insights without page reload.

### Accessibility

The interface should provide:

* Visible focus states.
* Adequate contrast.
* Readable typography.
* Icons and labels alongside color.
* Touch-friendly controls.

### Responsiveness

Primary target:

```text
Mobile: 360–430 px
```

The UI should scale to tablet and desktop.

### Privacy

The MVP uses browser LocalStorage for persistence.

> LocalStorage provides persistence but should **not** be considered secure storage.

A production system should use secure authentication, encrypted storage, controlled access, and protected backend APIs.

---

# 8. System Architecture

## 8.1 MVP Architecture

The current MVP runs entirely client-side.

```text
┌─────────────────────────────┐
│       PetOLife UI           │
│    HTML + CSS + JavaScript  │
└──────────────┬──────────────┘
               │
       ┌───────┴────────┐
       ↓                ↓
┌─────────────┐  ┌─────────────┐
│ Pet & Record│  │ Ask / Chat  │
│ Management  │  │ Retrieval   │
└──────┬──────┘  └──────┬──────┘
       │                │
       └────────┬───────┘
                ↓
       ┌─────────────────┐
       │  Rules Engine   │
       │  insights.js    │
       └────────┬────────┘
                ↓
        Structured Insights
                ↓
       Narrative Generator
                ↓
          Health Story
                ↓
           LocalStorage
```

---

# 9. AI Architecture

PetOLife deliberately separates **health analysis** from **language generation**.

## 9.1 Layer 1 — Deterministic Rules Engine

Implemented in `insights.js`.

The rules engine performs:

* Weight trend calculations.
* Weight delta calculations.
* Symptom recurrence counting.
* Due-date calculations.
* Pattern detection.
* Attention flag generation.

This layer determines:

> **What is actually present in the data?**

Because it uses deterministic functions, the results are auditable and do not depend on an LLM.

---

## 9.2 Layer 2 — Language Generation

The current MVP uses template-based narrative generation.

Its responsibility is to convert the structured results into a readable health story.

A future production implementation can replace this layer with a hosted LLM.

```text
Pet Records
     ↓
Rules Engine
     ↓
Verified Facts
     ↓
LLM / Narrative Generator
     ↓
Health Story
```

### Core Principle

> **The model narrates the facts; it does not determine the facts.**

This design reduces the possibility of an LLM inventing numerical health information.

---

# 10. Health Story — Four-Layer Analysis

The Story feature is the core intelligence of PetOLife.

### 1. What Happened

Summarizes relevant health events within the selected time period.

### 2. What Changed

Identifies measurable changes such as:

* Weight increase/decrease.
* Medication changes.
* New symptoms.
* Changes in symptom frequency.

### 3. What Patterns Exist

Identifies recurring events such as:

* Repeated symptoms.
* Repeated visits.
* Persistent trends.
* Recurring care requirements.

### 4. What May Need Attention

Detects items such as:

* Upcoming or overdue vaccinations.
* Extended periods without checkups.
* Significant weight changes.
* Recurring unresolved symptoms.

---

# 11. Grounded Q&A

The **Ask** feature provides pet-specific questions and answers.

Example questions:

> "When is the next booster due?"

> "How is the weight trending?"

> "When was the last vet visit?"

> "Has this symptom appeared before?"

### MVP Retrieval Flow

```text
User Question
      ↓
Keyword / Intent Matching
      ↓
Relevant Records
      ↓
Retrieved Pet Context
      ↓
Grounded Answer
```

The retrieval is restricted to the **active pet**.

The MVP uses keyword-based retrieval to remain dependency-free.

### Production Evolution

The retrieval layer can later use embeddings and `pgvector`:

```text
Question
   ↓
Embedding
   ↓
Vector Search
   ↓
Relevant Pet Records
   ↓
LLM
   ↓
Grounded Answer + References
```

---

# 12. Data Model

### Pet

```text
Pet {
    id,
    name,
    species,
    breed,
    sex,
    dob,
    avatarEmoji
}
```

### Record

```text
Record {
    id,
    petId,
    date,
    type,
    title,
    detail,
    vet?,
    tags[],
    fields{}
}
```

Example:

```text
weight  → { kg }

symptom → {
    severity,
    resolved
}
```

### Insight

```text
Insight {
    id,
    petId,
    generatedAt,
    windowDays,
    happened[],
    changed[],
    patterns[],
    attention[]
}
```

### ChatTurn

```text
ChatTurn {
    id,
    petId,
    role,
    text,
    citedRecordIds[]
}
```

---

# 13. Project Structure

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

| File          | Responsibility                                      |
| ------------- | --------------------------------------------------- |
| `index.html`  | Application shell                                   |
| `styles.css`  | Responsive UI                                       |
| `data.js`     | Seed pet and health records                         |
| `insights.js` | Deterministic AI/rules engine                       |
| `chat.js`     | Grounded Q&A                                        |
| `app.js`      | Authentication, pets, records, navigation and state |
| `docs/SRS.md` | Project specification                               |

---

# 14. Technology Stack

| Layer         | MVP                       | Production Target          |
| ------------- | ------------------------- | -------------------------- |
| Frontend      | HTML, CSS, Vanilla JS     | React / Next.js or Native  |
| State         | JavaScript + LocalStorage | PostgreSQL + Offline DB    |
| AI            | Rules + Templates         | Rules + Hosted LLM         |
| Retrieval     | Keyword matching          | pgvector / Semantic Search |
| Database      | Browser storage           | PostgreSQL                 |
| Hosting       | Static hosting            | Cloud/Vercel               |
| Notifications | UI attention flags        | FCM / APNs                 |

---

# 15. MVP vs Future Roadmap

## MVP — Current Submission

```text
✅ Authentication
✅ Multi-pet management
✅ Health records
✅ Timeline
✅ Four-layer Health Story
✅ Weight trends
✅ Symptom recurrence
✅ Attention flags
✅ Grounded Ask
✅ Local persistence
✅ Mobile-first UI
```

## Phase 2 — Enhanced Web Application

```text
🔮 Real LLM integration
🔮 Semantic/vector retrieval
🔮 Cloud database
🔮 Secure authentication
🔮 Document upload
🔮 OCR
🔮 PDF health summaries
🔮 Caregiver sharing
```

## Phase 3 — Native Application

```text
🔮 Android / iOS
🔮 Offline-first database
🔮 Push notifications
🔮 Camera integration
🔮 Biometric protection
🔮 Wearable integrations
```

---

# 16. Native App Evolution

The rules engine is designed to remain independent of the UI, allowing it to eventually run on-device.

```text
              Mobile App
                  │
        ┌─────────┴─────────┐
        ↓                   ↓
 Local Database        Rules Engine
 SQLite / Room         On-device
        │                   │
        └─────────┬─────────┘
                  ↓
           Local Insights
                  │
          Internet Available?
             /          \
           Yes           No
            ↓             ↓
       Cloud Sync     Offline Mode
       + LLM Chat    + Rules Story
```

Future native capabilities include:

* Push care reminders.
* Camera-based vaccination/document capture.
* OCR.
* Biometric protection.
* Offline record entry.
* Wearable/activity integration.
* Home-screen health widgets.

---

# 17. Privacy & AI Safety

PetOLife is designed as a health-record organization and insight tool, **not a veterinary diagnostic system**.

The system should:

* Keep analysis grounded in recorded information.
* Avoid fabricating missing records.
* Avoid unsupported medical diagnoses.
* Keep numerical calculations in the deterministic rules layer.
* Clearly distinguish observations from professional veterinary advice.

For production deployment:

* API keys must remain server-side.
* Data should be encrypted in transit and at rest.
* Authentication and authorization must be enforced.
* AI requests should contain only the minimum required information.
* Users should have appropriate data deletion/export controls.

---

# 18. Future Scope

Potential future capabilities include:

* Real LLM-powered narration.
* Semantic health-record search.
* Veterinary document OCR.
* PDF health summaries.
* Vaccination and medication reminders.
* Caregiver sharing.
* Pet wearable integration.
* Long-term health baselines.
* Breed/age-aware trend analysis.
* Veterinary portal integration.
* Secure cloud synchronization.
* Native Android/iOS applications.

---

# 19. Conclusion

PetOLife moves beyond a traditional pet health-record system by turning scattered records into an understandable **health story**.

The MVP demonstrates the complete core workflow:

```text
Health Records
      ↓
Deterministic Analysis
      ↓
Changes + Patterns + Attention
      ↓
Narrative Generation
      ↓
Understandable Health Story
```

The key architectural decision is the separation between **deterministic health analysis and language generation**.

This makes the prototype explainable and provides a clear path toward a production system with cloud storage, semantic retrieval, LLM-powered narration, notifications, and native mobile applications.

> **PetOLife — turning scattered pet records into a story pet parents can understand.**
