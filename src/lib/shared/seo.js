import { DEFAULT_BRAND, PUBLIC_ROUTES, SITE_DESCRIPTION, SOCIAL_LINKS, siteUrl } from "./site";

// F36: page metadata, structured data and the public answers. Pure functions; the FAQ text here is
// both what visitors read on /faq and what the FAQPage markup contains.

const abs = (path) => `${siteUrl()}${path === "/" ? "" : path}`;

/** One short, factual answer to "What is Campus Pod?", used on /, /about, /faq and in llms.txt. */
export function definition(brand = DEFAULT_BRAND.wordmark) {
  return `${brand} is an online platform for college students in India. Students sign up with their college email to find teammates, join hackathons and campus events, practise quizzes and DSA problems, and prepare for placements.`;
}

export function faqItems(brand = DEFAULT_BRAND.wordmark) {
  return [
    { q: `What is ${brand}?`, a: definition(brand) },
    { q: `Who can join ${brand}?`, a: `Any student with an official email address from a college the ${brand} team has approved. Placement-office staff, event organizers and hackathon judges also get their own access.` },
    { q: `Is ${brand} free?`, a: `Yes. Creating a student account is free.` },
    { q: "How do I sign up?", a: "Register with your college email, enter the code sent to that address, then set up your profile." },
    { q: "What if my college isn't listed?", a: `Start registering with your college email and request your college. The team checks the college's official website before approving it.` },
    { q: "How do I find teammates for a hackathon?", a: "Create a team, list the roles you need and accept requests from students who fit, or browse teams that are recruiting and ask to join one." },
    { q: "What can I practise?", a: "Timed daily and weekly quizzes, DSA problems tagged with the companies they were reported at, interview questions, and revision that brings questions back after 1, 3, 7, 14 and 30 days." },
    { q: "How are skill levels worked out?", a: "Only from your own scored work, such as quiz answers and DSA submissions. They are learning signals and are never presented as a chance of getting hired." },
    { q: `Does ${brand} guarantee a job or internship?`, a: `No. ${brand} lists opportunities with links to their official source, helps you check eligibility and lets you track applications. You apply on the official site, and the employer decides.` },
    { q: "What can my college see?", a: "Your college's placement office sees anonymous counts. It sees an application stage only when you ask it to verify one." },
    { q: "Can I download or delete my data?", a: "Yes. Settings › Your data lets you download your data, delete your learning data and request account deletion." },
  ];
}

/**
 * Metadata for one public page. Next.js replaces a parent's openGraph and twitter objects instead of
 * merging them, so every field, the image included, is set here.
 */
export function pageMetadata({ path, title, description, brand = DEFAULT_BRAND.wordmark, absoluteTitle = false }) {
  const shareTitle = absoluteTitle ? title : `${title} · ${brand}`;
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: `${DEFAULT_BRAND.wordmark}. ${DEFAULT_BRAND.tagline}` };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: brand, locale: "en_IN", title: shareTitle, description, url: path, images: [image] },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [image] },
  };
}

/** schema.org graph for one public page. `faq` adds the questions shown on that page. */
export function pageGraph({ path, title, description, brand = DEFAULT_BRAND.wordmark, type = "WebPage", faq = null, dateModified = null }) {
  const url = siteUrl();
  const org = { "@id": `${url}/#org` };
  const graph = [
    {
      "@type": "Organization",
      ...org,
      name: brand,
      url,
      logo: `${url}/brand/campus-pod-logo.png`,
      description: definition(brand),
      slogan: DEFAULT_BRAND.tagline,
      areaServed: { "@type": "Country", name: "India" },
      sameAs: SOCIAL_LINKS.map((s) => s.href),
    },
    { "@type": "WebSite", "@id": `${url}/#site`, name: brand, url, description: SITE_DESCRIPTION, publisher: org, inLanguage: "en-IN" },
    {
      "@type": faq ? "FAQPage" : type,
      "@id": `${abs(path)}#page`,
      url: abs(path),
      name: title,
      description,
      isPartOf: { "@id": `${url}/#site` },
      about: org,
      inLanguage: "en-IN",
      ...(dateModified ? { dateModified } : {}),
      ...(faq ? { mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : {}),
    },
  ];
  if (path !== "/") {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: url },
        { "@type": "ListItem", position: 2, name: title, item: abs(path) },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

const LLMS_PAGES = {
  "/": "Home: overview of the platform",
  "/about": "About: what it does and the principles it is built on",
  "/faq": "FAQ: sign-up, colleges, practice, placements and privacy",
  "/community": "Community: approved colleges and community guidelines",
  "/explore": "Explore: hackathons and campus events open now",
  "/terms": "Terms of Use",
  "/privacy": "Privacy Policy",
};

/** Plain-text summary served at /llms.txt. */
export function llmsText(brand = DEFAULT_BRAND.wordmark) {
  return [
    `# ${brand}`,
    "",
    `> ${definition(brand)}`,
    "",
    "## Pages",
    ...PUBLIC_ROUTES.map((p) => `- [${LLMS_PAGES[p]}](${siteUrl()}${p})`),
    "",
    "## Official profiles",
    ...SOCIAL_LINKS.map((s) => `- [${s.label}](${s.href})`),
    "",
    "## Questions and answers",
    ...faqItems(brand).flatMap((f) => ["", `### ${f.q}`, f.a]),
    "",
  ].join("\n");
}
