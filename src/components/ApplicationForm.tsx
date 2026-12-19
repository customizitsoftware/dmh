import React, { useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Checkbox } from "./Checkbox";
import { RadioGroup, RadioGroupItem } from "./RadioGroup";
import { Progress } from "./Progress";
import { Spinner } from "./Spinner";
import { Select } from "./Select";
import {
  APPLICATION_STEPS,
  ApplicationValues,
  applicationSchema,
  conditionalErrors,
  emptyApplication,
} from "../helpers/applicationSchema";
import * as O from "../helpers/applicationOptions";
import { submitApplication } from "../helpers/submitApplication";
import styles from "./ApplicationForm.module.css";

type Values = ApplicationValues;
type StringKeys = { [K in keyof Values]: Values[K] extends string ? K : never }[keyof Values];
type ArrayKeys = { [K in keyof Values]: Values[K] extends string[] ? K : never }[keyof Values];
type BoolKeys = { [K in keyof Values]: Values[K] extends boolean ? K : never }[keyof Values];
type Errors = Partial<Record<string, string>>;

export const ApplicationForm = ({ initial }: { initial?: Partial<ApplicationValues> }) => {
  const [values, setValues] = useState<Values>({ ...emptyApplication, ...initial });
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const totalSteps = APPLICATION_STEPS.length;
  const isLast = step === totalSteps - 1;

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const setField = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key as string] ? { ...prev, [key as string]: undefined } : prev));
  };

  /** Validates the fields on one step. Returns true when the step is fine. */
  const validateStep = (index: number): boolean => {
    const fields = APPLICATION_STEPS[index].fields as string[];
    const found: Errors = {};
    const result = applicationSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0]);
        if (fields.includes(key) && !found[key]) found[key] = issue.message;
      }
    }
    for (const [key, message] of Object.entries(conditionalErrors(values))) {
      if (fields.includes(key) && message) found[key] = message;
    }
    setErrors((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = found[f];
      return next;
    });
    return Object.keys(found).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) {
      scrollTop();
      return;
    }
    setStep((s) => s + 1);
    scrollTop();
  };

  const goBack = () => {
    setSubmitError(null);
    setStep((s) => Math.max(0, s - 1));
    scrollTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLast) {
      goNext();
      return;
    }
    for (let i = 0; i < totalSteps; i++) {
      if (!validateStep(i)) {
        setStep(i);
        scrollTop();
        return;
      }
    }
    // Spam trap: real people never fill the hidden field.
    if (honeypot.current?.value) {
      setDone(true);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitApplication(values);
      setDone(true);
      scrollTop();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- field renderers ----------
  const star = <span className={styles.required}> *</span>;

  const wrap = (name: string, label: string, required: boolean, control: React.ReactNode, htmlFor?: string) => (
    <div className={styles.field} key={name}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
        {required && star}
      </label>
      {control}
      {errors[name] && (
        <p className={styles.fieldError} role="alert">
          {errors[name]}
        </p>
      )}
    </div>
  );

  const textField = (
    name: StringKeys,
    label: string,
    opts: { required?: boolean; type?: string; placeholder?: string } = {},
  ) =>
    wrap(
      name,
      label,
      !!opts.required,
      <Input
        id={name}
        type={opts.type ?? "text"}
        value={values[name]}
        placeholder={opts.placeholder}
        inputMode={opts.type === "tel" ? "tel" : opts.type === "number" ? "numeric" : undefined}
        onChange={(e) => setField(name, e.target.value as Values[typeof name])}
      />,
      name,
    );

  const areaField = (name: StringKeys, label: string, opts: { required?: boolean } = {}) =>
    wrap(
      name,
      label,
      !!opts.required,
      <Textarea
        id={name}
        rows={4}
        value={values[name]}
        onChange={(e) => setField(name, e.target.value as Values[typeof name])}
      />,
      name,
    );

  const radioField = (name: StringKeys, label: string, options: readonly string[], required = false) =>
    wrap(
      name,
      label,
      required,
      <RadioGroup className={styles.options} value={values[name]} onValueChange={(v) => setField(name, v as Values[typeof name])}>
        {options.map((o) => (
          <label key={o} className={styles.option}>
            <RadioGroupItem value={o} />
            <span>{o}</span>
          </label>
        ))}
      </RadioGroup>,
    );

  const selectField = (name: StringKeys, label: string, options: readonly string[]) =>
    wrap(
      name,
      label,
      false,
      <Select id={name} value={values[name]} onChange={(v) => setField(name, v as Values[typeof name])} options={options} />,
      name,
    );

  const checkField = (name: ArrayKeys, label: string, options: readonly string[]) =>
    wrap(
      name,
      label,
      false,
      <div className={styles.options}>
        {options.map((o) => {
          const checked = values[name].includes(o);
          return (
            <label key={o} className={styles.option}>
              <Checkbox
                checked={checked}
                onChange={() =>
                  setField(
                    name,
                    (checked ? values[name].filter((x) => x !== o) : [...values[name], o]) as Values[typeof name],
                  )
                }
              />
              <span>{o}</span>
            </label>
          );
        })}
      </div>,
    );

  const declarationField = (name: BoolKeys, text: string) => (
    <div className={styles.field} key={name}>
      <label className={`${styles.option} ${styles.declaration}`}>
        <Checkbox checked={values[name]} onChange={(e) => setField(name, e.target.checked as Values[typeof name])} />
        <span>{text}</span>
      </label>
      {errors[name] && (
        <p className={styles.fieldError} role="alert">
          {errors[name]}
        </p>
      )}
    </div>
  );

  // ---------- success ----------
  if (done) {
    return (
      <div className={styles.success} ref={topRef}>
        <h2 className={styles.successTitle}>Application Received</h2>
        <p>Thank you for completing the DMH 30-Day Mentorship Application Form.</p>
        <p>Your application has been successfully received.</p>
        <p>
          We believe this journey will be an opportunity for spiritual growth, purpose discovery, leadership
          development and personal transformation.
        </p>
        <p>Stay connected and watch out for further communication regarding your participation.</p>
        <p className={styles.successSign}>
          DMH – Discipleship and Mentorship Hub
          <br />
          Grow in Christ. Discover your Purpose. Fulfil God's Plan.
        </p>
        <Button asChild>
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  const progress = Math.round(((step + 1) / totalSteps) * 100);

  return (
    <div ref={topRef} className={styles.wrapper}>
      <div className={styles.progressBlock}>
        <div className={styles.progressLabel}>
          <span>
            Step {step + 1} of {totalSteps}
          </span>
          <span className={styles.progressTitle}>{APPLICATION_STEPS[step].title}</span>
        </div>
        <Progress value={progress} />
      </div>

      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        {step === 0 && (
          <>
            {textField("fullName", "Full Name", { required: true })}
            {textField("whatsappNumber", "Phone Number (WhatsApp)", { required: true, type: "tel", placeholder: "+234 …" })}
            {textField("email", "Email Address", { required: true, type: "email" })}
            {radioField("gender", "Gender", O.GENDERS, true)}
            {textField("age", "Age", { type: "number" })}
            {textField("cityState", "Location (City and State)")}
            {selectField("occupation", "What do you currently do?", O.OCCUPATIONS)}
            {values.occupation === "Other" && textField("occupationOther", "Please tell us what you do")}
          </>
        )}

        {step === 1 && (
          <>
            {radioField("relationshipWithGod", "How would you describe your current relationship with God?", O.RELATIONSHIP_WITH_GOD, true)}
            {radioField("prayerConsistency", "How consistent is your prayer life?", O.PRAYER_CONSISTENCY)}
            {radioField("bibleStudyFrequency", "How often do you study the Bible?", O.BIBLE_STUDY)}
            {checkField("improvementAreas", "What areas of your spiritual life do you desire to improve?", O.IMPROVEMENT_AREAS)}
            {values.improvementAreas.includes("Other") && textField("improvementOther", "Other area you would like to improve")}
          </>
        )}

        {step === 2 && (
          <>
            {radioField("hasMentor", "Do you currently have a mentor?", O.YES_NO, true)}
            {values.hasMentor === "Yes" && (
              <>
                {textField("mentorName", "Who is your mentor?", { required: true })}
                {radioField("mentorRelationship", "What is your relationship with your mentor?", O.MENTOR_RELATIONSHIPS, true)}
                {values.mentorRelationship === "Other" && textField("mentorRelationshipOther", "Please describe the relationship")}
              </>
            )}
            {radioField(
              "willingToSubmit",
              "Are you willing to submit to mentorship, godly guidance, correction and accountability?",
              O.WILLING_TO_SUBMIT,
              true,
            )}
            {radioField("willingAccountable", "Are you willing to be accountable throughout this 30-day journey?", O.YES_NO)}
            {radioField("previousProgramme", "Have you participated in a discipleship or mentorship programme before?", O.YES_NO)}
            {values.previousProgramme === "Yes" && areaField("previousProgrammeDetails", "Briefly describe your experience")}
          </>
        )}

        {step === 3 && (
          <>
            {radioField("purposeClarity", "Have you discovered your God-given purpose?", O.PURPOSE_CLARITY, true)}
            {areaField("purposeChallenges", "What challenges are you currently facing in discovering or fulfilling your purpose?")}
            {radioField("inLeadership", "Are you currently occupying any leadership position?", O.YES_NO)}
            {checkField("leadershipAreas", "What areas of leadership would you like to develop?", O.LEADERSHIP_AREAS)}
          </>
        )}

        {step === 4 && (
          <>
            {areaField("wantToLearn", "What do you specifically want to learn during this 30-day mentorship?", { required: true })}
            {checkField("interestAreas", "Which of these areas are you most interested in?", O.INTEREST_AREAS)}
            {areaField("majorTransformation", "What is one major area of your life you desire to see transformed?")}
            {areaField("expectations", "What do you expect from DMH and your mentor?")}
            {areaField("personalStruggles", "What personal struggles or weaknesses would you like to overcome?")}
          </>
        )}

        {step === 5 && (
          <>
            {radioField("readyForProgramme", "Are you ready to commit to the full 30-day mentorship journey?", O.READY_FOR_PROGRAMME, true)}
            {radioField("willingAssignments", "Are you willing to participate in assignments, teachings, discussions and practical activities?", O.YES_NO)}
            {radioField("dailyTime", "Can you dedicate time daily to your personal growth and mentorship activities?", O.DAILY_TIME)}
            {radioField("willingConfidentiality", "Are you willing to respect other participants and maintain confidentiality within the group?", O.YES_NO)}
            {areaField("whyReady", "Why do you believe you are ready for this mentorship journey?")}
          </>
        )}

        {step === 6 && (
          <>
            <p className={styles.declarationLead}>Do you agree with the following statements?{star}</p>
            {O.DECLARATIONS.map((d) => declarationField(d.key, d.text))}
            {/* Hidden spam trap; people never see or fill this. */}
            <input
              ref={honeypot}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className={styles.honeypot}
            />
          </>
        )}

        {submitError && (
          <p className={styles.submitError} role="alert">
            {submitError}
          </p>
        )}

        <div className={styles.actions}>
          {step > 0 ? (
            <Button variant="outline" onClick={goBack} disabled={submitting}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {isLast ? (
            <Button type="submit" className={styles.gold} disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner size="sm" /> Submitting…
                </>
              ) : (
                "Submit Application"
              )}
            </Button>
          ) : (
            <Button type="submit">Next</Button>
          )}
        </div>
      </form>
    </div>
  );
};

export default ApplicationForm;
