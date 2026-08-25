/**
 * chat.js
 * "Ask" tab: a small retrieval-over-own-records engine (FR7). This is the
 * in-browser stand-in for a RAG pipeline (embed query -> vector search over
 * the pet's records -> LLM answers only from retrieved records). Here,
 * retrieval is keyword-based instead of embedding-based to avoid a network
 * call, but the shape — retrieve, then answer only from what was retrieved,
 * then cite it — is the same shape production RAG would take.
 */

const INTENTS = [
  {
    key: "next_vaccination",
    match: /vaccin|booster|shot/i,
    answer: (records) => {
      const upcoming = records
        .filter((r) => r.type === "vaccination" && r.fields.scheduled)
        .sort((a, b) => new Date(a.date) - new Date(b.date))[0];
      const last = records
        .filter((r) => r.type === "vaccination" && !r.fields.scheduled)
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
      if (upcoming) {
        return {
          text: `Next up is the ${upcoming.fields.vaccine} booster, scheduled ${formatDate(upcoming.date)}.` + (last ? ` The last one (${last.fields.vaccine}) was given ${formatDate(last.date)}.` : ""),
          citedRecordIds: [upcoming.id, ...(last ? [last.id] : [])],
        };
      }
      if (last) return { text: `The most recent vaccination on file is ${last.fields.vaccine}, given ${formatDate(last.date)}. Nothing else is currently scheduled.`, citedRecordIds: [last.id] };
      return { text: "There's no vaccination on record yet.", citedRecordIds: [] };
    },
  },
  {
    key: "weight_trend",
    match: /weight|heavy|kg|obes|lost weight|gained/i,
    answer: (records) => {
      const weights = records.filter((r) => r.type === "weight").sort((a, b) => new Date(a.date) - new Date(b.date));
      if (weights.length < 2) return { text: "There isn't enough weight history yet to describe a trend.", citedRecordIds: weights.map((w) => w.id) };
      const first = weights[0];
      const last = weights[weights.length - 1];
      const delta = +(last.fields.kg - first.fields.kg).toFixed(1);
      return {
        text: `Weight has gone from ${first.fields.kg}kg (${formatDate(first.date)}) to ${last.fields.kg}kg (${formatDate(last.date)}) — a change of ${delta > 0 ? "+" : ""}${delta}kg.`,
        citedRecordIds: [first.id, last.id],
      };
    },
  },
  {
    key: "symptom_history",
    match: /symptom|scratch|itch|ear|sick|wrong/i,
    answer: (records) => {
      const symptoms = records.filter((r) => r.type === "symptom").sort((a, b) => new Date(b.date) - new Date(a.date));
      if (!symptoms.length) return { text: "No symptoms have been logged.", citedRecordIds: [] };
      const latest = symptoms[0];
      return {
        text: `Most recent symptom entry: "${latest.title}" on ${formatDate(latest.date)} (${latest.fields.resolved ? "marked resolved" : "not yet marked resolved"}). It's been logged ${symptoms.filter((s) => s.fields.symptom === latest.fields.symptom).length} times total.`,
        citedRecordIds: symptoms.filter((s) => s.fields.symptom === latest.fields.symptom).map((s) => s.id),
      };
    },
  },
  {
    key: "medication",
    match: /medic|drop|pill|dose|prescri/i,
    answer: (records) => {
      const meds = records.filter((r) => r.type === "medication").sort((a, b) => new Date(b.date) - new Date(a.date));
      if (!meds.length) return { text: "No medications on file.", citedRecordIds: [] };
      const latest = meds[0];
      return { text: `Most recent medication entry: ${latest.title} on ${formatDate(latest.date)}.`, citedRecordIds: [latest.id] };
    },
  },
  {
    key: "last_vet_visit",
    match: /vet visit|checkup|check-up|doctor|clinic/i,
    answer: (records) => {
      const visits = records.filter((r) => r.type === "vet_visit").sort((a, b) => new Date(b.date) - new Date(a.date));
      if (!visits.length) return { text: "No vet visits on file yet.", citedRecordIds: [] };
      const latest = visits[0];
      return { text: `The last vet visit was "${latest.title}" on ${formatDate(latest.date)}${latest.vet ? ` with ${latest.vet}` : ""}.`, citedRecordIds: [latest.id] };
    },
  },
];

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** FR7 — answer a free-text question grounded only in this pet's records. */
function answerQuestion(question, records) {
  const intent = INTENTS.find((i) => i.match.test(question));
  if (!intent) {
    return {
      text: "I can answer questions grounded in this pet's own records — try asking about vaccinations, weight, symptoms, medications, or the last vet visit.",
      citedRecordIds: [],
    };
  }
  return intent.answer(records);
}
