import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Aman Kumar — AmanWebHead, Senior WordPress and Shopify Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#100e0c", color: "#f6f0e8", padding: 76, position: "relative", overflow: "hidden", fontFamily: "Georgia, serif" }}>
        <div style={{ position: "absolute", right: -90, top: -150, width: 620, height: 620, borderRadius: 999, border: "1px solid rgba(201,168,82,.42)", display: "flex" }} />
        <div style={{ position: "absolute", right: 35, top: -5, width: 390, height: 390, borderRadius: 999, border: "1px solid rgba(201,168,82,.25)", display: "flex" }} />
        <div style={{ position: "absolute", right: 155, top: 125, width: 145, height: 145, borderRadius: 999, background: "rgba(201,168,82,.09)", border: "1px solid rgba(201,168,82,.35)", display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, color: "#d4b56c", fontSize: 20, letterSpacing: 7 }}>
            <span style={{ border: "1px solid rgba(212,181,108,.65)", borderRadius: 10, padding: "10px 15px", fontSize: 23 }}>A</span>
            <span>AMANWEBHEAD / PORTFOLIO</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 84, lineHeight: 1, letterSpacing: -3 }}>Aman Kumar</div>
            <div style={{ color: "#d8c5a5", fontFamily: "Arial, sans-serif", fontSize: 29, letterSpacing: 1 }}>Senior WordPress &amp; Shopify Developer</div>
            <div style={{ color: "#a99d8f", fontFamily: "Arial, sans-serif", fontSize: 21 }}>6+ years building websites, e-commerce and digital experiences.</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#8d8172", fontFamily: "Arial, sans-serif", fontSize: 17, letterSpacing: 3 }}>
            <span>WORDPRESS · SHOPIFY · REACT · GSAP</span>
            <span>NEW DELHI, INDIA</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
