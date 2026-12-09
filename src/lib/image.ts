import { clamp, extensionForMime, makeOutputName } from "./utils";

export const OUTPUT_MIME = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
} as const;

export type OutputFormat = keyof typeof OUTPUT_MIME;

export type LoadedImage = {
  element: HTMLImageElement;
  width: number;
  height: number;
  sourceBlob: Blob;
};

function isHeic(file: Blob) {
  const name = file instanceof File ? file.name.toLowerCase() : "";
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(
        new Error(
          "This image could not be opened. It may be corrupted or use an unsupported format.",
        ),
      );
    image.src = src;
  });
}

export async function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  if (isHeic(blob)) {
    blob = await convertHeic(blob);
  }
  const url = URL.createObjectURL(blob);
  try {
    return await loadImageElement(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function convertHeic(blob: Blob): Promise<Blob> {
  try {
    const { default: heic2any } = await import("heic2any");
    const result = await heic2any({
      blob,
      toType: "image/png",
      quality: 1,
    });
    return Array.isArray(result) ? result[0] : result;
  } catch {
    throw new Error(
      "This HEIC file could not be decoded. Try re-exporting it as JPG from your phone or Photos app.",
    );
  }
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  let sourceBlob: Blob = file;
  if (isHeic(file)) {
    sourceBlob = await convertHeic(file);
  }
  const element = await blobToImage(sourceBlob);
  const width = element.naturalWidth || element.width;
  const height = element.naturalHeight || element.height;
  if (!width || !height) {
    throw new Error("The image has no readable dimensions.");
  }
  return { element, width, height, sourceBlob };
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality = 0.92,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Your browser could not create a ${type} file.`));
      },
      type,
      quality,
    );
  });
}

export function cloneCanvas(source: HTMLCanvasElement) {
  const canvas = createCanvas(source.width, source.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  context.drawImage(source, 0, 0);
  return canvas;
}

export function drawImageToCanvas(
  image: HTMLImageElement | HTMLCanvasElement,
  width = image.width,
  height = image.height,
  background?: string,
) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

export type CropRect = { x: number; y: number; width: number; height: number };

export function drawCover(
  image: HTMLImageElement | HTMLCanvasElement,
  width: number,
  height: number,
  background = "#ffffff",
  offsetX = 0,
  offsetY = 0,
  zoom = 1,
) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  const scale = Math.max(width / image.width, height / image.height) * zoom;
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const x = (width - drawWidth) / 2 + offsetX;
  const y = (height - drawHeight) / 2 + offsetY;
  context.drawImage(image, x, y, drawWidth, drawHeight);
  return canvas;
}

export function drawContain(
  image: HTMLImageElement | HTMLCanvasElement,
  width: number,
  height: number,
  background?: string,
  padding = 0,
) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  const availableWidth = Math.max(1, width - padding * 2);
  const availableHeight = Math.max(1, height - padding * 2);
  const scale = Math.min(availableWidth / image.width, availableHeight / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
  return canvas;
}

export function cropCanvas(
  source: HTMLCanvasElement,
  rect: CropRect,
) {
  const canvas = createCanvas(rect.width, rect.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    0,
    0,
    rect.width,
    rect.height,
  );
  return canvas;
}

export async function checkCanvasFormat(mime: string) {
  const canvas = createCanvas(2, 2);
  const blob = await canvasToBlob(canvas, mime, 0.8).catch(() => null);
  return Boolean(blob && blob.type === mime);
}

async function canvasToAvif(canvas: HTMLCanvasElement, quality = 0.9) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not supported in this browser.");
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const { encode } = await import("@jsquash/avif");
  const output = await encode(imageData, {
    quality: Math.max(0, Math.min(100, Math.round(quality * 100))),
    qualityAlpha: Math.max(0, Math.min(100, Math.round(quality * 100))),
  });
  return new Blob([output], { type: "image/avif" });
}

export async function convertImageFile(
  file: File,
  format: OutputFormat,
  quality = 0.9,
) {
  const loaded = await loadImageFile(file);
  const background =
    format === "jpeg" ? "#ffffff" : format === "avif" || format === "webp" ? undefined : undefined;
  const canvas = drawImageToCanvas(
    loaded.element,
    loaded.width,
    loaded.height,
    background,
  );
  const mime = OUTPUT_MIME[format];
  let blob: Blob;
  if (format === "avif" && !(await checkCanvasFormat(mime))) {
    // Some browsers can decode AVIF but cannot encode it through canvas.
    // Keep conversion client-side with the packaged libavif WebAssembly encoder.
    blob = await canvasToAvif(canvas, quality);
  } else {
    blob = await canvasToBlob(canvas, mime, quality);
  }
  return {
    blob,
    width: loaded.width,
    height: loaded.height,
    name: makeOutputName(file.name, mime),
  };
}

export function resizeCanvasHighQuality(
  image: HTMLImageElement | HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  maxPixels = 42_000_000,
) {
  const width = Math.max(1, Math.round(targetWidth));
  const height = Math.max(1, Math.round(targetHeight));
  if (width * height > maxPixels) {
    throw new Error(
      "The requested output is too large for safe browser processing. Reduce the dimensions and try again.",
    );
  }
  if (width > 9000 || height > 9000) {
    throw new Error("Output dimensions are capped at 9000 px per side.");
  }

  if (width <= image.width && width === image.width && height === image.height) {
    return drawImageToCanvas(image, width, height);
  }

  // Stage the scaling in 2x steps for cleaner results when enlarging.
  if (width > image.width * 1.25) {
    let current: HTMLCanvasElement = drawImageToCanvas(image);
    let currentWidth = image.width;
    let currentHeight = image.height;
    while (currentWidth * 2 < width && currentWidth < 8192) {
      const next = createCanvas(currentWidth * 2, currentHeight * 2);
      const context = next.getContext("2d");
      if (!context) break;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(current, 0, 0, next.width, next.height);
      current = next;
      currentWidth = next.width;
      currentHeight = next.height;
    }
    return drawImageToCanvas(current, width, height);
  }

  return drawImageToCanvas(image, width, height);
}

export type Adjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sharpness: number;
  denoise: number;
};

export const defaultAdjustments: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  grayscale: 0,
  sharpness: 0,
  denoise: 0,
};

export function applyAdjustments(
  sourceCanvas: HTMLCanvasElement,
  adjustments: Adjustments,
) {
  let canvas: HTMLCanvasElement = sourceCanvas;
  const { brightness, contrast, saturation, grayscale, sharpness, denoise } =
    adjustments;

  if (denoise > 0) {
    const blurred = boxBlurCanvas(cloneCanvas(canvas), denoise > 45 ? 2 : 1);
    const blended = createCanvas(canvas.width, canvas.height);
    const blendContext = blended.getContext("2d");
    if (blendContext) {
      blendContext.drawImage(canvas, 0, 0);
      blendContext.globalAlpha = clamp(denoise / 100, 0, 0.82);
      blendContext.drawImage(blurred, 0, 0);
      blendContext.globalAlpha = 1;
      canvas = blended;
    }
  }

  if (brightness !== 0 || contrast !== 0 || saturation !== 0 || grayscale !== 0) {
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const brightnessOffset = (brightness / 100) * 255;
    const contrastValue = clamp((contrast / 100) * 255, -250, 250);
    const contrastFactor =
      (259 * (contrastValue + 255)) / (255 * (259 - contrastValue));
    const saturationFactor = 1 + saturation / 100;
    const grayAmount = clamp(grayscale / 100, 0, 1);

    for (let index = 0; index < data.length; index += 4) {
      let red = data[index];
      let green = data[index + 1];
      let blue = data[index + 2];

      red = contrastFactor * (red - 128) + 128 + brightnessOffset;
      green = contrastFactor * (green - 128) + 128 + brightnessOffset;
      blue = contrastFactor * (blue - 128) + 128 + brightnessOffset;

      const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      red = luminance + (red - luminance) * saturationFactor;
      green = luminance + (green - luminance) * saturationFactor;
      blue = luminance + (blue - luminance) * saturationFactor;

      if (grayAmount > 0) {
        const gray = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        red = red + (gray - red) * grayAmount;
        green = green + (gray - green) * grayAmount;
        blue = blue + (gray - blue) * grayAmount;
      }

      data[index] = clamp(red, 0, 255);
      data[index + 1] = clamp(green, 0, 255);
      data[index + 2] = clamp(blue, 0, 255);
    }
    context.putImageData(imageData, 0, 0);
  }

  if (sharpness > 0) {
    sharpenCanvas(canvas, sharpness);
  }
  return canvas;
}

export function sharpenCanvas(canvas: HTMLCanvasElement, amount: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  if (width * height > 28_000_000) return;
  const source = context.getImageData(0, 0, width, height);
  const target = context.createImageData(width, height);
  const src = source.data;
  const out = target.data;
  const strength = clamp(amount / 100, 0, 1) * 1.4;
  const minX = 1;
  const maxX = width - 1;
  const minY = 1;
  const maxY = height - 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (x < minX || x > maxX || y < minY || y > maxY) {
        out[i] = src[i];
        out[i + 1] = src[i + 1];
        out[i + 2] = src[i + 2];
        out[i + 3] = src[i + 3];
        continue;
      }
      for (let channel = 0; channel < 3; channel += 1) {
        const center = src[i + channel];
        const top = src[i - width * 4 + channel];
        const bottom = src[i + width * 4 + channel];
        const left = src[i - 4 + channel];
        const right = src[i + 4 + channel];
        const value = center + (center * 4 - top - bottom - left - right) * (strength / 4);
        out[i + channel] = clamp(value, 0, 255);
      }
      out[i + 3] = src[i + 3];
    }
  }
  context.putImageData(target, 0, 0);
}

export function boxBlurCanvas(canvas: HTMLCanvasElement, radius = 1) {
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const width = canvas.width;
  const height = canvas.height;
  if (width * height > 24_000_000) return canvas;
  const imageData = context.getImageData(0, 0, width, height);
  const source = imageData.data;
  const output = new Uint8ClampedArray(source.length);
  const size = radius * 2 + 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy += 1) {
        const py = clamp(y + dy, 0, height - 1);
        for (let dx = -radius; dx <= radius; dx += 1) {
          const px = clamp(x + dx, 0, width - 1);
          const index = (py * width + px) * 4;
          r += source[index];
          g += source[index + 1];
          b += source[index + 2];
          a += source[index + 3];
          count += 1;
        }
      }
      const index = (y * width + x) * 4;
      output[index] = r / count;
      output[index + 1] = g / count;
      output[index + 2] = b / count;
      output[index + 3] = a / count;
    }
  }
  const outputImage = new ImageData(output, width, height);
  context.putImageData(outputImage, 0, 0);
  // Keep the size variable referenced for older browsers that optimize oddly.
  void size;
  return canvas;
}

export function transformCanvas(
  image: HTMLImageElement | HTMLCanvasElement,
  rotation: number,
  flipH: boolean,
  flipV: boolean,
) {
  const normalized = ((rotation % 360) + 360) % 360;
  const swap = normalized === 90 || normalized === 270;
  const width = swap ? image.height : image.width;
  const height = swap ? image.width : image.height;
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  context.translate(width / 2, height / 2);
  context.rotate((normalized * Math.PI) / 180);
  context.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  context.drawImage(image, -image.width / 2, -image.height / 2);
  return canvas;
}

export type BackgroundRemovalOptions = {
  tolerance: number;
  softness: number;
  sampleColor?: { r: number; g: number; b: number } | null;
  replaceColor?: string | null;
};

export function removeBackground(
  source: HTMLCanvasElement,
  options: BackgroundRemovalOptions,
) {
  const width = source.width;
  const height = source.height;
  const context = source.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not supported in this browser.");
  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
  const sample = options.sampleColor ?? estimateBackgroundColor(data, width, height);
  const threshold = 14 + (options.tolerance / 100) * 120;
  const thresholdSquared = threshold * threshold;
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const isSimilar = (index: number) => {
    const pixel = index * 4;
    const dr = data[pixel] - sample.r;
    const dg = data[pixel + 1] - sample.g;
    const db = data[pixel + 2] - sample.b;
    return dr * dr + dg * dg + db * db <= thresholdSquared;
  };

  const push = (index: number) => {
    if (visited[index]) return;
    visited[index] = 1;
    if (isSimilar(index)) {
      queue[tail] = index;
      tail += 1;
    }
  };

  for (let x = 0; x < width; x += 1) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width);
    push(y * width + width - 1);
  }

  const removed = new Uint8Array(width * height);
  while (head < tail) {
    const index = queue[head];
    head += 1;
    removed[index] = 1;
    const x = index % width;
    const y = Math.floor(index / width);
    if (x > 0) push(index - 1);
    if (x < width - 1) push(index + 1);
    if (y > 0) push(index - width);
    if (y < height - 1) push(index + width);
  }

  const softness = Math.max(0, Math.min(3, Math.round(options.softness / 12)));
  if (softness > 0) {
    const maskCanvas = createCanvas(width, height);
    const maskContext = maskCanvas.getContext("2d");
    if (maskContext) {
      const maskData = maskContext.createImageData(width, height);
      for (let index = 0; index < width * height; index += 1) {
        const pixel = index * 4;
        maskData.data[pixel] = 255;
        maskData.data[pixel + 1] = 255;
        maskData.data[pixel + 2] = 255;
        maskData.data[pixel + 3] = removed[index] ? 255 : 0;
      }
      maskContext.putImageData(maskData, 0, 0);
      const blurredMask = createCanvas(width, height);
      const blurredContext = blurredMask.getContext("2d");
      if (blurredContext) {
        blurredContext.filter = `blur(${softness}px)`;
        blurredContext.drawImage(maskCanvas, 0, 0);
        blurredContext.filter = "none";
        const maskPixels = blurredContext.getImageData(0, 0, width, height).data;
        for (let index = 0; index < width * height; index += 1) {
          const pixel = index * 4;
          const removal = maskPixels[pixel + 3] / 255;
          if (removal <= 0) continue;
          data[pixel + 3] = Math.round(data[pixel + 3] * (1 - removal));
        }
      }
    }
  } else {
    for (let index = 0; index < width * height; index += 1) {
      if (!removed[index]) continue;
      const pixel = index * 4;
      data[pixel + 3] = 0;
    }
  }

  context.putImageData(imageData, 0, 0);
  if (options.replaceColor) {
    const output = createCanvas(width, height);
    const outputContext = output.getContext("2d");
    if (!outputContext) return source;
    outputContext.fillStyle = options.replaceColor;
    outputContext.fillRect(0, 0, width, height);
    outputContext.drawImage(source, 0, 0);
    return output;
  }
  return source;
}

function dilateMask(mask: Uint8Array, width: number, height: number, radius: number) {
  const output = new Uint8Array(mask);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (mask[index]) continue;
      let nearRemoved = false;
      for (let dy = -radius; dy <= radius && !nearRemoved; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (mask[ny * width + nx]) {
            nearRemoved = true;
            break;
          }
        }
      }
      if (nearRemoved) output[index] = 1;
    }
  }
  return output;
}

export function estimateBackgroundColor(
  data: Uint8ClampedArray,
  width: number,
  height: number,
) {
  const bins = new Map<number, { count: number; r: number; g: number; b: number }>();
  const step = Math.max(1, Math.floor(Math.min(width, height) / 500));
  const add = (x: number, y: number) => {
    const index = (y * width + x) * 4;
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    bin.count += 1;
    bin.r += r;
    bin.g += g;
    bin.b += b;
    bins.set(key, bin);
  };
  for (let x = 0; x < width; x += step) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y += step) {
    add(0, y);
    add(width - 1, y);
  }
  let best = { count: 0, r: 255, g: 255, b: 255 };
  bins.forEach((bin) => {
    if (bin.count > best.count) best = bin;
  });
  return {
    r: Math.round(best.r / Math.max(1, best.count)),
    g: Math.round(best.g / Math.max(1, best.count)),
    b: Math.round(best.b / Math.max(1, best.count)),
  };
}

export function getImageColors(canvas: HTMLCanvasElement, limit = 8) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const bins = new Map<string, { count: number; r: number; g: number; b: number }>();
  const step = Math.max(4, Math.floor(Math.sqrt((canvas.width * canvas.height) / 7000)));
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const index = (y * canvas.width + x) * 4;
      if (data[index + 3] < 80) continue;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const bin = bins.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
      bin.count += 1;
      bin.r += r;
      bin.g += g;
      bin.b += b;
      bins.set(key, bin);
    }
  }
  return [...bins.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((bin) => ({
      r: Math.round(bin.r / bin.count),
      g: Math.round(bin.g / bin.count),
      b: Math.round(bin.b / bin.count),
    }));
}

export function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((value) => Math.round(value).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const delta = max - min;
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case red:
        h = (green - blue) / delta + (green < blue ? 6 : 0);
        break;
      case green:
        h = (blue - red) / delta + 2;
        break;
      default:
        h = (red - green) / delta + 4;
    }
    h *= 60;
  }
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function qualityMetrics(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not supported in this browser.");
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const width = canvas.width;
  const height = canvas.height;
  let sum = 0;
  let sumSq = 0;
  let graySum = 0;
  let colorSum = 0;
  let pixels = 0;
  const gray = new Float32Array(width * height);
  for (let index = 0; index < data.length; index += 4) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    gray[index / 4] = luma;
    graySum += luma;
    sum += luma;
    sumSq += luma * luma;
    colorSum += Math.max(r, g, b) - Math.min(r, g, b);
    pixels += 1;
  }
  const mean = sum / pixels;
  const variance = sumSq / pixels - mean * mean;
  const contrast = Math.sqrt(Math.max(0, variance));
  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const center = gray[y * width + x];
      const laplacian =
        4 * center -
        gray[y * width + x - 1] -
        gray[y * width + x + 1] -
        gray[(y - 1) * width + x] -
        gray[(y + 1) * width + x];
      edgeSum += laplacian * laplacian;
      edgeCount += 1;
    }
  }
  const sharpness = Math.sqrt(edgeSum / Math.max(1, edgeCount));
  const colorfulness = (colorSum / pixels) * 2.2;
  const brightnessScore = 100 - Math.abs(50 - (mean / 255) * 100) * 2;
  const sharpnessScore = clamp((sharpness / 35) * 100, 0, 100);
  const contrastScore = clamp((contrast / 70) * 100, 0, 100);
  const colorScore = clamp(colorfulness, 0, 100);
  const score = Math.round(
    sharpnessScore * 0.38 +
      brightnessScore * 0.22 +
      contrastScore * 0.2 +
      colorScore * 0.2,
  );
  return {
    brightness: Math.round((mean / 255) * 100),
    contrast: Math.round(clamp((contrast / 80) * 100, 0, 100)),
    sharpness: Math.round(clamp((sharpness / 45) * 100, 0, 100)),
    colorfulness: Math.round(colorScore),
    sharpnessRaw: sharpness,
    score: clamp(score, 0, 100),
    pixels,
    mean,
  };
}

export function canvasExtension(canvas: HTMLCanvasElement) {
  void canvas;
  return extensionForMime("image/png");
}
