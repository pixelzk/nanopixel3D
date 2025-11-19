
import { Language } from '../types';

export const translations = {
  zh: {
    title: "NanoPixel 3D",
    subtitle: "多图粒子引擎",
    expand: "展开控制面板 (快捷键: N)",
    collapse: "收起面板 (快捷键: N)",
    mode: {
      image: "图片合成模式",
      text: "纯文字模式"
    },
    textInput: {
      placeholder: "在此输入文字 (支持中文)...",
      generate: "生成粒子",
      empty: "请输入文字",
      addLayer: "添加文字图层",
      dragTip: "提示: 可直接在下方预览图中拖拽文字"
    },
    upload: {
      title: "上传背景图片",
      desc: "点击选择或拖拽图片至此",
      processing: "矩阵计算中...",
      change: "更换背景"
    },
    shape: {
      title: "粒子形状",
      circle: "圆形",
      square: "方形",
      diamond: "菱形"
    },
    optics: {
      title: "相机光学",
      focus: "对焦距离",
      aperture: "光圈虚化"
    },
    geometry: {
      title: "几何参数",
      density: "采样密度 (越小越密)",
      size: "粒子大小",
      depth: "Z轴 挤出深度",
      xDepth: "X轴 挤压深度",
      threshold: "透明度过滤",
      reset: "恢复默认参数"
    },
    appearance: {
      title: "外观与色彩",
      scheme: "配色方案",
      bg: "视口背景",
      schemes: {
        original: "原色 (Original)",
        cyberpunk: "赛博朋克 (Cyberpunk)",
        matrix: "黑客帝国 (Matrix)",
        golden: "黑金流光 (Golden)",
        ocean: "深海蓝调 (Ocean)",
        inferno: "地狱烈火 (Inferno)",
        vaporwave: "蒸汽波 (Vaporwave)",
        arctic: "极地冰川 (Arctic)",
        monochrome: "黑白胶片 (Mono)",
        sepia: "复古怀旧 (Sepia)",
        blueprint: "工程蓝图 (Blueprint)",
        coolblack: "极地酷黑 (Cool Black)"
      },
      backgrounds: {
        dark: "深色视口",
        light: "明亮视口",
        transparent: "透明背景"
      }
    },
    export: {
      title: "导出与保存",
      svg: "导出 SVG",
      ply: "导出 PLY"
    },
    share: {
      title: "分享到社交媒体",
      copy: "复制链接",
      copied: "已复制"
    },
    shortcuts: {
      title: "Blender 快捷键",
      front: "正视图",
      right: "右视图",
      top: "顶视图",
      reset: "重置相机",
      ui: "开关 UI"
    },
    context: {
      quickActions: "快捷操作",
      resetView: "重置视图",
      toggleUI: "切换界面",
      screenshot: "截图保存",
      frontView: "正视图",
      rightView: "右视图",
      topView: "顶视图"
    }
  },
  en: {
    title: "NanoPixel 3D",
    subtitle: "Multi-Image Engine",
    expand: "Expand Controls (Shortcut: N)",
    collapse: "Collapse Panel (Shortcut: N)",
    mode: {
      image: "Image Composite",
      text: "Pure Text Mode"
    },
    textInput: {
      placeholder: "Enter text here...",
      generate: "Generate Particles",
      empty: "Please enter text",
      addLayer: "Add Text Layer",
      dragTip: "Tip: Drag text directly on the preview"
    },
    upload: {
      title: "Upload Background",
      desc: "Click or Drag & Drop",
      processing: "Processing Matrix...",
      change: "Change Background"
    },
    shape: {
      title: "Particle Shape",
      circle: "Circle",
      square: "Square",
      diamond: "Diamond"
    },
    optics: {
      title: "Camera Optics",
      focus: "Focus Distance",
      aperture: "Aperture Blur"
    },
    geometry: {
      title: "Geometry",
      density: "Density (Lower is denser)",
      size: "Particle Size",
      depth: "Z-Axis Depth",
      xDepth: "X-Axis Depth",
      threshold: "Alpha Threshold",
      reset: "Reset Defaults"
    },
    appearance: {
      title: "Appearance",
      scheme: "Color Scheme",
      bg: "Viewport BG",
      schemes: {
        original: "Original",
        cyberpunk: "Cyberpunk",
        matrix: "Matrix",
        golden: "Golden Hour",
        ocean: "Deep Ocean",
        inferno: "Inferno",
        vaporwave: "Vaporwave",
        arctic: "Arctic",
        monochrome: "Monochrome",
        sepia: "Sepia",
        blueprint: "Blueprint",
        coolblack: "Cool Black"
      },
      backgrounds: {
        dark: "Dark View",
        light: "Light View",
        transparent: "Transparent"
      }
    },
    export: {
      title: "Export",
      svg: "Export SVG",
      ply: "Export PLY"
    },
    share: {
      title: "Share to Social",
      copy: "Copy Link",
      copied: "Copied"
    },
    shortcuts: {
      title: "Blender Shortcuts",
      front: "Front View",
      right: "Right View",
      top: "Top View",
      reset: "Reset Cam",
      ui: "Toggle UI"
    },
    context: {
      quickActions: "Quick Actions",
      resetView: "Reset View",
      toggleUI: "Toggle UI",
      screenshot: "Screenshot",
      frontView: "Front View",
      rightView: "Right View",
      topView: "Top View"
    }
  }
};

export type TranslationType = typeof translations.en;
