"use client";

import { useCallback, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import styles from "./spotlight-card.module.css";

type SpotlightStyle = CSSProperties & {
  "--spotlight-x"?: string;
  "--spotlight-y"?: string;
  "--spotlight-opacity"?: string;
  "--spotlight-color"?: string;
};

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  /** Warm highlight colour, matched to the AmanWebHead gold palette by default. */
  color?: string;
}

/**
 * Pointer-following spotlight wrapper adapted for AmanWebHead's editorial cards.
 * Keeps the effect CSS-driven: no animation package, canvas, or extra RAF loop.
 */
export default function SpotlightCard({
  children,
  className = "",
  color = "201, 168, 82",
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const element = cardRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    element.style.setProperty("--spotlight-x", `${x}%`);
    element.style.setProperty("--spotlight-y", `${y}%`);
    element.style.setProperty("--spotlight-opacity", "1");
  }, []);

  const handlePointerLeave = useCallback(() => {
    cardRef.current?.style.setProperty("--spotlight-opacity", "0");
  }, []);

  const style: SpotlightStyle = { "--spotlight-opacity": "0", "--spotlight-x": "50%", "--spotlight-y": "50%", "--spotlight-color": color };

  return (
    <div
      ref={cardRef}
      className={`${styles.spotlightCard} ${className}`.trim()}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className={styles.spotlightLayer} aria-hidden="true" />
      <div className={styles.content}>{children}</div>
    </div>
  );
}
