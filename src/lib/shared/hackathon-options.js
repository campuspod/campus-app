export const HACKATHON_MODES = [
  { value: "online", label: "Online", icon: "laptop" },
  { value: "hybrid", label: "Hybrid", icon: "building" },
  { value: "on_campus", label: "On campus", icon: "pin" },
];

export const ROUND_STATES = ["upcoming", "open", "judging", "published"];
export const ROUND_LABELS = { upcoming: "Upcoming", open: "Open for submissions", judging: "Judging", published: "Results published" };

export const HACKATHON_LIMITS = {
  title: [3, 80],
  summary: [10, 200],
  description: [0, 3000],
  location: [2, 120],
  teamSize: [1, 12],
  rounds: [1, 5],
  roundName: [2, 60],
  roundBrief: [0, 400],
  criteria: [1, 6],
  criterionName: [2, 40],
  criterionMax: [1, 100],
  link: 500,
  notes: [0, 1000],
  feedback: [0, 1000],
};

export function teamSizeLabel({ min, max }) {
  if (max === 1) return "Solo";
  if (min === 1) return `Solo or team (up to ${max})`;
  return min === max ? `${min} members` : `${min}–${max} members`;
}

export const totalMax = (criteria) => criteria.reduce((n, c) => n + c.max, 0);
