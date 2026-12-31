// LevelUp: your settings. Edit this file, then deploy.
// Nothing personal ships with the repo. Replace the examples with your own.
const LEVELUP_CONFIG = {
  // 1. Your Supabase project (Project Settings > API). The publishable key is safe in the browser:
  //    every table is locked, and all access goes through functions that need your passphrase or an assistant key.
  supabaseUrl: "https://YOUR-PROJECT-REF.supabase.co",
  supabaseKey: "sb_publishable_YOUR_KEY",

  // 2. About you
  name: "Alex",               // shown in the app header
  year: 2027,                 // the year you track
  startDate: "2027-01-01",    // day 1. Nothing before this date counts.
  timeZone: "UTC",            // IANA zone used by assistants, e.g. "Europe/London" or "America/New_York"

  // 3. Daily habits, 1 point each. Keep ids stable once you start, because they are saved in the database.
  //    icon: one of droplet, moon, bed, sparkle, shower, dumbbell, stretch, walk, book, pen, journal, message, shield, leaf, phone, heart, sun, star, zap
  //    days: weekdays the habit is scheduled (0 Sun ... 6 Sat). Leave out for every day.
  //    offDesc / offIcon: what counts on the other days, such as a rest day.
  habits: [
    { id: 1, icon: "droplet", name: "Water", desc: "2 liters" },
    { id: 2, icon: "moon", name: "Sleep", desc: "In bed by 11" },
    { id: 3, icon: "dumbbell", name: "Workout", desc: "Gym session", days: [1, 3, 5], offDesc: "Walk or stretch", offIcon: "stretch" },
    { id: 4, icon: "book", name: "Read", desc: "10 pages" },
    { id: 5, icon: "pen", name: "Journal", desc: "3 lines" },
    { id: 6, icon: "leaf", name: "Mindful", desc: "5 minutes" },
    { id: 7, icon: "message", name: "Reach out", desc: "Message someone you care about" },
    { id: 8, icon: "phone", name: "No doomscroll", desc: "No social feeds before noon" }
  ],

  // Habits that get streak counters and badges
  streakHabits: [1, 4, 5, 8],
  badgeSteps: [7, 21, 30, 90, 180, 365],

  // Monthly medals by points
  levels: [
    { min: 200, key: "gold", name: "Gold" },
    { min: 150, key: "silver", name: "Silver" },
    { min: 100, key: "bronze", name: "Bronze" }
  ],
  rewardAt: 150,              // the monthly reward unlocks at this many points

  // 4. Year targets
  // Counted from habit ticks. onlyScheduled counts only the habit's scheduled days.
  // type "streak" uses the best streak instead of total days.
  habitTargets: [
    { habit: 3, name: "Workouts", target: 150, onlyScheduled: true, area: "Health" },
    { habit: 1, name: "Water days", target: 300, area: "Health" },
    { habit: 5, name: "Journal days", target: 300, area: "Mind" },
    { habit: 8, name: "No-doomscroll streak", target: 60, type: "streak", area: "Mind" }
  ],
  sleepTarget: 7,             // average hours from the daily check-in. Set to null to hide it.

  // Things you count with an Add button, or ask your assistant to log
  counters: [
    { key: "books", name: "Books finished", target: 12, area: "Mind", askLabel: "Book title (optional)" },
    { key: "posts", name: "Posts published", target: 52, area: "Work" },
    { key: "projects", name: "Side projects shipped", target: 4, area: "Work" },
    { key: "outings", name: "Quality time out", target: 12, area: "People" }
  ],

  // One-off goals with a deadline
  milestones: [
    { key: "course", name: "Finish an online course", due: "2027-03-31", area: "Mind" },
    { key: "trip", name: "Take a solo trip", due: "2027-09-30", area: "People" }
  ],

  // Optional: a theme per quarter and a bonus challenge per month
  quarters: [
    { label: "Q1 · Jan to Mar", title: "Foundation", desc: "Sleep, water, training base" },
    { label: "Q2 · Apr to Jun", title: "Momentum", desc: "Raise the bar on workouts and reading" },
    { label: "Q3 · Jul to Sep", title: "Create", desc: "Ship and share your work" },
    { label: "Q4 · Oct to Dec", title: "People and polish", desc: "Relationships and year review" }
  ],
  challenges: [
    "Cold shower finish", "No sugary drinks", "Posture check 3 times a day", "No phone in the first hour",
    "10k steps", "Declutter one space a week", "Post daily for 7 days", "Learn a new word a day",
    "Give one talk or video", "Write a letter to someone you love", "One gratitude line a day", "Year review and next-year vision"
  ]
};

if (typeof module !== "undefined" && module.exports) module.exports = LEVELUP_CONFIG;
else (typeof self !== "undefined" ? self : window).LEVELUP_CONFIG = LEVELUP_CONFIG; // page and service worker
