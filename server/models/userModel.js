const bcrypt = require("bcryptjs");
const { supabase } = require("../config/db");

const User = {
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
   * Compare a plain-text password with a bcrypt hash.
   */
  async matchPassword(enteredPassword, hashedPassword) {
    return await bcrypt.compare(enteredPassword, hashedPassword);
  },
};

module.exports = User;
