import { renderHalftoneQR, exportToSVG } from '../utils/qrHalftoneEngine';
import { StudioDesignConfig } from '../types';

export interface GenerateQRRequest {
  text: string;
  backgroundImage?: string;
  dotScale?: number;
  dotShape?: 'circle' | 'square';
  finderStyle?: 'square' | 'rounded' | 'dot';
  frameStyle?: 'none' | 'minimal' | 'stamp';
  resolution?: number;
  colorMode?: 'original' | 'grayscale' | 'duotone';
  contrast?: number;
  brightness?: number;
  subject?: {
    area?: 'ellipse' | 'rectangle' | 'off';
    positionX?: number;
    positionY?: number;
    width?: number;
    height?: number;
    softEdge?: number;
    onSubjectDots?: number;
    onBackgroundDots?: number;
  };
}

export interface GenerateQRResponse {
  success: boolean;
  base64PNG: string;
  svgString: string;
  resolution: number;
  error?: string;
}

/**
 * Public Programmatic API Engine
 * Allows generating visual & halftone QR codes programmatically
 */
export async function generateVisualQR(
  options: GenerateQRRequest
): Promise<GenerateQRResponse> {
  const resolution = options.resolution || 1024;

  const config: StudioDesignConfig = {
    dotScale: options.dotScale ?? 0.34,
    dotShape: options.dotShape ?? 'square',
    dotDarkColor: '#000000',
    dotLightColor: '#ffffff',
    finderStyle: options.finderStyle ?? 'square',
    finderColor: '#000000',
    bgColor: '#ffffff',
    margin: options.frameStyle === 'stamp' ? 5 : 3,
    frameStyle: options.frameStyle ?? 'none',
    frameText: 'SCAN ME',
    backgroundImage: options.backgroundImage ?? null,
    imageColorMode: options.colorMode ?? 'original',
    imageContrast: options.contrast ?? 15,
    imageBrightness: options.brightness ?? 5,
    imageSharpness: 20,
    duotoneDark: '#0f172a',
    duotoneLight: '#e5b858',
    imageZoom: 1.05,
    imagePanX: 0,
    imagePanY: 0,
    subject: {
      area: options.subject?.area ?? 'ellipse',
      showOutline: false,
      positionX: options.subject?.positionX ?? 0,
      positionY: options.subject?.positionY ?? 8,
      width: options.subject?.width ?? 58,
      height: options.subject?.height ?? 80,
      softEdge: options.subject?.softEdge ?? 35,
      onSubjectDots: options.subject?.onSubjectDots ?? 40,
      onBackgroundDots: options.subject?.onBackgroundDots ?? 100,
      scanProtection: 50
    },
    errorCorrectionLevel: 'H'
  };

  try {
    const canvas = document.createElement('canvas');
    canvas.width = resolution;
    canvas.height = resolution;

    await renderHalftoneQR(canvas, options.text, config, resolution, true);
    const base64PNG = canvas.toDataURL('image/png', 1.0);
    const svgString = exportToSVG(options.text, config, resolution);

    return {
      success: true,
      base64PNG,
      svgString,
      resolution
    };
  } catch (err: any) {
    return {
      success: false,
      base64PNG: '',
      svgString: '',
      resolution,
      error: err?.message || String(err)
    };
  }
}
