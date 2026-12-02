import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StudioDesignConfig, QRCodeRecord, QRType, ColorFilterMode, DotShape, FinderStyle, FrameStyle, AuthUser } from '../types';
import { renderHalftoneQR, exportToSVG, downloadSVG, exportHighResPNG, exportToPNG, getCachedImage, verifyCanvasScannability } from '../utils/qrHalftoneEngine';
import { saveQRCode, ensureValidUUID } from '../lib/supabase';
import { 
  Upload, Image as ImageIcon, 
  Download, Save, Check, Move, Zap, Lock, Unlock, 
  Trash2, ChevronDown, ChevronUp, CheckSquare, Target, RefreshCw, AlertCircle
} from 'lucide-react';

interface QREditorProps {
  onSaved: (qr: QRCodeRecord) => void;
  onNavigateToDashboard: () => void;
  initialQR?: QRCodeRecord | null;
  authUser: AuthUser | null;
  onOpenLogin: () => void;
}

export const QREditor: React.FC<QREditorProps> = ({ 
  onSaved, 
  onNavigateToDashboard, 
  initialQR, 
  authUser,
  onOpenLogin 
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scanDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Download Resolution Scale: 1x (1024), 2x (2048), 4x (4096), 6x (6144), 8x (8192)
  const [downloadScale, setDownloadScale] = useState<1 | 2 | 4 | 6 | 8>(1);
  const [isExporting, setIsExporting] = useState(false);

  // Drag and Drop state
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Sections collapse state
  const [collapsed, setCollapsed] = useState({
    data: false,
    image: false,
    subject: false,
    style: false
  });

  // Mobile active tab fallback
  const [mobileTab, setMobileTab] = useState<'data' | 'image' | 'subject' | 'style'>('data');

  const isAdmin = authUser?.role === 'admin';
  const [pendingDynamicMode, setPendingDynamicMode] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [qrType, setQrType] = useState<QRType>(() => {
    if (initialQR?.type === 'dynamic_url' && !isAdmin) return 'static_url';
    return initialQR?.type || initialQR?.qr_type || 'static_url';
  });

  // Automatically switch to Dynamic Tracked after user logs in from the Dynamic button
  useEffect(() => {
    if (isAdmin && pendingDynamicMode) {
      setQrType('dynamic_url');
      setPendingDynamicMode(false);
    }
  }, [isAdmin, pendingDynamicMode]);

  const [title, setTitle] = useState(initialQR?.title || 'Visual QR Code');
  // Neutral placeholder default
  const [targetUrl, setTargetUrl] = useState(initialQR?.target_url || 'https://example.com');
  const [staticText, setStaticText] = useState(initialQR?.target_url || 'https://example.com');
  const [slug, setSlug] = useState(() => initialQR?.slug || Math.random().toString(36).substring(2, 8));

  // Studio Design Configuration
  const [config, setConfig] = useState<StudioDesignConfig>(() => {
    const existing = initialQR?.design_config || initialQR?.qr_config_json;
    return {
      dotScale: existing?.dotScale ?? 0.34,
      dotShape: (existing?.dotShape as DotShape) ?? 'square',
      dotDarkColor: existing?.dotDarkColor ?? '#000000',
      dotLightColor: existing?.dotLightColor ?? '#ffffff',
      finderStyle: (existing?.finderStyle as FinderStyle) ?? 'square',
      finderColor: existing?.finderColor ?? '#000000',
      bgColor: existing?.bgColor ?? '#ffffff',
      margin: existing?.margin ?? 3,
      frameStyle: (existing?.frameStyle as FrameStyle) ?? 'stamp', // default stamp
      frameText: existing?.frameText ?? 'SCAN ME',
      backgroundImage: existing?.backgroundImage ?? null,
      imageColorMode: (existing?.imageColorMode as ColorFilterMode) ?? 'original',
      imageContrast: existing?.imageContrast ?? 15,
      imageBrightness: existing?.imageBrightness ?? 5,
      imageSharpness: existing?.imageSharpness ?? 25,
      duotoneDark: existing?.duotoneDark ?? '#0f172a',
      duotoneLight: existing?.duotoneLight ?? '#e5b858',
      imageZoom: existing?.imageZoom ?? 1.0,
      imagePanX: existing?.imagePanX ?? 0,
      imagePanY: existing?.imagePanY ?? 0,
      subject: existing?.subject ?? {
        area: 'ellipse',
        showOutline: true,
        positionX: 0,
        positionY: 8,
        width: 58,
        height: 80,
        softEdge: 35,
        onSubjectDots: 40,
        onBackgroundDots: 100,
        scanProtection: 50
      },
      errorCorrectionLevel: 'H'
    };
  });

  // State
  const [scanStatus, setScanStatus] = useState<{ valid: boolean; score: number; message: string }>({
    valid: true,
    score: 100,
    message: 'Camera Scannable'
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  // Compute actual payload string encoded into QR
  const encodedPayload = React.useMemo(() => {
    if (qrType === 'dynamic_url' && isAdmin) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vcode.dev';
      return `${origin}/r/${slug}`;
    }
    return staticText || 'https://example.com';
  }, [qrType, slug, staticText, isAdmin]);

  // Execute Canvas Render at 60 FPS without UI block
  const triggerRender = useCallback(async () => {
    if (!canvasRef.current) return;
    await renderHalftoneQR(canvasRef.current, encodedPayload, config, 1024, false);

    // Debounce scannability verification so slider drag stays 100% fluid
    if (scanDebounceRef.current) clearTimeout(scanDebounceRef.current);
    scanDebounceRef.current = setTimeout(async () => {
      if (canvasRef.current) {
        const check = await verifyCanvasScannability(canvasRef.current, encodedPayload);
        setScanStatus(check);
      }
    }, 280);
  }, [encodedPayload, config]);

  // Pre-cache background image whenever backgroundImage changes
  useEffect(() => {
    if (config.backgroundImage) {
      getCachedImage(config.backgroundImage).then(() => {
        triggerRender();
      });
    } else {
      triggerRender();
    }
  }, [config.backgroundImage, triggerRender]);

  // Synchronous re-render for real-time sliders
  useEffect(() => {
    triggerRender();
  }, [triggerRender]);

  // Handle Drag and Drop Image Upload
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processUploadedFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  const processUploadedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawBase64 = event.target?.result as string;
      if (!rawBase64) return;

      const applyImage = (finalSrc: string) => {
        getCachedImage(finalSrc).then(() => {
          setConfig(prev => ({
            ...prev,
            backgroundImage: finalSrc,
            imagePanX: 0,
            imagePanY: 0,
            imageZoom: 1.0
          }));
        });
      };

      // Optimize large uploads (>450KB) to max 1440px so canvas stays fast and persistence never hits limits
      if (rawBase64.length > 450_000) {
        const tempImg = new Image();
        tempImg.onload = () => {
          const maxDim = 1440;
          let w = tempImg.width;
          let h = tempImg.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(tempImg, 0, 0, w, h);
            applyImage(c.toDataURL('image/jpeg', 0.88));
          } else {
            applyImage(rawBase64);
          }
        };
        tempImg.onerror = () => applyImage(rawBase64);
        tempImg.src = rawBase64;
      } else {
        applyImage(rawBase64);
      }
    };
    reader.readAsDataURL(file);
  };

  // Direct mouse drag on canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDraggingCanvas(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingCanvas || !dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    const sensitivity = 0.35;
    setConfig(prev => ({
      ...prev,
      imagePanX: Math.max(-100, Math.min(100, Math.round(prev.imagePanX + dx * sensitivity))),
      imagePanY: Math.max(-100, Math.min(100, Math.round(prev.imagePanY + dy * sensitivity)))
    }));

    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDraggingCanvas(false);
    setDragStart(null);
  };

  // Efficient 160x160 thumbnail to prevent localStorage quota overflow
  const createSmallThumbnail = (source: HTMLCanvasElement | null): string | null => {
    if (!source) return null;
    try {
      const thumb = document.createElement('canvas');
      thumb.width = 160;
      thumb.height = 160;
      const tCtx = thumb.getContext('2d');
      if (!tCtx) return null;
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(source, 0, 0, 160, 160);
      return thumb.toDataURL('image/jpeg', 0.7);
    } catch {
      return null;
    }
  };

  // Save to database
  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const preview = createSmallThumbnail(canvasRef.current);
      const effectiveType: QRType = qrType === 'dynamic_url' && isAdmin ? 'dynamic_url' : 'static_url';
      const cleanSlug = (slug || Math.random().toString(36).substring(2, 8))
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '');

      const record: QRCodeRecord = {
        id: ensureValidUUID(initialQR?.id),
        title: title?.trim() || 'Visual Halftone QR',
        slug: cleanSlug || Math.random().toString(36).substring(2, 8),
        target_url: (effectiveType === 'dynamic_url' ? targetUrl : staticText)?.trim() || 'https://example.com',
        type: effectiveType,
        qr_type: effectiveType,
        design_config: config,
        qr_config_json: config,
        image_preview: preview,
        is_active: initialQR ? initialQR.is_active : true,
        created_at: initialQR?.created_at || new Date().toISOString()
      };

      const res = await saveQRCode(record);
      if (res.success && res.data) {
        onSaved(res.data);
      } else {
        setSaveError(res.error || 'Failed to publish QR code.');
      }
    } catch (err: any) {
      console.error('Publish error:', err);
      setSaveError(err?.message || 'Unexpected error while publishing QR code.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPNG = async () => {
    try {
      setIsExporting(true);
      const filename = `vcode-${downloadScale}x.png`;
      await exportHighResPNG(encodedPayload, config, downloadScale, filename);
    } catch (err) {
      console.error('High-res export error:', err);
      try {
        if (downloadScale > 2) {
          await exportHighResPNG(encodedPayload, config, 2, `vcode-2x.png`);
        } else if (canvasRef.current) {
          exportToPNG(canvasRef.current, `vcode-1x.png`);
        }
      } catch (fallbackErr) {
        if (canvasRef.current) {
          exportToPNG(canvasRef.current, `vcode-1x.png`);
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSVG = () => {
    const svg = exportToSVG(encodedPayload, config, 1024);
    downloadSVG(svg, `vcode.svg`);
  };

  const toggleSection = (sec: 'data' | 'image' | 'subject' | 'style') => {
    setCollapsed(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-4 lg:hidden p-1 rounded-2xl glass-panel shadow-md">
        {(['data', 'image', 'subject', 'style'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setMobileTab(tab)}
            className={`py-2 rounded-xl text-xs font-semibold uppercase transition-all ${
              mobileTab === tab
                ? 'dark-gold-glow-button font-bold text-gold-200'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab === 'data' ? 'Link' : tab === 'image' ? 'Image' : tab === 'subject' ? 'Subject' : 'Style'}
          </button>
        ))}
      </div>

      {/* Main Studio Split Layout: Parent container with sticky support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative">
        {/* ============================================================ */}
        {/* LEFT PANEL: VERTICAL SCROLLABLE SECTIONS (5 cols on desktop) */}
        {/* ============================================================ */}
        <div className="lg:col-span-5 space-y-5">
          {/* ======================================================== */}
          {/* SECTION 01: LINK & DESTINATION (URL FIRST!) */}
          {/* ======================================================== */}
          <div className={`glass-panel rounded-2xl overflow-hidden transition-all ${mobileTab !== 'data' ? 'hidden lg:block' : ''}`}>
            <div 
              onClick={() => toggleSection('data')}
              className="p-5 flex items-center justify-between cursor-pointer border-b border-white/[0.06] hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-gold-300">01</span>
                <span className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                  Link & Destination
                </span>
              </div>
              <button className="text-zinc-400 hover:text-gold-200">
                {collapsed.data ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!collapsed.data && (
              <div className="p-5 space-y-4">
                {/* URL INPUT FIRST WITH NEUTRAL PLACEHOLDER */}
                <div>
                  <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
                    <span>Website / Target URL</span>
                  </label>
                  <input
                    type="url"
                    value={staticText}
                    onChange={(e) => {
                      setStaticText(e.target.value);
                      setTargetUrl(e.target.value);
                    }}
                    placeholder="https://example.com"
                    className="mt-1.5 w-full px-4 py-2.5 rounded-xl glass-input text-white text-sm outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
                    Campaign Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="My QR Campaign"
                    className="mt-1.5 w-full px-4 py-2.5 rounded-xl glass-input text-white text-sm outline-none font-sans"
                  />
                </div>

                {/* Routing Mode */}
                <div className="pt-2 border-t border-white/[0.06]">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono flex items-center justify-between">
                    <span>Routing Mode</span>
                    {!isAdmin && (
                      <span className="text-[10px] text-gold-300 flex items-center gap-1 font-mono">
                        <Lock className="w-3 h-3 text-gold-metallic" /> Admin Login Required
                      </span>
                    )}
                  </label>

                  <div className="grid grid-cols-2 gap-2.5 mt-2">
                    <button
                      onClick={() => setQrType('static_url')}
                      className={`p-3 rounded-xl text-left transition-all cursor-pointer ${
                        qrType === 'static_url'
                          ? 'dark-gold-glow-button'
                          : 'dark-gold-inactive-button'
                      }`}
                    >
                      <div className="font-semibold text-xs flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-gold-metallic" />
                        <span>Static Direct</span>
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-1 leading-tight font-accent">
                        Encodes URL directly into QR matrix
                      </p>
                    </button>

                    <button
                      onClick={() => {
                        if (!isAdmin) {
                          setPendingDynamicMode(true);
                          onOpenLogin();
                        } else {
                          setQrType('dynamic_url');
                        }
                      }}
                      className={`p-3 rounded-xl text-left transition-all cursor-pointer relative overflow-hidden ${
                        qrType === 'dynamic_url' && isAdmin
                          ? 'dark-gold-glow-button'
                          : 'dark-gold-inactive-button'
                      }`}
                    >
                      <div className="font-semibold text-xs flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-gold-metallic" />
                          <span>Dynamic Tracked</span>
                        </span>
                        {!isAdmin && <Lock className="w-3 h-3 text-gold-metallic/80" />}
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-1 leading-tight font-accent">
                        {isAdmin ? 'Short URL & Real-time Scan Tracking' : 'Admin Only (Login to unlock)'}
                      </p>
                    </button>
                  </div>

                  {/* Active Dynamic Short URL Preview & Slug Customizer */}
                  {qrType === 'dynamic_url' && isAdmin && (
                    <div className="mt-3 p-3.5 rounded-xl bg-gold-500/10 border border-gold-metallic/30 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-gold-300 font-semibold flex items-center gap-1.5">
                          <Zap className="w-3 h-3 text-gold-metallic" />
                          Active Tracking Slug
                        </span>
                        <button
                          type="button"
                          onClick={() => setSlug(Math.random().toString(36).substring(2, 8))}
                          className="text-gold-300 hover:text-gold-200 flex items-center gap-1 cursor-pointer"
                          title="Generate new random slug"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono text-zinc-400 shrink-0">/r/</span>
                        <input
                          type="text"
                          value={slug}
                          onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                          placeholder="custom-slug"
                          className="w-full px-3 py-1.5 rounded-lg glass-input text-gold-200 text-xs outline-none font-mono"
                        />
                      </div>
                      <p className="text-[10px] text-zinc-400 font-mono truncate">
                        Encodes: <span className="text-gold-200">{encodedPayload}</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* SECTION 02: IMAGE & POSITION */}
          {/* ======================================================== */}
          <div className={`glass-panel rounded-2xl overflow-hidden transition-all ${mobileTab !== 'image' ? 'hidden lg:block' : ''}`}>
            <div 
              onClick={() => toggleSection('image')}
              className="p-5 flex items-center justify-between cursor-pointer border-b border-white/[0.06] hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-gold-300">02</span>
                <span className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                  Image & Position
                </span>
              </div>
              <button className="text-zinc-400 hover:text-gold-200">
                {collapsed.image ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!collapsed.image && (
              <div className="p-5 space-y-5">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono block mb-2">
                    Background Photo
                  </label>

                  {config.backgroundImage ? (
                    <div className="p-3 rounded-2xl glass-panel-subtle border border-gold-metallic/30 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={config.backgroundImage} 
                          alt="Uploaded Portrait" 
                          className="w-14 h-14 rounded-xl object-cover border border-white/20 shrink-0" 
                        />
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-white truncate">Custom Photo Loaded</p>
                          <p className="text-[11px] text-zinc-400">Drag directly on preview to position</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg dark-gold-inactive-button text-xs font-mono"
                        >
                          Replace
                        </button>
                        <button
                          onClick={() => setConfig(prev => ({ ...prev, backgroundImage: null }))}
                          className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-white/[0.04]"
                          title="Remove Image"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
                      onDragLeave={() => setIsDraggingFile(false)}
                      onDrop={handleFileDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center space-y-2 ${
                        isDraggingFile
                          ? 'border-gold-metallic bg-gold-500/10 shadow-[0_0_20px_rgba(229,184,88,0.25)]'
                          : 'border-white/15 hover:border-gold-metallic/50 hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto text-gold-300 shadow-md">
                        <Upload className="w-5 h-5 text-gold-metallic" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">
                          Drag and drop photo here, or <span className="text-gold-300 underline">browse</span>
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5 font-accent">JPG, PNG, WebP</p>
                      </div>
                    </div>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInputChange}
                    accept="image/*"
                    className="hidden"
                  />
                </div>

                {/* Real-time Position X & Position Y */}
                <div className="p-4 rounded-xl glass-panel-subtle space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 font-mono">
                    <span className="flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-gold-metallic" />
                      Framing & Alignment
                    </span>
                    <button
                      onClick={() => setConfig(prev => ({ ...prev, imageZoom: 1.0, imagePanX: 0, imagePanY: 0 }))}
                      className="text-[10px] text-zinc-400 hover:text-gold-200"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Scale / Zoom</span>
                      <span className="font-mono text-gold-300">{config.imageZoom.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="2.5"
                      step="0.02"
                      value={config.imageZoom}
                      onChange={(e) => setConfig(prev => ({ ...prev, imageZoom: parseFloat(e.target.value) }))}
                      className="w-full cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">Position X</span>
                        <span className="font-mono text-gold-300">{config.imagePanX}%</span>
                      </div>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={config.imagePanX}
                        onChange={(e) => setConfig(prev => ({ ...prev, imagePanX: parseInt(e.target.value) }))}
                        className="w-full cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">Position Y</span>
                        <span className="font-mono text-gold-300">{config.imagePanY}%</span>
                      </div>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={config.imagePanY}
                        onChange={(e) => setConfig(prev => ({ ...prev, imagePanY: parseInt(e.target.value) }))}
                        className="w-full cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Color Filter */}
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
                    Color Filter
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['original', 'grayscale', 'duotone'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setConfig(prev => ({ ...prev, imageColorMode: mode }))}
                        className={`py-2 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                          config.imageColorMode === mode
                            ? 'dark-gold-glow-button font-bold text-gold-200'
                            : 'dark-gold-inactive-button'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sliders: Contrast & Brightness */}
                <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-300">Contrast</span>
                      <span className="font-mono text-gold-300">{config.imageContrast > 0 ? `+${config.imageContrast}` : config.imageContrast}</span>
                    </div>
                    <input
                      type="range"
                      min="-80"
                      max="80"
                      value={config.imageContrast}
                      onChange={(e) => setConfig(prev => ({ ...prev, imageContrast: parseInt(e.target.value) }))}
                      className="w-full cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-300">Brightness</span>
                      <span className="font-mono text-gold-300">{config.imageBrightness > 0 ? `+${config.imageBrightness}` : config.imageBrightness}</span>
                    </div>
                    <input
                      type="range"
                      min="-80"
                      max="80"
                      value={config.imageBrightness}
                      onChange={(e) => setConfig(prev => ({ ...prev, imageBrightness: parseInt(e.target.value) }))}
                      className="w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* SECTION 03: SUBJECT */}
          {/* ======================================================== */}
          <div className={`glass-panel rounded-2xl overflow-hidden transition-all ${mobileTab !== 'subject' ? 'hidden lg:block' : ''}`}>
            <div 
              onClick={() => toggleSection('subject')}
              className="p-5 flex items-center justify-between cursor-pointer border-b border-white/[0.06] hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-gold-300">03</span>
                <span className="text-sm font-bold text-white tracking-wide uppercase font-mono flex items-center gap-1.5">
                  Subject
                  <Target className="w-3.5 h-3.5 text-gold-metallic" />
                </span>
              </div>
              <button className="text-zinc-400 hover:text-gold-200">
                {collapsed.subject ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!collapsed.subject && (
              <div className="p-5 space-y-5">
                <p className="text-xs text-zinc-400 leading-relaxed font-accent">
                  Mark the part of your image that matters most. The dots get lighter there, so it stays visible.
                </p>

                {/* Area: ELLIPSE / RECTANGLE / OFF */}
                <div>
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono block mb-2">
                    Area
                  </label>
                  <div className="grid grid-cols-3 p-1 rounded-2xl glass-panel-subtle border border-gold-metallic/20">
                    {(['ellipse', 'rectangle', 'off'] as const).map((shape) => (
                      <button
                        key={shape}
                        onClick={() => setConfig(prev => ({
                          ...prev,
                          subject: { ...prev.subject, area: shape }
                        }))}
                        className={`py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                          config.subject.area === shape
                            ? 'dark-gold-glow-button text-gold-200 shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {shape}
                      </button>
                    ))}
                  </div>
                </div>

                {config.subject.area !== 'off' && (
                  <>
                    <div className="flex items-center justify-between p-3 rounded-xl glass-panel-subtle">
                      <div>
                        <span className="text-xs font-semibold text-white font-mono">Show outline</span>
                        <span className="text-[10px] text-zinc-400 font-mono ml-2">PREVIEW ONLY</span>
                      </div>
                      <button
                        onClick={() => setConfig(prev => ({
                          ...prev,
                          subject: { ...prev.subject, showOutline: !prev.subject.showOutline }
                        }))}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          config.subject.showOutline ? 'bg-gold-500' : 'bg-zinc-800'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                          config.subject.showOutline ? 'translate-x-5' : 'translate-x-0.5'
                        }`} />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-2">
                        <div className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Position X</span>
                          <span className="font-mono text-gold-300">{config.subject.positionX}%</span>
                        </div>
                        <input
                          type="range"
                          min="-50"
                          max="50"
                          value={config.subject.positionX}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            subject: { ...prev.subject, positionX: parseInt(e.target.value) }
                          }))}
                          className="w-full cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Position Y</span>
                          <span className="font-mono text-gold-300">{config.subject.positionY}%</span>
                        </div>
                        <input
                          type="range"
                          min="-50"
                          max="50"
                          value={config.subject.positionY}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            subject: { ...prev.subject, positionY: parseInt(e.target.value) }
                          }))}
                          className="w-full cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                      <div className="space-y-2">
                        <div className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Width</span>
                          <span className="font-mono text-gold-300">{config.subject.width}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={config.subject.width}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            subject: { ...prev.subject, width: parseInt(e.target.value) }
                          }))}
                          className="w-full cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Height</span>
                          <span className="font-mono text-gold-300">{config.subject.height}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={config.subject.height}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            subject: { ...prev.subject, height: parseInt(e.target.value) }
                          }))}
                          className="w-full cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Dots on subject</span>
                          <span className="font-mono text-gold-300">{config.subject.onSubjectDots}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={config.subject.onSubjectDots}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            subject: { ...prev.subject, onSubjectDots: parseInt(e.target.value) }
                          }))}
                          className="w-full cursor-pointer"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* SECTION 04: STYLE & HALFTONE */}
          {/* ======================================================== */}
          <div className={`glass-panel rounded-2xl overflow-hidden transition-all ${mobileTab !== 'style' ? 'hidden lg:block' : ''}`}>
            <div 
              onClick={() => toggleSection('style')}
              className="p-5 flex items-center justify-between cursor-pointer border-b border-white/[0.06] hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-gold-300">04</span>
                <span className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                  Style & Frame
                </span>
              </div>
              <button className="text-zinc-400 hover:text-gold-200">
                {collapsed.style ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!collapsed.style && (
              <div className="p-5 space-y-5">
                {/* Frame Style (Clean / Minimal / STAMP) */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
                    Frame Style
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['stamp', 'none', 'minimal'] as const).map((frame) => (
                      <button
                        key={frame}
                        onClick={() => setConfig(prev => ({ ...prev, frameStyle: frame }))}
                        className={`py-2.5 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                          config.frameStyle === frame
                            ? 'dark-gold-glow-button font-bold text-gold-200 shadow-md'
                            : 'dark-gold-inactive-button'
                        }`}
                      >
                        {frame === 'stamp' ? 'Stamp' : frame === 'none' ? 'Clean' : 'Minimal'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dot Shape */}
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
                    Dot Shape
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['square', 'circle'] as const).map((shape) => (
                      <button
                        key={shape}
                        onClick={() => setConfig(prev => ({ ...prev, dotShape: shape }))}
                        className={`py-2 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                          config.dotShape === shape
                            ? 'dark-gold-glow-button font-bold text-gold-200'
                            : 'dark-gold-inactive-button'
                        }`}
                      >
                        {shape}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dot Scale */}
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-zinc-300 uppercase tracking-wider font-mono">
                      Dot Scale
                    </span>
                    <span className="font-mono font-bold text-gold-300">
                      {(config.dotScale * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.20"
                    max="0.50"
                    step="0.01"
                    value={config.dotScale}
                    onChange={(e) => setConfig(prev => ({ ...prev, dotScale: parseFloat(e.target.value) }))}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT PANEL: DESKTOP STICKY CANVAS PREVIEW & EXPORT (7 cols) */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 space-y-6 lg:sticky lg:top-8 self-start">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center shadow-[0_20px_50px_rgba(0,0,0,0.7)] border border-gold-metallic/30 relative overflow-hidden group">
            {/* Ambient Gold Glow behind canvas */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gold-500/15 blur-[100px] pointer-events-none rounded-full" />

            {/* Live Camera Scannability Indicator */}
            <div className="w-full flex items-center justify-between mb-4 relative z-10">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold font-accent bg-gold-500/15 border border-gold-metallic/40 text-gold-300 shadow-[0_0_12px_rgba(229,184,88,0.25)]">
                  <Check className="w-4 h-4 text-gold-metallic" />
                  {scanStatus.score}% {scanStatus.message}
                </span>
              </div>

              <span className="text-xs font-mono text-gold-300">
                1024 × 1024 px
              </span>
            </div>

            {/* Interactive Canvas Container with Drag-to-Pan */}
            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className={`relative z-10 w-full max-w-[460px] aspect-square rounded-2xl overflow-hidden border-2 border-gold-metallic/40 bg-white shadow-[0_25px_60px_rgba(0,0,0,0.8)] transition-all cursor-${isDraggingCanvas ? 'grabbing' : 'grab'}`}
              title="Click and drag to reposition background photo"
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain block select-none pointer-events-none"
              />
            </div>

            {/* Multi-Resolution Selector & Export Actions */}
            <div className="relative z-10 w-full space-y-3 mt-5 pt-3 border-t border-white/[0.08]">
              {/* Resolution Pill Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="font-mono text-zinc-400 font-semibold uppercase">Export Resolution</span>
                <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-gold-metallic/20">
                  {([
                    { scale: 1, label: '1024px (1x)' },
                    { scale: 2, label: '2048px (2x)' },
                    { scale: 4, label: '4x' },
                    { scale: 6, label: '6x' },
                    { scale: 8, label: '8x' }
                  ] as const).map(({ scale, label }) => (
                    <button
                      key={scale}
                      onClick={() => setDownloadScale(scale)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer ${
                        downloadScale === scale
                          ? 'dark-gold-glow-button text-gold-200'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <button
                  onClick={handleDownloadPNG}
                  disabled={isExporting}
                  className="py-3 px-4 rounded-xl dark-gold-glow-button text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <Download className="w-4 h-4 text-gold-metallic" />
                  {isExporting ? 'Generating...' : `PNG (${downloadScale * 1024}px)`}
                </button>

                <button
                  onClick={handleDownloadSVG}
                  className="py-3 px-4 rounded-xl dark-gold-inactive-button text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 text-gold-300" />
                  Vector SVG
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="col-span-2 sm:col-span-1 py-3 px-4 rounded-xl glass-button-primary text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving...' : 'Publish'}
                </button>
              </div>

              {saveError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
