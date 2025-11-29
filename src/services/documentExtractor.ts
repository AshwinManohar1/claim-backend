import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import { downloadFile, getFileType } from "../utils/fileUtils";
import { imageToStandardFormat, pdfToImages, imagesToBase64, base64ToBuffer } from "../utils/imageUtils";
import { getExtractionPrompts, KEYS_EXTRACTION_USER_PROMPT } from "../utils/prompts";
import { getDefaultFieldsForType } from "../config/constants";
import { ExtractedData, ExtractionResult } from "../types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class DocumentExtractor {
  private maxFileSize = 50 * 1024 * 1024; // 50MB

  async extract(
    urlOrBase64: string,
    documentType: string,
    fields?: any,
    isBase64: boolean = false
  ): Promise<ExtractionResult> {
    try {
      const requestedFields = fields || getDefaultFieldsForType(documentType);
      const images = isBase64
        ? await this.processBase64ToImages(urlOrBase64)
        : await this.processSingleUrlToImages(urlOrBase64);
      
      if (images.length === 0) {
        throw new Error("No images extracted from document");
      }

      const extractedData = await this.extractStructuredData(
        images,
        requestedFields,
        documentType,
        false, // isHandwritten - simplified for hackathon
        "high" // quality
      );

      const sourceIdentifier = isBase64 ? "base64" : urlOrBase64;

      return {
        documents: [
          {
            id: "combined",
            source_urls: [sourceIdentifier],
            total_images: images.length,
            data: extractedData,
          },
        ],
        _ocr_outputs: [
          {
            url: sourceIdentifier,
            ocr_text: "", // Simplified for hackathon
          },
        ],
      };
    } catch (error: any) {
      throw new Error(`Extraction failed: ${error.message}`);
    }
  }

  private async processBase64ToImages(base64String: string): Promise<string[]> {
    // Remove data URL prefix if present
    const base64Data = base64String.includes(",")
      ? base64String.split(",")[1]
      : base64String;

    const fileContent = Buffer.from(base64Data, "base64");

    // Detect file type from content
    const isPdf = fileContent[0] === 0x25 && fileContent[1] === 0x50 && 
                  fileContent[2] === 0x44 && fileContent[3] === 0x46;

    let images: Buffer[];

    if (isPdf) {
      // For hackathon: Use PDF directly with vision APIs
      images = [fileContent];
    } else {
      images = await imageToStandardFormat(fileContent);
    }

    return imagesToBase64(images);
  }

  private async processSingleUrlToImages(url: string): Promise<string[]> {
    const fileContent = await downloadFile(url, this.maxFileSize);
    const fileType = getFileType(url);

    let images: Buffer[];

    if (fileType === "pdf") {
      // For hackathon: Use PDF directly with vision APIs
      // In production, convert PDF pages to images
      images = [fileContent];
    } else {
      images = await imageToStandardFormat(fileContent);
    }

    return imagesToBase64(images);
  }

  private async extractStructuredData(
    base64Images: string[],
    requestedFields: any,
    documentType: string,
    isHandwritten: boolean,
    quality: string
  ): Promise<ExtractedData> {
    // Step 1: Extract full content
    const fullContent = await this.extractFullContent(
      base64Images,
      documentType,
      isHandwritten,
      quality
    );

    // Step 2: Parse requested fields
    const useGemini = isHandwritten || quality === "low";
    const structuredData = await this.parseRequestedFields(
      fullContent,
      requestedFields,
      documentType,
      !useGemini
    );

    return structuredData;
  }

  private async extractFullContent(
    base64Images: string[],
    documentType: string,
    isHandwritten: boolean,
    quality: string
  ): Promise<string> {
    const batchSize = 5;
    const allContents: string[] = [];

    for (let i = 0; i < base64Images.length; i += batchSize) {
      const batch = base64Images.slice(i, i + batchSize);
      const tasks = batch.map((img, idx) =>
        this.extractSingleImageContent(img, documentType, i + idx, isHandwritten, quality)
      );
      const batchContents = await Promise.all(tasks);
      allContents.push(...batchContents);
    }

    return allContents.join("\n\n");
  }

  private async extractSingleImageContent(
    imgB64: string,
    documentType: string,
    imageIndex: number,
    isHandwritten: boolean,
    quality: string
  ): Promise<string> {
    const imgBytes = base64ToBuffer(imgB64);

    if (isHandwritten || quality === "low") {
      return await this.extractWithGemini(imgBytes, documentType, imageIndex);
    } else {
      return await this.extractWithOpenAI(imgBytes, documentType, imageIndex);
    }
  }

  private async extractWithGemini(
    imgBytes: Buffer,
    documentType: string,
    imageIndex: number
  ): Promise<string> {
    const currentYear = new Date().getFullYear();
    const prompts = getExtractionPrompts(documentType, currentYear);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
    });

    // Detect if it's a PDF or image
    const isPdf = imgBytes[0] === 0x25 && imgBytes[1] === 0x50 && imgBytes[2] === 0x44 && imgBytes[3] === 0x46;
    const mimeType = isPdf ? "application/pdf" : "image/png";

    const result = await model.generateContent([
      {
        text: `${prompts.system}\n\n${prompts.user}`,
      },
      {
        inlineData: {
          data: imgBytes.toString("base64"),
          mimeType: mimeType,
        },
      },
    ]);

    const response = result.response;
    return response.text();
  }

  private async extractWithOpenAI(
    imgBytes: Buffer,
    documentType: string,
    imageIndex: number
  ): Promise<string> {
    const currentYear = new Date().getFullYear();
    const prompts = getExtractionPrompts(documentType, currentYear);

    const base64Image = imgBytes.toString("base64");
    // Detect if it's a PDF or image
    const isPdf = imgBytes[0] === 0x25 && imgBytes[1] === 0x50 && imgBytes[2] === 0x44 && imgBytes[3] === 0x46;
    const mimeType = isPdf ? "application/pdf" : "image/png";

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: prompts.system,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompts.user,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 4000,
    });

    return response.choices[0]?.message?.content || "";
  }

  private async parseRequestedFields(
    fullContent: string,
    requestedFields: any,
    documentType: string,
    isOcr: boolean
  ): Promise<ExtractedData> {
    const currentYear = new Date().getFullYear();
    const prompts = getExtractionPrompts(documentType, currentYear, isOcr);

    const userPrompt = KEYS_EXTRACTION_USER_PROMPT
      .replace("{document_type}", documentType)
      .replace("{requested_fields}", JSON.stringify(requestedFields, null, 2))
      .replace("{full_content}", fullContent);

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: prompts.parse,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content || "{}";
    
    try {
      // Try direct JSON parse first
      return JSON.parse(content);
    } catch (error) {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      // Try to find JSON object in the response
      const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
      if (jsonObjectMatch) {
        return JSON.parse(jsonObjectMatch[0]);
      }
      throw new Error("Failed to parse JSON response");
    }
  }
}

export const extractor = new DocumentExtractor();

export async function extractDocument(
  urlOrBase64: string,
  docType: string,
  fields?: any,
  isBase64: boolean = false
): Promise<ExtractionResult> {
  return await extractor.extract(urlOrBase64, docType, fields, isBase64);
}

