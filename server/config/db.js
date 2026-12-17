const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const connectDB = async () => {
  try {
    const { error } = await supabase.from("users").select("id").limit(1);
    if (error && error.code === "PGRST205") {
      console.warn(
        "Supabase connected, but table 'public.users' does not exist yet. Run the setup SQL in Supabase SQL Editor."
      );
      return;
    }
    if (error) {
      throw error;
    }
    console.log("Supabase Connected:", supabaseUrl);
  } catch (error) {
    console.error("Supabase connection error:", error.message);
  }
};

module.exports = { connectDB, supabase };
