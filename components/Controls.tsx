
import React, { useState, useRef, useEffect } from 'react';
import { ParticleConfig, ParticleShape, Language, ColorScheme, BackgroundColor } from '../types';
import { translations } from '../utils/translations';
import { Upload, Settings, Zap, ChevronLeft, Circle, Square, Diamond, Camera, Command, Globe, Download, FileBox, Eraser, Palette, Move3d, RotateCcw, Type, Image as ImageIcon, Play, Plus, X, Move, Share2, Twitter, Facebook, Link2, Check } from 'lucide-react';
import { generateCompositeImage, TextOverlay } from '../utils/imageProcessing';

interface ControlsProps {
  config: ParticleConfig;
  setConfig: React.Dispatch<React.SetStateAction<ParticleConfig>>;
  onUpload: (files: File[]) => void;
  onTextSubmit: (text: string) => void;
  isProcessing: boolean;
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  onExportSVG: () => void;
  onExportPLY: () => void;
}

const Controls: React.FC<ControlsProps> = ({ 
  config, 
  setConfig, 
  onUpload, 
  onTextSubmit,
  isProcessing,
  isVisible,
  setIsVisible,
  lang,
  setLang,
  onExportSVG,
  onExportPLY
}) => {
  const t = translations[lang];
  const [isDragging, setIsDragging] = useState(false);
  const [inputMode, setInputMode] = useState<'image' | 'text'>('image');
  
  // Composition State
  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
  const [newText, setNewText] = useState('');
  
  // Ref for drag calculations
  const previewRef = useRef<HTMLDivElement>(null);
  const [dragTarget, setDragTarget] = useState<string | null>(null);

  // Share State
  const [showShare, setShowShare] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = (files: File[]) => {
    const file = files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const res = e.target?.result as string;
            setBaseImage(res);
            setOverlays([]); // Clear old text when new image loads
            // Also immediately update the scene with raw image
            onUpload([file]); 
        };
        reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (isProcessing) return;

    const files = Array.from(e.dataTransfer.files).filter((file) => 
      (file as File).type.startsWith('image/')
    ) as File[];

    if (files.length > 0) {
      processFiles(files);
      setInputMode('image');
    }
  };

  // Pure Text Mode Submit
  const handleGeneratePureText = () => {
    if (newText.trim()) {
      onTextSubmit(newText);
    }
  };

  // Composition Mode: Add Layer
  const handleAddLayer = () => {
    if (!newText.trim()) return;
    const newLayer: TextOverlay = {
        id: Date.now().toString(),
        text: newText,
        x: 0.5, // Center
        y: 0.5,
        fontSize: 0.15
    };
    setOverlays([...overlays, newLayer]);
    setNewText('');
    // Auto regenerate
    triggerCompositeUpdate([...overlays, newLayer]);
  };

  const removeLayer = (id: string) => {
    const updated = overlays.filter(o => o.id !== id);
    setOverlays(updated);
    triggerCompositeUpdate(updated);
  };

  const triggerCompositeUpdate = async (currentOverlays: TextOverlay[]) => {
      if (!baseImage) return;
      const compositeDataUrl = await generateCompositeImage(baseImage, currentOverlays);
      
      fetch(compositeDataUrl)
        .then(res => res.blob())
        .then(blob => {
            const file = new File([blob], "composite.png", { type: "image/png" });
            onUpload([file]);
        });
  };

  // Drag Logic for Overlays
  const handleOverlayDragStart = (e: React.MouseEvent, id: string) => {
      e.preventDefault();
      e.stopPropagation();
      setDragTarget(id);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (!dragTarget || !previewRef.current) return;
        
        const rect = previewRef.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        // Clamp
        const clampedX = Math.max(0, Math.min(1, x));
        const clampedY = Math.max(0, Math.min(1, y));

        setOverlays(prev => prev.map(o => 
            o.id === dragTarget ? { ...o, x: clampedX, y: clampedY } : o
        ));
    };

    const handleMouseUp = () => {
        if (dragTarget) {
            setDragTarget(null);
            // Update scene on drop
            triggerCompositeUpdate(overlays);
        }
    };

    if (dragTarget) {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragTarget, overlays, baseImage]); 

  const updateConfig = (key: keyof ParticleConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };
  
  const handleResetGeometry = () => {
    setConfig(prev => ({
        ...prev,
        size: 1.5,
        density: 3,
        depth: 400,
        xDepth: 0,
        threshold: 20
    }));
  };

  const handleShare = (platform: 'twitter' | 'facebook' | 'copy') => {
      const url = window.location.href;
      const text = lang === 'zh' ? '来看看这个超酷的3D粒子效果 NanoPixel 3D！' : 'Check out this amazing 3D particle effect on NanoPixel 3D!';
      
      if (platform === 'twitter') {
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
      } else if (platform === 'facebook') {
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
      } else if (platform === 'copy') {
          navigator.clipboard.writeText(url).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
          });
      }
  };

  const colorSchemes: ColorScheme[] = [
    'original', 'coolblack', 'cyberpunk', 'matrix', 'golden', 'ocean', 
    'inferno', 'vaporwave', 'arctic', 'monochrome', 'sepia', 'blueprint'
  ];

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="absolute top-6 left-6 p-3 bg-[#1a1a1a] border border-white/10 rounded-full text-white shadow-xl hover:bg-white/10 transition-all z-20 group"
        title={t.expand}
      >
        <Settings size={20} className="text-gray-400 group-hover:text-white group-hover:rotate-90 transition-transform duration-500" />
      </button>
    );
  }

  return (
    <div className="absolute top-0 left-0 h-full w-80 bg-[#0f0f0f]/95 border-r border-white/5 text-gray-200 z-20 flex flex-col shadow-[5px_0_30px_rgba(0,0,0,0.5)] backdrop-blur-sm font-mono text-xs">
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5 bg-[#141414]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-cyan-500 rounded flex items-center justify-center shadow-lg">
            <Zap size={16} className="text-white" fill="currentColor" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wider text-gray-100 font-sans">NANOPIXEL</h1>
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Engine v3.0</p>
          </div>
        </div>
        <button 
          onClick={() => setIsVisible(false)}
          className="p-1.5 hover:bg-white/5 rounded text-gray-500 hover:text-white transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent p-4 space-y-6">
        
        {/* Input Source Tabs */}
        <div className="flex bg-[#1a1a1a] rounded p-1 border border-white/5">
            <button
                onClick={() => setInputMode('image')}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-[10px] rounded transition-all ${
                    inputMode === 'image' ? 'bg-[#333] text-blue-400 shadow' : 'text-gray-500 hover:text-gray-300'
                }`}
            >
                <ImageIcon size={12} /> {t.mode.image}
            </button>
            <button
                onClick={() => setInputMode('text')}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-[10px] rounded transition-all ${
                    inputMode === 'text' ? 'bg-[#333] text-green-400 shadow' : 'text-gray-500 hover:text-gray-300'
                }`}
            >
                <Type size={12} /> {t.mode.text}
            </button>
        </div>

        {/* --- Mode: Image Composition --- */}
        {inputMode === 'image' && (
            <div className="space-y-3">
                {/* Preview / Upload Area */}
                <div 
                    ref={previewRef}
                    className="relative w-full aspect-[4/3] bg-[#111] border border-dashed border-white/10 rounded overflow-hidden group"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    {baseImage ? (
                        <>
                           <img src={baseImage} className="w-full h-full object-contain opacity-50 group-hover:opacity-100 transition-opacity" />
                           
                           {/* Render Draggable Overlays */}
                           {overlays.map(layer => (
                               <div
                                 key={layer.id}
                                 className="absolute cursor-move select-none text-white font-bold shadow-black drop-shadow-md hover:text-blue-400 transition-colors whitespace-nowrap"
                                 style={{
                                     left: `${layer.x * 100}%`,
                                     top: `${layer.y * 100}%`,
                                     transform: 'translate(-50%, -50%)',
                                     fontSize: '16px', // Relative visual size for preview
                                     textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                                 }}
                                 onMouseDown={(e) => handleOverlayDragStart(e, layer.id)}
                               >
                                   {layer.text}
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); removeLayer(layer.id); }}
                                     className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-3 h-3 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:scale-110"
                                   >
                                       <X size={8} />
                                   </button>
                               </div>
                           ))}

                           {/* Change Image Button overlay */}
                           <label className="absolute bottom-2 right-2 bg-black/50 hover:bg-blue-600 text-white p-1.5 rounded cursor-pointer transition-colors">
                               <Upload size={12} />
                               <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                           </label>
                        </>
                    ) : (
                        <label className={`flex flex-col items-center justify-center w-full h-full cursor-pointer transition-all ${isDragging ? 'bg-blue-500/10 border-blue-500' : 'hover:bg-[#222]'}`}>
                            <Upload size={24} className="text-gray-500 mb-2" />
                            <span className="text-[9px] text-gray-400">{t.upload.desc}</span>
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                        </label>
                    )}
                </div>
                
                {baseImage && (
                    <div className="bg-[#1a1a1a] p-2 rounded border border-white/5">
                        <p className="text-[9px] text-gray-500 mb-2 flex items-center gap-1">
                             <Move size={10} /> {t.textInput.dragTip}
                        </p>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={newText}
                                onChange={(e) => setNewText(e.target.value)}
                                placeholder={t.textInput.placeholder}
                                className="flex-1 bg-black/30 border border-white/10 rounded px-2 py-1.5 text-[10px] focus:outline-none focus:border-blue-500"
                                onKeyDown={(e) => e.key === 'Enter' && handleAddLayer()}
                            />
                            <button 
                                onClick={handleAddLayer}
                                disabled={!newText.trim()}
                                className="bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white px-3 py-1 rounded border border-blue-500/30 transition-all"
                            >
                                <Plus size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        )}

        {/* --- Mode: Pure Text --- */}
        {inputMode === 'text' && (
            <div className="space-y-2">
                <div className="relative">
                    <input
                        type="text"
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGeneratePureText()}
                        placeholder={t.textInput.placeholder}
                        className="w-full bg-[#1a1a1a] border border-white/10 rounded p-3 text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-green-500/50 transition-colors"
                        disabled={isProcessing}
                    />
                    {newText && (
                        <button 
                            onClick={() => setNewText('')}
                            className="absolute right-2 top-3 text-gray-600 hover:text-white"
                        >
                            <Eraser size={12} />
                        </button>
                    )}
                </div>
                <button
                    onClick={handleGeneratePureText}
                    disabled={!newText.trim() || isProcessing}
                    className="w-full bg-green-600/20 hover:bg-green-600/30 border border-green-500/20 text-green-400 py-2 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_15px_rgba(34,197,94,0.2)]"
                >
                   {isProcessing ? 'PROCESSING...' : <><Play size={12} fill="currentColor" /> {t.textInput.generate}</>}
                </button>
            </div>
        )}

        {/* Section: Geometry */}
        <div>
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-widest text-[10px]">
                    <Settings size={12} /> {t.geometry.title}
                </div>
                <button 
                    onClick={handleResetGeometry}
                    className="p-1.5 hover:bg-white/10 rounded-full text-gray-500 hover:text-blue-400 transition-colors group"
                    title={t.geometry.reset}
                >
                    <RotateCcw size={12} className="transition-transform duration-500 group-hover:-rotate-180" />
                </button>
            </div>
            
            <div className="space-y-4 pl-1">
                <ControlSlider 
                    label={t.geometry.density} 
                    value={config.density} 
                    onChange={(v) => updateConfig('density', v)} 
                    min={0.1} max={8} step={0.1} 
                    suffix="px"
                    invertColor
                />
                <ControlSlider 
                    label={t.geometry.size} 
                    value={config.size} 
                    onChange={(v) => updateConfig('size', v)} 
                    min={0.1} max={8} step={0.1} 
                />
                {/* Z Depth */}
                <ControlSlider 
                    label={t.geometry.depth} 
                    value={config.depth} 
                    onChange={(v) => updateConfig('depth', v)} 
                    min={0} max={4000} step={10} 
                    color="text-orange-400"
                />
                 {/* X Depth (New) */}
                 <ControlSlider 
                    label={t.geometry.xDepth} 
                    value={config.xDepth} 
                    onChange={(v) => updateConfig('xDepth', v)} 
                    min={0} max={2000} step={10} 
                    color="text-pink-400"
                    icon={<Move3d size={10} />}
                />
                <ControlSlider 
                    label={t.geometry.threshold} 
                    value={config.threshold} 
                    onChange={(v) => updateConfig('threshold', v)} 
                    min={0} max={255} step={1} 
                    color="text-red-400"
                    icon={<Eraser size={10} />}
                />
            </div>
        </div>

        <div className="h-px bg-white/5" />

        {/* Section: Appearance */}
        <div>
            <div className="flex items-center gap-2 mb-3 text-purple-400 font-bold uppercase tracking-widest text-[10px]">
                <Palette size={12} /> {t.appearance.title}
            </div>

            {/* Color Scheme Grid */}
            <div className="grid grid-cols-2 gap-1 mb-4">
                {colorSchemes.map(scheme => (
                    <button
                        key={scheme}
                        onClick={() => updateConfig('colorScheme', scheme)}
                        className={`text-[9px] py-1.5 px-2 rounded text-left transition-colors uppercase truncate ${
                            config.colorScheme === scheme 
                                ? 'bg-white/10 text-white font-bold border-l-2 border-purple-500' 
                                : 'text-gray-500 hover:bg-white/5 hover:text-gray-300'
                        }`}
                    >
                        {t.appearance.schemes[scheme]}
                    </button>
                ))}
            </div>

            {/* Background Switcher */}
            <div className="flex bg-[#222] rounded p-0.5 border border-white/5 mb-4">
                {(['dark', 'light', 'transparent'] as BackgroundColor[]).map((bg) => (
                  <button
                    key={bg}
                    onClick={() => updateConfig('backgroundColor', bg)}
                    className={`flex-1 py-1 text-[9px] rounded transition-all uppercase ${
                      config.backgroundColor === bg
                        ? 'bg-[#444] text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-300'
                    }`}
                  >
                    {t.appearance.backgrounds[bg]}
                  </button>
                ))}
            </div>

            {/* Shape Toggles */}
            <div className="flex gap-1">
                 {(['circle', 'square', 'diamond'] as ParticleShape[]).map((shape) => (
                    <button
                        key={shape}
                        onClick={() => updateConfig('shape', shape)}
                        className={`flex-1 flex items-center justify-center py-2 rounded border border-transparent transition-all ${
                            config.shape === shape
                                ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                                : 'bg-[#1a1a1a] text-gray-500 hover:bg-[#222]'
                        }`}
                        title={shape}
                    >
                        {shape === 'circle' && <Circle size={14} />}
                        {shape === 'square' && <Square size={14} />}
                        {shape === 'diamond' && <Diamond size={14} />}
                    </button>
                 ))}
            </div>
        </div>

        <div className="h-px bg-white/5" />

        {/* Section: Optics */}
        <div>
             <div className="flex items-center gap-2 mb-3 text-green-400 font-bold uppercase tracking-widest text-[10px]">
                <Camera size={12} /> {t.optics.title}
            </div>
             <div className="space-y-4 pl-1">
                <ControlSlider 
                    label={t.optics.focus} 
                    value={config.focus} 
                    onChange={(v) => updateConfig('focus', v)} 
                    min={0} max={1} step={0.01} 
                    color="text-green-400"
                />
                <ControlSlider 
                    label={t.optics.aperture} 
                    value={config.aperture} 
                    onChange={(v) => updateConfig('aperture', v)} 
                    min={0} max={10} step={0.1} 
                    color="text-green-400"
                />
             </div>
        </div>

      </div>

      {/* Footer / Actions */}
      <div className="p-4 border-t border-white/5 bg-[#141414] space-y-3">
        <div className="grid grid-cols-2 gap-2">
             <ActionBtn icon={<Download size={14} />} label={t.export.svg} onClick={onExportSVG} />
             <ActionBtn icon={<FileBox size={14} />} label={t.export.ply} onClick={onExportPLY} />
        </div>
        
        {/* Share Button */}
        <div className="relative z-10">
            <button 
                onClick={() => setShowShare(!showShare)}
                className={`w-full flex items-center justify-center gap-2 p-2 rounded text-[10px] uppercase tracking-wide transition-all ${showShare ? 'bg-white/10 text-white' : 'bg-[#222] text-gray-300 hover:bg-[#333] hover:text-white border border-white/5 hover:border-white/10'}`}
            >
                <Share2 size={14} /> {t.share.title}
            </button>

            {/* Expandable Share Menu */}
            <div className={`absolute bottom-full left-0 w-full mb-2 bg-[#1a1a1a] border border-white/10 rounded overflow-hidden transition-all duration-300 origin-bottom ${showShare ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2 pointer-events-none'}`}>
                 <div className="grid grid-cols-3 p-1 gap-1">
                    <button 
                        onClick={() => handleShare('twitter')}
                        className="flex flex-col items-center justify-center gap-1 py-2 hover:bg-blue-500/20 hover:text-blue-400 rounded transition-colors text-[9px] text-gray-400"
                    >
                        <Twitter size={16} /> Twitter
                    </button>
                    <button 
                        onClick={() => handleShare('facebook')}
                        className="flex flex-col items-center justify-center gap-1 py-2 hover:bg-blue-600/20 hover:text-blue-500 rounded transition-colors text-[9px] text-gray-400"
                    >
                        <Facebook size={16} /> Facebook
                    </button>
                    <button 
                        onClick={() => handleShare('copy')}
                        className="flex flex-col items-center justify-center gap-1 py-2 hover:bg-green-500/20 hover:text-green-400 rounded transition-colors text-[9px] text-gray-400"
                    >
                        {copied ? <Check size={16} className="text-green-400" /> : <Link2 size={16} />}
                        {copied ? t.share.copied : t.share.copy}
                    </button>
                 </div>
            </div>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-white/5">
            <button
                onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
                className="text-[9px] text-gray-500 hover:text-white flex items-center gap-1"
            >
                <Globe size={10} /> {lang.toUpperCase()}
            </button>
             <div className="text-[9px] text-gray-600 flex items-center gap-2">
                <span className="bg-[#222] px-1 rounded">N: UI</span>
                <span className="bg-[#222] px-1 rounded">0: RESET</span>
            </div>
        </div>
      </div>
    </div>
  );
};

// --- Sub-Components for cleaner code ---

const ControlSlider = ({ 
    label, value, onChange, min, max, step, suffix = '', color = 'text-gray-300', icon = null, invertColor = false
}: any) => (
    <div className="group">
        <div className="flex justify-between items-center mb-1.5">
            <div className="flex items-center gap-1.5 text-gray-400">
                {icon}
                <span className="text-[10px] uppercase font-medium">{label}</span>
            </div>
            <span className={`text-[10px] font-mono ${color}`}>{value.toFixed(step < 1 ? 2 : 0)}{suffix}</span>
        </div>
        <div className="relative h-1.5 bg-[#222] rounded-full overflow-hidden">
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div 
                className={`h-full rounded-full ${invertColor ? 'bg-gray-500' : 'bg-blue-500'} transition-all duration-100`}
                style={{ width: `${((value - min) / (max - min)) * 100}%` }}
            />
        </div>
    </div>
);

const ActionBtn = ({ icon, label, onClick }: any) => (
    <button 
        onClick={onClick}
        className="flex items-center justify-center gap-2 p-2 bg-[#222] hover:bg-[#333] border border-white/5 hover:border-white/10 rounded text-[10px] text-gray-300 hover:text-white transition-colors uppercase tracking-wide"
    >
        {icon} {label}
    </button>
);

export default Controls;
