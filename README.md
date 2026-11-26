# VCode — Visual & Halftone QR Code Studio dengan Dynamic Tracking

> **vcode** — Visual & Halftone QR Code Studio dengan Dynamic Tracking & Analytics.  
> *Crafted by Arsya Ridwan.*

A full-stack web application and design studio built with **React, TypeScript, Tailwind CSS, HTML5 Canvas, and Supabase** for creating art-quality visual halftone QR codes with real-time camera readability protection, Dark Gold aesthetic, Subject Masking, and dynamic tracking analytics.

---

## 🌟 Core Features

### 1. Halftone / Custom Image QR Studio (HTML5 Canvas Engine)
- **Dark Gold Luxury Aesthetic**: Designed with deep charcoal/black canvas (`#08080a`), glowing metallic gold accents (`#e5b858`), glassmorphism panels, and the **Tektur** typeface.
- **Client-Side Halftone Rendering**:
  - Image background blending with real-time contrast, brightness, and sharpness.
  - Position X & Position Y sliders with zero-flicker pre-cached image redraw.
  - Drag-and-drop custom photo upload.
- **Subject Masking (Section 03)**:
  - Ellipse, Rectangle, or Off mask modes.
  - Control Position X/Y, Size (Width/Height), Soft Edge blur, and dot density on subject vs background.
- **Authentic Postage Stamp Border**:
  - Realistic stamp edge perforations with wide, evenly spaced semicircular cutouts.
- **Error Correction Level 'H' (~30% recovery)**:
  - Solid structural modules (3 Finder Patterns, Timing Patterns, Alignment Patterns) to guarantee 100% camera readability.
  - Live in-browser scannability verification via `jsQR`.
- **Multi-Resolution Export**:
  - High-resolution PNG from 1024px (1x), 2048px (2x), 4x (4096px), 6x (6144px), up to 8x (8192px).
  - Scalable Vector Graphics (SVG).

### 2. Dynamic Tracking & Admin Protection (Supabase)
- **Role-based Authentication**:
  - Public users can create instant static QR codes.
  - Dynamic Tracked URLs (`/r/:slug`) are protected with Admin Authentication (`arsya@studio.io`).
- **Telemetry & Redirect Engine**:
  - Logs scan timestamps, User-Agent, device type, OS, and browser before redirecting to the target URL.
  - Edit target destinations anytime without changing the printed QR image.

### 3. Developer API Engine
- Built-in headless API module (`src/api/qrEngineAPI.ts` and Express server `api/server.js`) allowing developers to programmatically generate halftone visual QR codes with custom payload, background images, and stamp styling.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or yarn

### Installation & Run

```bash
cd vcode
npm install
npm run dev
```

Open your browser at:
```
http://localhost:5174
```

### Standalone API Server

```bash
cd vcode
node api/server.js
```

---

## 🗄️ Supabase Database Setup

1. Create a project in [Supabase](https://supabase.com).
2. Open your Supabase Dashboard -> **SQL Editor** -> **New query**.
3. Copy and run the contents of [`supabase_schema.sql`](./supabase_schema.sql).
4. Fill in `.env` with your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Restart your dev server (`npm run dev`).

---

## 👨‍💻 Author

**Arsya Ridwan**
