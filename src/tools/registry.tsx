import type { ComponentType } from "react";
import type { Tool, ToolComponentKey } from "../data/tools";
import { ConverterTool } from "./ConverterTool";
import { ResizeTool } from "./ResizeTool";
import { CompressorTool } from "./CompressorTool";
import { TargetCompressorTool } from "./TargetCompressorTool";
import { EnhancerTool } from "./EnhancerTool";
import { CropperTool } from "./CropperTool";
import { EditorTool } from "./EditorTool";
import { BackgroundRemoverTool } from "./BackgroundRemoverTool";
import { ImageToPdfTool } from "./ImageToPdfTool";
import { PdfToImageTool } from "./PdfToImageTool";
import { MetadataTool } from "./MetadataTool";
import { PassportTool } from "./PassportTool";
import { PdfCompressorTool } from "./PdfCompressorTool";
import { PdfMergeTool } from "./PdfMergeTool";
import { PdfSplitTool } from "./PdfSplitTool";
import { PdfToDocxTool } from "./PdfToDocxTool";
import { DocxToPdfTool } from "./DocxToPdfTool";
import { TxtToPdfTool } from "./TxtToPdfTool";
import { CleanupTool } from "./CleanupTool";
import { ThumbnailMakerTool } from "./ThumbnailMakerTool";
import { QrTool } from "./QrTool";
import { FaviconTool } from "./FaviconTool";
import { Base64Tool } from "./Base64Tool";
import { ColorPickerTool } from "./ColorPickerTool";
import { QualityAnalyzerTool } from "./QualityAnalyzerTool";
import { FormatAnalyzerTool } from "./FormatAnalyzerTool";
import { ExifRemoverTool } from "./ExifRemoverTool";
import { WatermarkTool } from "./WatermarkTool";

export const toolComponents: Record<
  ToolComponentKey,
  ComponentType<{ tool: Tool }>
> = {
  converter: ConverterTool,
  resizer: ResizeTool,
  compressor: CompressorTool,
  "target-compressor": TargetCompressorTool,
  enhancer: EnhancerTool,
  cropper: CropperTool,
  editor: EditorTool,
  "background-remover": BackgroundRemoverTool,
  "image-to-pdf": ImageToPdfTool,
  "pdf-to-image": PdfToImageTool,
  metadata: MetadataTool,
  passport: PassportTool,
  "pdf-compressor": PdfCompressorTool,
  "pdf-merge": PdfMergeTool,
  "pdf-split": PdfSplitTool,
  "pdf-to-docx": PdfToDocxTool,
  "docx-to-pdf": DocxToPdfTool,
  "txt-to-pdf": TxtToPdfTool,
  cleanup: CleanupTool,
  "thumbnail-maker": ThumbnailMakerTool,
  qr: QrTool,
  favicon: FaviconTool,
  base64: Base64Tool,
  "color-picker": ColorPickerTool,
  "quality-analyzer": QualityAnalyzerTool,
  "format-analyzer": FormatAnalyzerTool,
  "exif-remover": ExifRemoverTool,
  watermark: WatermarkTool,
};
