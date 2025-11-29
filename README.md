# Adjudication Backend

Document adjudication service for medical claims validation.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Add your API keys to `.env`:
- `OPENAI_API_KEY` - OpenAI API key for GPT-4o
- `GEMINI_API_KEY` - Google Gemini API key
- `PORT` - Server port (default: 3000)

## Running

Development:
```bash
npm run dev
```

Production:
```bash
npm run build
npm start
```

## API Endpoints

### POST `/api/adjudicate`

Adjudicates medical claims by validating invoice items against prescription, lab report, and policy.

**Request Body:**

You can provide either `url` or `base64` for each document:

```json
{
  "prescription": { "url": "https://example.com/prescription.pdf" },
  "invoice": { "base64": "data:application/pdf;base64,JVBERi0xLjQK..." },
  "lab_report": { "url": "https://example.com/lab_report.pdf" },
  "policy": { "base64": "data:application/pdf;base64,JVBERi0xLjQK..." }
}
```

**Note:** Each document must have either `url` OR `base64` (not both). Base64 can include the data URL prefix (`data:mime/type;base64,`) or just the base64 string.

**Response:**
```json
{
  "success": true,
  "message": "Adjudication completed successfully",
  "data": {
    "extraction": {
      "prescription": { ... },
      "invoice": { ... },
      "lab_report": { ... },
      "policy": { ... }
    },
    "adjudication": {
      "medicineValidation": {
        "matched": ["Medicine A", "Medicine B"],
        "missing": []
      },
      "labTestValidation": {
        "matched": ["Test A"],
        "missing": []
      },
      "policyValidation": {
        "covered": true,
        "coverageDetails": { ... },
        "exclusions": []
      },
      "overallStatus": "approved"
    }
  }
}
```

### GET `/health`

Health check endpoint.

## Adjudication Logic

1. **Medicine Validation**: Checks if all medicines in invoice are present in prescription
2. **Lab Test Validation**: Checks if all lab tests in invoice are present in lab report
3. **Policy Validation**: Checks if items are covered by policy, within limits, and policy is active
4. **Overall Status**: Returns "approved", "rejected", or "partial" based on validations

