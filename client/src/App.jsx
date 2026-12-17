import { useState } from "react";
import "./App.css";
import Loginpage from "./components/Loginpage";

const ROLE_LABELS = {
  patient: "Patient",
  doctor: "Doctor",
  pharma: "Pharmacy",
  pharmacy: "Pharmacy",
};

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

function App() {
  const [user, setUser] = useState(getStoredUser);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  if (!user) {
    return <Loginpage onAuthSuccess={setUser} />;
  }

  const roleLabel = ROLE_LABELS[user.role] || user.role;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl shadow-md p-8 space-y-6 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto">
          <span className="text-blue-600 text-2xl font-bold">SP</span>
        </div>
        <div>
          <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200 mb-3">
            {roleLabel} Dashboard
          </span>
          <h1 className="text-2xl font-bold text-gray-800">
            Welcome, {user.name}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
        >
          SIGN OUT
        </button>
      </div>
    </div>
  );
}

export default App;
