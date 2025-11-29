import sharp from "sharp";
import pdfParse from "pdf-parse";
import { MAX_IMAGE_DIMENSION } from "../config/constants";

export async function pdfToImages(
  pdfBuffer: Buffer,
  maxDimension: number = MAX_IMAGE_DIMENSION
): Promise<Buffer[]> {
  // For hackathon: simplified PDF handling
  // In production, use pdf2pic or similar library
  // For now, we'll extract text and create a placeholder
  // This is a minimal implementation
  try {
    const data = await pdfParse(pdfBuffer);
    // Return empty array - in production, convert PDF pages to images
    // For hackathon, we'll handle this differently
    return [];
  } catch (error) {
    throw new Error(`Failed to process PDF: ${error}`);
  }
}

export async function imageToStandardFormat(
  imageBuffer: Buffer,
  maxDimension: number = MAX_IMAGE_DIMENSION
): Promise<Buffer[]> {
  try {
    const image = sharp(imageBuffer);
    const metadata = await image.metadata();
    
    let width = metadata.width || maxDimension;
    let height = metadata.height || maxDimension;

    // Resize if exceeds max dimension
    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height / width) * maxDimension);
        width = maxDimension;
      } else {
        width = Math.round((width / height) * maxDimension);
        height = maxDimension;
      }
    }

    const processed = await image
      .resize(width, height, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();

    return [processed];
  } catch (error) {
    throw new Error(`Failed to process image: ${error}`);
  }
}

export function imagesToBase64(images: Buffer[]): string[] {
  return images.map((img) => img.toString("base64"));
}

export function base64ToBuffer(base64: string): Buffer {
  return Buffer.from(base64, "base64");
}

