const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { connectDB } = require("./config/db"); // Make sure this path is correct

// Load env vars
dotenv.config();

const app = express();

// Connect to database
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());

// Routes
const authRoutes = require("./routes/authRoutes");
const {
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
} = require("./controllers/authController");

app.use("/api/auth", authRoutes);

// Portal Data Routes (Doctors, Patients, Medicines, Appointments)
app.get("/api/doctors", protect, getDoctors);
app.get("/api/patients", protect, getPatients);
app.get("/api/medicines", protect, getMedicines);
app.post("/api/medicines", protect, addMedicine);
app.patch("/api/medicines/:id", protect, updateMedicine);
app.delete("/api/medicines/:id", protect, deleteMedicine);
app.get("/api/appointments", protect, getAppointments);
app.post("/api/appointments", protect, createAppointment);
app.patch("/api/appointments/:id", protect, updateAppointment);

// HIS / EMR Routes (EMR, Consents, Lab, Billing, UAT Issue Tracker)
app.get("/api/emr", protect, getEmrRecords);
app.post("/api/emr", protect, createEmrRecord);
app.get("/api/consents", protect, getConsents);
app.post("/api/consents", protect, createConsent);
app.patch("/api/consents/:id/sign", protect, signConsent);
app.get("/api/labs", protect, getLabTests);
app.post("/api/labs", protect, createLabTest);
app.patch("/api/labs/:id", protect, updateLabTest);
app.get("/api/billing", protect, getInvoices);
app.post("/api/billing", protect, createInvoice);
app.patch("/api/billing/:id", protect, updateInvoice);
app.get("/api/issues", protect, getIssues);
app.post("/api/issues", protect, createIssue);
app.patch("/api/issues/:id", protect, updateIssue);

// Test route
app.get("/", (req, res) => {
  res.send("Server is running ✅");
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
