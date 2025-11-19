
import { ProcessedData, ColorScheme } from '../types';

// Reduced max dimension to handle multiple images efficiently without crashing
const MAX_DIMENSION = 600;
const GAP = 60; // Spacing between images in 3D space

// --- Color Palette Definitions ---
type Palette = { [key: number]: number[] }; // Simplified gradient map (0.0 to 1.0)

const PALETTES: Record<string, string[]> = {
  // Format: [Darkest Color, ... , Lightest Color] in Hex
  cyberpunk: ['#000000', '#2de2e6', '#ff00ff', '#f6019d'], // Black -> Cyan -> Magenta
  matrix: ['#000000', '#003b00', '#008f11', '#00ff41'], // Black -> Matrix Green
  golden: ['#000000', '#5e3e18', '#d4af37', '#ffdf00'], // Black -> Gold
  ocean: ['#000510', '#023e8a', '#00b4d8', '#caf0f8'], // Deep Blue -> Light Blue
  inferno: ['#000000', '#7f0000', '#ff4500', '#ffff00'], // Black -> Red -> Yellow
  vaporwave: ['#240046', '#7b2cbf', '#c77dff', '#e0aaff'], // Deep Purple -> Pink
  arctic: ['#011f4b', '#03396c', '#005b96', '#6497b1', '#b3cde0'], // Dark Blue -> Ice
  monochrome: ['#000000', '#ffffff'], // Black -> White
  sepia: ['#2e1d12', '#704214', '#c2b280', '#e3dac9'], // Brown -> Beige
  blueprint: ['#001133', '#003399', '#0066cc', '#ffffff'], // Blueprint Blue -> White
  // Updated Cool Black: High contrast darks, ensuring visibility on white backgrounds.
  // Even the "lightest" parts are dark grey, creating a ink-like effect.
  coolblack: ['#000000', '#1a1a1a', '#2d2d2d', '#404040'], 
};

const hexToRgb = (hex: string) => {
  const bigint = parseInt(hex.replace('#', ''), 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
};

// Linear interpolation between two colors
const lerpColor = (c1: number[], c2: number[], t: number) => {
  return [
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t,
  ];
};

// Map brightness (0-1) to a color in the palette
const getPaletteColor = (brightness: number, scheme: string): [number, number, number] => {
  const palette = PALETTES[scheme];
  if (!palette) return [brightness * 255, brightness * 255, brightness * 255];

  // Map 0-1 to the palette array indices
  const scaled = brightness * (palette.length - 1);
  const idx = Math.floor(scaled);
  const t = scaled - idx;

  if (idx >= palette.length - 1) {
    const rgb = hexToRgb(palette[palette.length - 1]);
    return [rgb[0], rgb[1], rgb[2]];
  }

  const c1 = hexToRgb(palette[idx]);
  const c2 = hexToRgb(palette[idx + 1]);
  
  return lerpColor(c1, c2, t) as [number, number, number];
};


const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Only apply crossOrigin to http/https URLs to avoid issues with local base64 data
    if (src.startsWith('http')) {
      img.crossOrigin = "Anonymous";
      // Add timestamp to prevent caching issues with CORS
      const symbol = src.includes('?') ? '&' : '?';
      img.src = `${src}${symbol}t=${Date.now()}`;
    } else {
      img.src = src;
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load image: ${src}`));
  });
};

// Helper to draw rich 3D-optimized text
const drawRichText = (
  ctx: CanvasRenderingContext2D, 
  text: string, 
  x: number, 
  y: number, 
  fontSize: number
) => {
    ctx.save();
    ctx.font = `bold ${fontSize}px "Inter", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 1. Depth Gradient (Top to Bottom)
    // Makes top of letters slightly darker than bottom to simulate tilt/curve
    const gradient = ctx.createLinearGradient(x, y - fontSize/2, x, y + fontSize/2);
    gradient.addColorStop(0, '#cccccc'); // Slightly darker top
    gradient.addColorStop(0.5, '#ffffff'); // Pure white middle
    gradient.addColorStop(1, '#e0e0e0'); // Slightly darker bottom
    ctx.fillStyle = gradient;

    // 2. Shadow for "Lift" (optional, keeps it separate from background)
    ctx.shadowColor = 'rgba(0,0,0,1)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    ctx.fillText(text, x, y);

    // 3. Noise Overlay for Texture (Simulates concrete/stone)
    // We do this by drawing the text again with a pattern composed operation if we wanted to,
    // but for performance, let's keep it simple or use simple noise pixels in main loop.
    // Here we just ensure high brightness for max height.
    
    ctx.restore();
};

export const generateTextImage = (text: string): string => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const fontSize = 300;
  ctx.font = `bold ${fontSize}px "Inter", "Microsoft YaHei", sans-serif`;
  const metrics = ctx.measureText(text);
  const textWidth = metrics.width;
  
  canvas.width = Math.max(800, textWidth + 100);
  canvas.height = fontSize * 2.5; // Increased height for gradient room
  
  const ctxFinal = canvas.getContext('2d');
  if (!ctxFinal) return '';

  // Black BG
  ctxFinal.fillStyle = '#000000';
  ctxFinal.fillRect(0, 0, canvas.width, canvas.height);

  drawRichText(ctxFinal, text, canvas.width / 2, canvas.height / 2, fontSize);

  return canvas.toDataURL('image/png');
};

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // 0.0 to 1.0 (relative to canvas width)
  y: number; // 0.0 to 1.0 (relative to canvas height)
  fontSize: number; // relative scale
}

export const generateCompositeImage = async (
  baseImageSrc: string, 
  overlays: TextOverlay[]
): Promise<string> => {
  const img = await loadImage(baseImageSrc);
  const canvas = document.createElement('canvas');
  
  // Use reasonable processing size, but keep detail
  const maxWidth = 1024;
  let width = img.width;
  let height = img.height;
  
  if (width > maxWidth) {
    const ratio = maxWidth / width;
    width = maxWidth;
    height = Math.floor(height * ratio);
  }

  canvas.width = width;
  canvas.height = height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return baseImageSrc;

  // Draw Background
  ctx.drawImage(img, 0, 0, width, height);

  // Draw Overlays
  overlays.forEach(layer => {
    // Calculate absolute position
    const x = layer.x * width;
    const y = layer.y * height;
    // Base font size relative to image width (e.g., 10% of width)
    const fontSize = width * 0.15; 
    
    drawRichText(ctx, layer.text, x, y, fontSize);
  });

  return canvas.toDataURL('image/png');
};

export const processImagesToParticles = async (
  imageSrcs: string[],
  step: number = 4, 
  depthMultiplier: number = 50,
  xDepthMultiplier: number = 0, 
  saturation: number = 1.0,
  threshold: number = 20, 
  colorScheme: ColorScheme = 'original'
): Promise<ProcessedData> => {
  try {
    if (!imageSrcs || imageSrcs.length === 0) {
      throw new Error("No images provided");
    }

    // 1. Load all images in parallel
    const images = await Promise.all(imageSrcs.map(src => loadImage(src)));
    
    interface ImageMeta {
      img: HTMLImageElement;
      width: number;
      height: number;
      xOffset: number;
    }

    // 2. Calculate Dimensions & Layout
    const metas: ImageMeta[] = [];
    let totalWidth = 0;
    let maxHeight = 0;

    for (const img of images) {
      let w = img.width;
      let h = img.height;

      // Resize logic to prevent massive particle counts
      if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
        w = Math.floor(w * ratio);
        h = Math.floor(h * ratio);
      }
      
      // Ensure minimum 1x1
      w = Math.max(1, w);
      h = Math.max(1, h);

      metas.push({
        img,
        width: w,
        height: h,
        xOffset: 0 // Placeholder, calculated below
      });

      totalWidth += w;
      maxHeight = Math.max(maxHeight, h);
    }

    // Add gaps between images
    if (metas.length > 1) {
      totalWidth += (metas.length - 1) * GAP;
    }

    // Calculate X offsets to center the entire group at (0,0,0)
    let currentX = -totalWidth / 2;
    for (const meta of metas) {
      // Align image center to current position
      meta.xOffset = currentX + (meta.width / 2);
      currentX += meta.width + GAP;
    }

    // 3. Generate Particles
    const positions: number[] = [];
    const colors: number[] = [];
    const volumeNoise = 5.0; 

    // Shared canvas for processing
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) throw new Error("Canvas context not available");

    for (const meta of metas) {
      canvas.width = meta.width;
      canvas.height = meta.height;
      
      // Clear with transparent black to ensure clean slate for PNGs
      ctx.clearRect(0, 0, meta.width, meta.height);
      try {
        ctx.drawImage(meta.img, 0, 0, meta.width, meta.height);
        var imageData = ctx.getImageData(0, 0, meta.width, meta.height).data;
      } catch (e) {
        console.error("Canvas Security Error (CORS):", e);
        throw new Error("Failed to read image data. Possible CORS issue.");
      }

      // Center offsets relative to the specific image's center
      const cx = meta.width / 2;
      const cy = meta.height / 2;

      // Ensure step is valid
      const safeStep = Math.max(0.1, step);

      for (let y = 0; y < meta.height; y += safeStep) {
        for (let x = 0; x < meta.width; x += safeStep) {
          // Map float x,y to integer image data index
          const pixelX = Math.floor(x);
          const pixelY = Math.floor(y);
          
          const i = (pixelY * meta.width + pixelX) * 4;
          
          // Bounds check
          if (i + 3 >= imageData.length) continue;

          const a = imageData[i + 3];
          
          const rOriginal = imageData[i];
          const gOriginal = imageData[i + 1];
          const bOriginal = imageData[i + 2];

          const brightness = (0.299 * rOriginal + 0.587 * gOriginal + 0.114 * bOriginal) / 255;
          
          // If fully transparent, skip
          if (a < threshold) continue;
          
          // Skip very dark pixels if they seem like background (except if using CoolBlack or similar dark schemes)
          if (a >= threshold && brightness < 0.05 && threshold > 5) continue;

          // --- Position Calculation ---
          
          // X Displacement (New)
          const xDisplacement = (brightness - 0.5) * xDepthMultiplier;
          const posX = ((x - cx) + meta.xOffset) + xDisplacement;
          
          const posY = -(y - cy); // Invert Y for 3D world space
          
          // Z Displacement with Gradient awareness
          // We add noise based on position to create granular texture
          const posNoise = (Math.random() - 0.5) * volumeNoise;
          
          // Enhance depth perception: Brighter = closer
          const posZ = ((brightness - 0.5) * depthMultiplier) + posNoise;

          positions.push(posX, posY, posZ);

          // --- Color Calculation ---
          let finalR, finalG, finalB;

          if (colorScheme === 'original') {
             // Apply Saturation Boost to original colors
            let sr = rOriginal / 255;
            let sg = gOriginal / 255;
            let sb = bOriginal / 255;
            const lum = brightness; // already normalized 0-1
            
            sr = lum + (sr - lum) * saturation;
            sg = lum + (sg - lum) * saturation;
            sb = lum + (sb - lum) * saturation;
            
            finalR = sr;
            finalG = sg;
            finalB = sb;
          } else {
            // Use Palette Mapping
            // Add some noise to the brightness used for lookup to create color variation in flat areas
            const noisyBrightness = Math.min(1, Math.max(0, brightness + (Math.random() - 0.5) * 0.05));
            const [pr, pg, pb] = getPaletteColor(noisyBrightness, colorScheme);
            finalR = pr / 255;
            finalG = pg / 255;
            finalB = pb / 255;
          }

          colors.push(finalR, finalG, finalB);
        }
      }
    }

    return {
      positions: new Float32Array(positions),
      colors: new Float32Array(colors),
      width: totalWidth,
      height: maxHeight
    };

  } catch (error) {
    console.error("Image processing failed:", error);
    throw error;
  }
};
