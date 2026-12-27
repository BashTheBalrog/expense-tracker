"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Home() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [expenses, setExpenses] = useState([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [insight, setInsight] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [voiceMode, setVoiceMode] = useState("chipmunk");
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) fetchExpenses();
    else setExpenses([]);
  }, [user]);

  async function handleSignUp(e) {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthError("Check your email for the confirmation link, then log in!");
    }
  }
  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setInsight("");
  }

  async function fetchExpenses() {
    const { data } = await supabase
      .from("expenses")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setExpenses(data);
  }

  async function addExpense(e) {
    e.preventDefault();
    if (!title || !amount) return;

    const { data, error } = await supabase
      .from("expenses")
      .insert([{ title, amount: parseFloat(amount), user_id: user.id }])
      .select();

    if (error) {
      alert(error.message);
      return;
    }
    if (data) {
      setExpenses([data[0], ...expenses]);
      setTitle("");
      setAmount("");
    }
  }

  async function deleteExpense(id) {
    await supabase.from("expenses").delete().eq("id", id);
    setExpenses(expenses.filter((item) => item.id !== id));
  }

  async function getAIInsight() {
    if (expenses.length === 0) return;
    setLoadingAI(true);
    setInsight("");

    const res = await fetch("/api/insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenses }),
    });
    const data = await res.json();
    setInsight(data.insight || data.error);
    setLoadingAI(false);
  }

  function speakInsight() {
  if (!insight || typeof window === "undefined") return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(insight);
  const voices = window.speechSynthesis.getVoices();

  // Pick distinct voices available on your browser
  const googleUKMale = voices.find((v) => v.name.includes("Google UK English Male"));
  const googleUS = voices.find((v) => v.name.includes("Google US English"));
  const david = voices.find((v) => v.name.includes("David"));
  const zira = voices.find((v) => v.name.includes("Zira"));

  if (voiceMode === "chipmunk") {
    utterance.voice = zira || googleUS || voices[0];
    utterance.pitch = 5.0;
    utterance.rate = 1.6;
  } else if (voiceMode === "villain") {
    utterance.voice = googleUKMale || david || voices[0];
    utterance.pitch = 0.1;
    utterance.rate = 0.72;
  } else if (voiceMode === "hyper") {
    utterance.voice = googleUS || zira || voices[0];
    utterance.pitch = 7.5;
    utterance.rate = 2.1;
  } else {
    utterance.voice = voices[0];
    utterance.pitch = 1.0;
    utterance.rate = 1.0;
  }

  utterance.onstart = () => setIsSpeaking(true);
  utterance.onend = () => setIsSpeaking(false);
  utterance.onerror = () => setIsSpeaking(false);

  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  window.speechSynthesis.cancel();
  setIsSpeaking(false);
}

  // Show Login / Sign Up screen if not logged in
  if (!user) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-4">
          <h1 className="text-2xl font-bold">Expense Tracker</h1>
          <p className="text-sm text-zinc-400">Log in or create an account to track your expenses.</p>

          <form className="space-y-3">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 outline-none focus:border-rose-500"
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 outline-none focus:border-rose-500"
            />
            {authError && <p className="text-sm text-rose-400">{authError}</p>}

            <div className="flex gap-2">
              <button
                onClick={handleLogin}
                className="flex-1 p-3 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold cursor-pointer"
              >
                Log In
              </button>
              <button
                onClick={handleSignUp}
                className="flex-1 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 font-semibold cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <main className="min-h-screen bg-zinc-950 text-white flex justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Expense Tracker</h1>
            <p className="text-xs text-zinc-400">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-600 cursor-pointer"
          >
            Log Out
          </button>
        </div>

        <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800">
          <p className="text-sm text-zinc-400">Total Spent</p>
          <p className="text-3xl font-bold text-rose-500">₹{total.toFixed(0)}</p>
        </div>

        <button
          onClick={getAIInsight}
          disabled={loadingAI}
          className="w-full p-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold cursor-pointer disabled:opacity-50"
        >
          {loadingAI ? "Analyzing..." : "✨ Get AI Spending Insights"}
        </button>

        {insight && (
  <div className="bg-zinc-900 p-4 rounded-xl border border-indigo-500/40 space-y-3">
    <p className="text-sm text-zinc-200 whitespace-pre-line">{insight}</p>

    <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
      <select
        value={voiceMode}
        onChange={(e) => setVoiceMode(e.target.value)}
        className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-200 outline-none"
      >
        <option value="chipmunk">🐿️ Chipmunk</option>
        <option value="villain">😈 Deep Villain</option>
        <option value="hyper">⚡ 2x Panic</option>
        <option value="normal">🗣️ Normal</option>
      </select>

      <button
        onClick={isSpeaking ? stopSpeaking : speakInsight}
        className="flex-1 py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold cursor-pointer"
      >
        {isSpeaking ? "⏹️ Stop" : "🔊 Read Roast Aloud"}
      </button>
    </div>
  </div>
)}

        <form onSubmit={addExpense} className="space-y-3">
          <input
            type="text"
            placeholder="What did you spend on? (e.g. Canteen, EMI)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-3 rounded-lg bg-zinc-900 border border-zinc-800 outline-none focus:border-rose-500"
          />
          <input
            type="number"
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-3 rounded-lg bg-zinc-900 border border-zinc-800 outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            className="w-full p-3 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold cursor-pointer"
          >
            Add Expense
          </button>
        </form>

        <div className="space-y-2">
          {expenses.map((item) => (
            <div
              key={item.id}
              className="flex justify-between items-center bg-zinc-900 p-3 rounded-lg border border-zinc-800"
            >
              <span>{item.title}</span>
              <div className="flex items-center gap-4">
                <span className="font-semibold">₹{item.amount}</span>
                <button
                  onClick={() => deleteExpense(item.id)}
                  className="text-zinc-500 hover:text-rose-500 text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}