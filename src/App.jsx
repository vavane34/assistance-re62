import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loginId, setLoginId] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [error, setError] = useState("");
  const [reports, setReports] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [reportCategory, setReportCategory] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReports();
    fetchVehicles();
  }, []);

  const fetchReports = async () => {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setReports(data || []);
  };

  const fetchVehicles = async () => {
    const { data, error } = await supabase.from("vehicles").select("*");
    if (!error) setVehicles(data || []);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("profiles")               // ← "profiles" au lieu de "users"
      .select("*")
      .eq("username", loginId.toUpperCase())
      .eq("code", loginCode)
      .single();

    setLoading(false);

    if (error || !data) {
      setError("Identifiants incorrects");
      return;
    }

    setCurrentUser(data);
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.target);

    const newReport = {
      plate: form.get("plate"),
      category: reportCategory,
      description: form.get("description"),
    };

    const { error } = await supabase.from("reports").insert([newReport]);

    setLoading(false);
    if (error) { console.error(error); return; }

    fetchReports();
    e.target.reset();
    setReportCategory("");
  };

  // LOGIN SCREEN
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <form
          onSubmit={handleLogin}
          className="bg-slate-800 p-8 rounded-2xl shadow-xl w-96"
        >
          <h1 className="text-xl font-bold mb-2 text-center text-white">
            🚛 Assistance RE62
          </h1>
          <p className="text-slate-400 text-center text-sm mb-6">Connecte-toi pour continuer</p>

          {error && (
            <div className="bg-red-900 text-red-300 p-3 mb-4 rounded">
              {error}
            </div>
          )}

          <input
            className="w-full bg-slate-700 text-white border border-slate-600 p-3 mb-3 rounded"
            placeholder="Identifiant"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
          />

          <input
            className="w-full bg-slate-700 text-white border border-slate-600 p-3 mb-4 rounded"
            type="password"
            placeholder="Code"
            value={loginCode}
            onChange={(e) => setLoginCode(e.target.value)}
          />

          <button
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white p-3 rounded font-bold"
          >
            {loading ? "Connexion..." : "Connexion"}
          </button>
        </form>
      </div>
    );
  }

  // DASHBOARD
  return (
    <div className="min-h-screen bg-slate-900 text-white p-4">

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">🚛 Assistance RE62</h1>
          <p className="text-slate-400 text-sm">Bonjour, {currentUser.name}</p>
        </div>
        <button
          onClick={() => setCurrentUser(null)}
          className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm"
        >
          Déconnexion
        </button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-slate-800 p-4 rounded-xl text-center">
          <div className="text-2xl font-bold text-orange-400">{vehicles.length}</div>
          <div className="text-slate-400 text-sm">🚚 Véhicules</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl text-center">
          <div className="text-2xl font-bold text-orange-400">{reports.length}</div>
          <div className="text-slate-400 text-sm">⚠️ Reports</div>
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={submitReport} className="bg-slate-800 p-4 rounded-xl mb-6">
        <h2 className="font-bold mb-3 text-orange-400">Nouveau report</h2>

        <input
          name="plate"
          required
          className="w-full bg-slate-700 border border-slate-600 text-white p-2 mb-2 rounded"
          placeholder="Immatriculation"
        />

        <select
          required
          className="w-full bg-slate-700 border border-slate-600 text-white p-2 mb-2 rounded"
          value={reportCategory}
          onChange={(e) => setReportCategory(e.target.value)}
        >
          <option value="">Catégorie</option>
          <option value="Depannage">Dépannage</option>
          <option value="Mineure">Casse mineure</option>
          <option value="Majeure">Casse majeure</option>
        </select>

        <textarea
          name="description"
          required
          className="w-full bg-slate-700 border border-slate-600 text-white p-2 mb-2 rounded"
          placeholder="Description du problème"
          rows={3}
        />

        <button
          disabled={loading}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white p-2 rounded font-bold"
        >
          {loading ? "Envoi..." : "Envoyer le report"}
        </button>
      </form>

      {/* REPORT LIST */}
      <div className="bg-slate-800 p-4 rounded-xl">
        <h2 className="font-bold mb-3 text-orange-400">Historique des reports</h2>

        {reports.length === 0 && (
          <p className="text-slate-500 text-center py-4">Aucun report pour l'instant</p>
        )}

        {reports.map((r) => (
          <div key={r.id} className="border border-slate-700 p-3 rounded-lg mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-white">{r.plate}</span>
              <span className={`text-xs px-2 py-1 rounded font-bold ${
                r.category === "Majeure" ? "bg-red-600" :
                r.category === "Mineure" ? "bg-yellow-600" :
                "bg-blue-600"
              }`}>
                {r.category}
              </span>
            </div>
            <p className="text-slate-400 text-sm">{r.description}</p>
            <p className="text-slate-600 text-xs mt-1">
              {new Date(r.created_at).toLocaleString("fr-FR")}
            </p>
          </div>
        ))}
      </div>

    </div>
  );
}