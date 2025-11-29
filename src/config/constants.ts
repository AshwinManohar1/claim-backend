export const DEFAULT_FIELDS = {
  prescription: {
    patient_info: {
      patient_name: {
        type: "string",
        description: "Patient's full name as written on prescription",
      },
      prescription_date: {
        type: "date",
        description: "Date when prescription was issued. Format: yyyy-mm-dd (e.g., 2024-01-15).",
      },
    },
    doctor_info: {
      doctor_name: { type: "string", description: "Doctor's full name" },
      doctor_vertical: {
        type: "string",
        description: "Doctor's specialization/vertical.",
      },
    },
    medical_info: {
      diagnosis_primary: {
        type: "string",
        description: "Primary diagnosis condition name.",
      },
      primary_icd_code: {
        type: "string",
        description: "Primary diagnosis ICD-10 code.",
      },
      diagnosis_secondary: {
        type: "array",
        description: "Secondary diagnosis conditions.",
      },
      secondary_diagnosis_icd_code: {
        type: "array",
        description: "ICD-10 codes for secondary diagnoses.",
      },
      clinical_summary: {
        type: "string",
        description: "Clinical summary or notes",
      },
      medicines: {
        type: "array",
        description: "List of prescribed medicines with detailed information",
        items: {
          type: "object",
          properties: {
            medicine_name: {
              type: "string",
              description: "Name of the prescribed medicine",
            },
            medicine_dosage: {
              type: "string",
              description: "Dosage of the medicine (e.g., '500mg', '10ml'). Use null if not visible",
            },
            frequency: {
              type: "string",
              description: "Frequency of medicine intake.",
            },
            duration: {
              type: "string",
              description: "Duration number (e.g., 7, 2, 1). Use null if not visible",
            },
            duration_type: {
              type: "string",
              description: "Duration type: 'days', 'weeks', or 'months'. Use null if not visible",
            },
            timing_of_dosage: {
              type: "string",
              description: "When the medicine should be taken in relation to food.",
              enum: ["Before Food", "After Food"],
            },
          },
        },
      },
      lab_tests: {
        type: "array",
        description: "List of prescribed lab tests",
      },
    },
    clinic_info: {
      clinic_name: {
        type: "string",
        description: "Name of the clinic or hospital",
      },
      clinic_address: {
        type: "string",
        description: "Address of the clinic or hospital",
      },
      clinic_contact_number: {
        type: "array",
        description: "Contact number of the clinic or hospital as strings",
      },
    },
  },
  invoice: {
    document_type: {
      type: "string",
      description: "Specify the document type",
      enum: ["Prescription", "Lab Report", "Invoice"],
    },
    invoice_metadata: {
      invoice_number: {
        type: "string",
        description: "Invoice number or bill reference number",
      },
      invoice_date: {
        type: "date",
        description: "Date when the invoice was issued. Format: yyyy-mm-dd",
      },
      contact_number: {
        type: "array",
        description: "Contact number as strings",
      },
    },
    patient_provider_details: {
      patient_name: {
        type: "string",
        description: "Patient's full name as written on invoice",
      },
      clinic_name: {
        type: "string",
        description: "Name of the hospital, clinic, or healthcare provider",
      },
      clinic_address: {
        type: "string",
        description: "Address of the healthcare provider",
      },
      doctor_name: {
        type: "string",
        description: "Doctor's name (if mentioned on invoice)",
      },
    },
    billing_info: {
      line_items: {
        type: "object",
        description: "Categorized list of services/products grouped by type",
        properties: {
          lab_tests: {
            type: "array",
            description: "List of ALL unique diagnostic tests",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "Name of the diagnostic test or lab procedure",
                },
                unit_cost: {
                  type: "number",
                  description: "Cost per unit of the test/procedure",
                },
                quantity: {
                  type: "number",
                  description: "Number of units/quantity of the test/procedure",
                },
                total: {
                  type: "number",
                  description: "Total cost for this test/procedure",
                },
              },
            },
          },
          medicines: {
            type: "array",
            description: "List of ALL unique medications",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "Name of the medicine or pharmaceutical item",
                },
                unit_cost: {
                  type: "number",
                  description: "Cost per unit of the medicine",
                },
                quantity: {
                  type: "number",
                  description: "Number of units/quantity of the medicine",
                },
                total: {
                  type: "number",
                  description: "Total cost for this medicine",
                },
              },
            },
          },
          others: {
            type: "array",
            description: "List of ALL unique other medical services",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "Name of the other medical service or charge",
                },
                unit_cost: {
                  type: "number",
                  description: "Cost per unit of the service",
                },
                quantity: {
                  type: "number",
                  description: "Number of units/quantity of the service",
                },
                total: {
                  type: "number",
                  description: "Total cost for this service",
                },
              },
            },
          },
        },
      },
      gross_total: {
        type: "number",
        description: "Gross total amount before adjustments",
      },
      tax_amount: { type: "number", description: "Tax amount (if any)" },
      discount_amount: {
        type: "number",
        description: "Total discount or adjustment amount",
      },
      final_amount: {
        type: "number",
        description: "Final amount paid after all adjustments",
      },
    },
  },
  policy: {
    policy_basic_info: {
      policy_number: {
        type: "string",
        description: "Policy number or reference number",
      },
      policy_type: {
        type: "string",
        description: "Type of insurance policy",
      },
      policyholder_name: {
        type: "string",
        description: "Name of the policyholder/insured person",
      },
      insurer_name: {
        type: "string",
        description: "Name of the insurance company",
      },
      policy_start_date: {
        type: "date",
        description: "Policy start date or effective date. Format: yyyy-mm-dd",
      },
      policy_end_date: {
        type: "date",
        description: "Policy end date or expiry date. Format: yyyy-mm-dd",
      },
      sum_insured: {
        type: "number",
        description: "Total sum insured amount",
      },
    },
    policy_coverage: {
      covered_benefits: {
        type: "array",
        description: "List of benefits covered under the policy",
        items: { type: "string" },
      },
      coverage_limits: {
        type: "array",
        description: "List of coverage limits and sub-limits with amounts",
        items: {
          type: "object",
          properties: {
            benefit_name: {
              type: "string",
              description: "Name of the benefit or coverage",
            },
            limit_amount: {
              type: "number",
              description: "Coverage limit amount in numeric value",
            },
            limit_type: {
              type: "string",
              description: "Type of limit",
            },
            is_sub_limit: {
              type: "boolean",
              description: "Whether this is a sub-limit",
            },
            parent_benefit: {
              type: "string",
              description: "Parent benefit name if this is a sub-limit",
            },
          },
        },
      },
    },
    policy_exclusions: {
      excluded_conditions: {
        type: "array",
        description: "List of conditions excluded from coverage",
        items: { type: "string" },
      },
      waiting_periods: {
        type: "array",
        description: "List of waiting periods",
        items: {
          type: "object",
          properties: {
            condition: {
              type: "string",
              description: "Condition or treatment",
            },
            waiting_period: {
              type: "string",
              description: "Waiting period duration",
            },
          },
        },
      },
    },
    policy_terms: {
      deductible: {
        type: "number",
        description: "Deductible amount if applicable",
      },
      co_payment: {
        type: "number",
        description: "Co-payment percentage if applicable",
      },
      premium_amount: { type: "number", description: "Premium amount" },
      premium_frequency: {
        type: "string",
        description: "Premium payment frequency",
      },
    },
    policy_synopsis: {
      key_points: {
        type: "array",
        description: "Key points from the policy",
        items: { type: "string" },
      },
      important_notes: {
        type: "array",
        description: "Important notes from the policy",
        items: { type: "string" },
      },
    },
  },
  lab_report: {
    lab_tests: {
      type: "array",
      description: "List of main laboratory test names",
      items: {
        type: "string",
        description: "Name of the main laboratory test or test panel",
      },
    },
  },
};

export const GPT_MODELS = {
  GPT_4O: "gpt-4o",
};

export const MAX_IMAGE_DIMENSION = 2048;
export const MAX_DPI = 300;
export const MAX_PAGES_PER_BATCH = 5;

export function getDefaultFieldsForType(docType: string): any {
  return DEFAULT_FIELDS[docType as keyof typeof DEFAULT_FIELDS] || DEFAULT_FIELDS.prescription;
}

