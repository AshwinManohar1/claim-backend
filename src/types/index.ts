export interface DocumentFile {
  url?: string;
  base64?: string;
  id?: string;
}

export interface AdjudicationRequest {
  prescription: DocumentFile;
  invoice: DocumentFile;
  lab_report: DocumentFile;
  policy: DocumentFile;
}

export interface ExtractedData {
  [key: string]: any;
}

export interface ExtractionResult {
  documents: Array<{
    id: string;
    source_urls: string[];
    total_images: number;
    data: ExtractedData;
  }>;
  _ocr_outputs?: Array<{
    url: string;
    ocr_text: string;
  }>;
}

export interface MedicineItem {
  name: string;
  unit_cost?: number;
  quantity?: number;
  total?: number;
}

export interface LabTestItem {
  name: string;
  unit_cost?: number;
  quantity?: number;
  total?: number;
}

export interface MedicineValidation {
  matched: string[];
  missing: string[];
}

export interface LabTestValidation {
  matched: string[];
  missing: string[];
}

export interface PolicyValidation {
  covered: boolean;
  coverageDetails: {
    medicinesCovered: boolean;
    labTestsCovered: boolean;
    withinLimits: boolean;
    activePolicy: boolean;
  };
  exclusions: string[];
  limitExceeded?: string;
}

export interface AdjudicationResult {
  medicineValidation: MedicineValidation;
  labTestValidation: LabTestValidation;
  policyValidation: PolicyValidation;
  overallStatus: "approved" | "rejected" | "partial";
}

export interface AdjudicationResponse {
  success: boolean;
  message: string;
  data: {
    extraction: {
      prescription: ExtractedData;
      invoice: ExtractedData;
      lab_report: ExtractedData;
      policy: ExtractedData;
    };
    adjudication: AdjudicationResult;
  };
}

export interface ServiceResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

