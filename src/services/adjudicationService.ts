import {
  ExtractedData,
  AdjudicationResult,
  MedicineValidation,
  LabTestValidation,
  PolicyValidation,
  ServiceResponse,
} from "../types";

export class AdjudicationService {
  /**
   * Normalize string for comparison (lowercase, trim, remove special chars)
   */
  private normalizeString(str: string): string {
    return str
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, "")
      .replace(/\s+/g, " ");
  }

  /**
   * Check if two strings match (case-insensitive, normalized)
   */
  private stringsMatch(str1: string, str2: string): boolean {
    return this.normalizeString(str1) === this.normalizeString(str2);
  }

  /**
   * Validate medicines in invoice against prescription
   */
  private validateMedicines(
    invoiceMedicines: Array<{ name: string }>,
    prescriptionMedicines: Array<{ medicine_name: string }>
  ): MedicineValidation {
    const matched: string[] = [];
    const missing: string[] = [];

    const prescriptionMedicineNames = prescriptionMedicines.map((m) =>
      this.normalizeString(m.medicine_name || "")
    );

    for (const invoiceMed of invoiceMedicines) {
      const invoiceName = this.normalizeString(invoiceMed.name || "");
      const found = prescriptionMedicineNames.some((presName) =>
        presName.includes(invoiceName) || invoiceName.includes(presName)
      );

      if (found) {
        matched.push(invoiceMed.name);
      } else {
        missing.push(invoiceMed.name);
      }
    }

    return { matched, missing };
  }

  /**
   * Validate lab tests in invoice against lab report
   */
  private validateLabTests(
    invoiceTests: Array<{ name: string }>,
    labReportTests: string[]
  ): LabTestValidation {
    const matched: string[] = [];
    const missing: string[] = [];

    const labTestNames = labReportTests.map((t) => this.normalizeString(t));

    for (const invoiceTest of invoiceTests) {
      const invoiceName = this.normalizeString(invoiceTest.name || "");
      const found = labTestNames.some((labName) =>
        labName.includes(invoiceName) || invoiceName.includes(labName)
      );

      if (found) {
        matched.push(invoiceTest.name);
      } else {
        missing.push(invoiceTest.name);
      }
    }

    return { matched, missing };
  }

  /**
   * Validate policy coverage
   */
  private validatePolicy(
    invoice: ExtractedData,
    policy: ExtractedData
  ): PolicyValidation {
    const policyBasicInfo = policy.policy_basic_info || {};
    const policyCoverage = policy.policy_coverage || {};
    const policyExclusions = policy.policy_exclusions || {};

    // Check if policy is active
    const startDate = policyBasicInfo.policy_start_date
      ? new Date(policyBasicInfo.policy_start_date)
      : null;
    const endDate = policyBasicInfo.policy_end_date
      ? new Date(policyBasicInfo.policy_end_date)
      : null;
    const now = new Date();
    const activePolicy =
      (!startDate || startDate <= now) && (!endDate || endDate >= now);

    // Check covered benefits
    const coveredBenefits =
      policyCoverage.covered_benefits || [];
    const hasPharmacyCoverage = coveredBenefits.some((b: string) =>
      this.normalizeString(b).includes("pharmacy") ||
      this.normalizeString(b).includes("medicine") ||
      this.normalizeString(b).includes("opd")
    );
    const hasLabCoverage = coveredBenefits.some((b: string) =>
      this.normalizeString(b).includes("lab") ||
      this.normalizeString(b).includes("diagnostic") ||
      this.normalizeString(b).includes("opd")
    );

    // Check exclusions
    const excludedConditions =
      policyExclusions.excluded_conditions || [];
    const exclusions: string[] = [];

    // Check coverage limits
    const coverageLimits = policyCoverage.coverage_limits || [];
    const invoiceTotal =
      invoice.billing_info?.final_amount ||
      invoice.billing_info?.gross_total ||
      0;

    let withinLimits = true;
    let limitExceeded: string | undefined;

    // Check if invoice total exceeds any relevant limits
    for (const limit of coverageLimits) {
      const limitAmount = limit.limit_amount || 0;
      const benefitName = this.normalizeString(limit.benefit_name || "");

      if (
        (benefitName.includes("opd") ||
          benefitName.includes("pharmacy") ||
          benefitName.includes("lab")) &&
        invoiceTotal > limitAmount
      ) {
        withinLimits = false;
        limitExceeded = limit.benefit_name;
        break;
      }
    }

    const medicinesCovered = hasPharmacyCoverage;
    const labTestsCovered = hasLabCoverage;

    const covered =
      activePolicy &&
      medicinesCovered &&
      labTestsCovered &&
      withinLimits &&
      exclusions.length === 0;

    return {
      covered,
      coverageDetails: {
        medicinesCovered,
        labTestsCovered,
        withinLimits,
        activePolicy,
      },
      exclusions,
      limitExceeded,
    };
  }

  /**
   * Determine overall adjudication status
   */
  private determineOverallStatus(
    medicineValidation: MedicineValidation,
    labTestValidation: LabTestValidation,
    policyValidation: PolicyValidation
  ): "approved" | "rejected" | "partial" {
    const allMedicinesMatched = medicineValidation.missing.length === 0;
    const allTestsMatched = labTestValidation.missing.length === 0;
    const policyValid = policyValidation.covered;

    if (allMedicinesMatched && allTestsMatched && policyValid) {
      return "approved";
    } else if (
      medicineValidation.missing.length > 0 ||
      labTestValidation.missing.length > 0 ||
      !policyValid
    ) {
      return "rejected";
    } else {
      return "partial";
    }
  }

  /**
   * Main adjudication method
   */
  async adjudicate(
    prescription: ExtractedData,
    invoice: ExtractedData,
    labReport: ExtractedData,
    policy: ExtractedData
  ): Promise<ServiceResponse<AdjudicationResult>> {
    try {
      // Extract medicines from invoice
      const invoiceMedicines =
        invoice.billing_info?.line_items?.medicines || [];

      // Extract medicines from prescription
      const prescriptionMedicines =
        prescription.medical_info?.medicines || [];

      // Extract lab tests from invoice
      const invoiceLabTests =
        invoice.billing_info?.line_items?.lab_tests || [];

      // Extract lab tests from lab report
      const labReportTests = labReport.lab_tests || [];

      // Validate medicines
      const medicineValidation = this.validateMedicines(
        invoiceMedicines,
        prescriptionMedicines
      );

      // Validate lab tests
      const labTestValidation = this.validateLabTests(
        invoiceLabTests,
        labReportTests
      );

      // Validate policy
      const policyValidation = this.validatePolicy(invoice, policy);

      // Determine overall status
      const overallStatus = this.determineOverallStatus(
        medicineValidation,
        labTestValidation,
        policyValidation
      );

      const result: AdjudicationResult = {
        medicineValidation,
        labTestValidation,
        policyValidation,
        overallStatus,
      };

      return {
        success: true,
        message: "Adjudication completed successfully",
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Adjudication failed: ${error.message}`,
      };
    }
  }
}

export const adjudicationService = new AdjudicationService();

