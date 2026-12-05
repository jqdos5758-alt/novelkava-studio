import React, { useState, useEffect, useMemo } from "react";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "./firebase";
import CashFlowPanel from "./components/CashFlowPanel";
import AdminPanel from "./components/AdminPanel";
import EmployeePanel from "./components/EmployeePanel";
import CaptionGenerator from "./components/CaptionGenerator";
import ProductResearchVault from "./components/ProductResearchVault";
import {
  LogOut,
  LayoutDashboard,
  Wallet,
  TrendingUp,
  ArrowDownCircle,
  Video,
  Users,
  Clock,
  Layers,
} from "lucide-react";

const formatCompactRp = (num) => {
  const n = Number(num || 0);
  if (Math.abs(n) >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)}Jt`;
  if (Math.abs(n) >= 1_000) return `Rp ${(n / 1_000).toFixed(0)}rb`;
  return `Rp ${n.toLocaleString("id-ID")}`;
};

// LOGO EMBLEM KUSTOM NOVELKAVA STUDIO (SVG RINGAN + NEON GLOW)
function NovelKavaLogo({ size = "md" }) {
  const dim = size === "lg" ? "w-16 h-16" : "w-11 h-11";
  return (
    <div
      className={`${dim} relative rounded-2xl bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-pink-500/20 border border-cyan-400/50 flex items-center justify-center shadow-[0_0_25px_rgba(6,182,212,0.45)] shrink-0`}
    >
      <svg viewBox="0 0 64 64" className="w-3/4 h-3/4">
        <defs>
          <linearGradient id="nkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="50%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
        </defs>
        <path
          d="M12 48V16L30 44V16M38 16V48M38 32L52 16M43 27L53 48"
          fill="none"
          stroke="url(#nkGrad)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="52" cy="14" r="3.5" fill="#34d399" />
      </svg>
    </div>
  );
}

// GRAFIK WAVE SVG MURNI
function NeonWaveChart({ cashFlows }) {
  const chartPoints = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().split("T")[0];
      const label = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      const inc = cashFlows
        .filter((c) => c.type === "IN" && c.date === iso)
        .reduce((s, x) => s + Number(x.amount || 0), 0);
      const out = cashFlows
        .filter((c) => c.type === "OUT" && c.date === iso)
        .reduce((s, x) => s + Number(x.amount || 0), 0);
      days.push({ label, inc, out });
    }
    return days;
  }, [cashFlows]);

  const maxVal = Math.max(100000, ...chartPoints.map((p) => Math.max(p.inc, p.out)));

  const buildSmoothPath = (values, width, height) => {
    const stepX = width / (values.length - 1);
    const coords = values.map((v, idx) => ({
      x: idx * stepX,
      y: height - (v / maxVal) * (height - 20) - 10,
    }));

    let d = `M ${coords[0].x},${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const xc = (coords[i].x + coords[i + 1].x) / 2;
      const yc = (coords[i].y + coords[i + 1].y) / 2;
      d += ` Q ${coords[i].x},${coords[i].y} ${xc},${yc}`;
    }
    const last = coords[coords.length - 1];
    d += ` T ${last.x},${last.y}`;
    return d;
  };

  const w = 600;
  const h = 160;
  const inLine = buildSmoothPath(chartPoints.map((p) => p.inc), w, h);
  const outLine = buildSmoothPath(chartPoints.map((p) => p.out), w, h);

  return (
    <div className="bg-[#0B1224]/95 border border-slate-800/90 rounded-2xl p-4 sm:p-5 shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white">
            Tren Arus Kas Masuk & Keluar
          </h3>
          <p className="text-[11px] text-slate-400">(7 Hari Terakhir • Real-time Firestore)</p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            Kas Masuk
          </span>
          <span className="flex items-center gap-1.5 text-cyan-400 font-medium">
            <span className="w-2.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            Kas Keluar
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${w} ${h + 24}`} className="w-full h-44 sm:h-52">
          <defs>
            <linearGradient id="gradIn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="gradOut" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
            </linearGradient>
            <filter id="glowNeon" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((g, idx) => (
            <line
              key={idx}
              x1="0"
              y1={h - g * (h - 20) - 10}
              x2={w}
              y2={h - g * (h - 20) - 10}
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          ))}

          <path d={`${inLine} L ${w},${h} L 0,${h} Z`} fill="url(#gradIn)" />
          <path d={`${outLine} L ${w},${h} L 0,${h} Z`} fill="url(#gradOut)" />

          <path
            d={outLine}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="3"
            filter="url(#glowNeon)"
          />
          <path
            d={inLine}
            fill="none"
            stroke="#10b981"
            strokeWidth="3.5"
            filter="url(#glowNeon)"
          />

          {chartPoints.map((pt, idx) => {
            const x = (idx * w) / (chartPoints.length - 1);
            return (
              <text
                key={idx}
                x={x}
                y={h + 18}
                textAnchor={
                  idx === 0 ? "start" : idx === chartPoints.length - 1 ? "end" : "middle"
                }
                fill="#94a3b8"
                fontSize="11"
              >
                {pt.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// DONUT CHART SVG MURNI (8 AKUN TIKTOK + SHOPEE VIDEO)
function NeonDonutCard({ cashFlows }) {
  const items = useMemo(() => {
    const config = [
      { key: "@nilakartika", label: "@nilakartika", color: "#10b981" },
      { key: "@MamaNovelkafa", label: "@MamaNovelkafa", color: "#38bdf8" },
      { key: "@bukunyanila", label: "@bukunyanila", color: "#f59e0b" },
      { key: "@nkspill", label: "@nkspill", color: "#f43f5e" },
      { key: "@naystore1", label: "@naystore1", color: "#a855f7" },
      { key: "@neelaputry", label: "@neelaputry", color: "#ec4899" },
      { key: "@teman.kulitmu", label: "@teman.kulitmu", color: "#14b8a6" },
      { key: "@buku.kita", label: "@buku.kita", color: "#eab308" },
      { key: "Shopee Video", label: "Shopee Video", color: "#fb923c" },
    ];
    const mapped = config.map((c) => {
      const total = cashFlows
        .filter((f) => f.type === "IN" && (f.accountTag || "").startsWith(c.key))
        .reduce((s, x) => s + Number(x.amount || 0), 0);
      return { ...c, total };
    });
    const grand = mapped.reduce((s, x) => s + x.total, 0);
    return mapped.map((m) => ({
      ...m,
      pct: grand > 0 ? Math.round((m.total / grand) * 100) : Math.round(100 / config.length),
    }));
  }, [cashFlows]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="bg-[#0B1224]/95 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
      <h3 className="text-sm sm:text-base font-bold text-white mb-3">
        Komisi per Akun Ekosistem
      </h3>
      <div className="flex items-center justify-around gap-3 my-auto">
        <svg width="128" height="128" viewBox="0 0 120 120" className="-rotate-90 shrink-0">
          {items.map((item, i) => {
            const dash = (item.pct / 100) * circumference;
            const currentOffset = offsetAcc;
            offsetAcc += dash;
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke={item.color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
          <circle cx="60" cy="60" r="32" fill="#0B1224" />
        </svg>

        <div className="space-y-1 text-xs flex-1">
          {items.map((item, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.key}</span>
              </span>
              <span className="font-bold text-white">{item.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// VERTICAL NEON BARS
function NeonTeamBarsCard({ reports, users }) {
  const bars = useMemo(() => {
    const employees = users.filter((u) => u.role === "employee");
    const list = (employees.length > 0
      ? employees
      : [
          { id: "1", name: "Nila" },
          { id: "2", name: "Arini" },
          { id: "3", name: "Ilma" },
          { id: "4", name: "Lia" },
        ]
    ).map((u) => {
      const userReps = reports.filter((r) => r.userId === u.id);
      const score = userReps.reduce(
        (s, r) => s + Number(r.liveHours || 0) + Number(r.videosUploaded || 0),
        0
      );
      return { name: u.name.split(" ")[0], score };
    });
    const maxScore = Math.max(10, ...list.map((b) => b.score));
    return list.map((b) => ({
      ...b,
      heightPct: Math.max(18, Math.round((b.score / maxScore) * 100)),
    }));
  }, [reports, users]);

  return (
    <div className="bg-[#0B1224]/95 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
      <h3 className="text-sm sm:text-base font-bold text-white mb-3">
        Output Poin Kerja Tim (Jam Live + Video)
      </h3>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 items-end h-36 pt-4 px-2">
        {bars.map((b, idx) => (
          <div key={idx} className="flex flex-col items-center h-full justify-end gap-1.5">
            <span className="text-xs font-extrabold text-cyan-300">{b.score} pt</span>
            <div
              style={{ height: `${b.heightPct}%` }}
              className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-emerald-500 to-cyan-400 shadow-[0_0_18px_rgba(16,185,129,0.45)] transition-all duration-500"
            />
            <span className="text-[11px] text-slate-400 truncate max-w-full">{b.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState("COMMAND");

  const [users, setUsers] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [reports, setReports] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [cashFlows, setCashFlows] = useState([]);
  const [evaluations, setEvaluations] = useState([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          setProfile({ id: snap.id, ...snap.data() });
        } else {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoadingAuth(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!profile) return;
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) =>
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubShifts = onSnapshot(collection(db, "shifts"), (snap) =>
      setShifts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubReports = onSnapshot(collection(db, "reports"), (snap) =>
      setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubPolicies = onSnapshot(collection(db, "payroll_policies"), (snap) =>
      setPolicies(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubCash = onSnapshot(collection(db, "cash_flows"), (snap) =>
      setCashFlows(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubEval = onSnapshot(collection(db, "evaluations"), (snap) =>
      setEvaluations(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubUsers();
      unsubShifts();
      unsubReports();
      unsubPolicies();
      unsubCash();
      unsubEval();
    };
  }, [profile]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setLoginError("Email atau password salah.");
    }
  };

  const kpiStats = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const currentMonth = new Date().toISOString().slice(0, 7);

    const liveToday = reports
      .filter((r) => r.date === today)
      .reduce((s, r) => s + Number(r.liveHours || 0), 0);

    const monthIn = cashFlows
      .filter((c) => c.type === "IN" && c.date?.startsWith(currentMonth))
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const monthOut = cashFlows
      .filter((c) => c.type === "OUT" && c.date?.startsWith(currentMonth))
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const totalVideos = reports
      .filter((r) => r.date?.startsWith(currentMonth))
      .reduce((s, r) => s + Number(r.videosUploaded || 0), 0);

    const activeToday = shifts.filter((s) => s.date === today && s.clockIn !== "-").length;

    return {
      liveToday,
      livePct: Math.min(100, Math.round((liveToday / 8) * 100)),
      monthIn,
      monthOut,
      netCash: monthIn - monthOut,
      totalVideos,
      activeToday,
      totalTeam: users.length || 5,
    };
  }, [reports, cashFlows, shifts, users]);

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#060B19] text-cyan-400 flex items-center justify-center font-mono text-sm">
        INITIALIZING NOVELKAVA STUDIO HUD...
      </div>
    );
  }

  // LOGIN SCREEN DENGAN LOGO BESAR & NEON SHADOW
  if (!firebaseUser || !profile) {
    return (
      <div className="min-h-screen bg-[#060B19] text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-[#0B1224] border border-cyan-500/40 p-8 rounded-3xl space-y-6 shadow-[0_20px_60px_rgba(6,182,212,0.22)]"
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <NovelKavaLogo size="lg" />
            <div>
              <h1 className="text-3xl font-black tracking-wider bg-gradient-to-r from-emerald-300 via-cyan-300 to-pink-400 bg-clip-text text-transparent">
                NOVELKAVA STUDIO
              </h1>
              <p className="text-xs font-semibold tracking-widest uppercase text-slate-400 mt-1">
                Affiliate Ecosystem Command Center
              </p>
            </div>
          </div>

          {loginError && (
            <div className="bg-rose-500/20 border border-rose-500/50 text-rose-300 text-xs p-3 rounded-xl">
              {loginError}
            </div>
          )}

          {firebaseUser && !profile && (
            <div className="bg-amber-500/20 border border-amber-500/50 text-amber-200 text-xs p-3 rounded-xl">
              UID <strong>{firebaseUser.uid}</strong> belum terdaftar di Firestore <code>users</code>.
            </div>
          )}

          <div className="space-y-3.5">
            <input
              type="email"
              placeholder="Email Internal Studio"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 focus:border-cyan-400 outline-none rounded-xl px-4 py-3.5 text-sm text-white"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 focus:border-cyan-400 outline-none rounded-xl px-4 py-3.5 text-sm text-white"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-pink-500 hover:opacity-95 text-slate-950 font-black py-3.5 rounded-xl text-sm tracking-wider shadow-[0_10px_25px_rgba(6,182,212,0.35)] transition"
          >
            MASUK KE STUDIO HUD
          </button>
        </form>
      </div>
    );
  }

  const isAdmin = profile.role === "admin";
  const monthLabel = new Date()
    .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100 pb-14">
      {/* BRANDING HEADER BESAR & MENONJOL */}
      <header className="bg-[#0B1224]/95 backdrop-blur-md border-b border-cyan-500/25 sticky top-0 z-20 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <NovelKavaLogo size="md" />
            <div>
              <h1 className="text-lg sm:text-2xl font-black tracking-wider bg-gradient-to-r from-emerald-300 via-cyan-300 to-pink-400 bg-clip-text text-transparent leading-none">
                NOVELKAVA STUDIO
              </h1>
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider uppercase mt-1">
                <span className="text-cyan-400">{monthLabel}</span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400">{profile.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("COMMAND")}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                activeTab === "COMMAND"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/60 shadow-[0_0_15px_rgba(16,185,129,0.25)]"
                  : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-white"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> {isAdmin ? "HUD & Tim" : "Dashboard & Output"}
            </button>

            {isAdmin && (
              <button
                onClick={() => setActiveTab("CASHFLOW")}
                className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  activeTab === "CASHFLOW"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/60 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-white"
                }`}
              >
                <Wallet className="w-4 h-4" /> Buku Kas
              </button>
            )}

            <button
              onClick={() => setActiveTab("RESEARCH")}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                activeTab === "RESEARCH"
                  ? "bg-pink-500/20 text-pink-300 border border-pink-400/60 shadow-[0_0_15px_rgba(236,72,153,0.25)]"
                  : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-white"
              }`}
            >
              <Layers className="w-4 h-4" /> Riset & Link
            </button>

            <button
              onClick={() => signOut(auth)}
              className="bg-slate-900 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-800 p-2 rounded-xl transition"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-5 pt-6 space-y-6">
        {activeTab === "RESEARCH" ? (
          <ProductResearchVault currentUser={profile} />
        ) : isAdmin ? (
          <>
            {/* GRID 6 KARTU NEON BENTO DENGAN DEEP AMBIENT SHADOW */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              <div className="bg-gradient-to-br from-emerald-950/60 via-[#0B1224] to-[#080E1D] border border-emerald-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(16,185,129,0.28),inset_0_1px_1px_rgba(52,211,153,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Target Live 8 Jam
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(16,185,129,0.4)]">
                    {kpiStats.liveToday} Jam
                  </div>
                  <div className="text-[11px] font-bold text-emerald-400">
                    {kpiStats.livePct}% ↑ (Hari Ini)
                  </div>
                </div>
                <Clock className="w-9 h-9 sm:w-11 sm:h-11 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.6)] shrink-0" />
              </div>

              <div className="bg-gradient-to-br from-cyan-950/60 via-[#0B1224] to-[#080E1D] border border-cyan-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(6,182,212,0.28),inset_0_1px_1px_rgba(34,211,238,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Kas Masuk Bulan Ini
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(6,182,212,0.4)]">
                    {formatCompactRp(kpiStats.monthIn)}
                  </div>
                  <div className="text-[11px] font-bold text-cyan-400">
                    +Komisi Cair ↑
                  </div>
                </div>
                <TrendingUp className="w-9 h-9 sm:w-11 sm:h-11 text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.6)] shrink-0" />
              </div>

              <div className="bg-gradient-to-br from-amber-950/50 via-[#0B1224] to-[#080E1D] border border-amber-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(245,158,11,0.25),inset_0_1px_1px_rgba(251,191,36,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Kas Keluar & Gaji
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(245,158,11,0.4)]">
                    {formatCompactRp(kpiStats.monthOut)}
                  </div>
                  <div className="text-[11px] font-bold text-amber-400">
                    Ops + Payroll ↓
                  </div>
                </div>
                <ArrowDownCircle className="w-9 h-9 sm:w-11 sm:h-11 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)] shrink-0" />
              </div>

              <div className="bg-gradient-to-br from-rose-950/50 via-[#0B1224] to-[#080E1D] border border-rose-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(244,63,94,0.28),inset_0_1px_1px_rgba(251,113,133,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Saldo Kas Bersih
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(244,63,94,0.4)]">
                    {formatCompactRp(kpiStats.netCash)}
                  </div>
                  <div className="text-[11px] font-bold text-rose-400">
                    Net Studio Cash
                  </div>
                </div>
                <Wallet className="w-9 h-9 sm:w-11 sm:h-11 text-rose-400 drop-shadow-[0_0_12px_rgba(251,113,133,0.6)] shrink-0" />
              </div>

              <div className="bg-gradient-to-br from-emerald-950/60 via-[#0B1224] to-[#080E1D] border border-emerald-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(16,185,129,0.28),inset_0_1px_1px_rgba(52,211,153,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Video Terupload
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(16,185,129,0.4)]">
                    {kpiStats.totalVideos} Vid
                  </div>
                  <div className="text-[11px] font-bold text-emerald-400">
                    8 Akun + Shopee ↑
                  </div>
                </div>
                <Video className="w-9 h-9 sm:w-11 sm:h-11 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.6)] shrink-0" />
              </div>

              <div className="bg-gradient-to-br from-cyan-950/60 via-[#0B1224] to-[#080E1D] border border-cyan-400/60 rounded-2xl p-4 flex items-center justify-between shadow-[0_12px_28px_-4px_rgba(6,182,212,0.28),inset_0_1px_1px_rgba(34,211,238,0.25)] hover:-translate-y-0.5 transition-all">
                <div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold">
                    Kehadiran Tim
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-white my-1 drop-shadow-[0_2px_10px_rgba(6,182,212,0.4)]">
                    {kpiStats.activeToday}/{kpiStats.totalTeam}
                  </div>
                  <div className="text-[11px] font-bold text-cyan-400">
                    Shift Aktif Hari Ini
                  </div>
                </div>
                <Users className="w-9 h-9 sm:w-11 sm:h-11 text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.6)] shrink-0" />
              </div>
            </div>

            {activeTab === "COMMAND" ? (
              <>
                <NeonWaveChart cashFlows={cashFlows} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <NeonDonutCard cashFlows={cashFlows} />
                  <NeonTeamBarsCard reports={reports} users={users} />
                </div>

                {/* GENERATOR CAPTION ANTI-SHADOWBAN */}
                <CaptionGenerator />

                {/* PANEL OPERASIONAL TIM, EVALUASI & PAYROLL */}
                <AdminPanel
                  users={users}
                  shifts={shifts}
                  reports={reports}
                  policies={policies}
                  evaluations={evaluations}
                  adminUser={profile}
                />
              </>
            ) : (
              <CashFlowPanel cashFlows={cashFlows} userName={profile.name} />
            )}
          </>
        ) : (
          <EmployeePanel
            currentUser={profile}
            users={users}
            shifts={shifts}
            reports={reports}
            policies={policies}
            cashFlows={cashFlows}
            evaluations={evaluations}
          />
        )}
      </main>
    </div>
  );
}