
export type ParticleShape = 'circle' | 'square' | 'diamond';
export type Language = 'zh' | 'en';

export type ColorScheme = 
  | 'original' 
  | 'cyberpunk' 
  | 'matrix' 
  | 'golden' 
  | 'ocean' 
  | 'inferno' 
  | 'vaporwave' 
  | 'arctic' 
  | 'monochrome' 
  | 'sepia' 
  | 'blueprint'
  | 'coolblack';

export type BackgroundColor = 'dark' | 'light' | 'transparent';

export interface ParticleConfig {
  size: number;
  density: number; // Step size (smaller is denser)
  depth: number;   // Z-axis displacement strength
  xDepth: number;  // X-axis displacement strength (New)
  opacity: number;
  saturation: number; // Color intensity booster
  shape: ParticleShape;
  focus: number; // Depth of field focus distance
  aperture: number; // Depth of field blur strength
  threshold: number; // Alpha threshold for transparency
  colorScheme: ColorScheme; // New: Color palette
  backgroundColor: BackgroundColor; // New: Background setting
}

export interface ProcessedData {
  positions: Float32Array;
  colors: Float32Array;
  width: number;
  height: number;
}
