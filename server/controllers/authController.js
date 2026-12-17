const User = require("../models/userModel");
const { supabase } = require("../config/db");
const jwt = require("jsonwebtoken");

// Generate JWT Token
const generateToken = (user) => {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "1d", // default 1 day
  });
};

// Register User
const registerUser = async (req, res) => {
  const { name, email, password, role } = req.body;

  try {
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const normalizedRole = User.normalizeRole(role);
    if (!["patient", "doctor", "pharma"].includes(normalizedRole)) {
      return res.status(400).json({ message: "Invalid role selected" });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists" });
    }

    const user = await User.createUser({
      name,
      email,
      password,
      role: normalizedRole,
    });

    res.status(201).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user),
    });
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({ message: "Server error during registration" });
  }
};

// Login User
const loginUser = async (req, res) => {
  const { email, password, role } = req.body;

  try {
    // Check if user exists
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check if role matches
    const normalizedRole = User.normalizeRole(role);
    if (user.role !== normalizedRole) {
      return res.status(401).json({
        message: `Invalid login for ${role} role. Your account is registered as ${user.role}`,
      });
    }

    // Check password
    const isPasswordValid = await User.matchPassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Login successful
    res.status(200).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Server error during login" });
  }
};

// Auth middleware
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, missing token" });
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

// Get all registered doctors
const getDoctors = async (req, res) => {
  try {
    const doctors = await User.listDoctors();
    res.status(200).json(doctors);
  } catch (error) {
    console.error("Get doctors error:", error.message);
    res.status(500).json({ message: "Failed to fetch doctors" });
  }
};

// Get all medicines (with optional search query)
const getMedicines = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    let query = supabase
      .from("medicines")
      .select("*")
      .order("updated_at", { ascending: false });

    if (search) {
      query = query.ilike("name", `%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get medicines error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch medicines" });
  }
};

// Add a medicine (Pharmacy)
const addMedicine = async (req, res) => {
  try {
    const { name, category, stock, price, pharmacy_name } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Medicine name is required" });
    }

    const { data, error } = await supabase
      .from("medicines")
      .insert([
        {
          name: String(name).trim(),
          category: String(category || "General").trim(),
          stock: Math.max(0, Number(stock) || 0),
          price: Math.max(0, Number(price) || 0),
          pharmacy_id: req.user.id,
          pharmacy_name: pharmacy_name || "Smart Pharmacy",
          updated_at: new Date().toISOString(),
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Add medicine error:", error.message);
    res.status(500).json({ message: error.message || "Failed to add medicine" });
  }
};

// Update medicine stock/price (Pharmacy)
const updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const { stock, price, name, category } = req.body;

    const updates = { updated_at: new Date().toISOString() };
    if (stock !== undefined) updates.stock = Math.max(0, Number(stock) || 0);
    if (price !== undefined) updates.price = Math.max(0, Number(price) || 0);
    if (name !== undefined) updates.name = String(name).trim();
    if (category !== undefined) updates.category = String(category).trim();

    const { data, error } = await supabase
      .from("medicines")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Update medicine error:", error.message);
    res.status(500).json({ message: error.message || "Failed to update medicine" });
  }
};

// Delete medicine (Pharmacy)
const deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("medicines").delete().eq("id", id);
    if (error) throw new Error(error.message);
    res.status(200).json({ message: "Medicine deleted" });
  } catch (error) {
    console.error("Delete medicine error:", error.message);
    res.status(500).json({ message: error.message || "Failed to delete medicine" });
  }
};

// Get appointments for logged-in user
const getAppointments = async (req, res) => {
  try {
    let query = supabase
      .from("appointments")
      .select("*")
      .order("created_at", { ascending: false });

    if (req.user.role === "patient") {
      query = query.eq("patient_id", req.user.id);
    } else if (req.user.role === "doctor") {
      query = query.eq("doctor_id", req.user.id);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get appointments error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch appointments" });
  }
};

// Book a meeting/appointment with a doctor (Patient)
const createAppointment = async (req, res) => {
  try {
    const {
      doctor_id,
      doctor_name,
      patient_name,
      appointment_date,
      appointment_time,
      reason,
    } = req.body;

    if (!doctor_id || !doctor_name || !appointment_date || !appointment_time) {
      return res.status(400).json({
        message: "Doctor, date, and time are required",
      });
    }

    const { data, error } = await supabase
      .from("appointments")
      .insert([
        {
          patient_id: req.user.id,
          patient_name: patient_name || "Patient",
          doctor_id,
          doctor_name,
          appointment_date,
          appointment_time,
          reason: reason || "",
          status: "pending",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create appointment error:", error.message);
    res.status(500).json({ message: error.message || "Failed to book appointment" });
  }
};

// Update appointment status/notes (Doctor/Patient)
const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const updates = {};
    if (status) updates.status = status;
    if (notes !== undefined) updates.notes = notes;

    const { data, error } = await supabase
      .from("appointments")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Update appointment error:", error.message);
    res.status(500).json({ message: error.message || "Failed to update appointment" });
  }
};

// Get all registered patients
const getPatients = async (req, res) => {
  try {
    const patients = await User.listPatients();
    res.status(200).json(patients);
  } catch (error) {
    console.error("Get patients error:", error.message);
    res.status(500).json({ message: "Failed to fetch patients" });
  }
};

// --- EMR CLINICAL RECORDS ---
const getEmrRecords = async (req, res) => {
  try {
    let query = supabase
      .from("emr_records")
      .select("*")
      .order("created_at", { ascending: false });

    if (req.user.role === "patient") {
      query = query.eq("patient_id", req.user.id);
    } else if (req.user.role === "doctor") {
      query = query.eq("doctor_id", req.user.id);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get EMR error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch EMR records" });
  }
};

const createEmrRecord = async (req, res) => {
  try {
    const {
      patient_id,
      patient_name,
      doctor_name,
      template_type,
      vitals,
      diagnosis,
      prescription,
      clinical_notes,
    } = req.body;

    if (!patient_id || !diagnosis) {
      return res
        .status(400)
        .json({ message: "Patient and diagnosis are required" });
    }

    const { data, error } = await supabase
      .from("emr_records")
      .insert([
        {
          patient_id,
          patient_name: patient_name || "Patient",
          doctor_id: req.user.id,
          doctor_name: doctor_name || "Doctor",
          template_type: template_type || "General Consultation",
          vitals: vitals || "",
          diagnosis,
          prescription: prescription || "",
          clinical_notes: clinical_notes || "",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create EMR error:", error.message);
    res.status(500).json({ message: error.message || "Failed to create EMR record" });
  }
};

// --- CONSENT FORMS ---
const getConsents = async (req, res) => {
  try {
    let query = supabase
      .from("consent_forms")
      .select("*")
      .order("created_at", { ascending: false });

    if (req.user.role === "patient") {
      query = query.eq("patient_id", req.user.id);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get consents error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch consent forms" });
  }
};

const createConsent = async (req, res) => {
  try {
    const { patient_id, patient_name, form_title, form_summary } = req.body;
    if (!patient_id || !form_title) {
      return res
        .status(400)
        .json({ message: "Patient and consent form title are required" });
    }

    const { data, error } = await supabase
      .from("consent_forms")
      .insert([
        {
          patient_id,
          patient_name: patient_name || "Patient",
          assigned_by: req.user.id,
          form_title,
          form_summary: form_summary || "",
          status: "pending",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create consent error:", error.message);
    res.status(500).json({ message: error.message || "Failed to create consent form" });
  }
};

const signConsent = async (req, res) => {
  try {
    const { id } = req.params;
    const { signed_name } = req.body;
    const { data, error } = await supabase
      .from("consent_forms")
      .update({
        status: "signed",
        signed_name: signed_name || "Patient",
        signed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Sign consent error:", error.message);
    res.status(500).json({ message: error.message || "Failed to sign consent form" });
  }
};

// --- LAB & DIAGNOSTICS ---
const getLabTests = async (req, res) => {
  try {
    let query = supabase
      .from("lab_tests")
      .select("*")
      .order("created_at", { ascending: false });

    if (req.user.role === "patient") {
      query = query.eq("patient_id", req.user.id);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get lab tests error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch lab tests" });
  }
};

const createLabTest = async (req, res) => {
  try {
    const { patient_id, patient_name, doctor_name, test_name, category } = req.body;
    if (!patient_id || !test_name) {
      return res.status(400).json({ message: "Patient and test name are required" });
    }

    const { data, error } = await supabase
      .from("lab_tests")
      .insert([
        {
          patient_id,
          patient_name: patient_name || "Patient",
          ordered_by: req.user.id,
          doctor_name: doctor_name || "Doctor",
          test_name,
          category: category || "Diagnostics",
          status: "ordered",
          result_summary: "",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create lab test error:", error.message);
    res.status(500).json({ message: error.message || "Failed to order lab test" });
  }
};

const updateLabTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, result_summary } = req.body;
    const updates = {};
    if (status) updates.status = status;
    if (result_summary !== undefined) updates.result_summary = result_summary;

    const { data, error } = await supabase
      .from("lab_tests")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Update lab test error:", error.message);
    res.status(500).json({ message: error.message || "Failed to update lab test" });
  }
};

// --- BILLING & INVOICES ---
const getInvoices = async (req, res) => {
  try {
    let query = supabase
      .from("billing_invoices")
      .select("*")
      .order("created_at", { ascending: false });

    if (req.user.role === "patient") {
      query = query.eq("patient_id", req.user.id);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get invoices error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch invoices" });
  }
};

const createInvoice = async (req, res) => {
  try {
    const { patient_id, patient_name, billing_code, description, amount } = req.body;
    if (!patient_id || !billing_code || amount === undefined) {
      return res
        .status(400)
        .json({ message: "Patient, billing code, and amount are required" });
    }

    const { data, error } = await supabase
      .from("billing_invoices")
      .insert([
        {
          patient_id,
          patient_name: patient_name || "Patient",
          created_by: req.user.id,
          billing_code,
          description: description || "",
          amount: Math.max(0, Number(amount) || 0),
          status: "unpaid",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create invoice error:", error.message);
    res.status(500).json({ message: error.message || "Failed to create invoice" });
  }
};

const updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const { data, error } = await supabase
      .from("billing_invoices")
      .update({ status })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Update invoice error:", error.message);
    res.status(500).json({ message: error.message || "Failed to update invoice" });
  }
};

// --- POST GO-LIVE ISSUE & UAT TRACKER ---
const getIssues = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("his_issues")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.status(200).json(data || []);
  } catch (error) {
    console.error("Get issues error:", error.message);
    res.status(500).json({ message: error.message || "Failed to fetch issues" });
  }
};

const createIssue = async (req, res) => {
  try {
    const { title, module, severity, description, reported_by_name } = req.body;
    if (!title || !module) {
      return res.status(400).json({ message: "Title and module are required" });
    }

    const { data, error } = await supabase
      .from("his_issues")
      .insert([
        {
          title,
          module,
          severity: severity || "Medium",
          description: description || "",
          reported_by: req.user.id,
          reported_by_name: reported_by_name || "User",
          status: "open",
          resolution_notes: "",
        },
      ])
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json(data);
  } catch (error) {
    console.error("Create issue error:", error.message);
    res.status(500).json({ message: error.message || "Failed to log issue" });
  }
};

const updateIssue = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, resolution_notes } = req.body;
    const updates = {};
    if (status) updates.status = status;
    if (resolution_notes !== undefined) updates.resolution_notes = resolution_notes;

    const { data, error } = await supabase
      .from("his_issues")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    res.status(200).json(data);
  } catch (error) {
    console.error("Update issue error:", error.message);
    res.status(500).json({ message: error.message || "Failed to update issue" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  protect,
  getDoctors,
  getPatients,
  getMedicines,
  addMedicine,
  updateMedicine,
  deleteMedicine,
  getAppointments,
  createAppointment,
  updateAppointment,
  getEmrRecords,
  createEmrRecord,
  getConsents,
  createConsent,
  signConsent,
  getLabTests,
  createLabTest,
  updateLabTest,
  getInvoices,
  createInvoice,
  updateInvoice,
  getIssues,
  createIssue,
  updateIssue,
};
