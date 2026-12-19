export const INITIAL_CREDENTIALS = [
  {
    id: "CRD-2026-8841",
    skillName: "SQL & Relational Modeling",
    verifiedLevel: 3,
    levelLabel: "Strong",
    issueDate: "14 Oct 2026",
    expiryDate: "14 Oct 2028",
    issuer: "Credentia Assessment Board",
    status: "Active",
    holderName: "Aarav Kulkarni",
    holderId: "11111111-1111-4111-8111-111111111111",
    evidenceSummary: "Scored 89/100 on timed SQL indexing & schema normalization lab.",
    checks: {
      signatureValidity: {
        passed: true,
        label: "Mock Record Check Passed",
        detail: "Demo payload matches stored mock credential hash (not a live cryptographic signature).",
      },
      trustedIssuer: {
        passed: true,
        label: "Trusted Issuer Registered",
        detail: "Credentia Assessment Board is listed in the mock trusted issuers registry.",
      },
      expirationStatus: {
        passed: true,
        label: "Valid (Expires 14 Oct 2028)",
        detail: "Credential is within its two-year validity window.",
      },
      revocationStatus: {
        passed: true,
        label: "Not Revoked",
        detail: "No revocation record found in the mock credential ledger.",
      },
    },
  },
  {
    id: "CRD-2026-7719",
    skillName: "Python & FastAPI",
    verifiedLevel: 3,
    levelLabel: "Strong",
    issueDate: "29 Sep 2026",
    expiryDate: "29 Sep 2028",
    issuer: "Credentia Assessment Board",
    status: "Active",
    holderName: "Aarav Kulkarni",
    holderId: "11111111-1111-4111-8111-111111111111",
    evidenceSummary: "Scored 86/100 on API debugging and database session safety challenge.",
    checks: {
      signatureValidity: {
        passed: true,
        label: "Mock Record Check Passed",
        detail: "Demo payload matches stored mock credential record (mock verification only).",
      },
      trustedIssuer: {
        passed: true,
        label: "Trusted Issuer Registered",
        detail: "Credentia Assessment Board is listed in the mock trusted issuers registry.",
      },
      expirationStatus: {
        passed: true,
        label: "Valid (Expires 29 Sep 2028)",
        detail: "Credential is within its validity window.",
      },
      revocationStatus: {
        passed: true,
        label: "Not Revoked",
        detail: "Active standing confirmed in mock registry.",
      },
    },
  },
  {
    id: "CRD-2024-1903",
    skillName: "JavaScript ES6 Fundamentals",
    verifiedLevel: 2,
    levelLabel: "Working",
    issueDate: "10 Nov 2024",
    expiryDate: "10 Nov 2026",
    issuer: "Credentia University Partner",
    status: "Expired",
    holderName: "Aarav Kulkarni",
    holderId: "11111111-1111-4111-8111-111111111111",
    evidenceSummary: "Completed foundational JS assessment in November 2024.",
    checks: {
      signatureValidity: {
        passed: true,
        label: "Mock Record Check Passed",
        detail: "Historical mock credential entry intact.",
      },
      trustedIssuer: {
        passed: true,
        label: "Trusted Issuer Registered",
        detail: "Credentia University Partner is an approved mock issuer.",
      },
      expirationStatus: {
        passed: false,
        label: "Expired (10 Nov 2026)",
        detail: "Validity window elapsed; re-assessment required to renew.",
      },
      revocationStatus: {
        passed: true,
        label: "Not Revoked",
        detail: "Not revoked prior to expiration.",
      },
    },
  },
  {
    id: "CRD-2025-3310",
    skillName: "Legacy Cloud CLI Foundations",
    verifiedLevel: 1,
    levelLabel: "Beginner",
    issueDate: "04 May 2025",
    expiryDate: "04 May 2027",
    issuer: "External Workshop Partner",
    status: "Revoked",
    holderName: "Aarav Kulkarni",
    holderId: "11111111-1111-4111-8111-111111111111",
    evidenceSummary: "Superseded and revoked by issuer after syllabus retirement.",
    checks: {
      signatureValidity: {
        passed: true,
        label: "Mock Record Check Passed",
        detail: "Original mock record exists in ledger.",
      },
      trustedIssuer: {
        passed: true,
        label: "Issuer Verified",
        detail: "External Workshop Partner is listed in mock issuer archive.",
      },
      expirationStatus: {
        passed: true,
        label: "Within Date Window",
        detail: "Expiry date has not passed, but status is overridden by revocation.",
      },
      revocationStatus: {
        passed: false,
        label: "Revoked by Issuer",
        detail: "Marked revoked on 12 Jan 2026 due to retired curriculum.",
      },
    },
  },
];

export const CREDENTIAL_HISTORY = [
  { date: "14 Oct 2026", action: "Issued CRD-2026-8841 (SQL & Relational Modeling — Level 3)" },
  { date: "29 Sep 2026", action: "Issued CRD-2026-7719 (Python & FastAPI — Level 3)" },
  { date: "12 Jan 2026", action: "Revoked CRD-2025-3310 (Syllabus retired by issuer)" },
  { date: "10 Nov 2024", action: "Issued CRD-2024-1903 (JavaScript ES6 Fundamentals — Level 2)" },
];
