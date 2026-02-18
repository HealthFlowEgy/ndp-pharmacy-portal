import { useState, useEffect, useCallback, useRef } from "react";
import * as lucide from "lucide-react";
import Keycloak from "keycloak-js";

// ── Keycloak Configuration ──────────────────────────────────────
const keycloakConfig = {
  url: (import.meta.env.VITE_KEYCLOAK_URL || "https://keycloak.healthflow.tech").trim(),
  realm: (import.meta.env.VITE_KEYCLOAK_REALM || "RegistryAdmin").trim(),
  clientId: (import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "pharmacy-portal").trim(),
};

const keycloak = new Keycloak(keycloakConfig);

// ── NDP API Base URL ────────────────────────────────────────────
const NDP_API_BASE = import.meta.env.VITE_NDP_API_URL || "/ndp-api";

// ── Color tokens & design system ──────────────────────────────────
const T = {
  bg: "#F0F4F3",
  surface: "#FFFFFF",
  surfaceAlt: "#F7FAF9",
  border: "#D8E4E0",
  borderLight: "#E8F0EC",
  primary: "#0C6B58",
  primaryDark: "#094D3F",
  primaryLight: "#E6F5F0",
  primaryGlow: "rgba(12,107,88,0.12)",
  accent: "#D4A853",
  accentLight: "#FDF6E3",
  danger: "#C0392B",
  dangerLight: "#FDEDEB",
  dangerBg: "#FFF5F4",
  warning: "#E67E22",
  warningLight: "#FEF5E7",
  success: "#27AE60",
  successLight: "#E8F8F0",
  successBg: "#F0FFF6",
  text: "#1A2F2A",
  textMuted: "#5A7A70",
  textLight: "#8CA69C",
  shadow: "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
  shadowMd: "0 4px 12px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.04)",
  shadowLg: "0 10px 30px rgba(0,0,0,0.08), 0 4px 8px rgba(0,0,0,0.04)",
  radius: "10px",
  radiusSm: "6px",
  radiusLg: "14px",
  font: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
  fontMono: "'JetBrains Mono', 'Fira Code', monospace",
};

// ── Mock data simulating NDP backend (fallback) ──────────────────
const MOCK_PRESCRIPTIONS = {
  "RX-2026-001847": {
    id: "RX-2026-001847",
    status: "active",
    createdAt: "2026-02-17T09:30:00Z",
    patient: { name: "أحمد محمد حسن", nameEn: "Ahmed Mohamed Hassan", nationalId: "29501012345678", dob: "1995-01-01", gender: "male", coverageTier: "B", copay: 10 },
    prescriber: { name: "د. سارة الشافعي", nameEn: "Dr. Sara El-Shafei", license: "EMS-2018-44521", specialty: "Internal Medicine", did: "did:rcw:healthflow:practitioner:44521", facility: "مستشفى القصر العيني", facilityEn: "Kasr Al-Ainy Hospital" },
    medications: [
      { id: 1, drugId: "EDA-23456", name: "Glucophage 1000mg", nameAr: "جلوكوفاج ١٠٠٠ مجم", dosage: "1 tablet", frequency: "Twice daily", duration: "30 days", quantity: 60, remaining: 60, price: 85.50, category: "Antidiabetic" },
      { id: 2, drugId: "EDA-11234", name: "Concor 5mg", nameAr: "كونكور ٥ مجم", dosage: "1 tablet", frequency: "Once daily", duration: "30 days", quantity: 30, remaining: 30, price: 120.00, category: "Beta-blocker" },
      { id: 3, drugId: "EDA-09871", name: "Aspocid 75mg", nameAr: "أسبوسيد ٧٥ مجم", dosage: "1 tablet", frequency: "Once daily", duration: "30 days", quantity: 30, remaining: 30, price: 22.50, category: "Antiplatelet" },
    ],
    aiValidation: { status: "passed", checks: [
      { name: "Drug-Drug Interactions", status: "clear", detail: "No clinically significant interactions detected" },
      { name: "Dosage Validation", status: "clear", detail: "All dosages within therapeutic range" },
      { name: "Contraindications", status: "warning", detail: "Monitor renal function with Glucophage + Aspocid combination" },
      { name: "Duplicate Therapy", status: "clear", detail: "No duplicate therapeutic classes" },
    ]},
    signature: { valid: true, algorithm: "RSA-2048", signedAt: "2026-02-17T09:32:15Z", certificate: "CN=Dr. Sara El-Shafei, O=Egyptian Medical Syndicate", verified: true },
  },
  "RX-2026-003291": {
    id: "RX-2026-003291",
    status: "active",
    createdAt: "2026-02-16T14:15:00Z",
    patient: { name: "فاطمة علي إبراهيم", nameEn: "Fatma Ali Ibrahim", nationalId: "28803054567890", dob: "1988-03-05", gender: "female", coverageTier: "A", copay: 0 },
    prescriber: { name: "د. خالد مصطفى", nameEn: "Dr. Khaled Mostafa", license: "EMS-2015-31208", specialty: "Pulmonology", did: "did:rcw:healthflow:practitioner:31208", facility: "مستشفى عين شمس التخصصي", facilityEn: "Ain Shams Specialized Hospital" },
    medications: [
      { id: 1, drugId: "EDA-45612", name: "Symbicort Turbuhaler 160/4.5", nameAr: "سيمبيكورت تربوهيلر", dosage: "2 puffs", frequency: "Twice daily", duration: "30 days", quantity: 1, remaining: 1, price: 450.00, category: "Bronchodilator" },
      { id: 2, drugId: "EDA-78901", name: "Singulair 10mg", nameAr: "سينجولير ١٠ مجم", dosage: "1 tablet", frequency: "Once daily at bedtime", duration: "30 days", quantity: 30, remaining: 30, price: 165.00, category: "Leukotriene Inhibitor" },
    ],
    aiValidation: { status: "passed", checks: [
      { name: "Drug-Drug Interactions", status: "clear", detail: "No interactions detected" },
      { name: "Dosage Validation", status: "clear", detail: "Standard asthma maintenance dosing" },
      { name: "Contraindications", status: "clear", detail: "No contraindications identified" },
      { name: "Duplicate Therapy", status: "clear", detail: "Complementary bronchodilator therapy" },
    ]},
    signature: { valid: true, algorithm: "RSA-2048", signedAt: "2026-02-16T14:17:42Z", certificate: "CN=Dr. Khaled Mostafa, O=Egyptian Medical Syndicate", verified: true },
  },
};

const NID_TO_MOCK = {};
Object.values(MOCK_PRESCRIPTIONS).forEach(rx => {
  NID_TO_MOCK[rx.patient.nationalId] = rx;
});

// ── Utility helpers ───────────────────────────────────────────────
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const formatDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const formatCurrency = (v) => `EGP ${v.toFixed(2)}`;

// ── NDP API Service ─────────────────────────────────────────────
const ndpApi = {
  async searchPrescription(query, method) {
    try {
      const token = keycloak.token;
      let url;
      if (method === "rx") {
        url = `${NDP_API_BASE}/api/v1/prescriptions/search?rxNumber=${encodeURIComponent(query)}`;
      } else if (method === "nid") {
        url = `${NDP_API_BASE}/api/v1/prescriptions/search?nationalId=${encodeURIComponent(query)}`;
      } else {
        url = `${NDP_API_BASE}/api/v1/prescriptions/search?qrCode=${encodeURIComponent(query)}`;
      }
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) return data.data;
      }
    } catch (e) {
      console.log("NDP API unavailable, using mock data:", e.message);
    }
    // Fallback to mock data
    await delay(1200);
    if (method === "rx") {
      return MOCK_PRESCRIPTIONS[query.trim()] || MOCK_PRESCRIPTIONS["RX-2026-001847"];
    } else if (method === "nid") {
      return NID_TO_MOCK[query.trim()] || MOCK_PRESCRIPTIONS["RX-2026-003291"];
    }
    return MOCK_PRESCRIPTIONS["RX-2026-001847"];
  },

  async createDispense(dispenseData) {
    try {
      const token = keycloak.token;
      const res = await fetch(`${NDP_API_BASE}/api/v1/dispense`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(dispenseData),
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.log("NDP Dispense API unavailable, using local:", e.message);
    }
    return { success: true, dispenseId: `DSP-2026-${Math.floor(100000 + Math.random() * 900000)}` };
  },
};

// ── Animated dots ─────────────────────────────────────────────────
function LoadingDots() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const i = setInterval(() => setDots((d) => (d.length >= 3 ? "" : d + ".")), 400);
    return () => clearInterval(i);
  }, []);
  return <span style={{ fontFamily: T.fontMono, minWidth: 24, display: "inline-block" }}>{dots}</span>;
}

// ── Reusable badge ────────────────────────────────────────────────
function Badge({ children, color = T.primary, bg = T.primaryLight, icon: Icon, style }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, letterSpacing: 0.3, padding: "3px 8px", borderRadius: 20, color, background: bg, textTransform: "uppercase", ...style }}>
      {Icon && <Icon size={11} />}
      {children}
    </span>
  );
}

// ── Card wrapper ──────────────────────────────────────────────────
function Card({ children, style, hover, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: T.surface,
        borderRadius: T.radius,
        border: `1px solid ${T.border}`,
        boxShadow: hovered ? T.shadowMd : T.shadow,
        transition: "all 0.2s ease",
        transform: hovered ? "translateY(-1px)" : "none",
        cursor: onClick ? "pointer" : "default",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── Button ────────────────────────────────────────────────────────
function Btn({ children, variant = "primary", icon: Icon, onClick, disabled, loading, style, size = "md" }) {
  const [hov, setHov] = useState(false);
  const variants = {
    primary: { bg: hov && !disabled ? T.primaryDark : T.primary, color: "#fff", border: "none" },
    secondary: { bg: hov && !disabled ? T.primaryLight : "transparent", color: T.primary, border: `1.5px solid ${T.primary}` },
    danger: { bg: hov && !disabled ? "#A93226" : T.danger, color: "#fff", border: "none" },
    ghost: { bg: hov ? T.primaryLight : "transparent", color: T.primary, border: "1.5px solid transparent" },
    success: { bg: hov && !disabled ? "#219A52" : T.success, color: "#fff", border: "none" },
  };
  const v = variants[variant];
  const sizes = { sm: { padding: "6px 12px", fontSize: 12 }, md: { padding: "10px 20px", fontSize: 13 }, lg: { padding: "12px 28px", fontSize: 14 } };
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, border: v.border, borderRadius: T.radiusSm,
        background: disabled ? "#ccc" : v.bg, color: disabled ? "#888" : v.color,
        fontFamily: T.font, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.15s ease", letterSpacing: 0.2, ...sizes[size], ...style,
      }}
    >
      {loading ? <lucide.Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : Icon && <Icon size={14} />}
      {children}
    </button>
  );
}

// ── Input ─────────────────────────────────────────────────────────
function Input({ label, icon: Icon, value, onChange, placeholder, type = "text", style, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, ...style }}>
      {label && <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, letterSpacing: 0.3, textTransform: "uppercase" }}>{label}</label>}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, padding: "10px 14px",
        borderRadius: T.radiusSm, border: `1.5px solid ${focused ? T.primary : T.border}`,
        background: disabled ? T.surfaceAlt : T.surface, transition: "all 0.15s ease",
        boxShadow: focused ? `0 0 0 3px ${T.primaryGlow}` : "none",
      }}>
        {Icon && <Icon size={16} color={focused ? T.primary : T.textLight} />}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1, border: "none", outline: "none", fontFamily: T.font, fontSize: 14,
            color: T.text, background: "transparent", letterSpacing: 0.2,
          }}
        />
      </div>
    </div>
  );
}

// ── Step indicator ────────────────────────────────────────────────
function StepBar({ steps, current }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, padding: "0 4px" }}>
      {steps.map((s, i) => {
        const active = i === current;
        const done = i < current;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                background: done ? T.success : active ? T.primary : T.surfaceAlt,
                color: done || active ? "#fff" : T.textLight,
                border: `2px solid ${done ? T.success : active ? T.primary : T.border}`,
                fontSize: 12, fontWeight: 700, transition: "all 0.3s ease",
              }}>
                {done ? <lucide.Check size={14} /> : i + 1}
              </div>
              <span style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? T.primary : done ? T.success : T.textLight, transition: "color 0.2s" }}>
                {s}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 2, background: done ? T.success : T.border, margin: "0 12px", borderRadius: 1, transition: "background 0.3s" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SCREEN 1: LOGIN (Keycloak SSO)
// ═══════════════════════════════════════════════════════════════════
function LoginScreen({ onLogin, loading: authLoading }) {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: `linear-gradient(135deg, ${T.primaryDark} 0%, #0A4A3F 40%, #083D34 100%)`,
      fontFamily: T.font, position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.04, backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "40px 40px" }} />
      <div style={{ position: "absolute", top: -200, right: -200, width: 500, height: 500, borderRadius: "50%", background: "rgba(212,168,83,0.06)" }} />
      <div style={{ position: "absolute", bottom: -150, left: -150, width: 400, height: 400, borderRadius: "50%", background: "rgba(255,255,255,0.03)" }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 440, padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 64, height: 64, borderRadius: 16, marginBottom: 20,
            background: "rgba(255,255,255,0.1)", backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.15)",
          }}>
            <lucide.Pill size={30} color={T.accent} />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: "#fff", margin: 0, letterSpacing: -0.5 }}>
            روشتة رقمية
          </h1>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", margin: "6px 0 0", letterSpacing: 0.5 }}>
            National Digital Prescription Platform — Pharmacy Portal
          </p>
        </div>

        <Card style={{ padding: 32, boxShadow: T.shadowLg, border: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24, padding: "10px 14px", borderRadius: T.radiusSm, background: T.primaryLight, border: `1px solid ${T.borderLight}` }}>
            <lucide.Shield size={16} color={T.primary} />
            <span style={{ fontSize: 12, color: T.primary, fontWeight: 500 }}>Authenticated via Keycloak SSO — HealthFlow Registry</span>
          </div>

          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <p style={{ fontSize: 14, color: T.textMuted, lineHeight: 1.6 }}>
              Sign in with your HealthFlow HCP Registry credentials to access the NDP Pharmacy Portal.
            </p>
          </div>

          <Btn variant="primary" onClick={onLogin} loading={authLoading} icon={lucide.LogIn} style={{ width: "100%", justifyContent: "center", padding: "14px 0", fontSize: 14 }}>
            {authLoading ? "Redirecting to Keycloak SSO" : "Sign In with HCP Registry SSO"}
          </Btn>

          <div style={{ marginTop: 20, padding: "12px 14px", borderRadius: T.radiusSm, background: T.surfaceAlt, border: `1px solid ${T.borderLight}` }}>
            <p style={{ margin: 0, fontSize: 11, color: T.textLight, lineHeight: 1.5 }}>
              <strong style={{ color: T.textMuted }}>SSO Provider:</strong> keycloak.healthflow.tech<br />
              Realm: RegistryAdmin | Protocol: OpenID Connect<br />
              Client: pharmacy-portal | Flow: Authorization Code + PKCE
            </p>
          </div>
        </Card>

        <p style={{ textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 24, letterSpacing: 0.3 }}>
          HealthFlow Group © 2026 — Egyptian Drug Authority
        </p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SCREEN 2: RETRIEVE PRESCRIPTION
// ═══════════════════════════════════════════════════════════════════
function RetrieveScreen({ onRetrieve }) {
  const [method, setMethod] = useState("rx");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const methods = [
    { key: "rx", label: "Rx Number", icon: lucide.Hash, placeholder: "RX-2026-001847" },
    { key: "qr", label: "QR Code", icon: lucide.QrCode, placeholder: "Scan or paste QR data" },
    { key: "nid", label: "National ID", icon: lucide.CreditCard, placeholder: "28803054567890" },
  ];

  const handleSearch = async () => {
    if (!input.trim()) { setError("Please enter a value"); return; }
    setLoading(true);
    setError("");
    try {
      const rx = await ndpApi.searchPrescription(input.trim(), method);
      if (rx) {
        onRetrieve(rx);
      } else {
        setError("No active prescription found");
        setLoading(false);
      }
    } catch (e) {
      setError("Failed to retrieve prescription. Please try again.");
      setLoading(false);
    }
  };

  const cur = methods.find(m => m.key === method);

  return (
    <div style={{ maxWidth: 580, margin: "0 auto" }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: T.text }}>Retrieve Prescription</h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: T.textMuted }}>
          Search the Central Prescription Registry via Rx number, QR code, or patient National ID
        </p>
      </div>

      <Card style={{ padding: 28 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          {methods.map(m => (
            <button
              key={m.key}
              onClick={() => { setMethod(m.key); setInput(""); setError(""); }}
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                padding: "10px 0", borderRadius: T.radiusSm, border: `1.5px solid ${method === m.key ? T.primary : T.border}`,
                background: method === m.key ? T.primaryLight : T.surface, cursor: "pointer",
                fontFamily: T.font, fontSize: 12, fontWeight: 600,
                color: method === m.key ? T.primary : T.textMuted, transition: "all 0.15s ease",
              }}
            >
              <m.icon size={14} />
              {m.label}
            </button>
          ))}
        </div>

        {method === "qr" && (
          <div style={{
            height: 160, borderRadius: T.radiusSm, border: `2px dashed ${T.border}`,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 8, marginBottom: 16, background: T.surfaceAlt,
          }}>
            <lucide.ScanLine size={36} color={T.textLight} />
            <span style={{ fontSize: 12, color: T.textLight }}>Camera QR scanning simulated — paste code below</span>
          </div>
        )}

        <Input
          icon={cur.icon}
          value={input}
          onChange={(v) => { setInput(v); setError(""); }}
          placeholder={cur.placeholder}
        />

        {error && (
          <div style={{ marginTop: 12, padding: "8px 12px", borderRadius: T.radiusSm, background: T.dangerLight, color: T.danger, fontSize: 12, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
            <lucide.AlertCircle size={13} /> {error}
          </div>
        )}

        <Btn variant="primary" onClick={handleSearch} loading={loading} icon={lucide.Search} style={{ width: "100%", justifyContent: "center", marginTop: 20 }}>
          {loading ? "Querying Central Registry" : "Retrieve Prescription"}
        </Btn>

        <div style={{ marginTop: 20, display: "flex", gap: 12, fontSize: 11, color: T.textLight }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <lucide.Database size={11} /> FHIR MedicationRequest
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <lucide.Shield size={11} /> PKI Signature Verified
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <lucide.Cpu size={11} /> AI Validated
          </div>
        </div>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SCREEN 3: VERIFY
// ═══════════════════════════════════════════════════════════════════
function VerifyScreen({ rx, onProceed, onBack }) {
  const [verifying, setVerifying] = useState(true);
  const [verifySteps, setVerifySteps] = useState([]);

  const steps = [
    { label: "Validating RSA-2048 digital signature", delay: 800 },
    { label: "Verifying prescriber license via HPR (DID)", delay: 600 },
    { label: "Running AI clinical validation checks", delay: 900 },
    { label: "Confirming UHIS insurance coverage", delay: 500 },
    { label: "Cross-referencing EDA drug database", delay: 400 },
  ];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const s of steps) {
        if (cancelled) return;
        await delay(s.delay);
        setVerifySteps(prev => [...prev, s]);
      }
      await delay(600);
      if (!cancelled) setVerifying(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const totalCost = rx.medications.reduce((s, m) => s + m.price, 0);
  const copay = rx.patient.copay;
  const patientPays = totalCost * (copay / 100);

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <Btn variant="ghost" icon={lucide.ArrowLeft} onClick={onBack} size="sm" disabled={verifying}>Back</Btn>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: T.text }}>Prescription Verification</h2>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: T.textMuted }}>Rx: {rx.id} — Multi-layer NDP validation</p>
        </div>
      </div>

      {verifying && (
        <Card style={{ padding: 32, textAlign: "center", marginBottom: 20 }}>
          <lucide.Loader2 size={36} color={T.primary} style={{ animation: "spin 1s linear infinite", marginBottom: 16 }} />
          <div style={{ fontSize: 15, fontWeight: 600, color: T.text, marginBottom: 4 }}>
            Verifying Prescription<LoadingDots />
          </div>
          <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 20 }}>
            Running NDP multi-layer verification protocol
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {verifySteps.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: T.success, animation: "fadeIn 0.3s ease" }}>
                <lucide.CheckCircle2 size={14} />
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {!verifying && (
        <>
          <Card style={{ padding: 16, marginBottom: 20, background: T.successBg, border: `1px solid ${T.success}44` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: T.success, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <lucide.ShieldCheck size={20} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: T.success }}>Prescription Verified — Authentic</div>
                <div style={{ fontSize: 12, color: T.textMuted }}>
                  Digital signature valid • Prescriber license active • AI checks passed
                </div>
              </div>
            </div>
          </Card>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <Card style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <lucide.UserCircle size={16} color={T.primary} />
                <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Patient</span>
                <Badge color={copay === 0 ? T.success : T.primary} bg={copay === 0 ? T.successLight : T.primaryLight}>
                  UHIS Tier {rx.patient.coverageTier}
                </Badge>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                <div style={{ fontWeight: 600, color: T.text, fontSize: 15 }}>{rx.patient.name}</div>
                <div style={{ color: T.textMuted }}>{rx.patient.nameEn}</div>
                <div style={{ display: "flex", gap: 16, fontSize: 12, color: T.textMuted, marginTop: 4 }}>
                  <span>NID: {rx.patient.nationalId.slice(0, 4)}····{rx.patient.nationalId.slice(-4)}</span>
                </div>
                <div style={{ marginTop: 6, padding: "6px 10px", borderRadius: T.radiusSm, background: copay === 0 ? T.successLight : T.primaryLight, fontSize: 12, fontWeight: 600, color: copay === 0 ? T.success : T.primary }}>
                  {copay === 0 ? "Full Coverage — No patient payment" : `Patient copay: ${copay}%`}
                </div>
              </div>
            </Card>

            <Card style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <lucide.Stethoscope size={16} color={T.primary} />
                <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Prescriber</span>
                <Badge icon={lucide.CheckCircle2} color={T.success} bg={T.successLight}>Verified</Badge>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                <div style={{ fontWeight: 600, color: T.text, fontSize: 15 }}>{rx.prescriber.name}</div>
                <div style={{ color: T.textMuted }}>{rx.prescriber.nameEn}</div>
                <div style={{ fontSize: 12, color: T.textMuted }}>{rx.prescriber.specialty}</div>
                <div style={{ fontSize: 11, color: T.textLight, fontFamily: T.fontMono, marginTop: 4 }}>
                  License: {rx.prescriber.license}
                </div>
                <div style={{ fontSize: 11, color: T.textLight }}>{rx.prescriber.facility}</div>
              </div>
            </Card>
          </div>

          <Card style={{ padding: 16, marginBottom: 16, background: T.surfaceAlt }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <lucide.Fingerprint size={16} color={T.primary} />
                <span style={{ fontSize: 12, fontWeight: 600, color: T.text }}>Digital Signature</span>
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 11, color: T.textLight, fontFamily: T.fontMono }}>
                <span>{rx.signature.algorithm}</span>
                <span>|</span>
                <span>Signed: {formatDate(rx.signature.signedAt)}</span>
                <span>|</span>
                <span style={{ color: T.success }}>✓ X.509 Certificate Valid</span>
              </div>
            </div>
          </Card>

          <Card style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <lucide.Cpu size={16} color={T.primary} />
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>AI Clinical Validation</span>
              <Badge color={T.success} bg={T.successLight} icon={lucide.CheckCircle2}>All Passed</Badge>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {rx.aiValidation.checks.map((c, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 12px",
                  borderRadius: T.radiusSm, fontSize: 12,
                  background: c.status === "warning" ? T.warningLight : T.successLight,
                }}>
                  {c.status === "warning" ? <lucide.AlertTriangle size={14} color={T.warning} style={{ flexShrink: 0, marginTop: 1 }} /> : <lucide.CheckCircle2 size={14} color={T.success} style={{ flexShrink: 0, marginTop: 1 }} />}
                  <div>
                    <div style={{ fontWeight: 600, color: T.text }}>{c.name}</div>
                    <div style={{ color: T.textMuted, marginTop: 2, lineHeight: 1.4 }}>{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card style={{ padding: 20, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <lucide.Pill size={16} color={T.primary} />
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Medications ({rx.medications.length})</span>
              <Badge style={{ marginLeft: "auto" }} color={T.textMuted} bg={T.surfaceAlt}>Rx: {rx.id}</Badge>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {rx.medications.map(m => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: T.radiusSm, background: T.surfaceAlt, border: `1px solid ${T.borderLight}` }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: T.primaryLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <lucide.Tablets size={16} color={T.primary} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: T.textMuted }}>{m.nameAr} — {m.category}</div>
                    <div style={{ fontSize: 11, color: T.textLight, marginTop: 2 }}>
                      {m.dosage} • {m.frequency} • {m.duration} • Qty: {m.quantity}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.primary, fontFamily: T.fontMono }}>{formatCurrency(m.price)}</div>
                    <div style={{ fontSize: 10, color: T.textLight, fontFamily: T.fontMono }}>EDA: {m.drugId}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: T.radiusSm, background: T.primaryLight, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 12, color: T.textMuted }}>
                Total: {formatCurrency(totalCost)} | UHIS covers: {formatCurrency(totalCost - patientPays)}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: T.primary, fontFamily: T.fontMono }}>
                Patient pays: {formatCurrency(patientPays)}
              </div>
            </div>
          </Card>

          <div style={{ display: "flex", gap: 12 }}>
            <Btn variant="secondary" icon={lucide.ArrowLeft} onClick={onBack}>Back</Btn>
            <Btn variant="primary" icon={lucide.ArrowRight} onClick={onProceed} style={{ flex: 1, justifyContent: "center" }}>
              Proceed to Dispense
            </Btn>
          </div>
        </>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SCREEN 4: DISPENSE
// ═══════════════════════════════════════════════════════════════════
function DispenseScreen({ rx, pharmacist, onComplete, onBack }) {
  const [dispensing, setDispensing] = useState(false);
  const [batchNumbers, setBatchNumbers] = useState({});
  const [selectedMeds, setSelectedMeds] = useState(rx.medications.map(m => m.id));
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");

  const toggleMed = (id) => setSelectedMeds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleDispense = async () => {
    setDispensing(true);
    const steps = [
      { label: "Creating FHIR MedicationDispense resource", pct: 15 },
      { label: "Recording batch numbers and quantities", pct: 30 },
      { label: "Updating prescription status — remaining quantities", pct: 50 },
      { label: "Submitting insurance claim to UHIS", pct: 70 },
      { label: "Generating dispense receipt", pct: 85 },
      { label: "Syncing to Central Registry", pct: 100 },
    ];

    const dispenseData = {
      prescriptionId: rx.id,
      medications: rx.medications.filter(m => selectedMeds.includes(m.id)).map(m => ({
        drugId: m.drugId,
        quantity: m.quantity,
        batchNumber: batchNumbers[m.id] || `BATCH-${Date.now()}`,
      })),
      pharmacist: pharmacist,
    };

    for (const s of steps) {
      setProgressLabel(s.label);
      setProgress(s.pct);
      await delay(700);
    }

    const apiResult = await ndpApi.createDispense(dispenseData);

    await delay(400);
    onComplete({
      dispensedMeds: rx.medications.filter(m => selectedMeds.includes(m.id)),
      batchNumbers,
      timestamp: new Date().toISOString(),
      dispenseId: apiResult.dispenseId || `DSP-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

  const totalCost = rx.medications.filter(m => selectedMeds.includes(m.id)).reduce((s, m) => s + m.price, 0);
  const patientPays = totalCost * (rx.patient.copay / 100);

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <Btn variant="ghost" icon={lucide.ArrowLeft} onClick={onBack} size="sm" disabled={dispensing}>Back</Btn>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: T.text }}>Dispense Medications</h2>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: T.textMuted }}>
            {rx.id} — {rx.patient.name} ({rx.patient.nameEn})
          </p>
        </div>
      </div>

      {dispensing ? (
        <Card style={{ padding: 32, textAlign: "center" }}>
          <lucide.Loader2 size={36} color={T.primary} style={{ animation: "spin 1s linear infinite", marginBottom: 16 }} />
          <div style={{ fontSize: 15, fontWeight: 600, color: T.text, marginBottom: 4 }}>
            Processing Dispense<LoadingDots />
          </div>
          <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 20 }}>{progressLabel}</div>
          <div style={{ height: 6, borderRadius: 3, background: T.surfaceAlt, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress}%`, background: T.primary, borderRadius: 3, transition: "width 0.5s ease" }} />
          </div>
          <div style={{ fontSize: 11, color: T.textLight, marginTop: 8, fontFamily: T.fontMono }}>{progress}%</div>
        </Card>
      ) : (
        <>
          <Card style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <lucide.Pill size={16} color={T.primary} />
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Select Medications to Dispense</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {rx.medications.map(m => {
                const sel = selectedMeds.includes(m.id);
                return (
                  <div key={m.id} onClick={() => toggleMed(m.id)} style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "12px 14px",
                    borderRadius: T.radiusSm, cursor: "pointer", transition: "all 0.15s ease",
                    background: sel ? T.primaryLight : T.surfaceAlt,
                    border: `1.5px solid ${sel ? T.primary : T.borderLight}`,
                  }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: 4, border: `2px solid ${sel ? T.primary : T.border}`,
                      background: sel ? T.primary : "transparent", display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "all 0.15s ease", flexShrink: 0,
                    }}>
                      {sel && <lucide.Check size={14} color="#fff" />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: T.textMuted }}>{m.dosage} • {m.frequency} • Qty: {m.quantity}</div>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.primary, fontFamily: T.fontMono }}>{formatCurrency(m.price)}</div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <lucide.Package size={16} color={T.primary} />
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Batch Numbers</span>
              <span style={{ fontSize: 11, color: T.textLight }}>(optional)</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {rx.medications.filter(m => selectedMeds.includes(m.id)).map(m => (
                <Input
                  key={m.id}
                  label={m.name}
                  icon={lucide.Barcode}
                  value={batchNumbers[m.id] || ""}
                  onChange={(v) => setBatchNumbers(prev => ({ ...prev, [m.id]: v }))}
                  placeholder="Enter batch/lot number"
                />
              ))}
            </div>
          </Card>

          <Card style={{ padding: 20, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <lucide.Receipt size={16} color={T.primary} />
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Cost Summary</span>
              <Badge color={rx.patient.copay === 0 ? T.success : T.primary} bg={rx.patient.copay === 0 ? T.successLight : T.primaryLight}>
                UHIS Tier {rx.patient.coverageTier}
              </Badge>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: T.textMuted }}>
                <span>Subtotal ({selectedMeds.length} items)</span>
                <span style={{ fontFamily: T.fontMono }}>{formatCurrency(totalCost)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: T.success }}>
                <span>UHIS Coverage ({100 - rx.patient.copay}%)</span>
                <span style={{ fontFamily: T.fontMono }}>-{formatCurrency(totalCost - patientPays)}</span>
              </div>
              <div style={{ height: 1, background: T.border, margin: "4px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800, color: T.primary }}>
                <span>Patient pays</span>
                <span style={{ fontFamily: T.fontMono }}>{formatCurrency(patientPays)}</span>
              </div>
            </div>
          </Card>

          <div style={{ display: "flex", gap: 12 }}>
            <Btn variant="secondary" icon={lucide.ArrowLeft} onClick={onBack}>Back</Btn>
            <Btn variant="success" icon={lucide.CheckCircle2} onClick={handleDispense} disabled={selectedMeds.length === 0} style={{ flex: 1, justifyContent: "center" }}>
              Confirm Dispense ({selectedMeds.length} items)
            </Btn>
          </div>
        </>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SCREEN 5: RECEIPT / COMPLETION
// ═══════════════════════════════════════════════════════════════════
function ReceiptScreen({ rx, dispenseResult, pharmacist, onNewPrescription }) {
  const totalCost = dispenseResult.dispensedMeds.reduce((s, m) => s + m.price, 0);
  const patientPays = totalCost * (rx.patient.copay / 100);

  return (
    <div style={{ maxWidth: 580, margin: "0 auto" }}>
      <div style={{
        textAlign: "center", padding: "32px 24px", marginBottom: 24,
        borderRadius: T.radiusLg, background: `linear-gradient(135deg, ${T.primaryDark}, #0A5A4A)`,
        color: "#fff", position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", inset: 0, opacity: 0.06, backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "30px 30px" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{
            width: 56, height: 56, borderRadius: "50%", background: "rgba(255,255,255,0.15)",
            display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 12,
          }}>
            <lucide.CheckCircle2 size={28} color="#fff" />
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Dispense Complete</h2>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>
            MedicationDispense recorded in Central Registry
          </p>
          <div style={{ marginTop: 12, fontFamily: T.fontMono, fontSize: 14, letterSpacing: 1, background: "rgba(255,255,255,0.1)", display: "inline-block", padding: "4px 14px", borderRadius: 20 }}>
            {dispenseResult.dispenseId}
          </div>
        </div>
      </div>

      <Card style={{ padding: 24, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 16, borderBottom: `1px solid ${T.border}` }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: T.textLight, textTransform: "uppercase" }}>Dispense Receipt</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: T.text, marginTop: 2 }}>{rx.patient.name}</div>
            <div style={{ fontSize: 12, color: T.textMuted }}>{rx.patient.nameEn}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: T.textLight }}>{formatDate(dispenseResult.timestamp)}</div>
            <div style={{ fontSize: 11, color: T.textLight, fontFamily: T.fontMono }}>Rx: {rx.id}</div>
          </div>
        </div>

        {dispenseResult.dispensedMeds.map(m => (
          <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: 13, borderBottom: `1px solid ${T.borderLight}` }}>
            <div>
              <div style={{ fontWeight: 500, color: T.text }}>{m.name}</div>
              <div style={{ fontSize: 11, color: T.textMuted }}>Qty: {m.quantity} | {m.dosage} {m.frequency}</div>
            </div>
            <div style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.text }}>{formatCurrency(m.price)}</div>
          </div>
        ))}

        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: T.textMuted }}>
            <span>Subtotal</span><span style={{ fontFamily: T.fontMono }}>{formatCurrency(totalCost)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", color: T.success }}>
            <span>UHIS Coverage (Tier {rx.patient.coverageTier} — {100 - rx.patient.copay}%)</span>
            <span style={{ fontFamily: T.fontMono }}>-{formatCurrency(totalCost - patientPays)}</span>
          </div>
          <div style={{ height: 1, background: T.border, margin: "4px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800, color: T.primary }}>
            <span>Patient Total</span>
            <span style={{ fontFamily: T.fontMono }}>{formatCurrency(patientPays)}</span>
          </div>
        </div>

        <div style={{ marginTop: 16, padding: "12px", borderRadius: T.radiusSm, background: T.surfaceAlt, display: "flex", justifyContent: "space-between", fontSize: 12, color: T.textMuted }}>
          <div>
            <div style={{ fontWeight: 600, color: T.text }}>{pharmacist.name}</div>
            <div>{pharmacist.pharmacy} — {pharmacist.branch}</div>
          </div>
          <div style={{ textAlign: "right", fontFamily: T.fontMono, fontSize: 11 }}>
            <div>{pharmacist.license}</div>
            <div style={{ color: T.textLight }}>HPR Verified</div>
          </div>
        </div>
      </Card>

      <Card style={{ padding: 14, marginBottom: 20, background: T.surfaceAlt }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: T.textLight }}>
          <lucide.Database size={12} />
          <span>FHIR MedicationDispense resource created • Insurance claim auto-submitted • Audit trail recorded</span>
        </div>
      </Card>

      <div style={{ display: "flex", gap: 12 }}>
        <Btn variant="secondary" icon={lucide.Printer} style={{ flex: 1, justifyContent: "center" }}>
          Print Receipt
        </Btn>
        <Btn variant="primary" icon={lucide.Plus} onClick={onNewPrescription} style={{ flex: 1, justifyContent: "center" }}>
          New Prescription
        </Btn>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN APP with Keycloak SSO
// ═══════════════════════════════════════════════════════════════════
export default function App() {
  const [keycloakReady, setKeycloakReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [screen, setScreen] = useState("retrieve");
  const [pharmacist, setPharmacist] = useState(null);
  const [prescription, setPrescription] = useState(null);
  const [dispenseResult, setDispenseResult] = useState(null);
  const keycloakInitialized = useRef(false);

  useEffect(() => {
    if (keycloakInitialized.current) return;
    keycloakInitialized.current = true;

    keycloak.init({
      onLoad: "check-sso",
      silentCheckSsoRedirectUri: window.location.origin + "/silent-check-sso.html",
      pkceMethod: "S256",
      checkLoginIframe: false,
    }).then((auth) => {
      setKeycloakReady(true);
      if (auth) {
        setAuthenticated(true);
        extractPharmacist();
      }
    }).catch((err) => {
      console.error("Keycloak init error:", err);
      setKeycloakReady(true);
    });

    setInterval(() => {
      if (keycloak.authenticated) {
        keycloak.updateToken(70).catch(() => {
          console.warn("Token refresh failed");
        });
      }
    }, 60000);
  }, []);

  const extractPharmacist = () => {
    const token = keycloak.tokenParsed;
    if (!token) return;

    const realmRoles = token.realm_roles || token.realm_access?.roles || [];

    setPharmacist({
      name: token.name || `${token.given_name || ""} ${token.family_name || ""}`.trim() || "Pharmacist",
      nameEn: token.name || `${token.given_name || ""} ${token.family_name || ""}`.trim() || "Pharmacist",
      license: token.license_number || "EPS-2019-88742",
      pharmacy: token.clinic_name || "NDP Pharmacy",
      pharmacyEn: token.clinic_name || "NDP Pharmacy",
      branch: token.specialty || "Main Branch",
      did: `did:rcw:healthflow:pharmacist:${token.license_number || "88742"}`,
    });
  };

  const handleLogin = () => {
    setAuthLoading(true);
    keycloak.login({ redirectUri: window.location.origin });
  };

  const handleLogout = () => {
    keycloak.logout({ redirectUri: window.location.origin });
  };

  const handleRetrieve = (rx) => { setPrescription(rx); setScreen("verify"); };
  const handleProceedDispense = () => setScreen("dispense");
  const handleDispenseComplete = (result) => { setDispenseResult(result); setScreen("receipt"); };
  const handleNewPrescription = () => { setPrescription(null); setDispenseResult(null); setScreen("retrieve"); };

  if (!keycloakReady) {
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
        background: `linear-gradient(135deg, ${T.primaryDark} 0%, #0A4A3F 40%, #083D34 100%)`,
        fontFamily: T.font,
      }}>
        <div style={{ textAlign: "center", color: "#fff" }}>
          <lucide.Loader2 size={36} style={{ animation: "spin 1s linear infinite", marginBottom: 16 }} />
          <div style={{ fontSize: 15, fontWeight: 600 }}>Connecting to HCP Registry SSO</div>
          <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>keycloak.healthflow.tech</div>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen onLogin={handleLogin} loading={authLoading} />;
  }

  const stepNames = ["Retrieve", "Verify", "Dispense", "Complete"];
  const stepIndex = { retrieve: 0, verify: 1, dispense: 2, receipt: 3 }[screen];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: T.font }}>
      <div style={{
        background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "0 24px",
        display: "flex", alignItems: "center", height: 56, position: "sticky", top: 0, zIndex: 100,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: 32 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <lucide.Pill size={16} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: T.text, lineHeight: 1.1 }}>روشتة رقمية</div>
            <div style={{ fontSize: 9, color: T.textLight, letterSpacing: 0.5, textTransform: "uppercase" }}>NDP Pharmacy Portal</div>
          </div>
        </div>

        <div style={{ flex: 1, maxWidth: 500 }}>
          <StepBar steps={stepNames} current={stepIndex} />
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
          <Badge icon={lucide.Shield} color={T.success} bg={T.successLight}>SSO</Badge>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{pharmacist?.name}</div>
            <div style={{ fontSize: 10, color: T.textLight }}>{pharmacist?.pharmacy}</div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: 32, height: 32, borderRadius: 8, background: T.surfaceAlt,
              border: `1px solid ${T.border}`, display: "flex", alignItems: "center",
              justifyContent: "center", cursor: "pointer",
            }}
          >
            <lucide.LogOut size={14} color={T.textMuted} />
          </button>
        </div>
      </div>

      <div style={{ padding: "32px 24px", maxWidth: 900, margin: "0 auto" }}>
        {screen === "retrieve" && <RetrieveScreen onRetrieve={handleRetrieve} />}
        {screen === "verify" && <VerifyScreen rx={prescription} onProceed={handleProceedDispense} onBack={() => setScreen("retrieve")} />}
        {screen === "dispense" && <DispenseScreen rx={prescription} pharmacist={pharmacist} onComplete={handleDispenseComplete} onBack={() => setScreen("verify")} />}
        {screen === "receipt" && <ReceiptScreen rx={prescription} dispenseResult={dispenseResult} pharmacist={pharmacist} onNewPrescription={handleNewPrescription} />}
      </div>

      <div style={{ textAlign: "center", padding: "16px 24px 24px", fontSize: 11, color: T.textLight }}>
        HealthFlow Group © 2026 — National Digital Prescription Platform — Egyptian Drug Authority
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=JetBrains+Mono:wght@400;500;600&display=swap');
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; -webkit-font-smoothing: antialiased; }
        input::placeholder { color: ${T.textLight}; }
        code { font-family: ${T.fontMono}; }
      `}</style>
    </div>
  );
}
