
import { useState } from "react";
import "./App.css";

// Summary card component
function SummaryCard({ title, amount, color }) {
  return (
    <div className="summary-card" style={{ borderTop: `4px solid ${color}` }}>
      <p>{title}</p>
      <h2>₹{amount.toFixed(2)}</h2>
    </div>
  );
}

// Main application
function App() {
  const [transactions, setTransactions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("transactions")) || [];
    } catch {
      return [];
    }
  });

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");
  const [category, setCategory] = useState("Food");

  // Calculate income
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  // Calculate expenses
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  // Calculate balance
  const balance = income - expenses;

  // Add transaction
  function handleSubmit(event) {
    event.preventDefault();

    if (!description.trim() || !amount || Number(amount) <= 0) {
      alert("Please enter valid transaction details.");
      return;
    }

    const newTransaction = {
      id: Date.now(),
      description: description.trim(),
      amount: Number(amount),
      type,
      category,
    };

    const updatedTransactions = [newTransaction, ...transactions];

    setTransactions(updatedTransactions);

    localStorage.setItem(
      "transactions",
      JSON.stringify(updatedTransactions)
    );

    setDescription("");
    setAmount("");
    setType("expense");
    setCategory("Food");
  }

  // Delete transaction
  function handleDelete(id) {
    const updatedTransactions = transactions.filter(
      (item) => item.id !== id
    );

    setTransactions(updatedTransactions);

    localStorage.setItem(
      "transactions",
      JSON.stringify(updatedTransactions)
    );
  }

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>💰 FinTrack</h2>

        <nav>
          <a className="active" href="#">Dashboard</a>
          <a href="#transactions">Transactions</a>
          <a href="#add">Add Transaction</a>
        </nav>

        <p className="sidebar-footer">Personal Finance Manager</p>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="page-header">
          <div>
            <h1>My Dashboard</h1>
            <p>Track your money. Manage your future.</p>
          </div>
        </header>

        {/* Summary cards */}
        <section className="summary-grid">
          <SummaryCard
            title="Total Income"
            amount={income}
            color="#16a34a"
          />

          <SummaryCard
            title="Total Expenses"
            amount={expenses}
            color="#dc2626"
          />

          <SummaryCard
            title="Available Balance"
            amount={balance}
            color="#6366f1"
          />
        </section>

        {/* Transaction form */}
        <section className="panel" id="add">
          <h2>Add Transaction</h2>

          <form onSubmit={handleSubmit} className="transaction-form">

            <input
              type="text"
              placeholder="Transaction description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
            />

            <input
              type="number"
              placeholder="Amount in ₹"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="Food">Food</option>
              <option value="Travel">Travel</option>
              <option value="Shopping">Shopping</option>
              <option value="Education">Education</option>
              <option value="Bills">Bills</option>
              <option value="Salary">Salary</option>
              <option value="Other">Other</option>
            </select>

            <button type="submit">+ Add Transaction</button>

          </form>
        </section>

        {/* Transaction list */}
        <section className="panel" id="transactions">
          <h2>Recent Transactions</h2>

          {transactions.length === 0 ? (
            <p className="empty-message">
              No transactions yet. Add your first transaction!
            </p>
          ) : (
            <div className="transaction-list">

              {transactions.map((item) => (
                <div className="transaction-item" key={item.id}>

                  <div className="transaction-info">
                    <strong>{item.description}</strong>
                    <span>{item.category} · {item.type}</span>
                  </div>

                  <strong
                    className={
                      item.type === "income"
                        ? "income-text"
                        : "expense-text"
                    }
                  >
                    {item.type === "income" ? "+" : "-"}₹
                    {item.amount.toFixed(2)}
                  </strong>

                  <button
                    className="delete-button"
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </button>

                </div>
              ))}

            </div>
          )}
        </section>

      </main>
    </div>
  );
}

export default App;
