import { z } from "zod";
import * as O from "./applicationOptions";

const text = (max = 2000) => z.string().trim().max(max, `Please keep this under ${max} characters`);
const required = (label: string, max = 200) =>
  z.string().trim().min(1, `${label} is required`).max(max, `Please keep this under ${max} characters`);

const pick = (opts: readonly string[], message: string) => z.string().refine((v) => opts.includes(v), { message });
const optionalPick = (opts: readonly string[]) =>
  z.string().refine((v) => v === "" || opts.includes(v), { message: "Please choose a valid option" });
const manyOf = (opts: readonly string[]) =>
  z.array(z.string().refine((v) => opts.includes(v), { message: "Invalid choice" })).max(opts.length);
const mustTick = z.boolean().refine((v) => v === true, { message: "Please tick this statement to continue" });

export const applicationSchema = z.object({
  // Personal information
  fullName: required("Full name", 120),
  whatsappNumber: z
    .string()
    .trim()
    .min(1, "WhatsApp number is required")
    .regex(/^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number, e.g. +234 801 234 5678"),
  email: z.string().trim().min(1, "Email address is required").email("Enter a valid email address").max(200),
  gender: pick(O.GENDERS, "Please select your gender"),
  age: z.string().trim().regex(/^(\d{1,3})?$/, "Enter your age as a number"),
  cityState: text(120),
  occupation: optionalPick(O.OCCUPATIONS),
  occupationOther: text(120),

  // Spiritual life
  relationshipWithGod: pick(O.RELATIONSHIP_WITH_GOD, "Please choose how you would describe your relationship with God"),
  prayerConsistency: optionalPick(O.PRAYER_CONSISTENCY),
  bibleStudyFrequency: optionalPick(O.BIBLE_STUDY),
  improvementAreas: manyOf(O.IMPROVEMENT_AREAS),
  improvementOther: text(300),

  // Mentorship and accountability
  hasMentor: pick(O.YES_NO, "Please tell us whether you currently have a mentor"),
  mentorName: text(120),
  mentorRelationship: optionalPick(O.MENTOR_RELATIONSHIPS),
  mentorRelationshipOther: text(120),
  willingToSubmit: pick(O.WILLING_TO_SUBMIT, "Please choose an option"),
  willingAccountable: optionalPick(O.YES_NO),
  previousProgramme: optionalPick(O.YES_NO),
  previousProgrammeDetails: text(),

  // Purpose and leadership
  purposeClarity: pick(O.PURPOSE_CLARITY, "Please choose an option"),
  purposeChallenges: text(),
  inLeadership: optionalPick(O.YES_NO),
  leadershipAreas: manyOf(O.LEADERSHIP_AREAS),

  // Expectations and growth
  wantToLearn: required("This answer", 2000),
  interestAreas: manyOf(O.INTEREST_AREAS),
  majorTransformation: text(),
  expectations: text(),
  personalStruggles: text(),

  // Commitment
  readyForProgramme: pick(O.READY_FOR_PROGRAMME, "Please choose an option"),
  willingAssignments: optionalPick(O.YES_NO),
  dailyTime: optionalPick(O.DAILY_TIME),
  willingConfidentiality: optionalPick(O.YES_NO),
  whyReady: text(),

  // Final declaration
  declAccurate: mustTick,
  declJourney: mustTick,
  declAccountable: mustTick,
  declCommitted: mustTick,
});

export type ApplicationValues = z.infer<typeof applicationSchema>;

export const emptyApplication: ApplicationValues = {
  fullName: "",
  whatsappNumber: "",
  email: "",
  gender: "",
  age: "",
  cityState: "",
  occupation: "",
  occupationOther: "",
  relationshipWithGod: "",
  prayerConsistency: "",
  bibleStudyFrequency: "",
  improvementAreas: [],
  improvementOther: "",
  hasMentor: "",
  mentorName: "",
  mentorRelationship: "",
  mentorRelationshipOther: "",
  willingToSubmit: "",
  willingAccountable: "",
  previousProgramme: "",
  previousProgrammeDetails: "",
  purposeClarity: "",
  purposeChallenges: "",
  inLeadership: "",
  leadershipAreas: [],
  wantToLearn: "",
  interestAreas: [],
  majorTransformation: "",
  expectations: "",
  personalStruggles: "",
  readyForProgramme: "",
  willingAssignments: "",
  dailyTime: "",
  willingConfidentiality: "",
  whyReady: "",
  declAccurate: false,
  declJourney: false,
  declAccountable: false,
  declCommitted: false,
};

export const APPLICATION_STEPS: { title: string; fields: (keyof ApplicationValues)[] }[] = [
  {
    title: "Personal Information",
    fields: ["fullName", "whatsappNumber", "email", "gender", "age", "cityState", "occupation", "occupationOther"],
  },
  {
    title: "Your Spiritual Life",
    fields: ["relationshipWithGod", "prayerConsistency", "bibleStudyFrequency", "improvementAreas", "improvementOther"],
  },
  {
    title: "Mentorship and Accountability",
    fields: [
      "hasMentor",
      "mentorName",
      "mentorRelationship",
      "mentorRelationshipOther",
      "willingToSubmit",
      "willingAccountable",
      "previousProgramme",
      "previousProgrammeDetails",
    ],
  },
  {
    title: "Purpose and Leadership",
    fields: ["purposeClarity", "purposeChallenges", "inLeadership", "leadershipAreas"],
  },
  {
    title: "Expectations and Personal Growth",
    fields: ["wantToLearn", "interestAreas", "majorTransformation", "expectations", "personalStruggles"],
  },
  {
    title: "Commitment to the 30-Day Journey",
    fields: ["readyForProgramme", "willingAssignments", "dailyTime", "willingConfidentiality", "whyReady"],
  },
  {
    title: "Final Declaration",
    fields: ["declAccurate", "declJourney", "declAccountable", "declCommitted"],
  },
];

/** Extra rules that depend on other answers. Returns field -> message. */
export function conditionalErrors(v: ApplicationValues): Partial<Record<keyof ApplicationValues, string>> {
  const errors: Partial<Record<keyof ApplicationValues, string>> = {};
  if (v.hasMentor === "Yes") {
    if (!v.mentorName.trim()) errors.mentorName = "Please enter your mentor's name";
    if (!v.mentorRelationship) errors.mentorRelationship = "Please choose your relationship with your mentor";
  }
  return errors;
}
