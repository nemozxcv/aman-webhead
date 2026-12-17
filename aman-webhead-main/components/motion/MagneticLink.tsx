"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

type Props = {
  href: string;
  className?: string;
  children: ReactNode;
  strength?: number;
  target?: string;
  rel?: string;
  ariaLabel?: string;
};

export default function MagneticLink({
  href,
  className,
  children,
  strength = 0.16,
  target,
  rel,
  ariaLabel,
}: Props) {
  const ref = useRef<HTMLAnchorElement>(null);

  const move = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    event.currentTarget.style.setProperty("--magnetic-x", `${x * strength}px`);
    event.currentTarget.style.setProperty("--magnetic-y", `${y * strength}px`);
    event.currentTarget.classList.add("is-magnetic-active");
  };

  const reset = (event: PointerEvent<HTMLAnchorElement>) => {
    event.currentTarget.style.setProperty("--magnetic-x", "0px");
    event.currentTarget.style.setProperty("--magnetic-y", "0px");
    event.currentTarget.classList.remove("is-magnetic-active");
  };

  return (
    <a
      ref={ref}
      href={href}
      className={className ? `${className} aman-magnetic-link` : "aman-magnetic-link"}
      target={target}
      rel={rel}
      aria-label={ariaLabel}
      onPointerMove={move}
      onPointerLeave={reset}
      onBlur={() => {
        if (ref.current) {
          ref.current.style.setProperty("--magnetic-x", "0px");
          ref.current.style.setProperty("--magnetic-y", "0px");
          ref.current.classList.remove("is-magnetic-active");
        }
      }}
    >
      {children}
    </a>
  );
}
