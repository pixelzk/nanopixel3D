
import React, { useState, useEffect, useCallback, useRef } from 'react';
import ParticleScene from './components/ParticleScene';
import Controls from './components/Controls';
import ContextMenu from './components/ContextMenu';
import { ParticleConfig, ProcessedData, Language } from './types';
import { processImagesToParticles, generateTextImage } from './utils/imageProcessing';
import { exportToPLY } from './utils/exporters';

// Generate a local default image to avoid CORS issues on deployment
const generateDefaultImage = () => {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Professional Gradient Background
  const gradient = ctx.createLinearGradient(0, 0, 800, 600);
  gradient.addColorStop(0, '#0f172a'); // Slate 900
  gradient.addColorStop(1, '#334155'); // Slate 700
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 800, 600);

  // Technical Grid Pattern
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  const step = 40;
  for (let x = 0; x <= 800; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke();
  }
  for (let y = 0; y <= 600; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(800, y); ctx.stroke();
  }

  // Typography
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 120px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 30;
  ctx.fillText('NANO', 400, 240);
  
  ctx.fillStyle = '#60a5fa'; // Blue 400
  ctx.fillText('PIXEL', 400, 360);

  ctx.font = '20px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.shadowBlur = 0;
  ctx.fillText('DROP IMAGE TO BEGIN', 400, 450);

  return canvas.toDataURL('image/png');
};

const DEFAULT_IMAGE = generateDefaultImage();

const App: React.FC = () => {
  const [config, setConfig] = useState<ParticleConfig>({
    size: 1.5,       
    density: 3,      
    depth: 400, // Increased default depth      
    xDepth: 0,  // New X-axis depth parameter
    opacity: 0.85,
    saturation: 1.2,
    shape: 'circle',
    focus: 0.0,      
    aperture: 3.0,
    threshold: 20,
    colorScheme: 'original', // Default color scheme
    backgroundColor: 'dark' // Default background
  });

  const [particleData, setParticleData] = useState<ProcessedData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentImages, setCurrentImages] = useState<string[]>([DEFAULT_IMAGE]);
  const [isUIVisible, setIsUIVisible] = useState(true);
  const [lang, setLang] = useState<Language>('zh'); // Default to Chinese
  
  // Ref to access scene methods (like SVG export which needs camera)
  const exportRef = useRef<{ exportSVG?: () => void }>({});

  // Context Menu State
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0 });

  // Core processing logic
  const handleProcessImages = useCallback(async (srcs: string[], cfg: ParticleConfig) => {
    setIsProcessing(true);
    try {
      const data = await processImagesToParticles(
        srcs, 
        cfg.density, 
        cfg.depth,
        cfg.xDepth, // Pass xDepth
        cfg.saturation,
        cfg.threshold,
        cfg.colorScheme 
      );
      setParticleData(data);
    } catch (error) {
      console.error("Failed to process images:", error);
      alert(lang === 'zh' ? "图片处理失败，请确保文件格式正确" : "Failed to process images.");
    } finally {
      setIsProcessing(false);
    }
  }, [lang]);

  // Debounce processing when config changes
  useEffect(() => {
    const timer = setTimeout(() => {
      handleProcessImages(currentImages, config);
    }, 300); 

    return () => clearTimeout(timer);
  }, [
    currentImages, 
    config.density, 
    config.depth,
    config.xDepth, // Trigger re-process on xDepth change
    config.saturation, 
    config.threshold, 
    config.colorScheme, 
    handleProcessImages
  ]);

  const handleUpload = (files: File[]) => {
    Promise.all(
      files.map(file => new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      }))
    ).then(images => {
      setCurrentImages(images);
    });
  };

  const handleTextSubmit = (text: string) => {
    const textImage = generateTextImage(text);
    if (textImage) {
        setCurrentImages([textImage]);
        // Reset to 'coolblack' for text if current is original, as text is usually white on black
        if (config.colorScheme === 'original') {
            setConfig(prev => ({ ...prev, colorScheme: 'coolblack', threshold: 100 }));
        }
    }
  };

  // Global shortcuts (N for UI toggle)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      
      if (e.key.toLowerCase() === 'n') {
        setIsUIVisible(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Context Menu Handlers
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY
    });
  };

  const handleScreenshot = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = 'nanopixel-scene.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  const triggerResetView = () => {
    // Simulate key press for '0' to trigger reset in BlenderShortcuts component
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '0' }));
  };

  const handleExportSVG = () => {
    if (exportRef.current?.exportSVG) {
      exportRef.current.exportSVG();
    }
  };

  const handleExportPLY = () => {
    if (particleData) {
      exportToPLY(particleData);
    }
  };

  return (
    <div 
      className="w-screen h-screen overflow-hidden font-sans antialiased selection:bg-blue-500/30 bg-black relative"
      onContextMenu={handleContextMenu}
    >
      <ParticleScene 
        data={particleData} 
        config={config} 
        exportRef={exportRef}
      />
      
      <Controls 
        config={config} 
        setConfig={setConfig} 
        onUpload={handleUpload}
        onTextSubmit={handleTextSubmit}
        isProcessing={isProcessing}
        isVisible={isUIVisible}
        setIsVisible={setIsUIVisible}
        lang={lang}
        setLang={setLang}
        onExportSVG={handleExportSVG}
        onExportPLY={handleExportPLY}
      />
      
      {/* Full Screen Loading Overlay */}
      {isProcessing && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300">
          <div className="relative w-16 h-16 mb-6">
            <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
            <div className="absolute inset-2 border-4 border-cyan-400/20 rounded-full"></div>
            <div className="absolute inset-2 border-4 border-cyan-400 rounded-full border-b-transparent animate-spin [animation-direction:reverse]"></div>
          </div>
          <div className="text-blue-400 font-mono tracking-[0.2em] text-sm animate-pulse">
             {lang === 'zh' ? '粒子矩阵计算中...' : 'PROCESSING MATRIX...'}
          </div>
        </div>
      )}

      <ContextMenu 
        x={contextMenu.x}
        y={contextMenu.y}
        visible={contextMenu.visible}
        onClose={() => setContextMenu(prev => ({ ...prev, visible: false }))}
        onResetView={triggerResetView}
        onToggleUI={() => setIsUIVisible(prev => !prev)}
        onScreenshot={handleScreenshot}
        lang={lang}
      />
    </div>
  );
};

export default App;
