"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

const CANVAS_SIZE = 460;

type Point3 = { x: number; y: number; z: number };

function buildLatitudeRings(r: number, ringCount: number, segments: number): Point3[][] {
  const rings: Point3[][] = [];
  for (let i = 1; i < ringCount; i++) {
    const lat = (Math.PI * i) / ringCount - Math.PI / 2;
    const ringY = r * Math.sin(lat);
    const ringR = r * Math.cos(lat);
    const ring: Point3[] = [];
    for (let j = 0; j <= segments; j++) {
      const t = (j / segments) * Math.PI * 2;
      ring.push({ x: ringR * Math.cos(t), y: ringY, z: ringR * Math.sin(t) });
    }
    rings.push(ring);
  }
  return rings;
}

function buildLongitudeRings(r: number, ringCount: number, segments: number): Point3[][] {
  const rings: Point3[][] = [];
  for (let i = 0; i < ringCount; i++) {
    const lon = (Math.PI * i) / ringCount;
    const ring: Point3[] = [];
    for (let j = 0; j <= segments; j++) {
      const t = (j / segments) * Math.PI * 2;
      const x0 = r * Math.cos(t);
      const y0 = r * Math.sin(t);
      ring.push({ x: x0 * Math.cos(lon), y: y0, z: x0 * Math.sin(lon) });
    }
    rings.push(ring);
  }
  return rings;
}

/**
 * Animated hero for the homepage: a rotating wireframe-globe on <canvas>
 * (latitude/longitude grid lines, so it reads as an actual globe/map rather
 * than a loose cloud of dots) plus glowing "network node" points, small
 * decorative floating cube/diamond shapes, a faint background node-and-line
 * mesh, and three floating "product preview" mockup cards (illustrative UI,
 * not real customer data). The globe render loop writes directly to canvas
 * pixels every frame rather than through React state, since it never needs
 * to trigger a re-render.
 */
export default function GlobeHero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = 140;
    const fov = 400;

    const dots: Point3[] = Array.from({ length: 200 }, () => {
      const theta = Math.acos(Math.random() * 2 - 1);
      const phi = Math.random() * Math.PI * 2;
      return {
        x: r * Math.sin(theta) * Math.cos(phi),
        y: r * Math.sin(theta) * Math.sin(phi),
        z: r * Math.cos(theta),
      };
    });
    const latRings = buildLatitudeRings(r, 6, 60);
    const lonRings = buildLongitudeRings(r, 8, 60);

    let angle = 0;
    let raf: number;

    function project(pt: Point3, cosA: number, sinA: number) {
      const rotX = pt.x * cosA - pt.z * sinA;
      const rotZ = pt.x * sinA + pt.z * cosA;
      const scale = fov / (fov + rotZ);
      return { x: cx + rotX * scale, y: cy + pt.y * scale, depth: rotZ, size: scale };
    }

    function drawRing(ring: Point3[], cosA: number, sinA: number) {
      if (!ctx) return;
      const projected = ring.map((pt) => project(pt, cosA, sinA));
      const avgDepth = projected.reduce((sum, p) => sum + p.depth, 0) / projected.length;
      const alpha = avgDepth > 0 ? 0.06 : 0.22;
      ctx.strokeStyle = `rgba(0, 163, 255, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      projected.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }

    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      angle += 0.003;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Wireframe grid first (the "globe/map" structure), glowing nodes on top.
      for (const ring of latRings) drawRing(ring, cosA, sinA);
      for (const ring of lonRings) drawRing(ring, cosA, sinA);

      const projectedDots = dots.map((pt) => project(pt, cosA, sinA)).sort((a, b) => b.depth - a.depth);
      for (const p of projectedDots) {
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

  return (
    <section className="gh-hero">
      {/* Faint background node-and-line mesh -- fixed coordinates (not
          Math.random()) so server and client render identically. */}
      <svg className="gh-mesh" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="rgba(0, 163, 255, 0.25)" strokeWidth="1" fill="none">
          <line x1="60" y1="80" x2="180" y2="40" />
          <line x1="180" y1="40" x2="310" y2="90" />
          <line x1="120" y1="220" x2="60" y2="80" />
          <line x1="700" y1="60" x2="830" y2="30" />
          <line x1="830" y1="30" x2="930" y2="110" />
          <line x1="700" y1="60" x2="620" y2="140" />
          <line x1="850" y1="300" x2="930" y2="110" />
          <line x1="750" y1="340" x2="850" y2="300" />
          <line x1="120" y1="220" x2="60" y2="330" />
          <line x1="60" y1="330" x2="180" y2="370" />
        </g>
        <g fill="rgba(83, 182, 255, 0.55)">
          <circle cx="60" cy="80" r="2.5" />
          <circle cx="180" cy="40" r="2" />
          <circle cx="310" cy="90" r="2.5" />
          <circle cx="120" cy="220" r="2" />
          <circle cx="700" cy="60" r="2.5" />
          <circle cx="830" cy="30" r="2" />
          <circle cx="930" cy="110" r="2.5" />
          <circle cx="620" cy="140" r="2" />
          <circle cx="850" cy="300" r="2.5" />
          <circle cx="750" cy="340" r="2" />
          <circle cx="60" cy="330" r="2" />
          <circle cx="180" cy="370" r="2.5" />
        </g>
      </svg>

      <span className="gh-sparkle" aria-hidden="true">
        ✦
      </span>

      <div className="marketing-container">
        <div className="gh-visual">
          <div className="gh-shape gh-shape-1" aria-hidden="true" />
          <div className="gh-shape gh-shape-2" aria-hidden="true" />
          <div className="gh-shape gh-shape-3" aria-hidden="true" />
          <div className="gh-shape gh-shape-4" aria-hidden="true" />
          <div className="gh-shape gh-shape-5" aria-hidden="true" />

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
    </section>
  );
}
