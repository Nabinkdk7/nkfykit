import JSZip from "jszip";

export async function createZip(
  files: Array<{ name: string; blob: Blob }>,
  onProgress?: (percent: number) => void,
) {
  const zip = new JSZip();
  files.forEach((file) => zip.file(file.name, file.blob));
  return zip.generateAsync(
    { type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
    (metadata) => onProgress?.(metadata.percent),
  );
}

export async function downloadZip(
  files: Array<{ name: string; blob: Blob }>,
  zipName: string,
  onProgress?: (percent: number) => void,
) {
  const blob = await createZip(files, onProgress);
  const { downloadBlob } = await import("./utils");
  downloadBlob(blob, zipName);
  return blob;
}
