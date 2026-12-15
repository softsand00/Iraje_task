
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function money(value) {
  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });
}

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [memberName, setMemberName] = useState("");

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [sharedBy, setSharedBy] = useState([]);

  async function request(endpoint, options = {}) {
    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    return data;
  }

  async function loadData() {
    try {
      const [m, e, b, s] = await Promise.all([
        request("/members"),
        request("/expenses"),
        request("/balances"),
        request("/settlements")
      ]);

      setMembers(m);
      setExpenses(e);
      setBalances(b);
      setSettlements(s);

      setPaidBy((current) =>
        m.some((member) => member.id === current)
          ? current
          : m[0]?.id || ""
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function addMember(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    try {
      await request("/members", {
        method: "POST",
        body: JSON.stringify({ name: memberName })
      });

      setMemberName("");
      setNotice("Member added successfully!");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addExpense(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    try {
      await request("/expenses", {
        method: "POST",
        body: JSON.stringify({
          description,
          amount,
          paidBy,
          sharedBy
        })
      });

      setDescription("");
      setAmount("");
      setSharedBy([]);
      setNotice("Expense added successfully!");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleMember(id) {
    setSharedBy((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + expense.amountPaisa,
    0
  ) / 100;

  const totalOwed = balances
    .filter((item) => item.balancePaisa > 0)
    .reduce((sum, item) => sum + item.balancePaisa, 0) / 100;

  const totalOwing = balances
    .filter((item) => item.balancePaisa < 0)
    .reduce((sum, item) => sum + Math.abs(item.balancePaisa), 0) / 100;

  function memberById(id) {
    return members.find((member) => member.id === id)?.name || "Unknown";
  }

  if (loading) {
    return <div className="loading">Loading your group...</div>;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">₹</div>
          <div>
            <h2>SplitMate</h2>
            <small>GROUP EXPENSES</small>
          </div>
        </div>

        <p className="nav-label">MENU</p>

        {[
          ["dashboard", "⌂", "Dashboard"],
          ["members", "♙", "Members"],
          ["expenses", "▤", "Expenses"],
          ["balances", "⇄", "Balances"],
          ["settlements", "✓", "Settle up"]
        ].map(([id, icon, label]) => (
          <button
            key={id}
            className={`nav-item ${page === id ? "active" : ""}`}
            onClick={() => {
              setPage(id);
              setError("");
              setNotice("");
            }}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="group-avatar">👥</div>
          <div>
            <strong>Friends Group</strong>
            <small>{members.length} members</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">FRIENDS GROUP</span>
            <h1>
              {page === "dashboard" && "Dashboard"}
              {page === "members" && "Group Members"}
              {page === "expenses" && "All Expenses"}
              {page === "balances" && "Your Balances"}
              {page === "settlements" && "Settle Up"}
            </h1>
          </div>
          <div className="top-avatar">F</div>
        </header>

        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert success">{notice}</div>}

        {page === "dashboard" && (
          <>
            <section className="welcome">
              <div>
                <span>WELCOME TO YOUR GROUP</span>
                <h2>Sharing expenses, made simple.</h2>
                <p>Keep track of every rupee spent with your friends.</p>
                <button
                  className="primary-btn"
                  onClick={() => setPage("expenses")}
                >
                  + Add an expense
                </button>
              </div>
              <div className="welcome-art">💸</div>
            </section>

            <section className="stats">
              <Stat title="Total expenses" value={money(totalExpenses)} icon="₹" />
              <Stat title="Group members" value={members.length} icon="♙" />
              <Stat title="To receive" value={money(totalOwed)} icon="↗" />
              <Stat title="To pay" value={money(totalOwing)} icon="↙" />
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent expenses</h2>
                  <p>Your group's latest transactions</p>
                </div>
                <button className="text-btn" onClick={() => setPage("expenses")}>
                  View all →
                </button>
              </div>

              <ExpenseTable
                expenses={expenses.slice(0, 5)}
                memberById={memberById}
              />
            </section>
          </>
        )}

        {page === "members" && (
          <div className="content-grid">
            <section className="panel">
              <h2>Add a friend</h2>
              <p className="muted">Invite someone to your expense group.</p>

              <form onSubmit={addMember}>
                <label>Member name</label>
                <input
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Enter friend's name"
                  required
                />
                <button className="primary-btn">+ Add member</button>
              </form>
            </section>

            <section className="panel">
              <h2>All members ({members.length})</h2>

              <div className="member-list">
                {members.map((member, index) => (
                  <div className="member-row" key={member.id}>
                    <div className={`member-avatar color-${index % 5}`}>
                      {member.name[0].toUpperCase()}
                    </div>
                    <div>
                      <strong>{member.name}</strong>
                      <small>Group member</small>
                    </div>
                  </div>
                ))}
                {members.length === 0 && <Empty text="No members yet. Add your friends!" />}
              </div>
            </section>
          </div>
        )}

        {page === "expenses" && (
          <>
            <section className="panel">
              <h2>Add a new expense</h2>
              <p className="muted">Enter the expense details below.</p>

              <form onSubmit={addExpense} className="expense-form">
                <div className="form-grid">
                  <div>
                    <label>Description</label>
                    <input
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Dinner, Movie, Travel"
                      required
                    />
                  </div>

                  <div>
                    <label>Amount (₹)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div>
                    <label>Who paid?</label>
                    <select
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      required
                    >
                      <option value="">Select payer</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label>Who shares this expense?</label>
                <div className="checkbox-grid">
                  {members.map((member) => (
                    <label className="check-card" key={member.id}>
                      <input
                        type="checkbox"
                        checked={sharedBy.includes(member.id)}
                        onChange={() => toggleMember(member.id)}
                      />
                      {member.name}
                    </label>
                  ))}
                </div>

                <p className="muted">
                  Select the members who should share this expense.
                  The payer does not have to be included.
                </p>

                <button
                  className="primary-btn"
                  disabled={members.length === 0}
                >
                  + Save expense
                </button>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Expense history</h2>
                <span className="count">{expenses.length} transactions</span>
              </div>
              <ExpenseTable expenses={expenses} memberById={memberById} />
            </section>
          </>
        )}

        {page === "balances" && (
          <>
            <section className="stats">
              <Stat title="You are owed by group" value={money(totalOwed)} icon="↗" />
              <Stat title="Group owes others" value={money(totalOwing)} icon="↙" />
            </section>

            <section className="panel">
              <h2>Individual balances</h2>
              <p className="muted">
                Positive means the member should receive money.
                Negative means the member owes money.
              </p>

              <div className="balance-list">
                {balances.map((item) => (
                  <div className="balance-row" key={item.memberId}>
                    <div className="member-avatar">
                      {item.name[0].toUpperCase()}
                    </div>
                    <div className="balance-name">
                      <strong>{item.name}</strong>
                      <small>
                        {item.balancePaisa > 0
                          ? "Gets back money"
                          : item.balancePaisa < 0
                            ? "Needs to pay"
                            : "Settled up"}
                      </small>
                    </div>
                    <strong
                      className={
                        item.balancePaisa > 0
                          ? "positive"
                          : item.balancePaisa < 0
                            ? "negative"
                            : ""
                      }
                    >
                      {item.balancePaisa > 0 ? "+" : ""}
                      {money(item.balance)}
                    </strong>
                  </div>
                ))}
                {balances.length === 0 && <Empty text="Add members to see balances." />}
              </div>
            </section>
          </>
        )}

        {page === "settlements" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Suggested payments</h2>
                <p className="muted">
                  Transfers that will clear all current group debts.
                </p>
              </div>
              <span className="count">
                {settlements.length} payments
              </span>
            </div>

            {settlements.length > 0 ? (
              <div className="settlement-list">
                {settlements.map((item, index) => (
                  <div className="settlement-row" key={index}>
                    <div className="settle-person">
                      <div className="member-avatar">
                        {item.fromName[0].toUpperCase()}
                      </div>
                      <strong>{item.fromName}</strong>
                    </div>
                    <div className="settle-arrow">
                      <span>{money(item.amount)}</span>
                      <span>→</span>
                    </div>
                    <div className="settle-person">
                      <div className="member-avatar green">
                        {item.toName[0].toUpperCase()}
                      </div>
                      <strong>{item.toName}</strong>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="Everyone is settled up! 🎉" />
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function Stat({ title, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
    </div>
  );
}

function ExpenseTable({ expenses, memberById }) {
  if (!expenses.length) {
    return <Empty text="No expenses recorded yet." />;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Expense</th>
            <th>Paid by</th>
            <th>Shared by</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id}>
              <td><strong>{expense.description}</strong></td>
              <td>{expense.payerName || memberById(expense.paidBy)}</td>
              <td>
                {expense.sharedBy.map(memberById).join(", ")}
              </td>
              <td><strong>{money(expense.amount)}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ text }) {
  return <div className="empty">{text}</div>;
}
