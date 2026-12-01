import "server-only";
import { z } from "zod";
import { BRANCH_KEYS, STAGE_KEYS } from "@/lib/shared/opportunity-options";
import { skillByKey } from "@/lib/shared/skills";
import { rules, normalizeEmail, normalizeDomain } from "@/lib/shared/validators";
import { CMS_SECTIONS, PLACEMENT_ARTS, PLACEMENT_THEMES, checkContentField } from "@/lib/shared/cms-fields";
import { GRAD_YEAR_RANGE, PROFILE_LIMITS as PL, SOCIAL_HINT, cleanSkill, normalizeSocial } from "@/lib/shared/profile-rules";
import { TEAM_LIMITS as TL, TEAM_STATUSES, TEAM_TYPES, WORK_MODES } from "@/lib/shared/team-options";
import { HACKATHON_LIMITS as HL, HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { EVENT_CATEGORIES, EVENT_LIMITS as EL } from "@/lib/shared/event-options";
import { CODE_MAX, DSA_DIFFICULTIES, DSA_LANGUAGES } from "@/lib/shared/dsa-options";
import { REGIONS } from "@/lib/shared/regions";
import { OPPORTUNITY_TYPES, OPPORTUNITY_MODES } from "@/lib/shared/opportunity-options";
import { FEATURE_KEYS } from "@/lib/shared/features";

/** zod string field backed by a shared rule; `transform` normalizes after validation. */
function ruled(rule, transform = (v) => v) {
  return z
    .string()
    .max(2048)
    .superRefine((v, ctx) => {
      const msg = rule(v);
      if (msg) ctx.addIssue({ code: "custom", message: msg });
    })
    .transform(transform);
}

const email = ruled(rules.email, normalizeEmail);
const code = ruled(rules.code);

export const sendCodeSchema = z.strictObject({ email });
export const verifyCodeSchema = z.strictObject({ email, code });
export const completeSchema = z.strictObject({
  email,
  password: ruled(rules.password),
  mobile: ruled(rules.mobile, (v) => (v ? v.replace(/[\s-]/g, "") : null)).optional(),
});
export const loginSchema = z.strictObject({ email, password: ruled(rules.loginPassword) });
export const oauthSchema = z.strictObject({ provider: z.enum(["google", "github"]) });
export const resetRequestSchema = z.strictObject({ email });
export const resetSchema = z.strictObject({ email, code, password: ruled(rules.password) });
export const collegeRequestSchema = z.strictObject({
  name: ruled(rules.collegeName, (v) => v.trim().replace(/\s+/g, " ")),
  website: ruled(rules.website, (v) => new URL(v.trim()).origin),
  domain: ruled(rules.domain, normalizeDomain),
});
export const ownerSetupSchema = z.strictObject({
  token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/),
  name: z.string().trim().min(2, "Enter your name.").max(80),
  password: ruled(rules.password),
});
export const collegeDecisionSchema = z.discriminatedUnion("decision", [
  z.strictObject({
    decision: z.literal("approve"),
    name: ruled(rules.collegeName, (v) => v.trim().replace(/\s+/g, " ")).optional(),
  }),
  z.strictObject({
    decision: z.literal("reject"),
    reason: z.string().trim().max(300, "Keep the reason under 300 characters.").optional(),
  }),
]);

// ---- F03 CMS ----

function sectionValues(key) {
  const shape = {};
  for (const field of CMS_SECTIONS[key].fields) {
    shape[field.name] = z
      .string()
      .max(1000)
      .superRefine((v, ctx) => {
        const msg = checkContentField(field, v);
        if (msg) ctx.addIssue({ code: "custom", message: msg });
      })
      .transform((v) => v.trim().replace(/[ \t]+/g, " "));
  }
  return z.strictObject(shape);
}

const version = z.number().int().min(0).max(1e9);

export function contentActionSchema(key) {
  const values = sectionValues(key);
  return z.discriminatedUnion("action", [
    z.strictObject({ action: z.literal("save"), version, values }),
    z.strictObject({ action: z.literal("publish"), version, values }),
    z.strictObject({ action: z.literal("discard"), version }),
  ]);
}

const text = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, `${label} needs at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);
const isoDate = z.iso.datetime({ offset: true, message: "Pick a valid date and time." }).transform((v) => new Date(v));
const audience = z.union([z.literal("all"), z.string().regex(/^[a-f0-9]{24}$/, "Choose a valid audience.")]);
const link = ruled(rules.link, (v) => v.trim() || null);

function withWindow(schema, endRequired) {
  return schema
    .extend({ startsAt: isoDate, endsAt: endRequired ? isoDate : isoDate.nullable().optional() })
    .superRefine((v, ctx) => {
      if (v.endsAt && v.endsAt <= v.startsAt) {
        ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End must be after the start." });
      }
    })
    .transform((v) => ({ ...v, endsAt: v.endsAt ?? null }));
}

const optionalText = (label, max) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .transform((v) => (v ? v.replace(/[ 	]+/g, " ") : null));
const externalLink = ruled(rules.externalLink, (v) => v.trim());
/** F27: optional skill key from the taxonomy ("" → null). */
const skillKey = z
  .union([z.literal(""), z.null(), z.string().regex(/^[a-z0-9-]{1,40}$/)])
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || Boolean(skillByKey(v)), "Choose a skill from the list.");
/** F26: "" | null | number-ish → number | null. */
const optionalNumber = (label, min, max, int) =>
  z
    .union([z.literal(""), z.null(), z.coerce.number()])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : v))
    .refine((v) => v === null || (v >= min && v <= max && (!int || Number.isInteger(v))), `${label} must be ${int ? "a whole number " : ""}between ${min} and ${max}.`);
/** F26: "a, b" | string[] → unique lowercase list, each item checked. */
const optionalList = (label, ok, message) =>
  z
    .union([z.string().max(300), z.array(z.union([z.string(), z.number()])).max(20)])
    .optional()
    .transform((v) => [...new Set((Array.isArray(v) ? v.map(String) : String(v || "").split(",")).map((x) => x.trim().toLowerCase()).filter(Boolean))])
    .refine((xs) => xs.length <= 20 && xs.every(ok), `${label}: ${message}`);

export const itemValueSchemas = {
  announcements: withWindow(
    z.strictObject({
      title: text("Title", 3, 120),
      body: text("Message", 3, 600),
      link: link.optional(),
      audience,
    }),
    false,
  ),
  placements: withWindow(
    z.strictObject({
      sponsor: text("Sponsor", 2, 80),
      kind: text("Label", 2, 30),
      title: text("Title", 3, 60),
      link: ruled((v) => (String(v || "").trim() ? rules.link(v) : "Add the link for “View details”."), (v) => v.trim()),
      theme: z.enum(PLACEMENT_THEMES),
      art: z.enum(PLACEMENT_ARTS),
      audience,
    }),
    true,
  ),
  // F20: real postings only; both links are absolute https:// and the source is shown to students.
  opportunities: withWindow(
    z.strictObject({
      title: text("Title", 3, 120),
      organization: text("Organisation", 2, 80),
      type: z.enum(OPPORTUNITY_TYPES.map((o) => o.value), { message: "Choose a type." }),
      workMode: z.enum(OPPORTUNITY_MODES.map((o) => o.value), { message: "Choose a work mode." }),
      location: text("Location", 2, 80),
      compensation: optionalText("Stipend / salary", 80),
      eligibility: optionalText("Eligibility", 600),
      description: text("Description", 20, 3000),
      applyLink: externalLink,
      sourceLink: externalLink,
      // F26: optional explicit eligibility rules, copied from the official posting.
      minCgpa: optionalNumber("Minimum CGPA", 0, 10, false),
      batches: optionalList("Batches", (x) => /^20\d{2}$/.test(x), "Use graduation years like 2026, 2027.").transform((xs) => xs.map(Number)),
      branches: optionalList("Branches", (x) => BRANCH_KEYS.includes(x), "Use branch keys from the list."),
      maxBacklogs: optionalNumber("Maximum backlogs", 0, 20, true),
      audience,
    }),
    true,
  ),
  // F27: interview questions (Campus Pod's own written content, reviewed before publishing).
  interviewQuestions: withWindow(
    z.strictObject({
      title: text("Question", 10, 500),
      round: z.enum(["technical", "hr"], { message: "Choose a round." }),
      skill: skillKey,
      keyPoints: text("Key points", 10, 1500),
      followUp: optionalText("Follow-up question", 300),
      modelAnswer: optionalText("Model answer", 3000),
      audience,
    }),
    false,
  ),
};

export function itemActionSchema(kind) {
  const values = itemValueSchemas[kind];
  return z.discriminatedUnion("action", [
    z.strictObject({ action: z.literal("update"), version, values }),
    z.strictObject({ action: z.enum(["publish", "unpublish", "archive"]), version }),
  ]);
}

export function itemCreateSchema(kind) {
  return z.strictObject({ values: itemValueSchemas[kind] });
}

// ---- F04 profiles + connections ----
const bounded = (label, [min, max]) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine((v) => v.length === 0 || v.length >= min, `${label} needs at least ${min} characters.`)
    .transform((v) => v.replace(/[ \t]+/g, " "));
const required = (label, [min, max]) =>
  z.string().trim().min(min, `${label} needs at least ${min} characters.`).max(max, `${label} must be ${max} characters or fewer.`);
const social = (kind) =>
  z.string().max(300).transform((v, ctx) => {
    const out = normalizeSocial(kind, v);
    if (out === null) {
      ctx.addIssue({ code: "custom", message: SOCIAL_HINT[kind] });
      return z.NEVER;
    }
    return out;
  });
const listOf = (item, label) => z.array(item).max(PL.listItems, `Add at most ${PL.listItems} ${label}.`);

export const profileSchema = z.strictObject({
  values: z.strictObject({
    name: required("Full name", PL.name),
    program: bounded("Program", PL.program),
    gradYear: z
      .union([z.literal(""), z.coerce.number().int().min(GRAD_YEAR_RANGE[0]).max(GRAD_YEAR_RANGE[1])])
      .transform((v) => (v === "" ? null : v)),
    city: bounded("City", PL.city),
    about: z.string().trim().max(PL.about[1], `About must be ${PL.about[1]} characters or fewer.`),
    github: social("github"),
    linkedin: social("linkedin"),
    skills: z
      .array(z.string().transform(cleanSkill).pipe(z.string().min(PL.skill[0]).max(PL.skill[1], `Keep each skill under ${PL.skill[1]} characters.`)))
      .max(PL.skills, `Add at most ${PL.skills} skills.`)
      .transform((list) => {
        const seen = new Set();
        return list.filter((s) => (seen.has(s.toLowerCase()) ? false : seen.add(s.toLowerCase())));
      }),
    achievements: listOf(z.strictObject({ title: required("Achievement", PL.itemTitle) }), "achievements"),
    projects: listOf(
      z.strictObject({
        title: required("Project title", PL.itemTitle),
        link: ruled(rules.link, (v) => v.trim()).optional().default(""),
        description: bounded("Description", PL.itemDetail),
      }),
      "projects",
    ),
    certificates: listOf(
      z.strictObject({ name: required("Certificate name", PL.itemTitle), issuer: bounded("Issuer", [0, 100]) }),
      "certificates",
    ),
  }),
});

export const connectionSchema = z.strictObject({
  action: z.enum(["request", "accept", "decline", "withdraw", "remove"]),
  userId: z.string().regex(/^[a-f0-9]{24}$/, "Unknown member."),
});

// ---- F06 teams ----
const values = (list) => list.map((o) => o.value);
const tText = (label, [min, max]) =>
  z.string().trim().min(min, min > 0 ? `${label} needs at least ${min} characters.` : undefined).max(max, `${label} must be ${max} characters or fewer.`).transform((v) => v.replace(/[ \t]+/g, " "));
const skillList = z
  .array(z.string().transform(cleanSkill).pipe(z.string().min(TL.skill[0]).max(TL.skill[1], `Keep each skill under ${TL.skill[1]} characters.`)))
  .min(TL.skillsPerRole[0], "Add at least one skill.")
  .max(TL.skillsPerRole[1], `Add at most ${TL.skillsPerRole[1]} skills.`)
  .transform((list) => {
    const seen = new Set();
    return list.filter((s) => (seen.has(s.toLowerCase()) ? false : seen.add(s.toLowerCase())));
  });
const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Unknown item.");

export const teamValuesSchema = z.strictObject({
  name: tText("Team name", TL.name),
  type: z.enum(values(TEAM_TYPES)),
  summary: tText("Description", TL.summary),
  about: tText("About", TL.about).optional().default(""),
  workMode: z.enum(values(WORK_MODES)),
  commitment: tText("Time commitment", TL.commitment),
  status: z.enum(values(TEAM_STATUSES)),
  roles: z
    .array(
      z.strictObject({
        id: z.string().uuid().optional(),
        title: tText("Role", TL.roleTitle),
        skills: skillList,
        openings: z.coerce.number().int().min(TL.openings[0], "At least 1 opening.").max(TL.openings[1], `At most ${TL.openings[1]} openings.`),
        contribution: tText("Contribution", TL.contribution).optional().default(""),
      }),
    )
    .min(TL.roles[0], "Add at least one open role.")
    .max(TL.roles[1], `Add at most ${TL.roles[1]} roles.`),
});

export const teamCreateSchema = z.strictObject({ values: teamValuesSchema });

export const teamActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("update"), version: z.number().int().min(1), values: teamValuesSchema }),
  z.strictObject({ action: z.enum(["close", "reopen"]) }),
  z.strictObject({ action: z.literal("request"), roleId: z.string().uuid("Choose a role."), message: tText("Message", TL.message).optional().default("") }),
  z.strictObject({ action: z.literal("withdraw") }),
  z.strictObject({ action: z.enum(["accept", "decline"]), requestId: objectId }),
  z.strictObject({ action: z.literal("remove"), userId: objectId }),
  z.strictObject({ action: z.literal("leave") }),
]);

// ---- F05 hackathons ----
const hText = (label, [min, max]) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine((v) => v.length >= min, min > 0 ? `${label} needs at least ${min} characters.` : undefined);
const when = z.iso.datetime({ offset: true, message: "Pick a valid date and time." }).transform((v) => new Date(v));
const httpsLink = (label) =>
  z
    .string()
    .trim()
    .max(HL.link)
    .refine((v) => !v || (/^https:\/\//.test(v) && !rules.link(v)), `${label} must be a full https:// link.`);

export const hackathonValuesSchema = z
  .strictObject({
    title: hText("Title", HL.title),
    summary: hText("Summary", HL.summary),
    description: hText("Description", HL.description).optional().default(""),
    location: hText("Location", HL.location),
    mode: z.enum(HACKATHON_MODES.map((m) => m.value)),
    teamSize: z.strictObject({
      min: z.coerce.number().int().min(HL.teamSize[0]).max(HL.teamSize[1]),
      max: z.coerce.number().int().min(HL.teamSize[0]).max(HL.teamSize[1]),
    }),
    registrationClosesAt: when,
    startsAt: when,
    endsAt: when,
    criteria: z
      .array(
        z.strictObject({
          id: z.string().uuid().optional(),
          name: hText("Criterion", HL.criterionName),
          max: z.coerce.number().int().min(HL.criterionMax[0]).max(HL.criterionMax[1]),
        }),
      )
      .min(HL.criteria[0], "Add at least one scoring criterion.")
      .max(HL.criteria[1], `Add at most ${HL.criteria[1]} criteria.`),
    rounds: z
      .array(
        z.strictObject({
          id: z.string().uuid().optional(),
          name: hText("Round name", HL.roundName),
          brief: hText("Round brief", HL.roundBrief).optional().default(""),
          dueAt: when,
        }),
      )
      .min(HL.rounds[0], "Add at least one round.")
      .max(HL.rounds[1], `Add at most ${HL.rounds[1]} rounds.`),
  })
  .superRefine((v, ctx) => {
    const issue = (path, message) => ctx.addIssue({ code: "custom", path, message });
    if (v.teamSize.min > v.teamSize.max) issue(["teamSize", "max"], "Max must be at least the min.");
    if (v.registrationClosesAt > v.startsAt) issue(["registrationClosesAt"], "Registration must close by the start.");
    if (v.endsAt <= v.startsAt) issue(["endsAt"], "End must be after the start.");
    v.rounds.forEach((r, i) => {
      if (r.dueAt < v.startsAt || r.dueAt > v.endsAt) issue(["rounds", i, "dueAt"], "Due date must fall between start and end.");
      if (i > 0 && r.dueAt <= v.rounds[i - 1].dueAt) issue(["rounds", i, "dueAt"], "Each round must be due after the previous one.");
    });
  });

export const hackathonCreateSchema = z.strictObject({ values: hackathonValuesSchema });

export const organizerActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("update"), version: z.number().int().min(1), values: hackathonValuesSchema }),
  z.strictObject({ action: z.enum(["publish", "archive"]) }),
  z.strictObject({ action: z.literal("round"), roundId: z.string().uuid(), to: z.enum(["open", "judging"]) }),
  z.strictObject({ action: z.literal("publishResults"), roundId: z.string().uuid() }),
  z.strictObject({ action: z.enum(["approve", "reject"]), registrationId: objectId }),
  z.strictObject({ action: z.literal("addJudge"), email }),
  z.strictObject({ action: z.literal("removeJudge"), userId: objectId }),
]);

export const hackathonStudentSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("register"), teamId: objectId }),
  z.strictObject({
    action: z.literal("submit"),
    roundId: z.string().uuid(),
    demoLink: httpsLink("Demo link"),
    deckLink: httpsLink("Deck link"),
    notes: hText("Notes", HL.notes).optional().default(""),
  }),
]);

export const evaluationSchema = z.strictObject({
  submissionId: objectId,
  scores: z.record(z.string().uuid(), z.number().int().min(0).max(HL.criterionMax[1])),
  feedback: hText("Feedback", HL.feedback).optional().default(""),
  submit: z.boolean(),
});

export const roleGrantSchema = z.strictObject({
  action: z.enum(["grant", "revoke"]),
  role: z.enum(["organizer", "faculty"]),
  email,
  collegeId: z.string().regex(/^[a-f0-9]{24}$/, "Choose a college.").optional(),
});

// ---- F07 events ----
export const eventValuesSchema = z
  .strictObject({
    title: hText("Title", EL.title),
    summary: hText("Summary", EL.summary),
    description: hText("Description", EL.description).optional().default(""),
    category: z.enum(EVENT_CATEGORIES.map((c) => c.value)),
    mode: z.enum(HACKATHON_MODES.map((m) => m.value)),
    location: hText("Location", EL.location),
    startsAt: when,
    endsAt: when,
    registrationClosesAt: when,
    capacity: z
      .union([z.literal(""), z.null(), z.coerce.number().int().min(EL.capacity[0]).max(EL.capacity[1])])
      .transform((v) => (v === "" ? null : v)),
    joinLink: httpsLink("Joining link").optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.registrationClosesAt > v.startsAt) ctx.addIssue({ code: "custom", path: ["registrationClosesAt"], message: "Registration must close by the start." });
    if (v.endsAt <= v.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End must be after the start." });
  });

export const eventCreateSchema = z.strictObject({ values: eventValuesSchema });

export const eventOrganizerActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("update"), version: z.number().int().min(1), values: eventValuesSchema }),
  z.strictObject({ action: z.literal("publish") }),
  z.strictObject({ action: z.literal("cancel"), reason: hText("Reason", EL.cancelReason).optional().default("") }),
]);

export const eventStudentSchema = z.strictObject({ action: z.enum(["register", "cancel"]) });

// ---- F08 feed ----
export const REPORT_REASONS = ["spam", "harassment", "plagiarism", "misinformation", "inappropriate", "other"];
const postText = (max) => z.string().trim().min(1, "Write something first.").max(max, `Keep it under ${max} characters.`);

export const CODE_LANGUAGES = ["javascript", "python", "java", "cpp", "c", "html", "css", "sql", "other"];
const caption = z.string().trim().max(1000, "Keep it under 1000 characters.").optional().default("");

/** Text fields sent with a photo post (multipart, F18). The image itself is checked from its bytes. */
export const postPhotoSchema = z.strictObject({
  text: caption,
  alt: z.string().trim().max(200, "Keep the description under 200 characters.").optional().default(""),
});

export const postCreateSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: postText(1000) }),
  z.strictObject({
    kind: z.literal("code"),
    text: caption,
    code: z.strictObject({
      language: z.enum(CODE_LANGUAGES),
      // Indentation matters: don't trim, just require some non-space content.
      source: z.string().max(5000, "Keep code under 5000 characters.").refine((v) => v.trim().length > 0, "Paste some code."),
    }),
  }),
  z.strictObject({
    kind: z.literal("achievement"),
    text: caption,
    achievement: z.strictObject({
      title: z.string().trim().min(3, "Name the achievement.").max(120, "Keep the title under 120 characters."),
      link: ruled(rules.link, (v) => v.trim()).optional().default(""),
    }),
  }),
  z.strictObject({
    kind: z.literal("poll"),
    text: postText(300),
    poll: z.strictObject({
      options: z
        .array(z.string().trim().min(1, "Options can't be empty.").max(80, "Keep options under 80 characters."))
        .min(2, "Add at least 2 options.")
        .max(4, "Add at most 4 options.")
        .refine((list) => new Set(list.map((o) => o.toLowerCase())).size === list.length, "Options must be different."),
    }),
  }),
]);

export const postActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.enum(["like", "unlike", "delete"]) }),
  z.strictObject({ action: z.literal("vote"), optionId: z.string().regex(/^o[0-3]$/, "Choose an option.") }),
  z.strictObject({ action: z.literal("comment"), text: postText(500) }),
  z.strictObject({ action: z.literal("deleteComment"), commentId: objectId }),
  z.strictObject({ action: z.literal("report"), reason: z.enum(REPORT_REASONS), note: z.string().trim().max(300).optional().default("") }),
]);

export const moderationSchema = z.strictObject({ action: z.enum(["dismiss", "remove"]) });

// ---- F09 notifications ----
const bool = z.boolean();
export const notificationActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("read"), id: objectId }),
  z.strictObject({ action: z.literal("readAll") }),
  z.strictObject({
    action: z.literal("prefs"),
    prefs: z.strictObject({ team: bool, hackathon: bool, event: bool, social: bool, quiz: bool, inApp: bool, email: bool }),
  }),
]);

// ---- F10 quizzes ----
const qText = (label, min, max) => z.string().trim().min(min, `${label} needs at least ${min} characters.`).max(max, `${label} must be ${max} characters or fewer.`);
const qId = z.string().regex(/^[a-z0-9-]{1,40}$/i, "Invalid id.");

export const quizValuesSchema = z
  .strictObject({
    title: qText("Title", 3, 80),
    topic: qText("Topic", 2, 60),
    kind: z.enum(["daily", "weekly"]),
    tags: z.lazy(() => skillTagsSchema),
    durationMin: z.coerce.number().int().min(1, "At least 1 minute.").max(180, "At most 180 minutes."),
    opensAt: when,
    closesAt: when,
    questions: z
      .array(
        z.strictObject({
          id: qId.optional(),
          prompt: qText("Question", 3, 500),
          options: z.array(z.strictObject({ id: qId, text: qText("Option", 1, 200) })).min(2, "Add at least 2 options.").max(6, "Add at most 6 options."),
          correctOptionId: qId,
          explanation: z.string().trim().max(500).optional().default(""),
        }),
      )
      .min(1, "Add at least one question.")
      .max(30, "Add at most 30 questions."),
  })
  .superRefine((v, ctx) => {
    if (v.closesAt <= v.opensAt) ctx.addIssue({ code: "custom", path: ["closesAt"], message: "Close must be after open." });
    v.questions.forEach((q, i) => {
      const ids = q.options.map((o) => o.id);
      if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["questions", i, "options"], message: "Option ids must be unique." });
      if (!ids.includes(q.correctOptionId)) ctx.addIssue({ code: "custom", path: ["questions", i, "correctOptionId"], message: "Mark one option as correct." });
    });
  });

export const quizCreateSchema = z.strictObject({ values: quizValuesSchema });
export const quizAdminActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("update"), version: z.number().int().min(1), values: quizValuesSchema }),
  z.strictObject({ action: z.enum(["publish", "archive"]) }),
]);
export const quizStudentSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("start") }),
  z.strictObject({ action: z.literal("answer"), questionId: qId, optionId: qId }),
  z.strictObject({ action: z.literal("submit"), answers: z.record(qId, qId).optional().default({}) }),
]);

// ---- F11 DSA ----
const io = z.string().max(20000, "Keep each test under 20,000 characters.");
const testCase = z.strictObject({ input: io, output: io });
const language = z.enum(DSA_LANGUAGES.map((l) => l.value));

export const dsaValuesSchema = z.strictObject({
  title: qText("Title", 3, 100),
  topic: qText("Topic", 2, 40),
  difficulty: z.enum(DSA_DIFFICULTIES.map((d) => d.value)),
  tags: z.lazy(() => skillTagsSchema),
  companies: z
    .array(z.string().trim().min(2).max(40))
    .max(6, "Add at most 6 companies.")
    .transform((list) => {
      const seen = new Set();
      return list.filter((c) => (seen.has(c.toLowerCase()) ? false : seen.add(c.toLowerCase())));
    }),
  statement: qText("Problem statement", 10, 6000),
  constraints: z.string().trim().max(2000).optional().default(""),
  examples: z
    .array(z.strictObject({ input: z.string().max(2000), output: z.string().max(2000), explanation: z.string().trim().max(1000).optional().default("") }))
    .min(1, "Add at least one example.")
    .max(3, "Add at most 3 examples."),
  languages: z.array(language).min(1, "Allow at least one language.").transform((l) => [...new Set(l)]),
  timeLimitMs: z.coerce.number().int().min(500).max(10000),
  sampleTests: z.array(testCase).max(5, "Add at most 5 sample tests."),
  hiddenTests: z.array(testCase).min(1, "Add at least one hidden test.").max(50, "Add at most 50 hidden tests."),
});

export const dsaCreateSchema = z.strictObject({ values: dsaValuesSchema });
export const dsaAdminActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("update"), version: z.number().int().min(1), values: dsaValuesSchema }),
  z.strictObject({ action: z.enum(["publish", "archive"]) }),
]);
const dsaCode = z.string().max(CODE_MAX, "Code must be under 64 KB.");
export const dsaStudentSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.enum(["draft", "run"]), language, code: dsaCode }),
  z
    .strictObject({
      action: z.literal("submit"),
      language,
      code: dsaCode,
      // Proctored submits carry both; plain submits carry neither.
      attemptId: objectId.optional(),
      submitKey: z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional(),
    })
    .refine((v) => Boolean(v.attemptId) === Boolean(v.submitKey), { message: "Incomplete proctored submission.", path: ["submitKey"] }),
  z.strictObject({
    action: z.literal("attempt"),
    op: z.enum(["start", "pause", "resume", "cancel"]),
    attemptId: objectId.optional(),
    language: language.optional(),
    reason: z.enum(["fullscreen_exit", "hidden", "reload"]).optional(),
  }).refine((v) => (v.op === "start" ? Boolean(v.language) : Boolean(v.attemptId)), { message: "Missing attempt details.", path: ["op"] }),
]);

// ---- F12 rewards ----
export const rewardActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("save"),
    values: z.strictObject({
      title: qText("Title", 3, 80),
      description: qText("Description", 10, 400),
      eligibility: qText("Eligibility", 10, 1500),
    }),
  }),
  z.strictObject({ action: z.enum(["publish", "publishStandings"]) }),
  z.strictObject({ action: z.literal("award"), userId: objectId }),
]);

// ---- F13 colleges ----
export const collegeRegionSchema = z.strictObject({ region: z.enum(REGIONS) });

// ---- F21 feature flags ----
export const featureToggleSchema = z.strictObject({
  key: z.enum(FEATURE_KEYS, { message: "Unknown section." }),
  enabled: z.boolean(),
  version: z.number().int().min(0).max(1e9),
});

// ---- F15 personalized learning ----
export const analyzeSchema = z.strictObject({
  resumeId: objectId,
  opportunity: z.enum(["job", "internship"]),
  role: z.string().trim().min(2, "Enter the role you're targeting.").max(80, "Keep the role under 80 characters."),
  jd: z.string().trim().min(40, "Paste the job description — it's the basis of the score.").max(15000, "Keep the job description under 15,000 characters."),
  requestId: z.string().uuid(),
});

export const analysisActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("knows"), skill: z.string().regex(/^[a-z0-9-]{1,40}$/), value: z.boolean() }),
  z.strictObject({ action: z.literal("delete") }),
]);

export const resumeActionSchema = z.strictObject({ action: z.literal("delete") });

/** Optional skill tags on quizzes/DSA problems (comma-separated in forms). */
const skillTagsSchema = z
  .array(z.string().trim().min(1).max(30))
  .max(10, "Add at most 10 tags.")
  .optional()
  .default([]);

// ---------- F16 Messages ----------
const messageId = z.string().regex(/^[a-f0-9]{24}$/);
const messageKind = z.enum(["direct", "team"]);
export const MESSAGE_TEXT_MAX = 2000;
export const messageWriteSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("send"), kind: messageKind, id: messageId, text: z.string().trim().min(1, "Write a message.").max(MESSAGE_TEXT_MAX, `Keep it under ${MESSAGE_TEXT_MAX} characters.`) }),
  z.strictObject({ action: z.enum(["accept", "reject"]), kind: z.literal("direct"), id: messageId }),
]);
export const messageThreadQuery = z.strictObject({ kind: messageKind, id: messageId });

// ---------- F15 update: 7-day Placement Sprint ----------
const sprintId = objectId;
const sprintLink = z
  .string()
  .trim()
  .max(300, "Keep the link under 300 characters.")
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && !u.username && !u.password && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Use a full https:// link, for example to a GitHub repository or notebook.");
export const sprintActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("start"),
    roleKey: z.enum(["java-backend-intern", "python-data-analyst-intern"]),
    budget: z.union([z.literal(10), z.literal(20), z.literal(30)]),
    analysisId: objectId.optional(),
    knows: z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).max(10).default([]),
  }),
  z
    .strictObject({
      action: z.literal("task"),
      sprintId,
      taskId: z.string().regex(/^[a-f0-9]{12}$/, "Unknown task."),
      op: z.enum(["done", "skip", "more", "confidence"]),
      note: z.string().trim().max(500, "Keep the note under 500 characters.").optional(),
      confidence: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    })
    .refine((v) => v.op !== "confidence" || v.confidence, { message: "Choose how confident you feel.", path: ["confidence"] }),
  z.strictObject({ action: z.literal("local"), problemId: objectId, passed: z.number().int().min(0).max(50), total: z.number().int().min(1).max(50) }),
  z.strictObject({
    action: z.literal("evidence"),
    sprintId,
    link: sprintLink,
    fields: z.record(z.string().regex(/^[a-z]{1,20}$/), z.string().trim().max(160, "Keep each answer under 160 characters.")),
    writeup: z.string().trim().min(40, "Write at least a couple of sentences (40+ characters).").max(1200, "Keep the write-up under 1,200 characters."),
    checklist: z.array(z.boolean()).max(10),
    bullet: z.string().trim().max(240, "Keep the résumé bullet under 240 characters."),
  }),
  z.strictObject({ action: z.literal("profile"), sprintId, value: z.boolean() }),
  z.strictObject({ action: z.literal("end"), sprintId }),
]);

// ---------- F15 redesign: builder, evidence, modules ----------
const line = (max, label = "This field") => z.string().trim().max(max, `${label} must be under ${max} characters.`);
const bulletList = z.array(line(300, "Each bullet")).max(12, "Keep it to 12 bullets per item.");
export const draftContentSchema = z.strictObject({
  contact: z.strictObject({ name: line(80, "Name"), email: line(120, "Email"), phone: line(30, "Phone"), location: line(80, "Location"), links: line(240, "Links") }),
  summary: line(600, "Summary"),
  skills: z.array(line(40, "Each skill").min(1)).max(40, "Keep it to 40 skills."),
  education: z.array(z.strictObject({ school: line(120, "School"), degree: line(120, "Degree"), dates: line(40, "Dates"), details: line(300, "Details") })).max(4),
  experience: z.array(z.strictObject({ title: line(120, "Title"), org: line(120, "Organisation"), dates: line(40, "Dates"), bullets: bulletList })).max(8),
  projects: z.array(z.strictObject({ name: line(120, "Project name"), tech: line(160, "Tech"), link: line(240, "Link"), bullets: bulletList })).max(8),
});
const draftVersion = z.number().int().min(1);
export const draftCreateSchema = z.strictObject({ action: z.literal("create"), analysisId: objectId, from: z.enum(["resume", "profile"]), requestId: z.string().uuid() });
export const draftActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("save"), version: draftVersion, content: draftContentSchema }),
  z.strictObject({
    action: z.literal("apply"),
    version: draftVersion.optional(),
    analysisId: objectId,
    suggestionId: z.string().regex(/^[a-f0-9]{12}$/),
    values: z.record(z.string().regex(/^[a-z]{1,20}$/), z.string().trim().max(120, "Keep each answer under 120 characters.")).default({}),
  }),
  z.strictObject({ action: z.literal("apply_evidence"), version: draftVersion.optional(), evidenceId: objectId }),
  z.strictObject({ action: z.literal("undo"), version: draftVersion, appliedId: z.string().regex(/^[a-f0-9]{12}$/) }),
  z.strictObject({ action: z.literal("recheck"), requestId: z.string().uuid() }),
]);
export const evidenceSchema = z.strictObject({
  skill: z.string().regex(/^[a-z0-9-]{1,40}$/),
  source: z.enum(["self", "module"]),
  fields: z.strictObject({
    kind: z.enum(["project", "experience"]),
    where: line(100, "Where").min(2, "Say which project or role this was."),
    what: line(200, "What you did").min(10, "Describe what you did (at least a few words)."),
    tools: line(120, "Tools"),
    outcome: line(160, "Outcome"),
    link: z
      .string()
      .trim()
      .max(300)
      .refine((v) => !v || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v), "Use a full https:// link, or leave it empty.")
      .default(""),
  }),
});
export const moduleActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("open"), section: z.enum(["meaning", "why", "lesson", "example", "task", "checkpoint"]) }),
  z.strictObject({ action: z.literal("task") }),
  z.strictObject({ action: z.literal("checkpoint"), answers: z.array(z.number().int().min(0).max(5)).min(1).max(10) }),
]);

// ---- F24 revision ----
export const recallAnswerSchema = z.strictObject({
  item: z.string().regex(/^quiz:[a-f0-9]{24}:[a-z0-9-]{1,40}$/i, "Invalid review item."),
  optionId: z.string().regex(/^[a-z0-9-]{1,40}$/i, "Invalid option."),
  rating: z.enum(["hard", "ok", "easy"]).nullable().optional().default(null),
});

// ---- F25 study plan ----
const planDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.")
  .transform((s) => new Date(`${s}T12:00:00+05:30`))
  .refine((d) => !Number.isNaN(d.getTime()), "Use a valid date.");
export const planSettingsSchema = z.strictObject({
  goal: z.strictObject({ template: z.string().regex(/^[a-z0-9-]{1,40}$/, "Choose a goal role."), track: z.enum(["internship", "job"]) }),
  dailyMinutes: z.coerce.number().int().min(15, "At least 15 minutes a day.").max(240, "At most 240 minutes a day."),
  days: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Pick at least one day.").max(7),
  deadline: z.union([z.literal(""), z.null(), planDate]).optional().transform((v) => (v ? v : null)),
  languages: z.array(z.enum(["java", "python", "cpp", "javascript"])).max(4).optional().default([]),
  consent: z.literal(true, { error: "Tick the consent box to build a plan." }),
});
export const planActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("settings"), values: planSettingsSchema }),
  z.strictObject({ action: z.literal("done"), taskId: z.string().regex(/^[a-z]+:[a-z0-9:-]{1,80}$/i, "Invalid task."), done: z.boolean() }),
  z.strictObject({ action: z.literal("replan") }),
  z.strictObject({ action: z.literal("stop") }),
]);

// ---- F26 eligibility details + application tracking ----
export const opportunityStudentSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("details"),
    values: z.strictObject({
      cgpa: optionalNumber("CGPA", 0, 10, false),
      batch: z.union([z.literal(""), z.null(), z.coerce.number().int().min(2000).max(2100)]).optional().transform((v) => (v === "" || v === undefined ? null : v)),
      branch: z.union([z.literal(""), z.null(), z.enum(BRANCH_KEYS)]).optional().transform((v) => v || null),
      backlogs: optionalNumber("Active backlogs", 0, 50, true),
    }),
  }),
  z.strictObject({
    action: z.literal("track"),
    opportunityId: objectId,
    stage: z.enum(STAGE_KEYS),
    reason: z.string().trim().max(300).optional().default(""),
  }),
  z.strictObject({ action: z.literal("request_verification"), opportunityId: objectId }),
]);

// ---- F28 placement office (faculty) ----
export const placementActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.enum(["preview", "import"]), csv: z.string().min(1, "Paste or upload a CSV.").max(200_000, "That file is too large.") }),
  z.strictObject({
    action: z.literal("decide"),
    applicationId: objectId,
    decision: z.enum(["verify", "decline"]),
    note: z.string().trim().min(5, "Add a short evidence note (at least 5 characters).").max(300),
  }),
]);

// ---- F27 interview practice ----
const answerText = z.string().max(3000, "Keep each answer under 3,000 characters.").optional().default("");
const rating = z.number().int().min(0).max(4);
export const interviewActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("start"), round: z.enum(["technical", "hr"]), skill: skillKey }),
  z.strictObject({ action: z.literal("answer"), sessionId: objectId, questionId: objectId, main: answerText, followUp: answerText }),
  z.strictObject({
    action: z.literal("submit"),
    sessionId: objectId,
    answers: z.record(objectId, z.strictObject({ main: answerText, followUp: answerText })).optional().default({}),
  }),
  z.strictObject({
    action: z.literal("rate"),
    sessionId: objectId,
    ratings: z.record(objectId, z.strictObject({ technical: rating.optional(), reasoning: rating, clarity: rating, examples: rating })),
  }),
]);

// ---- F29 your data ----
export const privacyActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("delete_learning"), confirm: z.literal("DELETE", { error: "Type DELETE to confirm." }) }),
  z.strictObject({ action: z.literal("request_deletion") }),
  z.strictObject({ action: z.literal("cancel_deletion") }),
]);

// ---- F30 one-time invites ----
const inviteToken = z.string().regex(/^[A-Za-z0-9_-]{32,128}$/);
export const inviteSetupSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("peek"), token: inviteToken }),
  z.strictObject({ action: z.literal("complete"), token: inviteToken, password: ruled(rules.password) }),
]);

// ---- F33 admin (staff) profile ----
export const staffProfileSchema = z.strictObject({
  name: z.string().trim().min(2, "Enter your name.").max(60, "Name must be 60 characters or fewer."),
  title: z.string().trim().min(2, "Add your designation, e.g. Co-founder.").max(60, "Designation must be 60 characters or fewer."),
  about: z.string().trim().max(400, "Keep the bio under 400 characters.").optional().default(""),
  linkedin: social("linkedin").optional().default(""),
});
