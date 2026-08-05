"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

const CANVAS_SIZE = 460;

/**
 * Animated hero for the homepage: a rotating dot-globe on <canvas> plus
 * three floating "product preview" mockup cards (illustrative UI, not real
 * customer data). The globe render loop and the speed sliders both write
 * directly to the DOM (canvas pixels / a CSS custom property) rather than
 * through React state, since neither needs to trigger a re-render.
 */
export default function GlobeHero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = 140;
    const totalPoints = 200;

    const points = Array.from({ length: totalPoints }, () => {
      const theta = Math.acos(Math.random() * 2 - 1);
      const phi = Math.random() * Math.PI * 2;
      return {
        x: r * Math.sin(theta) * Math.cos(phi),
        y: r * Math.sin(theta) * Math.sin(phi),
        z: r * Math.cos(theta),
      };
    });

    let angle = 0;
    let raf: number;

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      angle += 0.003;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const fov = 400;

      const projected = points
        .map((pt) => {
          const rotX = pt.x * cosA - pt.z * sinA;
          const rotZ = pt.x * sinA + pt.z * cosA;
          const scale = fov / (fov + rotZ);
          return { x: cx + rotX * scale, y: cy + pt.y * scale, depth: rotZ, size: scale };
        })
        .sort((a, b) => b.depth - a.depth);

      for (const p of projected) {
        ctx.fillStyle = p.depth > 0 ? "rgba(138, 43, 226, 0.4)" : "rgba(0, 210, 255, 0.9)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * 1.5), 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  function setSpeed(cssVar: string, seconds: string) {
    heroRef.current?.style.setProperty(cssVar, `${seconds}s`);
  }

  return (
    <section className="gh-hero" ref={heroRef}>
      <div className="marketing-container">
        <div className="gh-visual">
          <canvas ref={canvasRef} className="gh-canvas" width={CANVAS_SIZE} height={CANVAS_SIZE} />

          <div className="gh-card gh-card-console">
            <div className="gh-card-title">
              Scraper Console <span>● ● ●</span>
            </div>
            <div className="gh-meta-line" style={{ color: "#8fa0dd", fontSize: 10 }}>
              Keyword
            </div>
            <div className="gh-meta-line" style={{ fontWeight: 600 }}>
              ☕ Coffee Shops
            </div>
            <div className="gh-meta-line" style={{ color: "#8fa0dd", fontSize: 10 }}>
              Location
            </div>
            <div className="gh-meta-line" style={{ fontWeight: 600 }}>
              📍 New York, NY
            </div>
            <div
              className="gh-meta-line"
              style={{ background: "rgba(0,255,170,0.08)", color: "#00ffaa", fontWeight: 600, marginBottom: 0 }}
            >
              ✓ Scraping... 2,450 Leads
            </div>
          </div>

          <div className="gh-card gh-card-preview">
            <div className="gh-card-title">Data Preview</div>
            <div className="gh-meta-line">
              <div style={{ fontWeight: 600 }}>The Daily Grind</div>
              <div style={{ fontSize: 10, color: "#8fa0dd" }}>(212) 555-0101</div>
            </div>
            <div className="gh-meta-line" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 600 }}>Brew &amp; Co.</div>
              <div style={{ fontSize: 10, color: "#8fa0dd" }}>(212) 555-0199</div>
            </div>
          </div>

          <div className="gh-card gh-card-export">
            <div className="gh-card-title">Export Module</div>
            <div className="gh-btn-mock" style={{ color: "#00a3ff", fontWeight: 600 }}>
              ⤓ Export CSV
            </div>
            <div className="gh-btn-mock">⇄ Sync to CRM</div>
            <div className="gh-btn-mock" style={{ marginBottom: 0 }}>
              ⚡ API Access
            </div>
          </div>
        </div>

        <div className="gh-text-zone">
          <h1 className="gh-headline">
            Unlock <span>Google Maps</span> Data Instantly.
          </h1>
          <p className="gh-subheadline">Automated, accurate, and scalable business lead generation.</p>
          <div className="gh-cta-row">
            <Link href="/register" className="gh-cta-primary">
              Start Free Trial
            </Link>
            <a href="mailto:support@agentvue.co.uk?subject=Demo request" className="gh-cta-secondary">
              Request Demo
            </a>
          </div>
        </div>
      </div>

      {/* Design-time tool for tuning the float speeds above -- harmless to
          ship, but flagged to the user as something to remove if it
          shouldn't be visible to real visitors. */}
      <div className="gh-control-panel">
        <h3>Live Speed Tweak</h3>
        <div className="gh-control-group">
          <label htmlFor="consoleSpeed">Console Card Speed</label>
          <input
            id="consoleSpeed"
            type="range"
            min={1}
            max={15}
            step={0.5}
            defaultValue={6}
            onInput={(e) => setSpeed("--speed-console", e.currentTarget.value)}
          />
        </div>
        <div className="gh-control-group">
          <label htmlFor="previewSpeed">Preview Card Speed</label>
          <input
            id="previewSpeed"
            type="range"
            min={1}
            max={15}
            step={0.5}
            defaultValue={7}
            onInput={(e) => setSpeed("--speed-preview", e.currentTarget.value)}
          />
        </div>
        <div className="gh-control-group">
          <label htmlFor="exportSpeed">Export Card Speed</label>
          <input
            id="exportSpeed"
            type="range"
            min={1}
            max={15}
            step={0.5}
            defaultValue={5.5}
            onInput={(e) => setSpeed("--speed-export", e.currentTarget.value)}
          />
        </div>
      </div>
    </section>
  );
}
