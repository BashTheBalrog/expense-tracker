"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Home() {
  const [expenses, setExpenses] = useState([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [insight, setInsight] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    fetchExpenses();
  }, []);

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
    .insert([{ title, amount: parseFloat(amount) }])
    .select();

  if (error) {
    console.error("Supabase error:", error);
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

  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <main className="min-h-screen bg-zinc-950 text-white flex justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <h1 className="text-2xl font-bold">Expense Tracker</h1>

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
  <div className="bg-zinc-900 p-4 rounded-xl border border-indigo-500/40 text-sm text-zinc-200 whitespace-pre-line">
    {insight}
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