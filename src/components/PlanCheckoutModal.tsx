import React, { useState, useEffect } from "react";
import { 
  X, 
  Check, 
  ShieldCheck, 
  CreditCard, 
  Building2, 
  QrCode, 
  Lock, 
  CheckCircle2, 
  ArrowRight, 
  Download, 
  Zap,
  AlertCircle,
  ExternalLink,
  Copy,
  Mail,
  Loader2
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { 
  verifyGSTIN, 
  lookupGSTIN, 
  createRazorpayOrder, 
  verifyRazorpayPayment,
  sendEmailOTP,
  verifyEmailOTP
} from "../api/client";
import { generateAndDownloadGSTInvoice } from "../utils/invoiceGenerator";
import { openOfficialGSTPortal } from "../utils/gstHelper";

export interface PlanDetails {
  id: "buyer_free" | "growth" | "business" | "enterprise";
  name: string;
  category: "Buyer Plan" | "Supplier Plan";
  priceMonthly: number;
  priceAnnual: number;
  period: string;
  badge?: string;
  tagline: string;
  transactionsLimit: string;
  features: string[];
  arbitrationLevel: string;
  apiAccess: string;
  supportLevel: string;
}

export const PLANS_DATA: Record<string, PlanDetails> = {
  buyer_free: {
    id: "buyer_free",
    name: "Secure Buyer Pass",
    category: "Buyer Plan",
    priceMonthly: 0,
    priceAnnual: 0,
    period: "Free Forever",
    badge: "Zero Cost",
    tagline: "Essential payment escrow protection for procurement buyers, importers, and MSME traders.",
    transactionsLimit: "Unlimited Transactions",
    features: [
      "100% Fund protection in RBI Nodal Escrow Accounts",
      "Standard 7-day inspection and refund window",
      "Dual-approval digital proposal contract lock",
      "GST invoice and e-way bill verification",
      "Neutral evidence-based arbitration access",
    ],
    arbitrationLevel: "Standard Panel (7-day resolution)",
    apiAccess: "Web Dashboard Portal",
    supportLevel: "Standard Email Support Desk",
  },
  growth: {
    id: "growth",
    name: "Supplier Growth Plan",
    category: "Supplier Plan",
    priceMonthly: 599,
    priceAnnual: 5990,
    period: "per month",
    badge: "Starter",
    tagline: "For small wholesalers, distributors, and local manufacturers seeking buyer trust.",
    transactionsLimit: "20 transactions / month • ₹2,00,000 monthly value",
    features: [
      "Up to 20 escrow transactions per month",
      "₹2,00,000 monthly transaction value limit",
      "Verified Supplier Silver Trust Badge on directory",
      "Dual-approval proposal builder with instant locks",
      "Direct bank settlement via IMPS / RTGS within 3 hours of QC",
      "Transporter LR & dispatch proof upload pipeline",
    ],
    arbitrationLevel: "Standard Legal Review",
    apiAccess: "Dashboard & Webhooks",
    supportLevel: "Email & Chat Support (24hr SLA)",
  },
  business: {
    id: "business",
    name: "Supplier Business Plan",
    category: "Supplier Plan",
    priceMonthly: 1499,
    priceAnnual: 14990,
    period: "per month",
    badge: "Recommended",
    tagline: "For active exporters, industrial suppliers, and established multi-state traders.",
    transactionsLimit: "50 transactions / month • ₹5,00,000 monthly value",
    features: [
      "Up to 50 escrow transactions per month",
      "₹5,00,000 monthly transaction value limit",
      "Verified Supplier Gold Trust Badge with top ranking",
      "Dedicated arbitration officer assigned to all disputes",
      "Multi-tranche milestone contracts (Advance, Dispatch, QC)",
      "Instant Penny-Drop bank beneficiary validation",
      "Export & interstate e-Way bill compliance check",
    ],
    arbitrationLevel: "Dedicated Arbitrator (72hr SLA)",
    apiAccess: "REST API & Webhooks",
    supportLevel: "Priority WhatsApp & Phone Desk (2hr SLA)",
  },
  enterprise: {
    id: "enterprise",
    name: "Supplier Enterprise Plan",
    category: "Supplier Plan",
    priceMonthly: 2499,
    priceAnnual: 24990,
    period: "per month",
    badge: "High Volume",
    tagline: "For high-volume export houses, large manufacturers, and procurement consortiums.",
    transactionsLimit: "100 transactions / month • ₹10,00,000 monthly value",
    features: [
      "Up to 100 transactions per month",
      "₹10,00,000 monthly transaction value limit",
      "Platinum Verified Supplier Enterprise Badge",
      "Custom ERP & B2B portal API integration support",
      "24/7 dedicated admin resolution desk and custom contract templates",
      "Sub-accounts for multi-city branch managers",
      "Comprehensive monthly double-entry ledger audit reports",
    ],
    arbitrationLevel: "Executive Admin Resolution Desk (24hr SLA)",
    apiAccess: "Full REST API, SDKs & Webhooks",
    supportLevel: "Dedicated Key Account Manager + 24/7 Hotline",
  },
};

interface PlanCheckoutModalProps {
  isOpen: boolean;
  initialPlanId: string;
  onClose: () => void;
  onSuccessProceed: (plan: PlanDetails) => void;
}

export const PlanCheckoutModal: React.FC<PlanCheckoutModalProps> = ({
  isOpen,
  initialPlanId,
  onClose,
  onSuccessProceed,
}) => {
  const { user, register, updateUser } = useAuth();
  const [selectedPlanId, setSelectedPlanId] = useState<string>(initialPlanId || "business");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [step, setStep] = useState<"details" | "success">("details");

  // Form State
  const [companyName, setCompanyName] = useState(user?.business_name || "");
  const [contactPerson, setContactPerson] = useState(user?.contact_person || "");
  const [designation, setDesignation] = useState(user?.designation || "Director");
  const [gstin, setGstin] = useState(user?.gst || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.mobile || "");
  const [city, setCity] = useState(user?.city || "Mumbai");
  const [subId, setSubId] = useState("");
  const [isVerifyingGst, setIsVerifyingGst] = useState(false);
  const [gstToast, setGstToast] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otpMsg, setOtpMsg] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (initialPlanId) {
      setSelectedPlanId(initialPlanId);
    }
  }, [initialPlanId]);

  useEffect(() => {
    if (user) {
      if (user.business_name) setCompanyName(user.business_name);
      if (user.contact_person) setContactPerson(user.contact_person);
      if (user.gst) setGstin(user.gst);
      if (user.email) setEmail(user.email);
      if (user.mobile) setPhone(user.mobile);
      if (user.city) setCity(user.city);
    }
  }, [user]);

  if (!isOpen) return null;

  const currentPlan = PLANS_DATA[selectedPlanId] || PLANS_DATA["business"];
  const basePrice = billingCycle === "monthly" ? currentPlan.priceMonthly : currentPlan.priceAnnual;
  const gstAmount = basePrice > 0 ? Math.round(basePrice * 0.18) : 0;
  const totalPrice = basePrice + gstAmount;

  const handleVerifyGst = async () => {
    if (!gstin || gstin.trim().length < 10) {
      setErrorMsg("Please enter a valid 15-character GSTIN");
      return;
    }
    setIsVerifyingGst(true);
    setErrorMsg("");
    try {
      // 1. Try Pinelabs GST lookup API first
      const gstData = await lookupGSTIN(gstin.trim().toUpperCase());
      if (gstData && gstData.legal_name) {
        setCompanyName(gstData.legal_name);
        if (gstData.city) setCity(gstData.city);
        return;
      }
    } catch {
      // 2. Fallback to local mock verify
      try {
        const res = await verifyGSTIN(gstin.trim().toUpperCase());
        if (res.valid && res.legal_name) {
          setCompanyName(res.legal_name);
        }
      } catch {
        // Continue
      }
    } finally {
      setIsVerifyingGst(false);
    }
  };

  const handleSendCheckoutOTP = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid Email ID before requesting an OTP.");
      return;
    }
    setOtpSending(true);
    setErrorMsg("");
    setOtpMsg("");
    try {
      const res = await sendEmailOTP(cleanEmail, "register");
      if (res.success) {
        setOtpSent(true);
        setIsEmailVerified(false);
        setOtpCode("");
        setResendCooldown(45);
        setOtpMsg(`6-digit OTP sent to ${cleanEmail}. Check your inbox.`);
      } else {
        setErrorMsg(res.message || "Failed to send OTP. Please check your email ID.");
      }
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyCheckoutOTP = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (otpCode.trim().length !== 6) {
      setErrorMsg("Please enter the 6-digit OTP sent to your email.");
      return;
    }
    setOtpVerifying(true);
    setErrorMsg("");
    try {
      const res = await verifyEmailOTP(cleanEmail, otpCode.trim(), "register");
      if (res.success) {
        setIsEmailVerified(true);
        setOtpMsg("Email verified successfully. You can now proceed to payment.");
      } else {
        setIsEmailVerified(false);
        setErrorMsg(res.message || "Invalid or expired OTP. Please try again.");
      }
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!companyName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg("Please provide all required business identity details (Firm Name, Email, and Phone).");
      return;
    }

    const role = currentPlan.category === "Buyer Plan" ? "buyer" : "supplier";
    const generatedSubId = "PSX-SUB-" + Math.floor(100000 + Math.random() * 900000);
    setSubId(generatedSubId);

    // If user is not logged in yet, enforce OTP email verification + user-chosen password before payment
    if (!user) {
      if (!isEmailVerified) {
        setErrorMsg("Please verify your Email ID with the 6-digit OTP before proceeding.");
        return;
      }
      if (accountPassword.trim().length < 6) {
        setErrorMsg("Please create an account password of at least 6 characters.");
        return;
      }

      const initialPlanTier: "buyer_free" | "growth" | "business" | "enterprise" = currentPlan.priceMonthly === 0
        ? (currentPlan.id as "buyer_free" | "growth" | "business" | "enterprise")
        : (role === "buyer" ? "buyer_free" : "growth");

      const regRes = await register({
        business_name: companyName.trim(),
        contact_person: contactPerson.trim() || companyName.trim(),
        designation: designation,
        email: email.trim().toLowerCase(),
        password: accountPassword.trim(),
        mobile: phone.trim(),
        gst: gstin.trim(),
        city: city,
        role: role,
        plan_tier: initialPlanTier,
        pass_id: generatedSubId,
      });

      if (!regRes.success) {
        setErrorMsg(regRes.message || "Registration failed. Please verify your email and try again.");
        return;
      }
    }

    if (currentPlan.priceMonthly === 0) {
      setStep("success");
    } else {
      await handleLaunchRazorpayModal(generatedSubId);
    }
  };

  const handleLaunchRazorpayModal = async (customSubId?: string) => {
    setErrorMsg("");
    setIsProcessingPayment(true);

    try {
      // 1. Amount in paise (minimum 100 paise)
      const amountInPaise = Math.max(100, totalPrice * 100);

      // 2. Call backend to create Razorpay Order
      const orderData = await createRazorpayOrder(
        amountInPaise,
        customSubId || subId || `rcpt_${Date.now()}`
      );

      // Match key with order response or environment variable
      const razorpayKey =
        orderData.key_id ||
        (import.meta as any).env?.VITE_RAZORPAY_KEY_ID ||
        "rzp_live_TySmqq7P6ZyM46";

      // 3. Configure Razorpay Standard Checkout options
      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "PayShieldX Trade Protection",
        description: `${currentPlan.name} (${billingCycle.toUpperCase()})`,
        image: "https://cdn-icons-png.flaticon.com/512/9294/9294439.png",
        order_id: orderData.order_id,
        prefill: {
          name: contactPerson || companyName,
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: {
          color: "#2563EB",
        },
        handler: async function (response: any) {
          try {
            // 4. Verify payment signature on backend & record membership purchase
            const verifyResult = await verifyRazorpayPayment({
              order_id: response.razorpay_order_id || orderData.order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              plan_id: currentPlan.id,
              plan_name: currentPlan.name,
              billing_cycle: billingCycle,
              email: email.trim(),
              business_name: companyName.trim(),
              contact_person: contactPerson.trim(),
              mobile: phone.trim(),
              gstin: gstin.trim(),
              role: currentPlan.category === "Buyer Plan" ? "buyer" : "supplier",
            });

            if (verifyResult.success) {
              updateUser({
                plan_tier: currentPlan.id,
                pass_id: customSubId || subId,
              });
              setStep("success");
            } else {
              setErrorMsg("Payment verification failed. Please contact support.");
            }
          } catch (err: any) {
            setErrorMsg(err.message || "Failed to verify transaction with bank.");
          } finally {
            setIsProcessingPayment(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsProcessingPayment(false);
          },
        },
      };

      if ((window as any).Razorpay) {
        const rzp = new (window as any).Razorpay(options);
        rzp.on("payment.failed", function (response: any) {
          setErrorMsg(
            response.error?.description || "Payment failed. Please try again with another card or UPI."
          );
          setIsProcessingPayment(false);
        });
        rzp.open();
      } else {
        throw new Error("Razorpay Checkout SDK is still loading. Please try again in 5 seconds.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Could not initialize Razorpay payment. Please try again.");
      setIsProcessingPayment(false);
    }
  };

  const handleDownloadInvoice = () => {
    generateAndDownloadGSTInvoice({
      invoiceNumber: "PSX-INV-" + (subId.replace("PSX-SUB-", "") || Math.floor(100000 + Math.random() * 900000)),
      subscriptionRef: subId || "PSX-SUB-" + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      customerName: companyName || "Registered Business Entity",
      customerGst: gstin || "07AAAAA1111A1ZA",
      customerEmail: email || "accounts@company.com",
      customerPhone: phone || "9876543210",
      customerCity: city || "New Delhi",
      planName: currentPlan.name,
      billingCycle: billingCycle,
      basePrice: basePrice,
      cgst: basePrice > 0 ? Math.round(basePrice * 0.09) : 0,
      sgst: basePrice > 0 ? Math.round(basePrice * 0.09) : 0,
      igst: basePrice > 0 ? Math.round(basePrice * 0.18) : 0,
      totalAmount: totalPrice,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Top Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {step === "success" ? "Subscription & Escrow Pass Activated!" : "Choose Your Protection Plan & Business Onboarding"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                RBI Nodal Escrow Integrated • 100% Tax Deductible B2B Invoice
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
          
          {step === "details" && (
            <div className="space-y-6">
              
              {/* Plan Switcher Pills */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">
                  Select Tariff Tier:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.values(PLANS_DATA).map((p) => {
                    const isSelected = selectedPlanId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlanId(p.id)}
                        className={"p-3 rounded-2xl border text-left transition-all cursor-pointer relative " + (
                          isSelected
                            ? "bg-blue-50 dark:bg-slate-800/90 border-blue-600 dark:border-blue-500 shadow-md ring-1 ring-blue-500/20"
                            : "bg-white dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        )}
                      >
                        {p.badge && (
                          <span className="block text-[9px] font-black uppercase text-blue-600 dark:text-blue-400 font-mono">
                            {p.badge}
                          </span>
                        )}
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs mt-0.5">{p.name}</h4>
                        <p className="font-extrabold font-mono text-xs sm:text-sm text-slate-900 dark:text-emerald-400 mt-1">
                          {p.priceMonthly === 0 ? "Free" : `₹${p.priceMonthly}/mo`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Billing Cycle Switcher (for paid plans) */}
              {currentPlan.priceMonthly > 0 && (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 dark:text-white text-xs">Billing Frequency</span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Save 2 months fee on Annual Subscriptions</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setBillingCycle("monthly")}
                      className={"px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer " + (
                        billingCycle === "monthly"
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      )}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle("annual")}
                      className={"px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 " + (
                        billingCycle === "annual"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      )}
                    >
                      <span>Annual</span>
                      <span className="text-[10px] bg-emerald-200 text-emerald-900 px-1 rounded font-black">-17%</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Plan Feature Overview Box */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      {currentPlan.category}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{currentPlan.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{currentPlan.tagline}</p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                      {basePrice === 0 ? "₹0 Free" : `₹${basePrice.toLocaleString("en-IN")}`}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {billingCycle === "monthly" ? "+ 18% GST / month" : "+ 18% GST / year"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {currentPlan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-700 dark:text-slate-300">{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 font-mono">
                  <span><strong>Limits:</strong> {currentPlan.transactionsLimit}</span>
                  <span><strong>Arbitration:</strong> {currentPlan.arbitrationLevel}</span>
                  <span><strong>Support:</strong> {currentPlan.supportLevel}</span>
                </div>
              </div>

              {/* Company & GST Verification Form */}
              <form onSubmit={handleProceedToPayment} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider">
                    Business Details for KYC & Tax Invoice
                  </h4>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Registered Firm / Company Name *</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Enter registered firm name"
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">GSTIN (for 18% Input Tax Credit)</label>
                      <span className="text-[10px] text-slate-400 font-mono">services.gst.gov.in</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        placeholder="Enter 15-digit GSTIN"
                        className="min-w-0 flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:border-blue-500 focus:outline-none uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = openOfficialGSTPortal(gstin);
                          setGstToast(res.message);
                          setTimeout(() => setGstToast(""), 5500);
                        }}
                        disabled={!gstin}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap shadow-sm disabled:opacity-50"
                        title="Copies GSTIN to clipboard and opens official GST portal"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy & Check on GST Portal ↗</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-500 pt-0.5">
                      Copies GSTIN to clipboard and opens the official portal to verify business name before payment.
                    </p>

                    {gstToast && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-1.5 animate-in fade-in">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{gstToast}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Contact Person Name</label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email ID *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      disabled={Boolean(user)}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (isEmailVerified || otpSent) {
                          setIsEmailVerified(false);
                          setOtpSent(false);
                          setOtpCode("");
                          setOtpMsg("");
                        }
                      }}
                      placeholder="Enter email ID"
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs focus:border-blue-500 focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mobile (For Alerts) *</label>
                    <input
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter 10-digit mobile number"
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Mandatory Email OTP Verification & Account Password for new signups */}
                {!user && (
                  <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-slate-950 border border-blue-200 dark:border-blue-500/30 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>Verify Email ID & Set Account Password *</span>
                      </div>
                      {isEmailVerified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Email Verified
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Create Account Password (min 6 chars) *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        placeholder="Enter a strong password"
                        className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    {!isEmailVerified && (
                      <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            type="button"
                            disabled={otpSending || resendCooldown > 0 || !email.trim()}
                            onClick={handleSendCheckoutOTP}
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                          >
                            {otpSending ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Sending OTP...</span>
                              </>
                            ) : (
                              <span>
                                {otpSent
                                  ? resendCooldown > 0
                                    ? `Resend OTP in ${resendCooldown}s`
                                    : "Resend OTP"
                                  : "Send Verification OTP"}
                              </span>
                            )}
                          </button>

                          {otpSent && (
                            <>
                              <input
                                type="text"
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                                placeholder="Enter 6-digit OTP"
                                className="min-w-0 flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs tracking-widest focus:border-blue-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={otpVerifying || otpCode.length !== 6}
                                onClick={handleVerifyCheckoutOTP}
                                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                              >
                                {otpVerifying ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Verifying...</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Verify OTP</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {otpMsg && (
                      <p className={`text-[11px] font-medium ${isEmailVerified ? "text-emerald-700 dark:text-emerald-400" : "text-blue-700 dark:text-blue-300"}`}>
                        {otpMsg}
                      </p>
                    )}
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Base Membership Tariff:</span>
                    <span className="font-mono font-bold">₹{basePrice.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>GST (18% CGST + SGST):</span>
                    <span className="font-mono font-bold">₹{gstAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span>Total Amount Payable:</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 text-base">
                      ₹{totalPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isProcessingPayment || (!user && (!isEmailVerified || accountPassword.trim().length < 6))}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-blue-500/25 transition-all cursor-pointer active:scale-[0.99]"
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Opening Razorpay Payment Gateway...</span>
                    </>
                  ) : currentPlan.priceMonthly === 0 ? (
                    <>
                      <span>Complete Verification & Activate Free Buyer Pass</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Proceed to Pay ₹{totalPrice.toLocaleString("en-IN")} via Razorpay →</span>
                    </>
                  )}
                </button>
              </form>

            </div>
          )}

          {step === "success" && (
            <div className="text-center py-6 space-y-6 max-w-md mx-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold">
                  PASS ACTIVATED & VERIFIED
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                  Welcome to {currentPlan.name}!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Your business account for <strong>{companyName}</strong> (GSTIN: {gstin || "Verified"}) is now active with full escrow protection.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left space-y-2 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subscription Ref:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{subId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Protection Quota:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{currentPlan.transactionsLimit}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">GST Invoice:</span>
                  <button
                    type="button"
                    onClick={handleDownloadInvoice}
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-bold flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-500/30 transition-all cursor-pointer text-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Tax Invoice
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSuccessProceed(currentPlan);
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-xl shadow-blue-500/20 transition-all cursor-pointer"
              >
                <span>Enter Protected Escrow Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
