import { useState } from "react";
import { apiFetch } from "../lib/api";

export function AddTransaction() {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("expense");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();

    const data = await apiFetch<{ message: string }>("/transactions/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: type === "income" ? Math.abs(Number(amount)) : -Math.abs(Number(amount)),
        category,
        description,
        merchant: description,
        type,
        date: new Date(),
        source: "manual",
      }),
    });

    alert(data.message);
    setAmount("");
    setCategory("");
    setDescription("");
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Add Transaction</h1>

      <form onSubmit={handleAdd} className="space-y-4">
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border p-2 w-full"
        />

        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border p-2 w-full"
        />

        <input
          type="text"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border p-2 w-full"
        />

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border p-2 w-full"
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>

        <button className="bg-blue-500 text-white px-4 py-2">
          Add
        </button>
      </form>
    </div>
  );
}