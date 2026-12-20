import type { ApplicationValues } from "./applicationSchema";
import { rest } from "./supabaseAuth";

const orNull = (s: string): string | null => (s.trim() === "" ? null : s.trim());
const yesNo = (s: string): boolean | null => (s === "Yes" ? true : s === "No" ? false : null);

/** Saves one application in the DMH Supabase database. Throws on failure. */
export async function submitApplication(v: ApplicationValues): Promise<void> {
  const hasMentor = v.hasMentor === "Yes";

  const row = {
    full_name: v.fullName.trim(),
    whatsapp_number: v.whatsappNumber.trim(),
    email: v.email.trim().toLowerCase(),
    gender: v.gender,
    age: v.age.trim() === "" ? null : parseInt(v.age, 10),
    city_state: orNull(v.cityState),
    occupation: orNull(v.occupation),
    occupation_other: v.occupation === "Other" ? orNull(v.occupationOther) : null,

    relationship_with_god: v.relationshipWithGod,
    prayer_consistency: orNull(v.prayerConsistency),
    bible_study_frequency: orNull(v.bibleStudyFrequency),
    spiritual_improvement_areas: v.improvementAreas,
    spiritual_improvement_other: v.improvementAreas.includes("Other") ? orNull(v.improvementOther) : null,

    has_mentor: hasMentor,
    mentor_name: hasMentor ? orNull(v.mentorName) : null,
    mentor_relationship: hasMentor ? orNull(v.mentorRelationship) : null,
    mentor_relationship_other: hasMentor && v.mentorRelationship === "Other" ? orNull(v.mentorRelationshipOther) : null,
    willing_to_submit: v.willingToSubmit,
    willing_accountable: yesNo(v.willingAccountable),
    previous_programme: yesNo(v.previousProgramme),
    previous_programme_details: v.previousProgramme === "Yes" ? orNull(v.previousProgrammeDetails) : null,

    purpose_clarity: v.purposeClarity,
    purpose_challenges: orNull(v.purposeChallenges),
    in_leadership: yesNo(v.inLeadership),
    leadership_areas: v.leadershipAreas,

    want_to_learn: v.wantToLearn.trim(),
    interest_areas: v.interestAreas,
    major_transformation: orNull(v.majorTransformation),
    expectations: orNull(v.expectations),
    personal_struggles: orNull(v.personalStruggles),

    ready_for_full_programme: v.readyForProgramme,
    willing_assignments: yesNo(v.willingAssignments),
    daily_time_commitment: orNull(v.dailyTime),
    willing_confidentiality: yesNo(v.willingConfidentiality),
    why_ready: orNull(v.whyReady),

    declaration_accepted: v.declAccurate && v.declJourney && v.declAccountable && v.declCommitted,
  };

  try {
    // The database attaches the signed-in account automatically.
    await rest("/applications", { method: "POST", body: row, prefer: "return=minimal" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    console.error("Application submit failed", message);
    if (message.toLowerCase().includes("duplicate")) {
      throw new Error("You have already applied for the current programme with this account.");
    }
    if (message.toLowerCase().includes("network")) throw err;
    if (message.toLowerCase().includes("applications are currently closed") || message.toLowerCase().includes("admin accounts")) {
      throw new Error(message);
    }
    throw new Error("We couldn't submit your application. Please check your connection and try again.");
  }
}
