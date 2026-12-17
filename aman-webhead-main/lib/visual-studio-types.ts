export type VisualDevice = "desktop" | "tablet" | "mobile";
export type VisualWidgetType = "container" | "heading" | "text" | "image" | "button" | "divider" | "spacer" | "marquee" | "accordion" | "project-grid" | "service-grid" | "contact-form";
export interface VisualStyle {
  width?: string; maxWidth?: string; minHeight?: string; display?: "block" | "flex" | "grid";
  direction?: "row" | "column"; align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between"; gap?: string; padding?: string; margin?: string;
  color?: string; background?: string; fontSize?: string; fontWeight?: string; lineHeight?: string;
  textAlign?: "left" | "center" | "right"; borderRadius?: string; border?: string; opacity?: string;
}
export interface VisualNode {
  id: string; type: VisualWidgetType; label: string; content: string; href?: string; src?: string;
  styles: Partial<Record<VisualDevice, VisualStyle>>; children: VisualNode[];
}
export interface VisualPage { id: string; title: string; slug: string; nodes: VisualNode[]; updatedAt: string; }
export interface VisualStudioDocument { version: 1; pages: VisualPage[]; }
