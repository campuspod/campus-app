export const EVENT_CATEGORIES = [
  { value: "culture", label: "Culture" },
  { value: "technology", label: "Technology" },
  { value: "workshop", label: "Workshop" },
  { value: "environment", label: "Environment" },
  { value: "sports", label: "Sports" },
  { value: "career", label: "Career" },
  { value: "social", label: "Social" },
];

export const EVENT_WINDOWS = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "later", label: "Later" },
];

export const EVENT_LIMITS = {
  title: [3, 80],
  summary: [10, 200],
  description: [0, 3000],
  location: [2, 120],
  capacity: [1, 10000],
  cancelReason: [0, 300],
};
