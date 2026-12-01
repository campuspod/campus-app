export const TEAM_TYPES = [
  { value: "startup", label: "Startup", icon: "rocket" },
  { value: "side_project", label: "Side project", icon: "code" },
  { value: "hackathon", label: "Hackathon", icon: "trophy" },
];

export const WORK_MODES = [
  { value: "remote", label: "Remote", icon: "laptop" },
  { value: "hybrid", label: "Hybrid", icon: "building" },
  { value: "onsite", label: "On-site", icon: "pin" },
];

export const TEAM_STATUSES = [
  { value: "recruiting", label: "Actively looking for team members" },
  { value: "paused", label: "Not recruiting right now" },
];

export const TEAM_LIMITS = {
  name: [3, 60],
  summary: [10, 160],
  about: [0, 1000],
  commitment: [2, 40],
  roleTitle: [2, 60],
  skill: [1, 30],
  skillsPerRole: [1, 8],
  openings: [1, 10],
  contribution: [0, 200],
  roles: [1, 5],
  message: [0, 300],
  teamSize: 12,
  pendingPerUser: 20,
};

export const labelFor = (list, value) => list.find((o) => o.value === value)?.label ?? value;

/** Total open seats across roles. */
export const openSeats = (team) => (team.roles || []).reduce((n, r) => n + Math.max(0, r.openings || 0), 0);
