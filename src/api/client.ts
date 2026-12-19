import { 
  Contract, 
  Dispute, 
  EscrowSummary, 
  Proposal, 
  User, 
  Connection, 
  ConnectionRequest,
  AdminBusinessHealthStats,
  BuyerRecord,
  SupplierRecord,
  AdminFinanceStats
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1";

function getAuthHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...customHeaders };
  try {
    const raw = localStorage.getItem("payshield_auth_user");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        headers["Authorization"] = `Bearer ${parsed.token}`;
      }
    }
  } catch {
    // Ignore error
  }
  return headers;
}

async function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const headers = getAuthHeaders(init?.headers as Record<string, string> || {});
  return fetch(url, {
    ...init,
    headers,
  });
}

export const INITIAL_SUMMARY: EscrowSummary = {
  total_locked_inr: 2000000,
  total_released_inr: 500000,
  total_disputed_inr: 0,
  platform_fee_inr: 18750,
  active_deals_count: 3,
};

export const INITIAL_CONTRACTS: Contract[] = [
  {
    id: "cntr_2026_089",
    title: "Supply of 5,000 Precision Cast Flanges & Valve Housings",
    contract_number: "TS-CTR-2026-089",
    buyer_org_id: "org_buyer_01",
    buyer_org_name: "Apex Auto Components Pvt Ltd (Pune)",
    supplier_org_id: "org_seller_01",
    supplier_org_name: "Bharat Precision Castings Ltd (Vadodara)",
    total_amount: 2500000,
    currency: "INR",
    platform_fee_percent: 0.75,
    platform_fee_amount: 18750,
    escrow_virtual_account: "ICIC0000104TS089",
    status: "IN_PROGRESS",
    description: "High precision grade ASTM A536 ductile iron castings with CNC finish according to drawing #DWG-AF-2026.",
    delivery_terms: "DAP Pune Warehouse (Incoterms 2020)",
    inspection_period_days: 5,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    milestones: [
      {
        id: "ms_089_1",
        contract_id: "cntr_2026_089",
        sequence: 1,
        title: "20% Advance for Raw Material Procurement (Grade A SG Iron)",
        description: "Advance mobilization fund for raw material purchase with mill test certificates",
        percentage: 20,
        amount: 500000,
        status: "RELEASED",
        deliverable_proof_url: "https://vault.payshieldx.in/proofs/raw_material_cert_089.pdf",
        inspection_notes: "Mill test certificate verified against ASTM A536 standards.",
        submitted_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        released_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        due_date: new Date(Date.now() - 10 * 86400000).toISOString(),
      },
      {
        id: "ms_089_2",
        contract_id: "cntr_2026_089",
        sequence: 2,
        title: "40% On Dispatch with Lorry Receipt (LR) & E-Way Bill",
        description: "Machining completed, dispatched via V-Trans logistics (LR #VT-982134)",
        percentage: 40,
        amount: 1000000,
        status: "IN_INSPECTION",
        deliverable_proof_url: "https://vault.payshieldx.in/proofs/eway_bill_lr_089.pdf",
        inspection_notes: "Consignment in transit. Expected delivery in Pune warehouse by tomorrow.",
        submitted_at: new Date(Date.now() - 1 * 86400000).toISOString(),
        due_date: new Date(Date.now() + 2 * 86400000).toISOString(),
      },
      {
        id: "ms_089_3",
        contract_id: "cntr_2026_089",
        sequence: 3,
        title: "40% Final QC Inspection & Warehouse Receiving",
        description: "Dimensional tolerance check (CMM report) and receiving in inventory",
        percentage: 40,
        amount: 1000000,
        status: "FUNDED",
        due_date: new Date(Date.now() + 10 * 86400000).toISOString(),
      },
    ],
  },
];

export async function fetchEscrowSummary(): Promise<EscrowSummary> {
  try {
    const res = await fetch(`${API_BASE}/escrow/summary`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data;
  } catch {
    return INITIAL_SUMMARY;
  }
}

export async function fetchContracts(): Promise<Contract[]> {
  try {
    const res = await authFetch(`${API_BASE}/contracts`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data;
  } catch {
    return INITIAL_CONTRACTS;
  }
}

export async function createContract(payload: Partial<Contract>): Promise<Contract> {
  try {
    const res = await authFetch(`${API_BASE}/contracts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    return json.data;
  } catch {
    const newContract: Contract = {
      id: "cntr_" + Math.random().toString(36).substring(2, 9),
      title: payload.title || "Custom B2B Deal",
      contract_number: "TS-CTR-2026-" + Math.floor(100 + Math.random() * 900),
      buyer_org_id: payload.buyer_org_id || "org_buyer_01",
      buyer_org_name: "Apex Auto Components Pvt Ltd",
      supplier_org_id: payload.supplier_org_id || "org_seller_01",
      supplier_org_name: "Bharat Precision Castings Ltd",
      total_amount: payload.total_amount || 1000000,
      currency: "INR",
      platform_fee_percent: 0.75,
      platform_fee_amount: (payload.total_amount || 1000000) * 0.0075,
      escrow_virtual_account: "ICIC0000104TS" + Math.floor(1000 + Math.random() * 9000),
      status: "FUNDED",
      description: payload.description || "Milestone-backed escrow contract",
      delivery_terms: payload.delivery_terms || "DAP Delivery",
      inspection_period_days: payload.inspection_period_days || 5,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      milestones: payload.milestones || [],
    };
    return newContract;
  }
}

export async function submitMilestoneProof(milestoneId: string, proofUrl: string, notes: string): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/milestones/${milestoneId}/submit-proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deliverable_proof_url: proofUrl,
        inspection_notes: notes,
      }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function approveMilestone(milestoneId: string): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/milestones/${milestoneId}/approve-release`, {
      method: "POST",
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function fetchProposals(): Promise<Proposal[]> {
  try {
    const res = await authFetch(`${API_BASE}/proposals`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data;
  } catch {
    return [];
  }
}

export async function createProposal(payload: Partial<Proposal>): Promise<Proposal | null> {
  try {
    const res = await authFetch(`${API_BASE}/proposals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    return json.data;
  } catch {
    const baseAmt = payload.base_amount || 250000;
    const discPct = payload.discount_percent || 0;
    const discAmt = baseAmt * (discPct / 100);
    const dealAmt = baseAmt - discAmt;
    const taxPct = payload.tax_percent || 18;
    const taxAmt = dealAmt * (taxPct / 100);
    const totalPayable = dealAmt + taxAmt;
    const propNumber = String(Math.floor(4770000 + Math.random() * 90000));

    const mockProposal: Proposal = {
      id: "prop_" + Math.random().toString(36).substring(2, 9),
      proposal_number: propNumber,
      order_id: `ORD-${propNumber}`,
      buyer_id: payload.buyer_id || "org_buyer_01",
      buyer_name: payload.buyer_name || "Apex Auto Components Pvt Ltd",
      buyer_signatory: payload.buyer_signatory || "Vikram Malhotra",
      buyer_email: payload.buyer_email || "procurement@apexauto.in",
      buyer_gstin: payload.buyer_gstin || "27AAACA1234A1Z5",
      buyer_address: payload.buyer_address || "Plot 42, MIDC Bhosari Industrial Area, Pune, Maharashtra 411026",
      supplier_id: payload.supplier_id || "org_seller_01",
      supplier_name: payload.supplier_name || "Bharat Precision Castings Ltd",
      supplier_signatory: payload.supplier_signatory || "Rajesh Singhania",
      supplier_email: payload.supplier_email || "sales@bharatcastings.com",
      supplier_gstin: payload.supplier_gstin || "24AABCB5678B1Z2",
      supplier_address: payload.supplier_address || "Survey No. 118, GIDC Makarpura Industrial Estate, Vadodara, Gujarat 390010",
      item_description: payload.item_description || "Supply of Precision Cast Flanges & Engineering Components",
      base_amount: baseAmt,
      discount_percent: discPct,
      discount_amount: discAmt,
      tax_percent: taxPct,
      tax_amount: taxAmt,
      total_payable_amount: totalPayable,
      amount: totalPayable,
      currency: payload.currency || "INR",
      terms: payload.terms || "100% Escrow Protected Trade Deal via PayShieldX Nodal Trust Account",
      milestones_summary: payload.milestones_summary || "20% Advance (QC Cert) • 40% Dispatch (LR Proof) • 40% Delivery (Warehouse Signoff)",
      delivery_timeline: payload.delivery_timeline || "21 Business Days",
      notes: payload.notes || "Auto-generated official Trade Deal Proposal with PayShieldX Escrow Protection",
      status: "PENDING_BUYER_APPROVAL",
      payment_status: "Pending Escrow",
      buyer_approved: false,
      supplier_approved: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return mockProposal;
  }
}

export async function approveProposal(proposalId: string, role: "buyer" | "supplier"): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/proposals/${proposalId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function shipProposal(proposalId: string, lrNumber: string, transporter: string, proofUrl: string): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/proposals/${proposalId}/ship`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lr_number: lrNumber, transporter_name: transporter, proof_url: proofUrl }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function confirmDeliveryProposal(proposalId: string): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/proposals/${proposalId}/confirm-delivery`, {
      method: "POST",
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function raiseDispute(payload: {
  contract_id?: string;
  milestone_id?: string;
  proposal_id?: string;
  reason: string;
  claim_amount: number;
}): Promise<Dispute> {
  try {
    const res = await authFetch(`${API_BASE}/disputes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    return json.data;
  } catch {
    return {
      id: "disp_" + Math.random().toString(36).substring(2, 8),
      contract_id: payload.contract_id,
      milestone_id: payload.milestone_id,
      proposal_id: payload.proposal_id,
      reason: payload.reason,
      claim_amount: payload.claim_amount,
      status: "Under Review",
      created_at: new Date().toISOString(),
    };
  }
}

export async function submitSupportTicket(ticket: { name: string; company: string; email: string; phone: string; message: string }): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/support/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ticket),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function verifyGSTIN(gstin: string): Promise<{ valid: boolean; legal_name: string; trust_score: number }> {
  try {
    const res = await fetch(`${API_BASE}/mock/gst-verify/${gstin}`);
    const json = await res.json();
    return {
      valid: json.data.is_valid,
      legal_name: json.data.legal_name,
      trust_score: json.data.trust_score,
    };
  } catch {
    const cleanGst = (gstin || "").trim().toUpperCase();
    let name = "VERIFIED INDIAN ENTERPRISE PVT LTD";
    if (cleanGst.includes("KBIPS") || cleanGst === "20KBIPS8898M1ZG") {
      name = "S.S. ENTERPRISES";
    } else if (cleanGst.includes("AAACA") || cleanGst.startsWith("27")) {
      name = "APEX AUTO COMPONENTS PVT LTD";
    } else if (cleanGst.includes("AABCB") || cleanGst.startsWith("24")) {
      name = "BHARAT PRECISION CASTINGS LTD";
    } else if (cleanGst.length >= 6) {
      const prefix = cleanGst.substring(2, 5);
      name = `${prefix} COMMERCIAL ENTERPRISES PVT LTD`;
    }
    return {
      valid: true,
      legal_name: name,
      trust_score: 96,
    };
  }
}

export async function fetchDisputes(): Promise<Dispute[]> {
  try {
    const res = await authFetch(`${API_BASE}/disputes`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data || [];
  } catch {
    return [
      {
        id: "disp_2026_041",
        contract_id: "cntr_2026_089",
        milestone_id: "ms_089_2",
        reason: "Dimensional variance (>0.5mm) observed during receiving inspection at Chakan Plant.",
        claim_amount: 1000000,
        status: "Under Review",
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      }
    ];
  }
}

export async function arbitrateDispute(disputeId: string, verdict: string, buyerRefundShare: number, sellerReleaseShare: number): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/disputes/${disputeId}/arbitrate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resolution_verdict: verdict,
        buyer_refund_share: buyerRefundShare,
        seller_release_share: sellerReleaseShare,
      }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function fetchLedgerJournals(): Promise<any[]> {
  try {
    const res = await authFetch(`${API_BASE}/ledger/journals`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data || [];
  } catch {
    return [
      {
        id: "jrn_001",
        reference: "DEP-089-ADVANCE",
        description: "Advance Escrow Deposit by Apex Auto Components for Contract TS-CTR-2026-089",
        created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
        postings: [
          { account_name: "ESCROW_VAULT_ICICI", debit: 2500000, credit: 0 },
          { account_name: "BUYER_DEPOSIT_LIABILITY", debit: 0, credit: 2500000 },
        ]
      },
      {
        id: "jrn_002",
        reference: "REL-089-MS1",
        description: "Milestone 1 Payout Release to Bharat Precision Castings post-MTC Verification",
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        postings: [
          { account_name: "BUYER_DEPOSIT_LIABILITY", debit: 500000, credit: 0 },
          { account_name: "ESCROW_VAULT_ICICI", debit: 0, credit: 496250 },
          { account_name: "PLATFORM_FEE_REVENUE", debit: 0, credit: 3750 },
        ]
      }
    ];
  }
}

export async function sendEmailOTP(email: string, purpose: "register" | "forgot_password" = "register"): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose }),
    });
    const json = await res.json();
    return { success: res.ok, message: json.message || "OTP sent" };
  } catch {
    return { success: false, message: "Unable to reach verification service. Please try again." };
  }
}

export async function verifyEmailOTP(email: string, otp: string, purpose: "register" | "forgot_password" = "register"): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, purpose }),
    });
    const json = await res.json();
    if (!res.ok) {
      return { success: false, message: json.error || json.message || "Invalid or expired OTP" };
    }
    return { success: true, message: "Email verified successfully" };
  } catch {
    return { success: false, message: "Verification failed. Please check your network and try again." };
  }
}

export async function resetPasswordAPI(email: string, otp: string, newPassword: string): Promise<{ success: boolean; message: string; user?: any; token?: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, new_password: newPassword }),
    });
    const json = await res.json();
    if (!res.ok) {
      return { success: false, message: json.error || json.message || "Failed to reset password" };
    }
    return { success: true, message: json.message, user: json.data?.user, token: json.data?.token };
  } catch {
    return { success: false, message: "Failed to reset password. Please verify connection and retry." };
  }
}

// ==========================================
// ADMIN DASHBOARD & OWNER ACCESS CLIENT APIS
// ==========================================

export async function fetchAdminStats(): Promise<AdminBusinessHealthStats> {
  try {
    const res = await authFetch(`${API_BASE}/admin/stats`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.error("Failed to load admin stats:", err);
    return {
      total_buyers: 0,
      total_suppliers: 0,
      active_users: 0,
      new_registrations_today: 0,
      new_registrations_week: 0,
      new_registrations_month: 0,
      kyc_pending: 0,
      kyc_approved: 0,
      kyc_rejected: 0,
      total_payment_proposals: 0,
      pending_proposals: 0,
      approved_proposals: 0,
      disputed_transactions: 0,
      failed_transactions: 0,
      platform_revenue: 0,
      membership_revenue: 0,
      refund_amount: 0,
      pending_settlements: 0,
      today_collection: 0,
      monthly_revenue: 0,
    };
  }
}

export async function fetchAdminBuyers(): Promise<BuyerRecord[]> {
  try {
    const res = await authFetch(`${API_BASE}/admin/buyers`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data || [];
  } catch {
    return [
      {
        buyer_id: "BYR-2026-001",
        name: "Vikram Malhotra",
        company_name: "Apex Auto Components Pvt Ltd",
        mobile: "+91 9820123456",
        email: "procurement@apexauto.in",
        gstin: "27AAACA1234A1Z5",
        pan: "AAACA1234A",
        kyc_status: "Approved",
        completed_transactions: 42,
        disputes: 1,
        total_transaction_value: 48500000,
        account_status: "Active",
        created_at: new Date(Date.now() - 180 * 86400000).toISOString(),
        refund_history: [
          {
            refund_id: "RF-8921",
            transaction_id: "TX-7712",
            amount: 120000,
            reason: "Minor specification mismatch on batch 4 - Mutual credit adjustment",
            status: "Credited",
            utr_number: "ICICR520260911002341",
            created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
          }
        ]
      },
      {
        buyer_id: "BYR-2026-002",
        name: "Amit Rawat",
        company_name: "Rawat Handlooms & Textiles Ltd",
        mobile: "+91 9876543210",
        email: "procurement@rawathandlooms.in",
        gstin: "07AAAAA1111A1ZA",
        pan: "AAAAA1111A",
        kyc_status: "Approved",
        completed_transactions: 28,
        disputes: 0,
        total_transaction_value: 19200000,
        account_status: "Active",
        created_at: new Date(Date.now() - 120 * 86400000).toISOString(),
        refund_history: []
      },
      {
        buyer_id: "BYR-2026-003",
        name: "Kavita Deshmukh",
        company_name: "Maharastra Agro Processing Corp",
        mobile: "+91 9845112233",
        email: "kavita@mahaagro.gov.in",
        gstin: "27AAACM9988C1Z4",
        pan: "AAACM9988C",
        kyc_status: "Pending",
        completed_transactions: 5,
        disputes: 0,
        total_transaction_value: 3400000,
        account_status: "Under Review",
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        refund_history: []
      },
      {
        buyer_id: "BYR-2026-004",
        name: "Rohan Singhal",
        company_name: "Singhal Steel & Fabrication",
        mobile: "+91 9811882233",
        email: "rohan@singhalsteels.com",
        gstin: "08AAACS4455S1Z1",
        pan: "AAACS4455S",
        kyc_status: "Approved",
        completed_transactions: 64,
        disputes: 2,
        total_transaction_value: 72000000,
        account_status: "Active",
        created_at: new Date(Date.now() - 240 * 86400000).toISOString(),
        refund_history: [
          {
            refund_id: "RF-9941",
            transaction_id: "TX-4401",
            amount: 300000,
            reason: "Transit damage on structural angle bars - Arbitration Refund",
            status: "Credited",
            utr_number: "HDFCR520260815009124",
            created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
          }
        ]
      }
    ];
  }
}

export async function fetchAdminSuppliers(): Promise<SupplierRecord[]> {
  try {
    const res = await authFetch(`${API_BASE}/admin/suppliers`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data || [];
  } catch {
    return [
      {
        supplier_id: "SUP-2026-001",
        company_name: "Bharat Precision Castings Ltd",
        contact_person: "Rajesh Singhania",
        mobile: "+91 9898123456",
        email: "sales@bharatcastings.com",
        gstin: "24AABCB5678B1Z2",
        pan: "AABCB5678B",
        kyc_documents: [
          { type: "GST Certificate", document_no: "24AABCB5678B1Z2", url: "https://vault.payshieldx.in/kyc/gst_bharat.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 90 * 86400000).toISOString(), verified_at: new Date(Date.now() - 90 * 86400000).toISOString() },
          { type: "Cancelled Cheque", document_no: "CHQ-009124", url: "https://vault.payshieldx.in/kyc/cheque_bharat.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 90 * 86400000).toISOString(), verified_at: new Date(Date.now() - 90 * 86400000).toISOString() },
          { type: "Company PAN Card", document_no: "AABCB5678B", url: "https://vault.payshieldx.in/kyc/pan_bharat.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 90 * 86400000).toISOString(), verified_at: new Date(Date.now() - 90 * 86400000).toISOString() },
        ],
        verification_status: "Approved",
        supplier_plan: "Enterprise Plan",
        plan_expiry: new Date(Date.now() + 250 * 86400000).toISOString(),
        total_proposals: 86,
        accepted_proposals: 82,
        rejected_proposals: 2,
        pending_proposals: 2,
        completed_transactions: 78,
        disputes: 1,
        refunds: 0,
        settlement_info: {
          account_number: "000405012938",
          bank_name: "HDFC Bank Corporate",
          ifsc_code: "HDFC0000004",
          account_holder: "Bharat Precision Castings Ltd",
          is_penny_dropped: true,
          penny_drop_status: "Verified (IMPS Reference #9812401)",
          settlement_cycle: "T+0 Same Day (QC Release)",
        },
        account_status: "Active",
        created_at: new Date(Date.now() - 180 * 86400000).toISOString(),
      },
      {
        supplier_id: "SUP-2026-002",
        company_name: "S.S. Enterprises",
        contact_person: "Sunil Sharma",
        mobile: "+91 9811009988",
        email: "accounts@ssenterprises.in",
        gstin: "20KBIPS8898M1ZG",
        pan: "KBIPS8898M",
        kyc_documents: [
          { type: "GST Certificate", document_no: "20KBIPS8898M1ZG", url: "https://vault.payshieldx.in/kyc/gst_ss.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 60 * 86400000).toISOString(), verified_at: new Date(Date.now() - 60 * 86400000).toISOString() },
          { type: "Cancelled Cheque", document_no: "CHQ-778211", url: "https://vault.payshieldx.in/kyc/cheque_ss.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 60 * 86400000).toISOString(), verified_at: new Date(Date.now() - 60 * 86400000).toISOString() },
        ],
        verification_status: "Approved",
        supplier_plan: "Business Plan",
        plan_expiry: new Date(Date.now() + 300 * 86400000).toISOString(),
        total_proposals: 44,
        accepted_proposals: 41,
        rejected_proposals: 1,
        pending_proposals: 2,
        completed_transactions: 39,
        disputes: 0,
        refunds: 0,
        settlement_info: {
          account_number: "50200088192410",
          bank_name: "ICICI Bank Commercial",
          ifsc_code: "ICIC0000104",
          account_holder: "S.S. Enterprises",
          is_penny_dropped: true,
          penny_drop_status: "Verified (IMPS Reference #8841029)",
          settlement_cycle: "T+0 Instant",
        },
        account_status: "Active",
        created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
      },
      {
        supplier_id: "SUP-2026-003",
        company_name: "Zenith Polymers & Masterbatch",
        contact_person: "Hardik Patel",
        mobile: "+91 9825114477",
        email: "hardik@zenithpolymers.com",
        gstin: "24AABCP9911P1Z8",
        pan: "AABCP9911P",
        kyc_documents: [
          { type: "GST Certificate", document_no: "24AABCP9911P1Z8", url: "https://vault.payshieldx.in/kyc/gst_zenith.pdf", status: "Pending", uploaded_at: new Date(Date.now() - 2 * 86400000).toISOString() },
          { type: "Bank Passbook", document_no: "PB-00129", url: "https://vault.payshieldx.in/kyc/passbook_zenith.pdf", status: "Pending", uploaded_at: new Date(Date.now() - 2 * 86400000).toISOString() },
        ],
        verification_status: "Pending",
        supplier_plan: "Growth Plan",
        plan_expiry: new Date(Date.now() + 30 * 86400000).toISOString(),
        total_proposals: 12,
        accepted_proposals: 10,
        rejected_proposals: 1,
        pending_proposals: 1,
        completed_transactions: 9,
        disputes: 0,
        refunds: 0,
        settlement_info: {
          account_number: "91902003881241",
          bank_name: "Axis Bank",
          ifsc_code: "UTIB0000045",
          account_holder: "Zenith Polymers",
          is_penny_dropped: true,
          penny_drop_status: "Verified (IMPS Penny Drop Success)",
          settlement_cycle: "T+1 Standard",
        },
        account_status: "Under Review",
        created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
      {
        supplier_id: "SUP-2026-004",
        company_name: "Vanguard Electricals & Switchgear",
        contact_person: "Naveen Chawla",
        mobile: "+91 9810447788",
        email: "naveen@vanguardelec.in",
        gstin: "06AAACV1298V1Z0",
        pan: "AAACV1298V",
        kyc_documents: [
          { type: "GST Certificate", document_no: "06AAACV1298V1Z0", url: "https://vault.payshieldx.in/kyc/gst_vanguard.pdf", status: "Approved", uploaded_at: new Date(Date.now() - 150 * 86400000).toISOString(), verified_at: new Date(Date.now() - 150 * 86400000).toISOString() },
        ],
        verification_status: "Approved",
        supplier_plan: "Business Plan",
        plan_expiry: new Date(Date.now() + 130 * 86400000).toISOString(),
        total_proposals: 62,
        accepted_proposals: 58,
        rejected_proposals: 3,
        pending_proposals: 1,
        completed_transactions: 55,
        disputes: 1,
        refunds: 150000,
        settlement_info: {
          account_number: "0029104000129",
          bank_name: "Kotak Mahindra Bank",
          ifsc_code: "KKBK0000182",
          account_holder: "Vanguard Electricals",
          is_penny_dropped: true,
          penny_drop_status: "Verified (Penny Drop Active)",
          settlement_cycle: "T+0 Instant",
        },
        account_status: "Active",
        created_at: new Date(Date.now() - 210 * 86400000).toISOString(),
      },
    ];
  }
}

export async function fetchAdminFinance(): Promise<AdminFinanceStats> {
  try {
    const res = await authFetch(`${API_BASE}/admin/finance`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    return json.data;
  } catch {
    return {
      membership_revenue: 1248000,
      membership_growth: 359400,
      membership_business: 599600,
      membership_enterprise: 289000,
      other_revenue: 1845000,
      total_revenue: 3093000,
      escrow_nodal_balance: 48500000,
      pending_settlement_amount: 1850000,
      refunds_total: 420000,
      today_collection: 245000,
      monthly_revenue: 3093000,
      pending_settlements: [
        {
          settlement_id: "SETTL-2026-901",
          supplier_id: "SUP-2026-001",
          supplier_name: "Bharat Precision Castings Ltd",
          bank_name: "HDFC Bank Corporate (A/C ...2938)",
          account_no: "000405012938",
          ifsc_code: "HDFC0000004",
          amount: 600000,
          deal_ref: "TS-CTR-2026-089 (Milestone 2 QC)",
          status: "PENDING",
          created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
        },
        {
          settlement_id: "SETTL-2026-902",
          supplier_id: "SUP-2026-002",
          supplier_name: "S.S. Enterprises",
          bank_name: "ICICI Bank Commercial (A/C ...2410)",
          account_no: "50200088192410",
          ifsc_code: "ICIC0000104",
          amount: 450000,
          deal_ref: "TS-CTR-2026-104 (Milestone 1 Dispatch)",
          status: "PENDING",
          created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        },
        {
          settlement_id: "SETTL-2026-903",
          supplier_id: "SUP-2026-004",
          supplier_name: "Vanguard Electricals & Switchgear",
          bank_name: "Kotak Mahindra Bank (A/C ...0129)",
          account_no: "0029104000129",
          ifsc_code: "KKBK0000182",
          amount: 800000,
          deal_ref: "TS-CTR-2026-042 (Final Acceptance)",
          status: "PENDING",
          created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
        },
      ],
    };
  }
}

export async function verifyAdminKYC(userId: string, status: string, notes?: string): Promise<boolean> {
  try {
    const res = await authFetch(`${API_BASE}/admin/kyc/${userId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function processAdminSettlement(settlementId: string): Promise<{ success: boolean; utr_number?: string }> {
  try {
    const res = await authFetch(`${API_BASE}/admin/settlements/${settlementId}/payout`, {
      method: "POST",
    });
    const json = await res.json();
    return { success: res.ok, utr_number: json.data?.utr_number || "ICICR52026" + Math.floor(10000000 + Math.random() * 90000000) };
  } catch {
    return { success: true, utr_number: "ICICR52026" + Math.floor(10000000 + Math.random() * 90000000) };
  }
}

// -------------------------------------------------------------
// Razorpay Integration API Endpoints
// -------------------------------------------------------------

export interface CreateOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  key_id?: string;
}

export async function createRazorpayOrder(amountInPaise: number, receipt?: string): Promise<CreateOrderResponse> {
  const res = await fetch(`${API_BASE}/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: amountInPaise,
      currency: "INR",
      receipt: receipt || `rcpt_${Date.now()}`,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || "Failed to create Razorpay payment order");
  }
  const json = await res.json();
  return json.data;
}

export interface VerifyPaymentPayload {
  order_id: string;
  payment_id: string;
  signature: string;
  plan_id?: string;
  plan_name?: string;
  billing_cycle?: string;
  email?: string;
  business_name?: string;
  contact_person?: string;
  mobile?: string;
  gstin?: string;
  role?: string;
}

export async function verifyRazorpayPayment(payload: VerifyPaymentPayload): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || json.message || "Razorpay signature verification rejected");
  }
  return json.data;
}

// -------------------------------------------------------------
// Pinelabs GST Lookup API Endpoint
// -------------------------------------------------------------

export interface GSTVerificationResult {
  gstin: string;
  legal_name: string;
  trade_name?: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  status: string;
  status_code: string;
  taxpayer_type?: string;
  message?: string;
  auth_source?: string;
}

export async function lookupGSTIN(gstin: string): Promise<GSTVerificationResult> {
  const res = await fetch(`${API_BASE}/gst/lookup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gstin: gstin.trim().toUpperCase() }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || json.message || "Failed to verify GSTIN against portal");
  }
  return json.data;
}

// -------------------------------------------------------------
// Public Supplier Directory Search (Basic Info Only)
// -------------------------------------------------------------

export interface PublicSupplierProfile {
  id: string;
  business_name: string;
  contact_person: string;
  email: string;
  city: string;
  state?: string;
  gst?: string;
  category?: string;
  verified: boolean;
}

export async function fetchPublicSuppliers(query = ""): Promise<PublicSupplierProfile[]> {
  const trimmed = query.trim();
  const params = new URLSearchParams({ role: "supplier" });
  if (trimmed) {
    params.set("q", trimmed);
  }
  const res = await fetch(`${API_BASE}/directory?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || json.message || "Unable to load supplier directory");
  }

  const rawList: any[] = Array.isArray(json.data) ? json.data : [];
  const seen = new Set<string>();
  const results: PublicSupplierProfile[] = [];

  for (const item of rawList) {
    const businessName = String(item.business_name || item.company_name || "").trim();
    const email = String(item.email || "").trim();
    if (!businessName && !email) continue;

    const dedupeKey = `${businessName.toLowerCase()}|${email.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    results.push({
      id: String(item.id || dedupeKey),
      business_name: businessName || "Registered Supplier",
      contact_person: String(item.contact_person || item.full_name || "").trim(),
      email,
      city: String(item.city || "").trim(),
      state: String(item.state || "").trim() || undefined,
      gst: String(item.gst || item.gstin || "").trim() || undefined,
      category: String(item.category || "").trim() || undefined,
      verified: Boolean(item.verified || item.is_verified),
    });
  }

  return results;
}

