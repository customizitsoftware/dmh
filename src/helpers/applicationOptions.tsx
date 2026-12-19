export const GENDERS = ["Male", "Female"] as const;

export const OCCUPATIONS = [
  "Student",
  "Entrepreneur",
  "Employed",
  "Minister / Church Worker",
  "Self-employed",
  "Other",
] as const;

export const RELATIONSHIP_WITH_GOD = [
  "Growing consistently",
  "Growing but inconsistent",
  "Struggling spiritually",
  "Still discovering my relationship with God",
  "Desiring a deeper relationship with God",
] as const;

export const PRAYER_CONSISTENCY = ["Very consistent", "Fairly consistent", "Inconsistent", "Still developing"] as const;

export const BIBLE_STUDY = ["Daily", "Several times a week", "Once a week", "Occasionally", "Rarely"] as const;

export const IMPROVEMENT_AREAS = [
  "Prayer",
  "Bible study",
  "Understanding God's Word",
  "Hearing and discerning God's direction",
  "Spiritual discipline",
  "Faith and intimacy with God",
  "Christian character",
  "Other",
] as const;

export const YES_NO = ["Yes", "No"] as const;

export const MENTOR_RELATIONSHIPS = [
  "Pastor",
  "Spiritual father/mother",
  "Discipleship leader",
  "Personal mentor",
  "Other",
] as const;

export const WILLING_TO_SUBMIT = [
  "Yes, absolutely.",
  "Yes, I am willing to learn.",
  "I need more understanding about mentorship.",
  "No.",
] as const;

export const PURPOSE_CLARITY = [
  "Yes, I have clarity.",
  "I have an idea but need more clarity.",
  "I am still discovering my purpose.",
  "I don't know my purpose yet.",
] as const;

export const LEADERSHIP_AREAS = [
  "Self-leadership",
  "Spiritual leadership",
  "People management",
  "Communication",
  "Decision-making",
  "Vision and strategic thinking",
  "Character and integrity",
  "Influence",
] as const;

export const INTEREST_AREAS = [
  "Discovering my purpose",
  "Building my leadership",
  "Building my spiritual life",
  "Becoming who God created me to be",
  "Goal setting",
  "Understanding God's plan for my life",
] as const;

export const READY_FOR_PROGRAMME = ["Yes", "No", "I need more information."] as const;

export const DAILY_TIME = ["Yes", "No", "I may have scheduling challenges."] as const;

export const DECLARATIONS = [
  { key: "declAccurate", text: "I confirm that the information I have provided is accurate." },
  { key: "declJourney", text: "I understand that this is a 30-day discipleship and mentorship journey." },
  { key: "declAccountable", text: "I am willing to learn, grow, receive correction and remain accountable." },
  { key: "declCommitted", text: "I am committed to participating actively throughout the programme." },
] as const;
