"use client";

import { useId, type CSSProperties, type ReactNode } from "react";

type Props = { children: ReactNode; className?: string };

export default function LiquidImageTransition({ children, className = "" }: Props) {
  const id = `aman-liquid-${useId().replace(/:/g, "")}`;

  return (
    <div className={`aman-liquid-frame ${className}`}>
      <svg className="aman-liquid-defs" aria-hidden="true" focusable="false">
        <filter id={id} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.035" numOctaves="2" seed="8" result="noise">
            <animate attributeName="baseFrequency" values="0.012 0.035;0.025 0.06;0.012 0.035" dur="1.1s" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G">
            <animate attributeName="scale" values="0;16;0" dur="1.1s" begin="0s" />
          </feDisplacementMap>
        </filter>
      </svg>
      <div className="aman-liquid-image" style={{ "--aman-liquid-filter": `url(#${id})` } as CSSProperties}>{children}</div>
    </div>
  );
}
