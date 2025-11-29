import axios from "axios";
import * as path from "path";

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || "52428800", 10); // 50MB default

export async function downloadFile(url: string, maxSize: number = MAX_FILE_SIZE): Promise<Buffer> {
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      maxContentLength: maxSize,
      timeout: 30000,
    });

    if (response.data.length > maxSize) {
      throw new Error(`File size ${response.data.length} exceeds maximum ${maxSize}`);
    }

    return Buffer.from(response.data);
  } catch (error: any) {
    throw new Error(`Failed to download file from ${url}: ${error.message}`);
  }
}

export function getFileType(url: string): string {
  const ext = path.extname(url).toLowerCase().replace(".", "");
  if (ext === "pdf") return "pdf";
  if (["jpg", "jpeg", "png"].includes(ext)) return ext;
  return "unknown";
}

