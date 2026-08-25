/**
 * insights.js
 * The deterministic "rules layer" (SRS §7.2, layer 1).
 * Pure functions over structured Record[] data. Nothing here calls an LLM —
 * this is the part that must never hallucinate a number.
 *
 * generateNarrative() below is the "language layer" (SRS §7.2, layer 2),
 * simulated with templates. buildLLMPrompt() shows exactly what payload
 * would be sent to a real hosted model in production.
 */

const CATEGORY_META = {
  vet_visit:   { label: "Vet visit",    icon: "🩺", color: "#2F6F5E" },
  vaccination: { label: "Vaccination",  icon: "💉", color: "#3B7DBF" },
  medication:  { label: "Medication",   icon: "💊", color: "#B0793C" },
  symptom:     { label: "Symptom",      icon: "⚠️", color: "#C1583B" },
  weight:      { label: "Weight",       icon: "⚖️", color: "#6B6420" },
  lab_result:  { label: "Lab result",   icon: "🧪", color: "#5C4A9C" },
  grooming:    { label: "Grooming",     icon: "✂️", color: "#7A7A72" },
};

function daysBetween(dateA, dateB) {
  return Math.round((new Date(dateA) - new Date(dateB)) / 86400000);
}

/** FR3 — "what happened" in a given trailing window (past events only — never future-dated/scheduled entries). */
function whatHappened(records, windowDays, refDate = new Date()) {
  const cutoff = new Date(refDate);
  cutoff.setDate(cutoff.getDate() - windowDays);
  return records
    .filter((r) => {
      const d = new Date(r.date);
      return d <= refDate && d >= cutoff;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

/** FR4 — material change detection: weight trend + medication state changes. */
function whatChanged(records, windowDays, refDate = new Date()) {
  const changes = [];

  const weights = records
    .filter((r) => r.type === "weight")
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  if (weights.length >= 2) {
    const recentCutoff = new Date(refDate);
    recentCutoff.setDate(recentCutoff.getDate() - windowDays);
    const inWindow = weights.filter((w) => new Date(w.date) >= recentCutoff);
    const baseline = weights.filter((w) => new Date(w.date) < recentCutoff);
    if (inWindow.length && baseline.length) {
      const startKg = baseline[baseline.length - 1].fields.kg;
      const endKg = inWindow[inWindow.length - 1].fields.kg;
      const deltaKg = +(endKg - startKg).toFixed(1);
      const pct = +((deltaKg / startKg) * 100).toFixed(1);
      if (Math.abs(pct) >= 2) {
        changes.push({
          kind: "weight_trend",
          direction: deltaKg > 0 ? "up" : "down",
          deltaKg,
          pct,
          fromKg: startKg,
          toKg: endKg,
          citedRecordIds: [baseline[baseline.length - 1].id, inWindow[inWindow.length - 1].id],
        });
      }
    }
  }

  const medCutoff = new Date(refDate);
  medCutoff.setDate(medCutoff.getDate() - windowDays);
  const meds = records.filter((r) => r.type === "medication").sort((a, b) => new Date(b.date) - new Date(a.date));
  const recentMeds = meds.filter((m) => new Date(m.date) <= refDate && new Date(m.date) >= medCutoff);
  recentMeds.forEach((m) => {
    changes.push({
      kind: "medication_change",
      status: m.fields.status,
      name: m.fields.name,
      date: m.date,
      citedRecordIds: [m.id],
    });
  });

  return changes;
}

/** FR5 — recurrence detection: same symptom name appearing >=3x within a rolling 90-day window. */
function whatPatterns(records, refDate = new Date()) {
  const patterns = [];
  const symptomRecords = records.filter((r) => r.type === "symptom");
  const bySymptom = {};
  symptomRecords.forEach((r) => {
    const key = r.fields.symptom;
    if (!bySymptom[key]) bySymptom[key] = [];
    bySymptom[key].push(r);
  });

  const patternCutoff = new Date(refDate);
  patternCutoff.setDate(patternCutoff.getDate() - 90);

  Object.entries(bySymptom).forEach(([symptom, occurrences]) => {
    const within90 = occurrences.filter((o) => new Date(o.date) <= refDate && new Date(o.date) >= patternCutoff);
    if (within90.length >= 3) {
      const sorted = [...within90].sort((a, b) => new Date(a.date) - new Date(b.date));
      const spanDays = daysBetween(sorted[sorted.length - 1].date, sorted[0].date);
      patterns.push({
        kind: "recurring_symptom",
        symptom,
        count: within90.length,
        spanDays,
        citedRecordIds: sorted.map((o) => o.id),
        stillUnresolved: sorted[sorted.length - 1].fields.resolved === false,
      });
    }
  });

  return patterns;
}

/** FR6 — proactive "needs attention" flags. */
function whatNeedsAttention(records, refDate = new Date()) {
  const flags = [];

  // Upcoming / overdue vaccinations
  records
    .filter((r) => r.type === "vaccination")
    .forEach((r) => {
      const daysUntil = daysBetween(r.date, refDate); // positive when r.date is in the future
      if (r.fields.scheduled && daysUntil >= 0 && daysUntil <= 30) {
        flags.push({
          kind: "vaccination_due",
          severity: daysUntil <= 7 ? "high" : "medium",
          vaccine: r.fields.vaccine,
          daysUntil,
          citedRecordIds: [r.id],
        });
      }
    });

  // Unresolved recurring symptom
  whatPatterns(records, refDate).forEach((p) => {
    if (p.stillUnresolved) {
      flags.push({
        kind: "unresolved_recurring_symptom",
        severity: "medium",
        symptom: p.symptom,
        count: p.count,
        citedRecordIds: p.citedRecordIds,
      });
    }
  });

  // No wellness/vet checkup beyond 180 days
  const visits = records.filter((r) => r.type === "vet_visit" && daysBetween(refDate, r.date) <= 0);
  if (visits.length) {
    const mostRecent = visits.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const gap = daysBetween(refDate, mostRecent.date) * -1;
    if (gap > 180) {
      flags.push({ kind: "checkup_overdue", severity: "medium", daysSince: gap, citedRecordIds: [mostRecent.id] });
    }
  }

  // Unusual weight gain over 90 days (>=5%)
  whatChanged(records, 90, refDate).forEach((c) => {
    if (c.kind === "weight_trend" && Math.abs(c.pct) >= 5) {
      flags.push({
        kind: "weight_trend_flag",
        severity: "medium",
        direction: c.direction,
        pct: c.pct,
        citedRecordIds: c.citedRecordIds,
      });
    }
  });

  const order = { high: 0, medium: 1, low: 2 };
  return flags.sort((a, b) => order[a.severity] - order[b.severity]);
}

/** Full four-layer insight bundle for a given window (FR3–FR6). */
function computeInsights(records, windowDays = 30, refDate = new Date()) {
  return {
    generatedAt: refDate.toISOString(),
    windowDays,
    happened: whatHappened(records, windowDays, refDate),
    changed: whatChanged(records, windowDays, refDate),
    patterns: whatPatterns(records, refDate),
    attention: whatNeedsAttention(records, refDate),
  };
}

/**
 * This is exactly the payload a production build would POST to a hosted LLM
 * to turn structured findings into narrative (SRS §7.4). The model is only
 * ever asked to *phrase* this object — never to compute new numbers.
 */
function buildLLMPrompt(petName, insights) {
  return {
    system:
      "You are a warm, precise veterinary-adjacent assistant. Rephrase the given structured findings " +
      "into plain, reassuring language for a pet parent. Do not invent facts, numbers, or dates not " +
      "present in the JSON. If attention[] is empty, say so plainly and positively.",
    user: { pet: petName, findings: insights },
  };
}

/** Template-driven stand-in for the language layer (see SRS §7.4). */
function generateNarrative(petName, insights) {
  const out = { happened: "", changed: "", patterns: "", attention: "" };

  // Happened
  if (insights.happened.length === 0) {
    out.happened = `No new entries logged for ${petName} in the last ${insights.windowDays} days.`;
  } else {
    const counts = {};
    insights.happened.forEach((r) => (counts[r.type] = (counts[r.type] || 0) + 1));
    const parts = Object.entries(counts).map(([type, n]) => `${n} ${CATEGORY_META[type].label.toLowerCase()}${n > 1 ? "s" : ""}`);
    out.happened = `Over the last ${insights.windowDays} days, ${petName} had ${parts.join(", ")}.`;
  }

  // Changed
  if (insights.changed.length === 0) {
    out.changed = "Nothing notable changed this window — routine is stable.";
  } else {
    out.changed = insights.changed
      .map((c) => {
        if (c.kind === "weight_trend") {
          return `Weight moved ${c.direction === "up" ? "up" : "down"} from ${c.fromKg}kg to ${c.toKg}kg (${c.pct > 0 ? "+" : ""}${c.pct}%).`;
        }
        if (c.kind === "medication_change") {
          return c.status === "started" ? `Started ${c.name}.` : `Finished the ${c.name} course.`;
        }
        return "";
      })
      .join(" ");
  }

  // Patterns
  if (insights.patterns.length === 0) {
    out.patterns = "No recurring symptoms detected in the last 90 days.";
  } else {
    out.patterns = insights.patterns
      .map((p) => `"${p.symptom}" has come up ${p.count} times over the last ${p.spanDays} days${p.stillUnresolved ? " and is still ongoing" : ""}.`)
      .join(" ");
  }

  // Attention
  if (insights.attention.length === 0) {
    out.attention = `Nothing needs action right now — ${petName} is on track.`;
  } else {
    out.attention = insights.attention
      .map((a) => {
        if (a.kind === "vaccination_due") return `${a.vaccine} booster is due in ${a.daysUntil} day${a.daysUntil === 1 ? "" : "s"}.`;
        if (a.kind === "unresolved_recurring_symptom") return `"${a.symptom}" has recurred ${a.count} times and hasn't fully resolved — worth a vet check.`;
        if (a.kind === "checkup_overdue") return `It's been ${a.daysSince} days since the last wellness visit.`;
        if (a.kind === "weight_trend_flag") return `Weight has shifted ${a.pct > 0 ? "up" : "down"} ${Math.abs(a.pct)}% recently — worth monitoring.`;
        return "";
      })
      .join(" ");
  }

  return out;
}
