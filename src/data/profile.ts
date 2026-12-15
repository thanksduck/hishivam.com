export const profile = {
  name: "Shivam Shukla",
  firstName: "Shivam",
  lastName: "Shukla",
  title: "Product Engineer · Backend & AI",
  /** Site brand, as people search for it. Feeds <title>, og:site_name and JSON-LD. */
  siteName: "Hi Shivam",
  aliases: [
    "Hi Shivam",
    "hishivam",
    "HiShivam",
    "Shivam",
    "Shivam Shukla",
    "sivm99",
  ],
  roles: [
    "Product Engineer",
    "Backend & Systems Engineer",
    "AI Engineer",
    "iOS & Android App Builder",
    "Self-hosted Infra",
  ],
  location: "Ludhiana, Punjab · India",
  tagline: "Passionate developer. Problem solver. Continuous learner.",
  summary:
    "I design, build and run whole products: typed Bun + Elysia backends, web apps, iPhone and Android apps, AI features and the servers they run on.",
  email: "mail@hishivam.com",
  /** Country code + number, digits only (used for wa.me links). */
  whatsapp: "919465321229",
  twitter: { handle: "@sivm99", href: "https://x.com/sivm99" },
  socials: [
    { label: "Twitter", href: "https://x.com/sivm99" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/shivam-shukla-910537228/",
    },
    { label: "GitHub", href: "https://github.com/sivm99" },
    { label: "Instagram", href: "https://www.instagram.com/sivms99/" },
    {
      label: "Facebook",
      href: "https://www.facebook.com/profile.php?id=100058746855758",
    },
  ],
  about: [
    "Hi, I'm Shivam. Shivam Shukla, a product engineer from Ludhiana, Punjab, India. I take a product from the first schema to the store listing and make the calls in between: architecture, data model, security, hosting and what ships first.",
    "My own app SpentOwl is live on Google Play, in TestFlight beta on iPhone and on the web, and I build the backend behind MyAstaLife on the App Store and Play Store. Under them: typed Bun + Elysia APIs, PostgreSQL and SQLite with Drizzle, passkeys and Telegram sign-in, offline-first sync, AI agents and RAG, and a self-hosted server with push-to-deploy CI.",
    "When I'm not coding, I'm exploring new tech, contributing to open source, or sharing what I learn with the developer community.",
  ],
  approach: [
    "Scalable, maintainable code",
    "Industry best practices & design patterns",
    "Security and data privacy first",
    "Performance and user experience",
    "Documentation for future me",
  ],
  facts: {
    location: "Ludhiana, Punjab, India",
    education: "GNDEC Ludhiana",
    specialization: "Products · Backend · AI",
    website: "hishivam.com",
    openToWork: true,
  },
  education: {
    degree: "B.Tech, Computer Science",
    school: "Guru Nanak Dev Engineering College (GNDEC), Ludhiana",
  },
} as const;
