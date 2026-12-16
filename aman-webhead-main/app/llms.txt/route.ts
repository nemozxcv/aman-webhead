import { readProjects } from "@/lib/project-store";
import { readSiteContent } from "@/lib/site-content-store";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function buildBody(projectData: Awaited<ReturnType<typeof readProjects>>, content: Awaited<ReturnType<typeof readSiteContent>>): string {
  const projects = projectData.filter((project) => project.published).map((project) => {
    const links = project.links ?? [];
    const site = links.find((link) => link.demo)?.href ?? project.github;
    return `- [${project.title}](${site}): ${project.subtitle}. ${project.description}`;
  }).join("\n");

  const capabilities = content.disciplines.map(
    (item) => `- ${item.title}: ${item.description}`,
  ).join("\n");
  const experience = content.experience.map(
    (item) => `- ${item.role}, ${item.company} (${item.period})`,
  ).join("\n");
  const education = content.education.map(
    (item) => `- ${item.qualification}, ${item.institution}${item.affiliation ? ` (${item.affiliation})` : ""}${item.period ? ` · ${item.period}` : ""}${item.result ? ` · ${item.result}` : ""}`,
  ).join("\n");

  return `# ${content.profile.fullName} — AmanWebHead

> ${content.profile.role} with ${content.profile.experienceLabel}. Based in ${content.profile.location}.

## Professional experience
${experience}

## Selected projects
${projects}

## Core capabilities
${capabilities}

## Technical stack
${content.skills.join(", ")}.

## Education
${education}

## About
${content.profile.bioParagraphs.join("\n\n")}

## Contact
- Website: ${SITE_URL}
- Email: ${content.contact.email}
- Phone: ${content.contact.phone}
- GitHub: ${content.contact.github}
- LinkedIn: ${content.contact.linkedin}
- Resume: ${SITE_URL}${content.contact.resumePath}
`;
}

export const dynamic = "force-dynamic";

export async function GET() {
  const [projects, content] = await Promise.all([readProjects(), readSiteContent()]);
  return new Response(buildBody(projects, content), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
