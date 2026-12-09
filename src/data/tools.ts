import type { LucideIcon } from "lucide-react";
import {
  Binary,
  Broom,
  Camera,
  Combine,
  Crop,
  Droplets,
  Eraser,
  Expand,
  FileArchive,
  FileImage,
  FilePlus,
  FileSearch,
  FileText,
  FileType,
  Frame,
  Gauge,
  Globe,
  Image,
  ImageDown,
  ImagePlus,
  Images,
  Layers,
  Minimize2,
  Pipette,
  Play,
  QrCode,
  RefreshCw,
  ScanFace,
  ScanLine,
  Scaling,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Sparkle,
  Sparkles,
  Split,
  Stamp,
  Star,
  Type,
  WandSparkles,
} from "lucide-react";

export type ToolCategoryId = "image" | "document" | "smart" | "social";

export type ToolComponentKey =
  | "converter"
  | "resizer"
  | "compressor"
  | "target-compressor"
  | "enhancer"
  | "cropper"
  | "editor"
  | "background-remover"
  | "image-to-pdf"
  | "pdf-to-image"
  | "metadata"
  | "passport"
  | "pdf-compressor"
  | "pdf-merge"
  | "pdf-split"
  | "pdf-to-docx"
  | "docx-to-pdf"
  | "txt-to-pdf"
  | "cleanup"
  | "thumbnail-maker"
  | "qr"
  | "favicon"
  | "base64"
  | "color-picker"
  | "quality-analyzer"
  | "format-analyzer"
  | "exif-remover"
  | "watermark";

export type ConverterPreset = {
  format: "png" | "jpeg" | "webp" | "avif";
  allowFormat: boolean;
  accept: string;
  multiple: boolean;
};

export type ResizerPreset = {
  width: number;
  height: number;
  allowCustom: boolean;
  multiple: boolean;
  lockRatio: boolean;
};

export type Tool = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategoryId;
  secondaryCategory?: ToolCategoryId;
  icon: LucideIcon;
  keywords: string[];
  popular?: boolean;
  featured?: boolean;
  component: ToolComponentKey;
  converter?: ConverterPreset;
  resizer?: ResizerPreset;
  note?: string;
};

export const categories: {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    id: "image",
    name: "Image Tools",
    shortName: "Images",
    description: "Convert, resize, compress, crop, and edit any image format.",
    icon: Image,
  },
  {
    id: "document",
    name: "PDF & Document Tools",
    shortName: "Documents",
    description: "Merge, split, compress, and convert PDFs and office files.",
    icon: FileText,
  },
  {
    id: "smart",
    name: "Smart Tools",
    shortName: "Smart",
    description: "Automated enhancement, analysis, and developer utilities.",
    icon: Sparkles,
  },
  {
    id: "social",
    name: "Social & Web",
    shortName: "Social",
    description: "Pixel-perfect presets for every platform and screen.",
    icon: Globe,
  },
];

export const tools: Tool[] = [
  {
    slug: "image-converter",
    name: "Image Converter",
    tagline: "Convert between every popular image format.",
    description:
      "Convert JPG, PNG, WEBP, AVIF, BMP, and GIF files in seconds. Keep quality high with precise output controls.",
    category: "image",
    icon: RefreshCw,
    keywords: ["jpg", "png", "webp", "avif", "bmp", "gif", "convert"],
    popular: true,
    featured: true,
    component: "converter",
    converter: {
      format: "webp",
      allowFormat: true,
      accept: "image/*,.heic,.heif",
      multiple: true,
    },
  },
  {
    slug: "image-to-png",
    name: "Image to PNG",
    tagline: "Turn any image into a crisp PNG.",
    description:
      "Convert JPG, WEBP, AVIF, GIF, and more to PNG with transparency preserved and no visible quality loss.",
    category: "image",
    icon: ImageDown,
    keywords: ["png", "convert", "transparent"],
    popular: true,
    component: "converter",
    converter: {
      format: "png",
      allowFormat: false,
      accept: "image/*,.heic,.heif",
      multiple: true,
    },
  },
  {
    slug: "png-to-jpg",
    name: "PNG to JPG",
    tagline: "Smaller files, universal compatibility.",
    description:
      "Convert PNG images to optimized JPG files with adjustable quality and a clean white background.",
    category: "image",
    icon: FileImage,
    keywords: ["png", "jpg", "jpeg", "convert"],
    popular: true,
    component: "converter",
    converter: {
      format: "jpeg",
      allowFormat: false,
      accept: "image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp",
      multiple: true,
    },
  },
  {
    slug: "image-to-webp",
    name: "Image to WEBP",
    tagline: "Modern compression for the web.",
    description:
      "Create lightweight WEBP images with excellent visual quality for faster websites and smaller uploads.",
    category: "image",
    icon: Image,
    keywords: ["webp", "convert", "compress"],
    component: "converter",
    converter: {
      format: "webp",
      allowFormat: false,
      accept: "image/*,.heic,.heif",
      multiple: true,
    },
  },
  {
    slug: "image-to-avif",
    name: "Image to AVIF",
    tagline: "Next-generation image compression.",
    description:
      "Convert images to AVIF for dramatically smaller files at comparable quality. Support depends on your browser.",
    category: "image",
    icon: Sparkles,
    keywords: ["avif", "convert", "next-gen"],
    component: "converter",
    converter: {
      format: "avif",
      allowFormat: false,
      accept: "image/*,.heic,.heif",
      multiple: true,
    },
  },
  {
    slug: "hd-image-enhancer",
    name: "HD Image Enhancer",
    tagline: "Bring detail back to soft images.",
    description:
      "Recover clarity with intelligent sharpening, contrast tuning, and up to 4× high-quality scaling.",
    category: "image",
    icon: Sparkles,
    keywords: ["hd", "enhance", "sharpen", "quality", "upscale"],
    popular: true,
    component: "enhancer",
  },
  {
    slug: "image-upscaler",
    name: "Image Upscaler",
    tagline: "Enlarge images without the mush.",
    description:
      "Upscale images 2× or 4× with high-quality interpolation and optional detail sharpening for cleaner edges.",
    category: "image",
    icon: Expand,
    keywords: ["upscale", "enlarge", "2x", "4x", "resolution"],
    popular: true,
    component: "enhancer",
  },
  {
    slug: "image-compressor",
    name: "Image Compressor",
    tagline: "Dramatically smaller images.",
    description:
      "Compress JPG, PNG, and WEBP files with a live quality slider. See exactly how many bytes you save.",
    category: "image",
    icon: Minimize2,
    keywords: ["compress", "optimize", "reduce", "size"],
    popular: true,
    featured: true,
    component: "compressor",
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    tagline: "Exact dimensions, every time.",
    description:
      "Resize images by width and height with aspect-ratio locking, presets, and high-quality resampling.",
    category: "image",
    icon: Scaling,
    keywords: ["resize", "dimensions", "width", "height", "scale"],
    popular: true,
    component: "resizer",
    resizer: { width: 1920, height: 1080, allowCustom: true, multiple: false, lockRatio: true },
  },
  {
    slug: "image-cropper",
    name: "Image Cropper",
    tagline: "Frame the perfect shot.",
    description:
      "Crop images visually with freeform or fixed aspect ratios, a rule-of-thirds grid, and instant preview.",
    category: "image",
    icon: Crop,
    keywords: ["crop", "aspect ratio", "trim", "frame"],
    popular: true,
    component: "cropper",
  },
  {
    slug: "image-editor",
    name: "Image Editor",
    tagline: "Quick adjustments, zero learning curve.",
    description:
      "Rotate, flip, and fine-tune brightness, contrast, saturation, and sharpness in a focused live editor.",
    category: "image",
    icon: SlidersHorizontal,
    keywords: ["edit", "brightness", "contrast", "rotate", "flip"],
    component: "editor",
  },
  {
    slug: "background-remover",
    name: "Background Remover",
    tagline: "Clean cutouts in one pass.",
    description:
      "Remove clean, high-contrast backgrounds automatically with adjustable tolerance and soft edges.",
    category: "image",
    icon: Eraser,
    keywords: ["background", "remove", "transparent", "cutout"],
    popular: true,
    component: "background-remover",
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    tagline: "Turn photos into polished PDFs.",
    description:
      "Combine one or many images into a single PDF with page size, orientation, margin, and fit controls.",
    category: "document",
    secondaryCategory: "image",
    icon: FilePlus,
    keywords: ["image", "pdf", "convert", "combine"],
    popular: true,
    component: "image-to-pdf",
  },
  {
    slug: "pdf-to-image",
    name: "PDF to Image",
    tagline: "Export every page as a crisp image.",
    description:
      "Render PDF pages to PNG or JPG at up to 3× resolution, preview them, and download individually or as a ZIP.",
    category: "document",
    secondaryCategory: "image",
    icon: Images,
    keywords: ["pdf", "image", "png", "jpg", "export"],
    component: "pdf-to-image",
  },
  {
    slug: "bulk-image-converter",
    name: "Bulk Image Converter",
    tagline: "Convert an entire folder at once.",
    description:
      "Drop multiple images, convert them all to one format, and download the complete set as a ZIP archive.",
    category: "image",
    icon: Layers,
    keywords: ["bulk", "batch", "convert", "zip"],
    component: "converter",
    converter: {
      format: "webp",
      allowFormat: true,
      accept: "image/*,.heic,.heif",
      multiple: true,
    },
  },
  {
    slug: "image-metadata-viewer",
    name: "Image Metadata Viewer",
    tagline: "See what your image is hiding.",
    description:
      "Inspect EXIF, camera, GPS, color, and technical metadata from your images in a clean, readable report.",
    category: "image",
    icon: FileSearch,
    keywords: ["metadata", "exif", "camera", "gps", "inspect"],
    component: "metadata",
  },
  {
    slug: "passport-photo-maker",
    name: "Passport / ID Photo Maker",
    tagline: "Print-ready ID photos at home.",
    description:
      "Create correctly sized passport and ID photos at 300 DPI with positioning controls and an optional print sheet.",
    category: "image",
    icon: ScanFace,
    keywords: ["passport", "id", "photo", "visa", "print"],
    component: "passport",
  },
  {
    slug: "pdf-compressor",
    name: "PDF Compressor",
    tagline: "Shrink heavy PDFs quickly.",
    description:
      "Reduce PDF size by optimizing pages and images. Choose light, balanced, or strong compression.",
    category: "document",
    icon: FileArchive,
    keywords: ["pdf", "compress", "shrink", "optimize"],
    popular: true,
    component: "pdf-compressor",
  },
  {
    slug: "pdf-merge",
    name: "PDF Merge",
    tagline: "Combine PDFs in your order.",
    description:
      "Add multiple PDF files, arrange them exactly how you want, and merge everything into one document.",
    category: "document",
    icon: Combine,
    keywords: ["pdf", "merge", "combine", "join"],
    popular: true,
    featured: true,
    component: "pdf-merge",
  },
  {
    slug: "pdf-split",
    name: "PDF Split",
    tagline: "Extract exactly the pages you need.",
    description:
      "Split a PDF into single pages or extract custom page ranges into a new document or ZIP archive.",
    category: "document",
    icon: Split,
    keywords: ["pdf", "split", "extract", "pages"],
    component: "pdf-split",
  },
  {
    slug: "pdf-to-docx",
    name: "PDF to DOCX",
    tagline: "Move PDF text into Word.",
    description:
      "Extract text from PDF pages into an editable Word document. Best for text-based PDFs with simple layouts.",
    category: "document",
    icon: FileType,
    keywords: ["pdf", "docx", "word", "convert"],
    component: "pdf-to-docx",
  },
  {
    slug: "docx-to-pdf",
    name: "DOCX to PDF",
    tagline: "Create a clean, portable PDF.",
    description:
      "Convert Word documents to a tidy, paginated PDF with preserved paragraphs and readable typography.",
    category: "document",
    icon: FileText,
    keywords: ["docx", "word", "pdf", "convert"],
    component: "docx-to-pdf",
  },
  {
    slug: "txt-to-pdf",
    name: "TXT to PDF",
    tagline: "Give plain text a professional finish.",
    description:
      "Turn notes, scripts, or plain text into a clean PDF with page size, margins, font size, and numbering.",
    category: "document",
    icon: Type,
    keywords: ["txt", "text", "pdf", "convert"],
    component: "txt-to-pdf",
  },
  {
    slug: "smart-file-size-compressor",
    name: "Smart File Size Compressor",
    tagline: "Hit 100KB, 200KB, 500KB, or 1MB exactly.",
    description:
      "Set a target file size and let NKfyKit intelligently balance quality and dimensions to get under it.",
    category: "smart",
    icon: Gauge,
    keywords: ["target size", "100kb", "200kb", "500kb", "1mb", "compress"],
    popular: true,
    featured: true,
    component: "target-compressor",
  },
  {
    slug: "ai-background-remover",
    name: "AI Background Remover",
    tagline: "Smart cutouts, processed locally.",
    description:
      "Automatically isolate subjects from clean backgrounds with adaptive edge detection and transparent output.",
    category: "smart",
    icon: WandSparkles,
    keywords: ["ai", "background", "remove", "transparent", "cutout"],
    popular: true,
    component: "background-remover",
  },
  {
    slug: "ai-photo-cleanup",
    name: "AI Photo Cleanup",
    tagline: "Smooth noise, dust, and distractions.",
    description:
      "Clean up noisy photos with adaptive denoising, local smoothing, and detail-safe sharpening.",
    category: "smart",
    icon: Broom,
    keywords: ["ai", "cleanup", "denoise", "smooth", "repair"],
    component: "cleanup",
  },
  {
    slug: "ai-image-quality-enhancer",
    name: "AI Image Quality Enhancer",
    tagline: "An automatic quality boost.",
    description:
      "Improve clarity, contrast, and color presence with a tuned enhancement pipeline designed for photos.",
    category: "smart",
    icon: Sparkle,
    keywords: ["ai", "enhance", "quality", "improve", "sharpen"],
    component: "enhancer",
  },
  {
    slug: "social-media-presets",
    name: "Social Media Image Presets",
    tagline: "Every platform, perfectly sized.",
    description:
      "Crop and resize images for Instagram, YouTube, Facebook, X, LinkedIn, Pinterest, and more.",
    category: "social",
    icon: Frame,
    keywords: ["social", "presets", "instagram", "youtube", "facebook"],
    popular: true,
    featured: true,
    component: "resizer",
    resizer: { width: 1080, height: 1080, allowCustom: true, multiple: false, lockRatio: false },
  },
  {
    slug: "youtube-thumbnail-maker",
    name: "YouTube Thumbnail Maker",
    tagline: "Bold thumbnails that get clicks.",
    description:
      "Create a 1280×720 thumbnail with a custom image, strong headline, readable placement, and clean export.",
    category: "social",
    icon: Play,
    keywords: ["youtube", "thumbnail", "1280x720", "maker"],
    component: "thumbnail-maker",
  },
  {
    slug: "instagram-image-resizer",
    name: "Instagram Image Resizer",
    tagline: "Feed, story, and reel sizes.",
    description:
      "Resize and crop images for Instagram posts, stories, reels, and profile grids with one click.",
    category: "social",
    icon: Camera,
    keywords: ["instagram", "resize", "post", "story", "reel"],
    component: "resizer",
    resizer: { width: 1080, height: 1080, allowCustom: true, multiple: false, lockRatio: false },
  },
  {
    slug: "facebook-cover-maker",
    name: "Facebook Cover Maker",
    tagline: "A cover that fits without the guesswork.",
    description:
      "Create a correctly proportioned Facebook cover image with safe-zone preview and high-quality export.",
    category: "social",
    icon: Globe,
    keywords: ["facebook", "cover", "banner", "resize"],
    component: "resizer",
    resizer: { width: 1640, height: 859, allowCustom: false, multiple: false, lockRatio: false },
  },
  {
    slug: "svg-to-png-converter",
    name: "SVG to PNG",
    tagline: "Rasterize vectors at any size.",
    description:
      "Convert SVG files to sharp PNG images with transparent backgrounds and adjustable output scale.",
    category: "smart",
    icon: Shapes,
    keywords: ["svg", "png", "vector", "convert"],
    component: "converter",
    converter: {
      format: "png",
      allowFormat: false,
      accept: "image/svg+xml,.svg",
      multiple: true,
    },
  },
  {
    slug: "heic-to-jpg-converter",
    name: "HEIC to JPG",
    tagline: "Open iPhone photos anywhere.",
    description:
      "Convert HEIC and HEIF photos from iPhone to universally compatible JPG files, entirely on your device.",
    category: "smart",
    icon: ImagePlus,
    keywords: ["heic", "heif", "jpg", "iphone", "convert"],
    component: "converter",
    converter: {
      format: "jpeg",
      allowFormat: false,
      accept: ".heic,.heif,image/heic,image/heif",
      multiple: true,
    },
  },
  {
    slug: "qr-code-generator",
    name: "QR Code Generator",
    tagline: "Crisp QR codes for anything.",
    description:
      "Create downloadable QR codes for links, text, email, Wi-Fi, and more with adjustable size and error correction.",
    category: "smart",
    icon: QrCode,
    keywords: ["qr", "code", "generator", "link", "wi-fi"],
    popular: true,
    featured: true,
    component: "qr",
  },
  {
    slug: "favicon-generator",
    name: "Favicon Generator",
    tagline: "Every icon your website needs.",
    description:
      "Generate a complete favicon set, including favicon.ico, Apple touch icon, Android icons, and install snippets.",
    category: "smart",
    icon: Star,
    keywords: ["favicon", "icon", "website", "ico", "apple"],
    component: "favicon",
  },
  {
    slug: "base64-image-converter",
    name: "Base64 Image Converter",
    tagline: "Encode and decode image data.",
    description:
      "Turn images into Base64 data URIs or decode Base64 strings back into downloadable, previewable image files.",
    category: "smart",
    icon: Binary,
    keywords: ["base64", "data uri", "encode", "decode", "developer"],
    component: "base64",
  },
  {
    slug: "image-color-picker",
    name: "Image Color Picker",
    tagline: "Pull exact colors from any image.",
    description:
      "Click any pixel to copy its HEX, RGB, and HSL values, and extract a useful palette automatically.",
    category: "smart",
    icon: Pipette,
    keywords: ["color", "picker", "palette", "hex", "rgb"],
    component: "color-picker",
  },
  {
    slug: "image-quality-analyzer",
    name: "Image Quality Analyzer",
    tagline: "Understand how good your image really is.",
    description:
      "Measure resolution, sharpness, contrast, brightness, and compression efficiency with a clear quality score.",
    category: "smart",
    icon: Gauge,
    keywords: ["quality", "analyze", "sharpness", "score", "test"],
    component: "quality-analyzer",
  },
  {
    slug: "exif-metadata-remover",
    name: "EXIF Metadata Remover",
    tagline: "Strip hidden data before sharing.",
    description:
      "Remove camera details, GPS location, timestamps, and other EXIF metadata by re-encoding your image locally.",
    category: "smart",
    icon: ShieldCheck,
    keywords: ["exif", "metadata", "remove", "privacy", "gps"],
    popular: true,
    component: "exif-remover",
  },
  {
    slug: "transparent-background-maker",
    name: "Transparent Background Maker",
    tagline: "Clean transparency for logos and products.",
    description:
      "Remove white or solid backgrounds to PNG transparency with fine control over tolerance and edge softness.",
    category: "smart",
    icon: Droplets,
    keywords: ["transparent", "background", "png", "logo", "product"],
    component: "background-remover",
  },
  {
    slug: "bulk-image-resizer",
    name: "Bulk Image Resizer",
    tagline: "Resize a whole set in one run.",
    description:
      "Resize multiple images to consistent dimensions and download the full set as a ZIP archive.",
    category: "social",
    icon: Images,
    keywords: ["bulk", "batch", "resize", "zip", "multiple"],
    component: "resizer",
    resizer: { width: 1600, height: 1600, allowCustom: true, multiple: true, lockRatio: true },
  },
  {
    slug: "watermark-tool",
    name: "Watermark Tool",
    tagline: "Protect images with a clean watermark.",
    description:
      "Add customizable text watermarks with position, opacity, size, rotation, and tiled patterns.",
    category: "smart",
    icon: Stamp,
    keywords: ["watermark", "protect", "copyright", "brand"],
    component: "watermark",
  },
  {
    slug: "image-format-resolution-analyzer",
    name: "Image Format & Resolution Analyzer",
    tagline: "Know exactly what you're working with.",
    description:
      "Inspect format, dimensions, aspect ratio, megapixels, file size, and practical use recommendations instantly.",
    category: "smart",
    icon: ScanLine,
    keywords: ["format", "resolution", "dimensions", "analyze", "aspect ratio"],
    component: "format-analyzer",
  },
];

export const popularTools = tools.filter((tool) => tool.popular).slice(0, 8);
export const featuredTools = tools.filter((tool) => tool.featured);

export const toolsByCategory = (category: ToolCategoryId) =>
  tools.filter(
    (tool) => tool.category === category || tool.secondaryCategory === category,
  );

export const getTool = (slug: string) => tools.find((tool) => tool.slug === slug);

export const categoryLabel = (category: ToolCategoryId) =>
  categories.find((item) => item.id === category)?.name ?? "Tools";

export const relatedTools = (tool: Tool, count = 3) => {
  const pool = tools.filter(
    (candidate) =>
      candidate.slug !== tool.slug &&
      (candidate.category === tool.category ||
        candidate.secondaryCategory === tool.category),
  );
  const remainder = tools.filter(
    (candidate) =>
      candidate.slug !== tool.slug &&
      !pool.some((entry) => entry.slug === candidate.slug),
  );
  return [...pool, ...remainder].slice(0, count);
};

export const toolCount = tools.length;
