import type { PageBuilderContent, BuilderSpacingKey } from "./site-content-types";

const NODE_IDS = [
  "hero.section", "hero.column.content", "hero.column.visual", "hero.element.heading",
  "hero.element.tagline", "hero.element.description", "hero.element.actions",
  "projects.section", "projects.column.header", "projects.element.heading",
  "disciplines.section", "disciplines.element.heading", "disciplines.column.grid",
  "skills.section", "skills.element.heading", "skills.element.description",
  "about.section", "about.column.content", "about.column.terminal", "about.element.heading", "about.element.bio",
  "contact.section", "contact.column.content", "contact.element.heading", "contact.element.message", "contact.element.actions",
  "footer.section", "footer.column.row", "footer.element.stack",
] as const;

const CSS_PROPERTIES: Record<BuilderSpacingKey, string> = {
  marginTop: "margin-top", marginRight: "margin-right", marginBottom: "margin-bottom", marginLeft: "margin-left",
  paddingTop: "padding-top", paddingRight: "padding-right", paddingBottom: "padding-bottom", paddingLeft: "padding-left",
  gap: "gap", columnGap: "column-gap", rowGap: "row-gap",
};

function declarations(values: Record<string, string> | undefined): string {
  if (!values) return "";
  return (Object.keys(CSS_PROPERTIES) as BuilderSpacingKey[])
    .filter((key) => typeof values[key] === "string" && values[key] !== "")
    .map((key) => {
      const value = values[key];
      // Values are validated server-side; repeat the check here as a client-side safety boundary.
      if (!/^-?(?:\d+(?:\.\d+)?)(?:px|rem|%|vw|vh)$/i.test(value) && value !== "0") return "";
      return `${CSS_PROPERTIES[key]}:${value} !important;`;
    })
    .filter(Boolean)
    .join("");
}

function rulesForDevice(
  builder: PageBuilderContent | undefined,
  device: "desktop" | "tablet" | "mobile",
): string {
  if (!builder?.styles) return "";
  return NODE_IDS.map((nodeId) => {
    const declarationsText = declarations(builder.styles[nodeId]?.[device] as Record<string, string> | undefined);
    return declarationsText ? `[data-builder-node="${nodeId}"]{${declarationsText}}` : "";
  }).filter(Boolean).join("\n");
}

export function buildPageBuilderCss(builder: PageBuilderContent | undefined): string {
  if (!builder) return "";
  const desktop = rulesForDevice(builder, "desktop");
  const tablet = rulesForDevice(builder, "tablet");
  const mobile = rulesForDevice(builder, "mobile");
  return [
    desktop,
    tablet ? `@media (min-width:641px) and (max-width:1024px){${tablet}}` : "",
    mobile ? `@media (max-width:640px){${mobile}}` : "",
  ].filter(Boolean).join("\n");
}
