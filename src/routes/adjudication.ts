import { Router, Request, Response } from "express";
import { extractDocument } from "../services/documentExtractor";
import { adjudicationService } from "../services/adjudicationService";
import { AdjudicationRequest, AdjudicationResponse, ServiceResponse, DocumentFile } from "../types";
import { getDefaultFieldsForType } from "../config/constants";

const router = Router();

router.post("/adjudicate", async (req: Request, res: Response) => {
  try {
    const request: AdjudicationRequest = req.body;

    // Helper function to get document input
    const getDocumentInput = (doc: DocumentFile) => {
      if (doc.base64) {
        return { input: doc.base64, isBase64: true };
      } else if (doc.url) {
        return { input: doc.url, isBase64: false };
      }
      return null;
    };

    // Validate request - each document must have either url or base64
    const prescriptionInput = getDocumentInput(request.prescription);
    const invoiceInput = getDocumentInput(request.invoice);
    const labReportInput = getDocumentInput(request.lab_report);
    const policyInput = getDocumentInput(request.policy);

    if (!prescriptionInput || !invoiceInput || !labReportInput || !policyInput) {
      return res.status(400).json({
        success: false,
        message: "Each document must have either 'url' or 'base64' field",
      });
    }

    // Extract all documents in parallel
    const [prescriptionResult, invoiceResult, labReportResult, policyResult] =
      await Promise.all([
        extractDocument(
          prescriptionInput.input,
          "prescription",
          getDefaultFieldsForType("prescription"),
          prescriptionInput.isBase64
        ),
        extractDocument(
          invoiceInput.input,
          "invoice",
          getDefaultFieldsForType("invoice"),
          invoiceInput.isBase64
        ),
        extractDocument(
          labReportInput.input,
          "lab_report",
          getDefaultFieldsForType("lab_report"),
          labReportInput.isBase64
        ),
        extractDocument(
          policyInput.input,
          "policy",
          getDefaultFieldsForType("policy"),
          policyInput.isBase64
        ),
      ]);

    // Get extracted data from results
    const prescriptionData = prescriptionResult.documents[0]?.data || {};
    const invoiceData = invoiceResult.documents[0]?.data || {};
    const labReportData = labReportResult.documents[0]?.data || {};
    const policyData = policyResult.documents[0]?.data || {};

    // Run adjudication
    const adjudicationResult = await adjudicationService.adjudicate(
      prescriptionData,
      invoiceData,
      labReportData,
      policyData
    );

    if (!adjudicationResult.success || !adjudicationResult.data) {
      return res.status(500).json(adjudicationResult);
    }

    // Build response
    const response: AdjudicationResponse = {
      success: true,
      message: "Adjudication completed successfully",
      data: {
        extraction: {
          prescription: prescriptionData,
          invoice: invoiceData,
          lab_report: labReportData,
          policy: policyData,
        },
        adjudication: adjudicationResult.data,
      },
    };

    return res.json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: `Adjudication endpoint error: ${error.message}`,
    });
  }
});

export default router;

