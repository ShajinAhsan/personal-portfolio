import { academy } from "@/data/academy";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";
import { siteUrl } from "@/lib/site";

export const siteName = "Shajin Ahsan Shuvo";
export const siteDefaultTitle =
  "Shajin Ahsan Shuvo — CSE Student, Linux Systems & Hardware Builder";
export const siteDescription =
  "Portfolio of Shajin Ahsan Shuvo, CSE student at CUET and founder of GoLinux & GoLinux Academy. Building across Linux systems, web software, and embedded hardware.";

export const siteKeywords = [
  "Shajin Ahsan Shuvo",
  "Shajin Ahsan",
  "shajinahsan",
  "shajin.me",
  "CUET CSE",
  "Chittagong University of Engineering and Technology",
  "GoLinux",
  "GoLinux Academy",
  "WebAssembly Linux VM",
  "Alpine Linux",
  "Linux Systems",
  "Next.js Developer",
  "MERN Stack",
  "Three.js",
  "Computer Vision",
  "Autonomous Car",
  "ESP32",
  "Arduino",
  "MPU6050 Drone",
  "PID Stabilization",
  "Embedded Systems",
  "Software Engineer Bangladesh",
] as const;

const allSkills = skillGroups
  .filter((g) => g.cat !== "Side Quests")
  .flatMap((g) => g.items);

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;
const profilePageId = `${siteUrl}/#profilepage`;
const academyId = `${siteUrl}/#academy`;
const projectsId = `${siteUrl}/#projects`;

const softwareCategories = new Set([
  "Live Weather",
  "Computer Vision",
  "Systems & WASM",
]);

const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: siteUrl,
      name: siteName,
      alternateName: ["shajin.me", "Shajin Ahsan"],
      description: siteDescription,
      inLanguage: "en-US",
      publisher: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": profilePageId,
      url: siteUrl,
      name: siteDefaultTitle,
      description: siteDescription,
      inLanguage: "en-US",
      isPartOf: { "@id": websiteId },
      mainEntity: { "@id": personId },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${siteUrl}/og-image.jpg`,
        width: 1200,
        height: 630,
      },
      dateCreated: "2026-01-01",
      dateModified: "2026-12-21",
    },
    {
      "@type": "Person",
      "@id": personId,
      name: profile.name,
      alternateName: ["Shajin Ahsan", profile.githubHandle],
      givenName: "Shajin",
      additionalName: "Ahsan",
      familyName: "Shuvo",
      url: siteUrl,
      mainEntityOfPage: { "@id": profilePageId },
      image: {
        "@type": "ImageObject",
        url: `${siteUrl}${profile.portrait}`,
        caption: profile.name,
      },
      email: `mailto:${profile.personalEmail}`,
      description: siteDescription,
      jobTitle: "Computer Science and Engineering Student & Systems Builder",
      nationality: {
        "@type": "Country",
        name: "Bangladesh",
      },
      homeLocation: {
        "@type": "Place",
        name: "Chittagong, Bangladesh",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Chittagong",
          addressCountry: "BD",
        },
      },
      affiliation: {
        "@type": "CollegeOrUniversity",
        name: "Chittagong University of Engineering & Technology",
        alternateName: "CUET",
        url: "https://www.cuet.ac.bd",
      },
      alumniOf: [
        {
          "@type": "CollegeOrUniversity",
          name: "Chittagong University of Engineering & Technology",
          alternateName: "CUET",
          url: "https://www.cuet.ac.bd",
        },
        {
          "@type": "EducationalOrganization",
          name: "BAF Shaheen College Kurmitola",
        },
      ],
      knowsAbout: [
        ...allSkills,
        "Embedded Systems",
        "ESP32",
        "Arduino",
        "Computer Vision",
        "OpenCV",
        "YOLO",
        "Three.js",
        "Flight Control & PID Stabilization",
      ],
      founder: { "@id": academyId },
      sameAs: [
        profile.github,
        profile.linkedin,
        profile.twitter,
        profile.facebook,
        "https://golinux.app",
        academy.url,
      ],
    },
    {
      "@type": "EducationalOrganization",
      "@id": academyId,
      name: academy.title,
      url: academy.url,
      description:
        "Interactive browser-based Linux education platform powered by real Alpine Linux 3.21 in WebAssembly with 42 hands-on command-line levels and zero setup.",
      founder: { "@id": personId },
      sameAs: [academy.url, "https://golinux.app"],
    },
    {
      "@type": "ItemList",
      "@id": projectsId,
      name: "Selected Projects by Shajin Ahsan Shuvo",
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => {
        const isSoftware = softwareCategories.has(project.category);
        return {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": isSoftware ? "SoftwareApplication" : "CreativeWork",
            name: project.title,
            description: project.desc,
            url: project.liveUrl ?? `${siteUrl}/#project-${project.n}`,
            ...(isSoftware
              ? {
                  applicationCategory:
                    project.category === "Systems & WASM"
                      ? "DeveloperApplication"
                      : "WebApplication",
                  operatingSystem: "Web, Linux",
                }
              : {}),
            ...(project.github ? { codeRepository: project.github } : {}),
            dateCreated: project.year,
            keywords: project.tags.join(", "),
            author: { "@id": personId },
            creator: { "@id": personId },
          },
        };
      }),
    },
  ],
};

/** Pre-serialized JSON-LD graph (escaped against </script> injection). */
export const serializedJsonLd = JSON.stringify(jsonLdGraph).replace(
  /</g,
  "\\u003c",
);
