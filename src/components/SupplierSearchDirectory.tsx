import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  Building2,
  MapPin,
  Mail,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  BadgeCheck,
  CheckCircle2,
  X,
  User,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { fetchPublicSuppliers, PublicSupplierProfile } from "../api/client";
import { openOfficialGSTPortal } from "../utils/gstHelper";

export const SupplierSearchDirectory: React.FC = () => {
  const [suppliers, setSuppliers] = useState<PublicSupplierProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("All Cities");
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage("");
    }, 4500);
  };

  const loadSuppliers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchPublicSuppliers();
      setSuppliers(data);
    } catch (err: any) {
      setError(err?.message || "Unable to load registered suppliers right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const copyText = (text: string, label: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
    } catch {
      // Ignore clipboard failure
    }
    showToast(`Copied ${label}: ${text}`);
  };

  const handleVerifyGst = (gstin: string) => {
    const res = openOfficialGSTPortal(gstin);
    showToast(res.message);
  };

  const cityOptions = useMemo(() => {
    const cities = Array.from(new Set(suppliers.map((s) => s.city).filter(Boolean))).sort();
    return ["All Cities", ...cities];
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return suppliers.filter((s) => {
      if (selectedCity !== "All Cities" && s.city !== selectedCity) return false;
      if (!q) return true;
      return (
        s.business_name.toLowerCase().includes(q) ||
        s.contact_person.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.gst && s.gst.toLowerCase().includes(q)) ||
        s.city.toLowerCase().includes(q) ||
        (s.state && s.state.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q))
      );
    });
  }, [suppliers, searchQuery, selectedCity]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white shadow-2xl border border-blue-500/40 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-medium leading-relaxed">{toastMessage}</span>
          <button onClick={() => setToastMessage("")} className="ml-auto text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Directory Header & Overview Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
            <span>Buyer Discovery • Live Registered Supplier Network</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Registered B2B Supplier Directory
          </h2>

          <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
            Search live suppliers registered on PayShieldX. View company name, contact person, email ID, city, and verify GSTIN directly on the official government portal.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Company, Contact Name, Email, GSTIN, or City..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
            >
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadSuppliers}
              title="Refresh supplier list"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          <span>
            {loading ? (
              "Loading live suppliers..."
            ) : (
              <>
                Found <strong className="text-slate-800 dark:text-slate-200">{filteredSuppliers.length}</strong>{" "}
                registered {filteredSuppliers.length === 1 ? "supplier" : "suppliers"}
              </>
            )}
          </span>
          <span className="font-mono">Synced with live database</span>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
          <span>Fetching registered suppliers from server...</span>
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-rose-700 dark:text-rose-400 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadSuppliers}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Building2 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">No registered suppliers found</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {suppliers.length === 0
              ? "No suppliers have registered on the platform yet."
              : "Try clearing your search query or changing the city filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSuppliers.map((supplier) => (
            <div
              key={supplier.id}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-500/40 shadow-sm space-y-4 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white break-words">
                      {supplier.business_name}
                    </h3>
                    {supplier.verified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold shrink-0">
                        <BadgeCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  {supplier.category && (
                    <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      {supplier.category}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {supplier.contact_person && (
                  <div className="flex items-center gap-2 min-w-0">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium truncate">{supplier.contact_person}</span>
                  </div>
                )}

                {(supplier.city || supplier.state) && (
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {[supplier.city, supplier.state].filter(Boolean).join(", ")}
                    </span>
                  </div>
                )}

                {supplier.email && (
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <a
                      href={`mailto:${supplier.email}`}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-mono text-[11px] truncate"
                    >
                      {supplier.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(supplier.email, "Email ID")}
                      className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
                      title="Copy Email ID"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {supplier.gst && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="text-slate-400 uppercase font-bold">GSTIN:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{supplier.gst}</span>
                    <button
                      type="button"
                      onClick={() => copyText(supplier.gst!, "GSTIN")}
                      className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      title="Copy GSTIN"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleVerifyGst(supplier.gst!)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-400 font-bold text-[11px] transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Check on GST Portal ↗</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
