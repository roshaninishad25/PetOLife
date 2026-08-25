/**
 * data.js
 * Seed data for the demo: one pet + a realistic 14-month record history.
 * In production this is fetched from the Records API (see SRS §7.5) —
 * the shape here is exactly the `Record` entity defined in SRS §7.3.
 */

const PET = {
  id: "pet_001",
  name: "Bruno",
  species: "Dog",
  breed: "Labrador Retriever",
  sex: "Male",
  dob: "2021-03-14",
  avatarEmoji: "🐕",
};

// Dates are relative to "today" so the demo always feels current.
const today = new Date();
function daysAgo(n) {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function daysFromNow(n) {
  return daysAgo(-n);
}

const RECORDS = [
  // --- Weight history: slow upward drift over the last 90 days ---
  { id: "r001", petId: "pet_001", date: daysAgo(210), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 29.4 } },
  { id: "r002", petId: "pet_001", date: daysAgo(150), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 29.8 } },
  { id: "r003", petId: "pet_001", date: daysAgo(90), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 30.5 } },
  { id: "r004", petId: "pet_001", date: daysAgo(60), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 31.4 } },
  { id: "r005", petId: "pet_001", date: daysAgo(30), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 32.2 } },
  { id: "r006", petId: "pet_001", date: daysAgo(3), type: "weight", title: "Weight check", detail: "Routine home weigh-in.", fields: { kg: 32.9 } },

  // --- Vaccinations ---
  { id: "r010", petId: "pet_001", date: daysAgo(365), type: "vaccination", title: "Rabies booster", detail: "Administered at Green Cross Vet Clinic.", vet: "Dr. Iyer", fields: { vaccine: "Rabies", nextDueDays: 0 } },
  { id: "r011", petId: "pet_001", date: daysAgo(200), type: "vaccination", title: "DHPPi booster", detail: "Annual core booster, no adverse reaction.", vet: "Dr. Iyer", fields: { vaccine: "DHPPi", nextDueDays: 165 } },

  // --- Vet visits ---
  { id: "r020", petId: "pet_001", date: daysAgo(200), type: "vet_visit", title: "Annual wellness exam", detail: "Overall healthy. Weight noted as 'ideal, watch going forward.'", vet: "Dr. Iyer", fields: { reason: "Wellness" } },
  { id: "r021", petId: "pet_001", date: daysAgo(58), type: "vet_visit", title: "Ear irritation check-up", detail: "Mild left-ear inflammation, prescribed ear drops for 10 days.", vet: "Dr. Iyer", fields: { reason: "Symptom follow-up" } },

  // --- Medications ---
  { id: "r030", petId: "pet_001", date: daysAgo(58), type: "medication", title: "Otibiotic ear drops started", detail: "Twice daily, left ear, 10-day course.", fields: { name: "Otibiotic", status: "started", durationDays: 10 } },
  { id: "r031", petId: "pet_001", date: daysAgo(48), type: "medication", title: "Otibiotic ear drops course completed", detail: "Full course completed as prescribed.", fields: { name: "Otibiotic", status: "stopped" } },

  // --- Symptoms: recurring ear scratching pattern ---
  { id: "r040", petId: "pet_001", date: daysAgo(62), type: "symptom", title: "Scratching left ear", detail: "Noticed frequent scratching and head-shaking after evening walk.", fields: { symptom: "ear scratching", severity: "mild", resolved: true } },
  { id: "r041", petId: "pet_001", date: daysAgo(45), type: "symptom", title: "Occasional ear scratching", detail: "Less frequent than before, no odor or discharge.", fields: { symptom: "ear scratching", severity: "mild", resolved: true } },
  { id: "r042", petId: "pet_001", date: daysAgo(20), type: "symptom", title: "Scratching left ear again", detail: "Recurred after a swim at the lake.", fields: { symptom: "ear scratching", severity: "mild", resolved: false } },
  { id: "r043", petId: "pet_001", date: daysAgo(6), type: "symptom", title: "Scratching left ear, head tilt", detail: "Scratching more persistent, slight head tilt noticed this morning.", fields: { symptom: "ear scratching", severity: "moderate", resolved: false } },

  // --- Lab result ---
  { id: "r050", petId: "pet_001", date: daysAgo(58), type: "lab_result", title: "Ear swab cytology", detail: "Mild yeast overgrowth, consistent with early otitis externa.", vet: "Dr. Iyer", fields: { test: "Ear cytology", result: "Mild yeast overgrowth" } },

  // --- Grooming ---
  { id: "r060", petId: "pet_001", date: daysAgo(35), type: "grooming", title: "Full groom + nail trim", detail: "Routine groom, coat and skin otherwise healthy.", fields: {} },

  // --- Upcoming (future-dated, drives "attention" flags) ---
  { id: "r070", petId: "pet_001", date: daysFromNow(20), type: "vaccination", title: "DHPPi booster due", detail: "Annual core booster due.", fields: { vaccine: "DHPPi", scheduled: true } },
];

// Sorted newest-first for the timeline; insight engine re-derives windows itself.
RECORDS.sort((a, b) => new Date(b.date) - new Date(a.date));
