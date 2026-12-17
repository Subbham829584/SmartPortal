const bcrypt = require("bcryptjs");
const { supabase } = require("../config/db");

const normalizeRole = (role) => {
  if (!role) return "patient";
  const value = String(role).trim().toLowerCase();
  if (value === "pharmacy") return "pharma";
  return value;
};

const User = {
  normalizeRole,

  /**
   * Find a user by email (case-insensitive).
   */
  async findByEmail(email) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, password, role, created_at")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  /**
   * Create a new user with a hashed password.
   */
  async createUser({ name, email, password, role }) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedRole = normalizeRole(role);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { data, error } = await supabase
      .from("users")
      .insert([
        {
          name: String(name || "").trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role: normalizedRole,
        },
      ])
      .select("id, name, email, role, created_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  /**
   * List all registered doctors.
   */
  async listDoctors() {
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, role")
      .eq("role", "doctor")
      .order("name", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  /**
   * List all registered patients.
   */
  async listPatients() {
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, role")
      .eq("role", "patient")
      .order("name", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  /**
   * Compare a plain-text password with a bcrypt hash.
   */
  async matchPassword(enteredPassword, hashedPassword) {
    return await bcrypt.compare(enteredPassword, hashedPassword);
  },
};

module.exports = User;
