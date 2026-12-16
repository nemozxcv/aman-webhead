"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/*
 * Keep the temporary memory/WebGL diagnostic out of the normal application
 * bundle. MemProbe imports React Three Fiber, so importing it directly from
 * the root layout pulls 3D runtime code into every route, including mobile
 * visits where the WebGL stage is intentionally disabled.
 *
 * The diagnostic remains available by opening the site with ?memprobe=1.
 */
const MemProbe = dynamic(() => import("./MemProbe"), { ssr: false });

export default function MemProbeGate() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEnabled(params.has("memprobe"));
  }, []);

  return enabled ? <MemProbe /> : null;
}
