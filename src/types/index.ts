export type QRType = 'dynamic_url' | 'static_url' | 'static_text' | 'wifi';

export type ColorFilterMode = 'original' | 'grayscale' | 'duotone';
export type DotShape = 'circle' | 'square' | 'rounded' | 'diamond';
export type FinderStyle = 'square' | 'rounded' | 'dot';
export type FrameStyle = 'none' | 'minimal' | 'stamp';
export type SubjectAreaType = 'ellipse' | 'rectangle' | 'off';

export interface SubjectMaskConfig {
  area: SubjectAreaType; // 'ellipse' | 'rectangle' | 'off'
  showOutline: boolean;
  positionX: number; // -50% to +50%, default 0%
  positionY: number; // -50% to +50%, default 8%
  width: number; // 10% to 100%, default 58%
  height: number; // 10% to 100%, default 80%
  softEdge: number; // 0% to 100%, default 35%
  onSubjectDots: number; // 10% to 100%, default 40% (dots get lighter/smaller)
  onBackgroundDots: number; // 50% to 100%, default 100%
  scanProtection: number; // 10% to 100%, default 50%
}

export interface StudioDesignConfig {
  // Halftone Dot Control
  dotScale: number; // 0.20 - 0.50 (default 0.34)
  dotShape: DotShape; // 'circle' | 'square'
  dotDarkColor: string; // default #000000
  dotLightColor: string; // default #ffffff

  // Structural Modules
  finderStyle: FinderStyle; // 'square' | 'rounded' | 'dot'
  finderColor: string; // default #000000
  bgColor: string; // default #ffffff
  margin: number; // quiet zone in cells (default 3)

  // Frame Styles
  frameStyle: FrameStyle; // 'none' | 'minimal' | 'stamp'
  frameText: string; // e.g. "SCAN ME"

  // Image Processing & Positioning
  backgroundImage: string | null;
  imageColorMode: ColorFilterMode; // 'original' | 'grayscale' | 'duotone'
  imageContrast: number; // -100 to +100 (default 0)
  imageBrightness: number; // -100 to +100 (default 0)
  imageSharpness: number; // 0 to 100 (default 0)
  duotoneDark: string; // hex (default #000000)
  duotoneLight: string; // hex (default #ffffff)
  imageZoom: number; // 0.5 to 3.0 (default 1.0)
  imagePanX: number; // -100% to +100% (Position X)
  imagePanY: number; // -100% to +100% (Position Y)

  // Subject Area Mask (Visual Codes Studio Subject Feature)
  subject: SubjectMaskConfig;

  // Readability
  errorCorrectionLevel: 'H'; // Mandatory 'H'

  // Backward compatibility aliases
  colorMode?: 'grayscale' | 'color' | 'monochrome';
  eyeColor?: string;
  dotColor?: string;
  halftoneModulation?: boolean;
}

// Alias for backwards compatibility
export type HalftoneConfig = StudioDesignConfig;

export interface QRCodeRecord {
  id: string;
  user_id?: string | null;
  title: string;
  slug: string;
  target_url: string;
  type: QRType;
  design_config: StudioDesignConfig;
  image_preview?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  total_scans?: number;

  // Compatibility aliases
  qr_type?: QRType;
  qr_config_json?: StudioDesignConfig;
}

export interface ScanLog {
  id?: number | string;
  qr_id: string;
  scanned_at: string;
  user_agent?: string;
  device_type: 'mobile' | 'tablet' | 'desktop' | 'unknown';
  os: string;
  browser: string;
  referrer?: string;
  country: string;
  city?: string;
}

export interface AnalyticsSummary {
  totalScans: number;
  uniqueVisitors: number;
  mobilePercentage: number;
  topDevice: string;
  topOS: string;
  topBrowser: string;
  chartData: { date: string; scans: number }[];
  osBreakdown: { name: string; count: number }[];
  deviceBreakdown: { name: string; count: number }[];
  browserBreakdown: { name: string; count: number }[];
  recentLogs: ScanLog[];
}

export interface AuthUser {
  email: string;
  name: string;
  role: 'admin' | 'guest';
}
