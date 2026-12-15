"use client";

import { useEffect, useState } from "react";
import type { SiteContent } from "@/lib/site-content-types";

const CHANNEL = "amanwebhead-visual-editor";
const BUILDER_NODE_ID = /^[a-z]+\.(?:section|column\.[a-z]+|element\.[a-z]+)$/;

type ParentMessage = {
  channel?: string;
  type?: string;
  nodeId?: string;
  content?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isSiteContentPayload(value: unknown): value is SiteContent {
  if (!isRecord(value)) return false;
  const profile = value.profile;
  const contact = value.contact;
  const pageBuilder = value.pageBuilder;
  return isRecord(profile)
    && typeof profile.fullName === "string"
    && typeof profile.role === "string"
    && Array.isArray(value.experience)
    && Array.isArray(value.education)
    && Array.isArray(value.skills)
    && value.skills.every((skill) => typeof skill === "string")
    && Array.isArray(value.disciplines)
    && Array.isArray(value.services)
    && isRecord(contact)
    && typeof contact.email === "string"
    && isRecord(pageBuilder)
    && isRecord(pageBuilder.copy)
    && isRecord(pageBuilder.styles);
}

/**
 * Runs only inside the authenticated draft preview opened by /admin/builder.
 * It keeps editing state in React, highlights selectable builder nodes, and
 * exchanges validated updates with the same-origin parent editor.
 */
export default function EditorPreviewBridge() {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("Checking editor access…");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("builder") !== "1" || params.get("preview") !== "1") return;

    let disposed = false;
    let hoverNode: HTMLElement | null = null;
    let selectedNode: HTMLElement | null = null;
    const styleId = "amanwebhead-visual-editor-frame-styles";

    const findNode = (target: EventTarget | null): HTMLElement | null => {
      if (!(target instanceof Element)) return null;
      return target.closest<HTMLElement>("[data-builder-node]");
    };

    const post = (message: Record<string, unknown>) => {
      if (window.parent !== window) {
        window.parent.postMessage({ channel: CHANNEL, ...message }, window.location.origin);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const next = findNode(event.target);
      if (next === hoverNode) return;
      if (hoverNode) delete hoverNode.dataset.awBuilderHover;
      hoverNode = next;
      if (hoverNode && hoverNode !== selectedNode) hoverNode.dataset.awBuilderHover = "true";
    };

    const onClick = (event: MouseEvent) => {
      const element = findNode(event.target);
      if (!element) return;
      const nodeId = element.dataset.builderNode;
      if (!nodeId || !BUILDER_NODE_ID.test(nodeId)) return;

      // Editing mode must not activate website buttons, links, lightboxes or cards.
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (selectedNode) delete selectedNode.dataset.awBuilderSelected;
      selectedNode = element;
      selectedNode.dataset.awBuilderSelected = "true";
      post({ type: "select", nodeId });
    };

    const onParentMessage = (event: MessageEvent<ParentMessage>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.channel !== CHANNEL) return;
      if (event.data.type === "ping") {
        post({ type: "ready" });
        return;
      }
      if (event.data.type === "content-update") {
        if (!isSiteContentPayload(event.data.content)) {
          post({ type: "content-update-error", message: "The live content payload was not valid." });
          return;
        }
        window.dispatchEvent(new CustomEvent<SiteContent>("amanwebhead:preview-content-update", {
          detail: event.data.content,
        }));
        // Acknowledge on the next paint so the parent status reflects a
        // React render cycle rather than only message receipt.
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => post({ type: "content-applied" }));
        });
        return;
      }
      if (event.data.type !== "select-node") return;
      const nodeId = event.data.nodeId;
      if (typeof nodeId !== "string" || !BUILDER_NODE_ID.test(nodeId)) return;

      const node = Array.from(document.querySelectorAll<HTMLElement>("[data-builder-node]"))
        .find((candidate) => candidate.dataset.builderNode === nodeId);
      if (!node) return;

      if (selectedNode) delete selectedNode.dataset.awBuilderSelected;
      selectedNode = node;
      selectedNode.dataset.awBuilderSelected = "true";
      node.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    };

    fetch("/api/admin/preview", { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        const result = await response.json() as { preview?: boolean; error?: string };
        if (!response.ok) throw new Error(result.error || "Your admin session is not available in this preview.");
        return result;
      })
      .then((result) => {
        if (disposed) return;
        if (result.preview !== true) throw new Error("Sign in to the admin area to use click-to-select editing.");

        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = `
          html[data-aw-editor-canvas="true"] [data-builder-node] {
            cursor: crosshair !important;
            outline: 1px dashed rgba(201,168,82,.38) !important;
            outline-offset: 3px !important;
          }
          html[data-aw-editor-canvas="true"] [data-builder-node][data-aw-builder-hover="true"] {
            outline: 2px dashed #d7b95f !important;
            outline-offset: 4px !important;
          }
          html[data-aw-editor-canvas="true"] [data-builder-node][data-aw-builder-selected="true"] {
            outline: 2px solid #e2c56f !important;
            outline-offset: 4px !important;
            box-shadow: 0 0 0 5px rgba(201,168,82,.14) !important;
          }
          html[data-aw-editor-canvas="true"] #preloader-mask { display:none !important; }
          html[data-aw-editor-canvas="true"] .portfolio-preview-banner { top:0 !important; }
        `;
        document.head.appendChild(style);
        document.documentElement.dataset.awEditorCanvas = "true";
        document.addEventListener("pointermove", onPointerMove, true);
        document.addEventListener("click", onClick, true);
        window.addEventListener("message", onParentMessage);
        setEnabled(true);
        setStatus("Click any outlined area to select it in the editor.");
        post({ type: "ready" });
      })
      .catch((error: unknown) => {
        if (disposed) return;
        const message = error instanceof Error ? error.message : "Editor preview could not be enabled.";
        setStatus(message);
        post({ type: "error", message });
      });

    return () => {
      disposed = true;
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("message", onParentMessage);
      if (hoverNode) delete hoverNode.dataset.awBuilderHover;
      if (selectedNode) delete selectedNode.dataset.awBuilderSelected;
      document.getElementById(styleId)?.remove();
      delete document.documentElement.dataset.awEditorCanvas;
    };
  }, []);

  if (!enabled && status === "Checking editor access…") return null;

  return (
    <div className={`aw-editor-frame-status${enabled ? " is-ready" : " is-error"}`} role="status">
      <span className="aw-editor-frame-status-dot" />
      <span>{status}</span>
      <button type="button" onClick={() => window.location.replace("/?preview=1")}>Exit edit mode</button>
    </div>
  );
}
