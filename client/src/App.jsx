import { useEffect, useState } from "react";
import "./App.css";
import Loginpage from "./components/Loginpage";

const API_BASE = "http://localhost:5000/api";

const ROLE_LABELS = {
  patient: "Patient",
  doctor: "Doctor",
  pharma: "Pharmacy",
  pharmacy: "Pharmacy",
};

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  signed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ordered: "bg-amber-50 text-amber-700 border-amber-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  unpaid: "bg-amber-50 text-amber-700 border-amber-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  open: "bg-red-50 text-red-700 border-red-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

const CLINICAL_TEMPLATES = [
  "General Consultation",
  "Fertility & IVF Assessment",
  "Genetic Screening & Diagnostics",
  "Fertility Preservation (Cryo)",
  "Wellness & Psychological Counselling",
];

const CONSENT_TEMPLATES = [
  {
    title: "IVF Treatment & Embryology Consent",
    summary:
      "Informed consent for ovarian stimulation, oocyte retrieval, fertilization, and embryo transfer procedures.",
  },
  {
    title: "Genetic Testing & Diagnostics Consent",
    summary:
      "Consent for pre-implantation genetic testing (PGT) and diagnostic screening.",
  },
  {
    title: "Fertility Preservation (Egg / Sperm / Embryo Freezing)",
    summary:
      "Consent for cryopreservation, storage duration, and laboratory handling.",
  },
  {
    title: "Teleconsultation & EMR Privacy Consent",
    summary:
      "Consent for digital consultation and electronic medical record processing.",
  },
];

const LAB_CATALOG = [
  { name: "AMH & Hormone Panel", category: "Fertility Endocrine" },
  { name: "Genetic Karyotyping & PGT", category: "Genetic Diagnostics" },
  { name: "Semen Analysis (WHO 6th Ed)", category: "Andrology Lab" },
  { name: "CBC & Metabolic Panel", category: "Clinical Pathology" },
  { name: "Pelvic Ultrasound & AFC", category: "Imaging" },
];

const BILLING_CODES = [
  { code: "CONS-101", label: "Specialist Consultation", defaultAmount: 800 },
  { code: "IVF-201", label: "IVF Cycle & Embryology", defaultAmount: 45000 },
  { code: "LAB-301", label: "Genetic & Hormone Lab Panel", defaultAmount: 3500 },
  { code: "PRES-401", label: "Cryopreservation Storage", defaultAmount: 12000 },
  { code: "PHARM-501", label: "Pharmacy Medication", defaultAmount: 1200 },
];

const TABS = [
  { id: "overview", label: "Meetings & Overview" },
  { id: "emr", label: "EMR & Templates" },
  { id: "labs", label: "Lab & Diagnostics" },
  { id: "consents", label: "Consent Forms" },
  { id: "pharmacy", label: "Pharmacy & Billing" },
  { id: "issues", label: "UAT & Issue Tracker" },
  { id: "sops", label: "SOPs & Guides" },
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!raw || !token) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

function StatusBadge({ status }) {
  const label = String(status || "").replace("_", " ");
  return (
    <span
      className={`text-xs px-2.5 py-0.5 rounded-full border font-medium capitalize ${
        STATUS_STYLES[status] || "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {label}
    </span>
  );
}

function App() {
  const [user, setUser] = useState(getStoredUser);
  const [activeTab, setActiveTab] = useState("overview");
  const [bannerError, setBannerError] = useState("");
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Core data
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [emrRecords, setEmrRecords] = useState([]);
  const [consents, setConsents] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [issues, setIssues] = useState([]);

  // Filters & drafts
  const [medSearch, setMedSearch] = useState("");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [stockDrafts, setStockDrafts] = useState({});
  const [labResultDrafts, setLabResultDrafts] = useState({});
  const [issueNoteDrafts, setIssueNoteDrafts] = useState({});

  // Appointment form (Patient)
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [reason, setReason] = useState("");

  // EMR form (Doctor)
  const [emrPatientId, setEmrPatientId] = useState("");
  const [emrTemplate, setEmrTemplate] = useState(CLINICAL_TEMPLATES[0]);
  const [emrVitals, setEmrVitals] = useState("");
  const [emrDiagnosis, setEmrDiagnosis] = useState("");
  const [emrPrescription, setEmrPrescription] = useState("");
  const [emrNotes, setEmrNotes] = useState("");

  // Lab order form (Doctor)
  const [labPatientId, setLabPatientId] = useState("");
  const [labTestName, setLabTestName] = useState(LAB_CATALOG[0].name);

  // Consent form (Doctor)
  const [consentPatientId, setConsentPatientId] = useState("");
  const [consentIndex, setConsentIndex] = useState(0);

  // Billing form (Doctor / Pharmacy)
  const [billPatientId, setBillPatientId] = useState("");
  const [billCode, setBillCode] = useState(BILLING_CODES[0].code);
  const [billAmount, setBillAmount] = useState(
    String(BILLING_CODES[0].defaultAmount)
  );
  const [billDesc, setBillDesc] = useState(BILLING_CODES[0].label);

  // Pharmacy add medicine form
  const [medName, setMedName] = useState("");
  const [medCategory, setMedCategory] = useState("General");
  const [medStock, setMedStock] = useState("");
  const [medPrice, setMedPrice] = useState("");

  // UAT / Issue tracker form
  const [issueTitle, setIssueTitle] = useState("");
  const [issueModule, setIssueModule] = useState("EMR");
  const [issueSeverity, setIssueSeverity] = useState("Medium");
  const [issueDesc, setIssueDesc] = useState("");

  const normalizedRole =
    user?.role === "pharmacy" ? "pharma" : user?.role || "";

  const loadPortalData = async () => {
    if (!user) return;
    setBannerError("");
    const safeFetch = async (path) => {
      try {
        return await apiFetch(path);
      } catch {
        return [];
      }
    };

    const [
      medsData,
      apptsData,
      docsData,
      patsData,
      emrData,
      consentData,
      labData,
      billData,
      issueData,
    ] = await Promise.all([
      safeFetch(
        `/medicines${medSearch ? `?search=${encodeURIComponent(medSearch)}` : ""}`
      ),
      normalizedRole !== "pharma"
        ? safeFetch("/appointments")
        : Promise.resolve([]),
      normalizedRole === "patient"
        ? safeFetch("/doctors")
        : Promise.resolve([]),
      normalizedRole !== "patient"
        ? safeFetch("/patients")
        : Promise.resolve([]),
      safeFetch("/emr"),
      safeFetch("/consents"),
      safeFetch("/labs"),
      safeFetch("/billing"),
      safeFetch("/issues"),
    ]);

    setMedicines(medsData);
    setAppointments(apptsData);
    setDoctors(docsData);
    setPatients(patsData);
    setEmrRecords(emrData);
    setConsents(consentData);
    setLabTests(labData);
    setInvoices(billData);
    setIssues(issueData);

    if (docsData.length > 0 && !selectedDoctorId) {
      setSelectedDoctorId(docsData[0].id);
    }
    if (patsData.length > 0) {
      if (!emrPatientId) setEmrPatientId(patsData[0].id);
      if (!labPatientId) setLabPatientId(patsData[0].id);
      if (!consentPatientId) setConsentPatientId(patsData[0].id);
      if (!billPatientId) setBillPatientId(patsData[0].id);
    }
  };

  useEffect(() => {
    loadPortalData();
  }, [user]);

  const notifySuccess = (msg) => {
    setBannerError("");
    setBannerSuccess(msg);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  // --- HANDLERS ---
  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setBannerError("");
    const doc = doctors.find((d) => d.id === selectedDoctorId);
    if (!doc) return setBannerError("Please select a doctor.");
    try {
      const created = await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctor_id: doc.id,
          doctor_name: doc.name,
          patient_name: user.name,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          reason,
        }),
      });
      setAppointments((prev) => [created, ...prev]);
      setAppointmentDate("");
      setAppointmentTime("");
      setReason("");
      notifySuccess(`Meeting booked with Dr. ${doc.name}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleUpdateAppointment = async (id, status) => {
    try {
      const updated = await apiFetch(`/appointments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          notes: noteDrafts[id] !== undefined ? noteDrafts[id] : undefined,
        }),
      });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? updated : a))
      );
      notifySuccess(`Appointment marked as ${status}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleCreateEmr = async (e) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === emrPatientId);
    if (!pat) return setBannerError("Please select a patient.");
    try {
      const created = await apiFetch("/emr", {
        method: "POST",
        body: JSON.stringify({
          patient_id: pat.id,
          patient_name: pat.name,
          doctor_name: user.name,
          template_type: emrTemplate,
          vitals: emrVitals,
          diagnosis: emrDiagnosis,
          prescription: emrPrescription,
          clinical_notes: emrNotes,
        }),
      });
      setEmrRecords((prev) => [created, ...prev]);
      setEmrVitals("");
      setEmrDiagnosis("");
      setEmrPrescription("");
      setEmrNotes("");
      notifySuccess(`EMR record saved for ${pat.name}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleOrderLab = async (e) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === labPatientId);
    if (!pat) return setBannerError("Please select a patient.");
    const item = LAB_CATALOG.find((l) => l.name === labTestName);
    try {
      const created = await apiFetch("/labs", {
        method: "POST",
        body: JSON.stringify({
          patient_id: pat.id,
          patient_name: pat.name,
          doctor_name: user.name,
          test_name: labTestName,
          category: item?.category || "Diagnostics",
        }),
      });
      setLabTests((prev) => [created, ...prev]);
      notifySuccess(`Lab test "${labTestName}" ordered for ${pat.name}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleUpdateLab = async (id, status) => {
    try {
      const updated = await apiFetch(`/labs/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          result_summary:
            labResultDrafts[id] !== undefined ? labResultDrafts[id] : undefined,
        }),
      });
      setLabTests((prev) => prev.map((l) => (l.id === id ? updated : l)));
      notifySuccess(`Lab test updated to ${status}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleAssignConsent = async (e) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === consentPatientId);
    if (!pat) return setBannerError("Please select a patient.");
    const tpl = CONSENT_TEMPLATES[consentIndex];
    try {
      const created = await apiFetch("/consents", {
        method: "POST",
        body: JSON.stringify({
          patient_id: pat.id,
          patient_name: pat.name,
          form_title: tpl.title,
          form_summary: tpl.summary,
        }),
      });
      setConsents((prev) => [created, ...prev]);
      notifySuccess(`Consent form assigned to ${pat.name}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleSignConsent = async (id) => {
    try {
      const updated = await apiFetch(`/consents/${id}/sign`, {
        method: "PATCH",
        body: JSON.stringify({ signed_name: user.name }),
      });
      setConsents((prev) => prev.map((c) => (c.id === id ? updated : c)));
      notifySuccess("Consent form digitally signed.");
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleSearchMedicines = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch(
        `/medicines${medSearch ? `?search=${encodeURIComponent(medSearch)}` : ""}`
      );
      setMedicines(data);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    try {
      const created = await apiFetch("/medicines", {
        method: "POST",
        body: JSON.stringify({
          name: medName,
          category: medCategory,
          stock: Number(medStock) || 0,
          price: Number(medPrice) || 0,
          pharmacy_name: user.name,
        }),
      });
      setMedicines((prev) => [created, ...prev]);
      setMedName("");
      setMedCategory("General");
      setMedStock("");
      setMedPrice("");
      notifySuccess(`${created.name} added to stock.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleUpdateStock = async (med, nextStock) => {
    try {
      const updated = await apiFetch(`/medicines/${med.id}`, {
        method: "PATCH",
        body: JSON.stringify({ stock: Math.max(0, Number(nextStock) || 0) }),
      });
      setMedicines((prev) =>
        prev.map((m) => (m.id === med.id ? updated : m))
      );
      notifySuccess(`Updated stock for ${updated.name} to ${updated.stock}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleDeleteMedicine = async (id) => {
    try {
      await apiFetch(`/medicines/${id}`, { method: "DELETE" });
      setMedicines((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === billPatientId);
    if (!pat) return setBannerError("Please select a patient.");
    try {
      const created = await apiFetch("/billing", {
        method: "POST",
        body: JSON.stringify({
          patient_id: pat.id,
          patient_name: pat.name,
          billing_code: billCode,
          description: billDesc,
          amount: Number(billAmount) || 0,
        }),
      });
      setInvoices((prev) => [created, ...prev]);
      notifySuccess(`Invoice ${billCode} generated for ${pat.name}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handlePayInvoice = async (id, status) => {
    try {
      const updated = await apiFetch(`/billing/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)));
      notifySuccess(`Invoice marked as ${status}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    try {
      const created = await apiFetch("/issues", {
        method: "POST",
        body: JSON.stringify({
          title: issueTitle,
          module: issueModule,
          severity: issueSeverity,
          description: issueDesc,
          reported_by_name: user.name,
        }),
      });
      setIssues((prev) => [created, ...prev]);
      setIssueTitle("");
      setIssueDesc("");
      notifySuccess("UAT / Technical issue logged.");
    } catch (err) {
      setBannerError(err.message);
    }
  };

  const handleUpdateIssue = async (id, status) => {
    try {
      const updated = await apiFetch(`/issues/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          resolution_notes:
            issueNoteDrafts[id] !== undefined ? issueNoteDrafts[id] : undefined,
        }),
      });
      setIssues((prev) => prev.map((x) => (x.id === id ? updated : x)));
      notifySuccess(`Issue updated to ${status}.`);
    } catch (err) {
      setBannerError(err.message);
    }
  };

  if (!user) {
    return <Loginpage onAuthSuccess={setUser} />;
  }

  const roleLabel = ROLE_LABELS[user.role] || user.role;

  return (
    <div className="min-h-screen bg-slate-50 text-left">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center font-bold shadow-sm">
              SP
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Smart Portal HIS / EMR
              </h1>
              <p className="text-xs text-gray-500">
                {roleLabel} Portal • {user.name} ({user.email})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadPortalData}
              className="px-3 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              Refresh Data
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-gray-100">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Meetings</p>
            <p className="text-2xl font-bold text-gray-900">
              {appointments.length}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">EMR Records</p>
            <p className="text-2xl font-bold text-blue-700">
              {emrRecords.length}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Lab Orders</p>
            <p className="text-2xl font-bold text-emerald-700">
              {labTests.length}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Medicines in Catalog</p>
            <p className="text-2xl font-bold text-gray-900">
              {medicines.length}
            </p>
          </div>
        </div>

        {bannerError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {bannerError}
          </div>
        )}
        {bannerSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">
            {bannerSuccess}
          </div>
        )}

        {/* TAB 1: MEETINGS & OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {normalizedRole === "patient" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    Book Meeting with Doctor
                  </h2>
                  {doctors.length === 0 ? (
                    <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      No doctors registered yet. Sign up a Doctor account to book a meeting.
                    </p>
                  ) : (
                    <form onSubmit={handleBookAppointment} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Select Doctor
                        </label>
                        <select
                          value={selectedDoctorId}
                          onChange={(e) => setSelectedDoctorId(e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-sm"
                          required
                        >
                          {doctors.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              Dr. {doc.name} ({doc.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date
                          </label>
                          <input
                            type="date"
                            value={appointmentDate}
                            onChange={(e) => setAppointmentDate(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Time
                          </label>
                          <input
                            type="time"
                            value={appointmentTime}
                            onChange={(e) => setAppointmentTime(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Reason / Consultation Topic
                        </label>
                        <input
                          type="text"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. IVF Consultation, Hormone Checkup"
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                      >
                        Book Meeting
                      </button>
                    </form>
                  )}
                </section>

                <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    My Meetings ({appointments.length})
                  </h2>
                  {appointments.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No meetings scheduled yet.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {appointments.map((appt) => (
                        <div
                          key={appt.id}
                          className="border border-gray-200 rounded-xl p-4 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-gray-900">
                              Dr. {appt.doctor_name}
                            </span>
                            <StatusBadge status={appt.status} />
                          </div>
                          <p className="text-xs text-gray-500">
                            {appt.appointment_date} at {appt.appointment_time}
                          </p>
                          {appt.reason && (
                            <p className="text-sm text-gray-700">
                              Reason: {appt.reason}
                            </p>
                          )}
                          {appt.notes && (
                            <p className="text-sm text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg">
                              Doctor Notes: {appt.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {normalizedRole === "doctor" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  Patient Meetings ({appointments.length})
                </h2>
                {appointments.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No patient meetings scheduled yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {appointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="border border-gray-200 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {appt.patient_name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {appt.appointment_date} at {appt.appointment_time}
                            </p>
                          </div>
                          <StatusBadge status={appt.status} />
                        </div>
                        {appt.reason && (
                          <p className="text-sm text-gray-700">
                            Reason: {appt.reason}
                          </p>
                        )}
                        <input
                          type="text"
                          value={
                            noteDrafts[appt.id] !== undefined
                              ? noteDrafts[appt.id]
                              : appt.notes || ""
                          }
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [appt.id]: e.target.value,
                            }))
                          }
                          placeholder="Add prescription or meeting notes..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAppointment(appt.id, "confirmed")
                            }
                            className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAppointment(appt.id, "completed")
                            }
                            className="px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAppointment(appt.id, "cancelled")
                            }
                            className="px-3 py-1.5 text-xs font-medium bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {normalizedRole === "pharma" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900 mb-2">
                  Pharmacy Operations Overview
                </h2>
                <p className="text-sm text-gray-600">
                  Use the <strong>Pharmacy & Billing</strong> tab to manage
                  medicine stock and generate medication invoices,{" "}
                  <strong>Lab & Diagnostics</strong> to update test results, and{" "}
                  <strong>UAT & Issue Tracker</strong> to log system issues.
                </p>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: EMR & CLINICAL TEMPLATES */}
        {activeTab === "emr" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {normalizedRole === "doctor" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  Create EMR Record (Clinical Templates)
                </h2>
                {patients.length === 0 ? (
                  <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    No patients registered yet.
                  </p>
                ) : (
                  <form onSubmit={handleCreateEmr} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Patient
                        </label>
                        <select
                          value={emrPatientId}
                          onChange={(e) => setEmrPatientId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                        >
                          {patients.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Clinical Template
                        </label>
                        <select
                          value={emrTemplate}
                          onChange={(e) => setEmrTemplate(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                        >
                          {CLINICAL_TEMPLATES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={emrVitals}
                      onChange={(e) => setEmrVitals(e.target.value)}
                      placeholder="Vitals (e.g. BP 120/80, BMI 22.4, Cycle Day 3)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      value={emrDiagnosis}
                      onChange={(e) => setEmrDiagnosis(e.target.value)}
                      placeholder="Diagnosis / Clinical Impression"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      required
                    />
                    <input
                      type="text"
                      value={emrPrescription}
                      onChange={(e) => setEmrPrescription(e.target.value)}
                      placeholder="Prescribed Medications"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <textarea
                      rows={3}
                      value={emrNotes}
                      onChange={(e) => setEmrNotes(e.target.value)}
                      placeholder="Detailed clinical notes & follow-up plan..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                    >
                      Save EMR Record
                    </button>
                  </form>
                )}
              </section>
            )}

            <section
              className={`bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 ${
                normalizedRole !== "doctor" ? "lg:col-span-2" : ""
              }`}
            >
              <h2 className="text-lg font-bold text-gray-900">
                EMR History ({emrRecords.length})
              </h2>
              {emrRecords.length === 0 ? (
                <p className="text-sm text-gray-500">No EMR records found.</p>
              ) : (
                <div className="space-y-3 max-h-[32rem] overflow-y-auto">
                  {emrRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="border border-gray-200 rounded-xl p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900">
                          {rec.patient_name} — {rec.diagnosis}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          {rec.template_type}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Dr. {rec.doctor_name} •{" "}
                        {new Date(rec.created_at).toLocaleString()}
                      </p>
                      {rec.vitals && (
                        <p className="text-xs text-gray-700">
                          <strong>Vitals:</strong> {rec.vitals}
                        </p>
                      )}
                      {rec.prescription && (
                        <p className="text-sm text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                          <strong>Rx:</strong> {rec.prescription}
                        </p>
                      )}
                      {rec.clinical_notes && (
                        <p className="text-sm text-gray-700">
                          {rec.clinical_notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: LAB & DIAGNOSTICS */}
        {activeTab === "labs" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {normalizedRole === "doctor" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  Order Lab / Diagnostic Test
                </h2>
                <form onSubmit={handleOrderLab} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Patient
                    </label>
                    <select
                      value={labPatientId}
                      onChange={(e) => setLabPatientId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Diagnostic Test
                    </label>
                    <select
                      value={labTestName}
                      onChange={(e) => setLabTestName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {LAB_CATALOG.map((l) => (
                        <option key={l.name} value={l.name}>
                          {l.name} ({l.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                  >
                    Order Lab Test
                  </button>
                </form>
              </section>
            )}

            <section
              className={`bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 ${
                normalizedRole !== "doctor" ? "lg:col-span-2" : ""
              }`}
            >
              <h2 className="text-lg font-bold text-gray-900">
                Lab & Diagnostic Orders ({labTests.length})
              </h2>
              {labTests.length === 0 ? (
                <p className="text-sm text-gray-500">No lab orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {labTests.map((lab) => (
                    <div
                      key={lab.id}
                      className="border border-gray-200 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {lab.test_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            Patient: {lab.patient_name} • Ordered by Dr.{" "}
                            {lab.doctor_name} • {lab.category}
                          </p>
                        </div>
                        <StatusBadge status={lab.status} />
                      </div>
                      {lab.result_summary && (
                        <p className="text-sm text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg">
                          Result: {lab.result_summary}
                        </p>
                      )}
                      {normalizedRole !== "patient" && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={
                              labResultDrafts[lab.id] !== undefined
                                ? labResultDrafts[lab.id]
                                : lab.result_summary || ""
                            }
                            onChange={(e) =>
                              setLabResultDrafts((prev) => ({
                                ...prev,
                                [lab.id]: e.target.value,
                              }))
                            }
                            placeholder="Enter lab result summary..."
                            className="flex-1 min-w-[200px] px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateLab(lab.id, "in_progress")
                            }
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs"
                          >
                            In Progress
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateLab(lab.id, "completed")}
                            className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs"
                          >
                            Complete
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: CONSENT FORMS */}
        {activeTab === "consents" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {normalizedRole === "doctor" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  Assign Digital Consent Form
                </h2>
                <form onSubmit={handleAssignConsent} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Patient
                    </label>
                    <select
                      value={consentPatientId}
                      onChange={(e) => setConsentPatientId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Consent Template
                    </label>
                    <select
                      value={consentIndex}
                      onChange={(e) => setConsentIndex(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {CONSENT_TEMPLATES.map((c, idx) => (
                        <option key={c.title} value={idx}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                    {CONSENT_TEMPLATES[consentIndex]?.summary}
                  </p>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                  >
                    Assign Consent Form
                  </button>
                </form>
              </section>
            )}

            <section
              className={`bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 ${
                normalizedRole !== "doctor" ? "lg:col-span-2" : ""
              }`}
            >
              <h2 className="text-lg font-bold text-gray-900">
                Consent Forms ({consents.length})
              </h2>
              {consents.length === 0 ? (
                <p className="text-sm text-gray-500">No consent forms yet.</p>
              ) : (
                <div className="space-y-3">
                  {consents.map((c) => (
                    <div
                      key={c.id}
                      className="border border-gray-200 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gray-900">
                          {c.form_title}
                        </span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="text-xs text-gray-500">
                        Patient: {c.patient_name}
                      </p>
                      <p className="text-sm text-gray-700">{c.form_summary}</p>
                      {c.status === "signed" ? (
                        <p className="text-xs text-emerald-700">
                          Digitally signed by {c.signed_name} on{" "}
                          {new Date(c.signed_at).toLocaleString()}
                        </p>
                      ) : (
                        normalizedRole === "patient" && (
                          <button
                            type="button"
                            onClick={() => handleSignConsent(c.id)}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg"
                          >
                            Sign & Accept Consent
                          </button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: PHARMACY & BILLING */}
        {activeTab === "pharmacy" && (
          <div className="space-y-6">
            {normalizedRole === "pharma" && (
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  Add New Medicine to Stock
                </h2>
                <form
                  onSubmit={handleAddMedicine}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-3"
                >
                  <input
                    type="text"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="Medicine name"
                    className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm sm:col-span-2"
                    required
                  />
                  <input
                    type="text"
                    value={medCategory}
                    onChange={(e) => setMedCategory(e.target.value)}
                    placeholder="Category"
                    className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    value={medStock}
                    onChange={(e) => setMedStock(e.target.value)}
                    placeholder="Stock qty"
                    className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                    required
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={medPrice}
                      onChange={(e) => setMedPrice(e.target.value)}
                      placeholder="Price"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Medicines Stock Table */}
            <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-gray-900">
                  Medicines & Stock ({medicines.length})
                </h2>
                <form onSubmit={handleSearchMedicines} className="flex gap-2">
                  <input
                    type="text"
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    placeholder="Search medicine..."
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-lg text-sm"
                  >
                    Search
                  </button>
                </form>
              </div>
              {medicines.length === 0 ? (
                <p className="text-sm text-gray-500">No medicines found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase">
                        <th className="py-3 px-2 text-left">Medicine</th>
                        <th className="py-3 px-2 text-left">Category</th>
                        <th className="py-3 px-2 text-left">Pharmacy</th>
                        <th className="py-3 px-2 text-left">Price</th>
                        <th className="py-3 px-2 text-left">Stock</th>
                        {normalizedRole === "pharma" && (
                          <th className="py-3 px-2 text-right">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {medicines.map((med) => (
                        <tr key={med.id}>
                          <td className="py-3 px-2 font-medium text-gray-900">
                            {med.name}
                          </td>
                          <td className="py-3 px-2 text-gray-600">
                            {med.category}
                          </td>
                          <td className="py-3 px-2 text-gray-600">
                            {med.pharmacy_name || "Smart Pharmacy"}
                          </td>
                          <td className="py-3 px-2 text-gray-900">
                            ₹{med.price}
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                med.stock === 0
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : med.stock <= 5
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                              }`}
                            >
                              {med.stock} units
                            </span>
                          </td>
                          {normalizedRole === "pharma" && (
                            <td className="py-3 px-2 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={
                                    stockDrafts[med.id] !== undefined
                                      ? stockDrafts[med.id]
                                      : med.stock
                                  }
                                  onChange={(e) =>
                                    setStockDrafts((prev) => ({
                                      ...prev,
                                      [med.id]: e.target.value,
                                    }))
                                  }
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateStock(
                                      med,
                                      stockDrafts[med.id] !== undefined
                                        ? stockDrafts[med.id]
                                        : med.stock
                                    )
                                  }
                                  className="px-2.5 py-1 bg-blue-600 text-white rounded text-xs"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMedicine(med.id)}
                                  className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-xs"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Billing Codes & Invoices */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {normalizedRole !== "patient" && (
                <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    Generate Invoice (Billing Codes)
                  </h2>
                  <form onSubmit={handleCreateInvoice} className="space-y-3">
                    <select
                      value={billPatientId}
                      onChange={(e) => setBillPatientId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.email})
                        </option>
                      ))}
                    </select>
                    <select
                      value={billCode}
                      onChange={(e) => {
                        const found = BILLING_CODES.find(
                          (b) => b.code === e.target.value
                        );
                        setBillCode(e.target.value);
                        if (found) {
                          setBillAmount(String(found.defaultAmount));
                          setBillDesc(found.label);
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      {BILLING_CODES.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.code} — {b.label} (₹{b.defaultAmount})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={billDesc}
                        onChange={(e) => setBillDesc(e.target.value)}
                        placeholder="Description"
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <input
                        type="number"
                        min="0"
                        value={billAmount}
                        onChange={(e) => setBillAmount(e.target.value)}
                        placeholder="Amount (₹)"
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                    >
                      Create Invoice
                    </button>
                  </form>
                </section>
              )}

              <section
                className={`bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 ${
                  normalizedRole === "patient" ? "lg:col-span-2" : ""
                }`}
              >
                <h2 className="text-lg font-bold text-gray-900">
                  Billing Invoices ({invoices.length})
                </h2>
                {invoices.length === 0 ? (
                  <p className="text-sm text-gray-500">No invoices yet.</p>
                ) : (
                  <div className="space-y-3">
                    {invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-semibold text-gray-900">
                            {inv.billing_code} — {inv.description}
                          </p>
                          <p className="text-xs text-gray-500">
                            Patient: {inv.patient_name} • ₹{inv.amount}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={inv.status} />
                          {inv.status === "unpaid" && (
                            <button
                              type="button"
                              onClick={() => handlePayInvoice(inv.id, "paid")}
                              className="px-3 py-1 bg-emerald-600 text-white text-xs rounded-lg"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* TAB 6: UAT & POST GO-LIVE ISSUE TRACKER */}
        {activeTab === "issues" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-gray-900">
                Log UAT / Technical Issue
              </h2>
              <form onSubmit={handleCreateIssue} className="space-y-3">
                <input
                  type="text"
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="Issue summary (e.g. Missing field in Lab module)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={issueModule}
                    onChange={(e) => setIssueModule(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Auth">Auth</option>
                    <option value="Meetings">Meetings</option>
                    <option value="EMR">EMR & Templates</option>
                    <option value="Lab">Lab & Diagnostics</option>
                    <option value="Consents">Consent Forms</option>
                    <option value="Pharmacy">Pharmacy & Billing</option>
                  </select>
                  <select
                    value={issueSeverity}
                    onChange={(e) => setIssueSeverity(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder="Steps to reproduce or bottleneck details..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
                >
                  Log Issue
                </button>
              </form>
            </section>

            <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-gray-900">
                Open & Resolved Issues ({issues.length})
              </h2>
              {issues.length === 0 ? (
                <p className="text-sm text-gray-500">No issues logged yet.</p>
              ) : (
                <div className="space-y-3 max-h-[32rem] overflow-y-auto">
                  {issues.map((iss) => (
                    <div
                      key={iss.id}
                      className="border border-gray-200 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900">
                          {iss.title}
                        </span>
                        <StatusBadge status={iss.status} />
                      </div>
                      <p className="text-xs text-gray-500">
                        Module: {iss.module} • Severity: {iss.severity} •
                        Reported by {iss.reported_by_name}
                      </p>
                      {iss.description && (
                        <p className="text-sm text-gray-700">
                          {iss.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <input
                          type="text"
                          value={
                            issueNoteDrafts[iss.id] !== undefined
                              ? issueNoteDrafts[iss.id]
                              : iss.resolution_notes || ""
                          }
                          onChange={(e) =>
                            setIssueNoteDrafts((prev) => ({
                              ...prev,
                              [iss.id]: e.target.value,
                            }))
                          }
                          placeholder="Resolution notes..."
                          className="flex-1 min-w-[160px] px-2.5 py-1 border border-gray-300 rounded text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateIssue(iss.id, "in_progress")
                          }
                          className="px-2.5 py-1 bg-blue-600 text-white rounded text-xs"
                        >
                          In Progress
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIssue(iss.id, "resolved")}
                          className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIssue(iss.id, "closed")}
                          className="px-2.5 py-1 bg-gray-600 text-white rounded text-xs"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 7: SOPs & QUICK-REFERENCE GUIDES */}
        {activeTab === "sops" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-2">
              <h3 className="font-bold text-gray-900">
                1. Patient Onboarding & Meeting SOP
              </h3>
              <p className="text-sm text-gray-600">
                Register with the Patient role → Select a Doctor in{" "}
                <strong>Meetings & Overview</strong> → Book date/time → Review
                digital <strong>Consent Forms</strong> and sign before
                procedure → Track <strong>Lab & Diagnostics</strong> and{" "}
                <strong>Billing Invoices</strong>.
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-2">
              <h3 className="font-bold text-gray-900">
                2. Doctor EMR, Lab & Consent SOP
              </h3>
              <p className="text-sm text-gray-600">
                Confirm patient meetings → Record vitals, diagnosis & Rx using{" "}
                <strong>Clinical Templates</strong> (IVF, Genetic, Cryo,
                Counselling) → Order lab tests → Assign compliance{" "}
                <strong>Consent Forms</strong> → Generate consultation billing
                codes.
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-2">
              <h3 className="font-bold text-gray-900">
                3. Pharmacy Stock & Billing SOP
              </h3>
              <p className="text-sm text-gray-600">
                Add new medications with category, unit price & stock → Monitor
                low-stock badges (≤ 5 units) → Update stock quantities in real
                time → Issue `PHARM-501` billing invoices.
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-2">
              <h3 className="font-bold text-gray-900">
                4. UAT & Post Go-Live Issue Escalation SOP
              </h3>
              <p className="text-sm text-gray-600">
                Log any missing fields, workflow bottlenecks, or bugs in{" "}
                <strong>UAT & Issue Tracker</strong> with module & severity →
                Track through `open` → `in_progress` → `resolved` → `closed`
                with resolution notes.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
