
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify({ members: [], expenses: [] }, null, 2)
  );
}

function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Convert rupees to integer paisa.
function toPaisa(amount) {
  return Math.round(Number(amount) * 100);
}

function toRupees(paisa) {
  return Number((paisa / 100).toFixed(2));
}

// Split equally, assigning leftover paisa according to the rules.
function calculateShares(totalPaisa, payerId, memberIds) {
  const base = Math.floor(totalPaisa / memberIds.length);
  const remainder = totalPaisa % memberIds.length;

  const shares = memberIds.map((memberId) => ({
    memberId,
    amount: base
  }));

  const remainderReceiver = memberIds.includes(payerId)
    ? payerId
    : memberIds[0];

  const receiver = shares.find(
    (share) => share.memberId === remainderReceiver
  );

  receiver.amount += remainder;

  return shares;
}

// Calculate each member's net balance.
function calculateBalances(db) {
  const balances = {};

  db.members.forEach((member) => {
    balances[member.id] = 0;
  });

  db.expenses.forEach((expense) => {
    // The payer receives credit for the full amount paid.
    balances[expense.paidBy] += expense.amountPaisa;

    // Each participant owes their allocated share.
    expense.shares.forEach((share) => {
      balances[share.memberId] -= share.amount;
    });
  });

  return db.members.map((member) => ({
    memberId: member.id,
    name: member.name,
    balancePaisa: balances[member.id],
    balance: toRupees(balances[member.id])
  }));
}

// Generate transfers using a greedy debtor-creditor matching algorithm.
function calculateSettlements(balances) {
  const debtors = balances
    .filter((item) => item.balancePaisa < 0)
    .map((item) => ({
      ...item,
      remaining: -item.balancePaisa
    }));

  const creditors = balances
    .filter((item) => item.balancePaisa > 0)
    .map((item) => ({
      ...item,
      remaining: item.balancePaisa
    }));

  const settlements = [];

  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(
      debtors[i].remaining,
      creditors[j].remaining
    );

    settlements.push({
      from: debtors[i].memberId,
      fromName: debtors[i].name,
      to: creditors[j].memberId,
      toName: creditors[j].name,
      amountPaisa: amount,
      amount: toRupees(amount),
      description: `${debtors[i].name} pays ${creditors[j].name} ₹${toRupees(amount).toFixed(2)}`
    });

    debtors[i].remaining -= amount;
    creditors[j].remaining -= amount;

    if (debtors[i].remaining === 0) i++;
    if (creditors[j].remaining === 0) j++;
  }

  return settlements;
}

// Home route
app.get("/", (req, res) => {
  res.json({ message: "Group Expense Splitter API is running!" });
});

// Add member
app.post("/api/members", (req, res) => {
  const name = String(req.body.name || "").trim();

  if (!name) {
    return res.status(400).json({ error: "Member name is required." });
  }

  const db = readDB();

  const exists = db.members.some(
    (member) => member.name.toLowerCase() === name.toLowerCase()
  );

  if (exists) {
    return res.status(409).json({ error: "Member already exists." });
  }

  const member = {
    id: randomUUID(),
    name
  };

  db.members.push(member);
  writeDB(db);

  res.status(201).json(member);
});

// List members
app.get("/api/members", (req, res) => {
  const db = readDB();
  res.json(db.members);
});

// Add expense
app.post("/api/expenses", (req, res) => {
  const { description, amount, paidBy, sharedBy } = req.body;

  const db = readDB();

  const amountNumber = Number(amount);

  if (
    typeof description !== "string" ||
    !description.trim() ||
    !Number.isFinite(amountNumber) ||
    amountNumber <= 0 ||
    !Number.isSafeInteger(toPaisa(amountNumber)) ||
    toPaisa(amountNumber) <= 0
  ) {
    return res.status(400).json({
      error: "Enter a valid description and positive amount."
    });
  }

  if (!db.members.some((member) => member.id === paidBy)) {
    return res.status(400).json({
      error: "Invalid payer."
    });
  }

  if (!Array.isArray(sharedBy) || sharedBy.length === 0) {
    return res.status(400).json({
      error: "Select at least one member to share the expense."
    });
  }

  if (
    new Set(sharedBy).size !== sharedBy.length ||
    sharedBy.some(
      (id) => !db.members.some((member) => member.id === id)
    )
  ) {
    return res.status(400).json({
      error: "Invalid or duplicate sharing member."
    });
  }

  const amountPaisa = toPaisa(amountNumber);

  const shares = calculateShares(
    amountPaisa,
    paidBy,
    sharedBy
  );

  const expense = {
    id: randomUUID(),
    description: description.trim(),
    amount: toRupees(amountPaisa),
    amountPaisa,
    paidBy,
    sharedBy,
    shares,
    createdAt: new Date().toISOString()
  };

  db.expenses.push(expense);
  writeDB(db);

  res.status(201).json(expense);
});

// List expenses
app.get("/api/expenses", (req, res) => {
  const db = readDB();

  const expenses = db.expenses.map((expense) => ({
    ...expense,
    payerName:
      db.members.find((m) => m.id === expense.paidBy)?.name || "Unknown",
    shareDetails: expense.shares.map((share) => ({
      ...share,
      name:
        db.members.find((m) => m.id === share.memberId)?.name || "Unknown",
      amount: toRupees(share.amount)
    }))
  }));

  res.json(expenses.reverse());
});

// Get balances
app.get("/api/balances", (req, res) => {
  const db = readDB();
  res.json(calculateBalances(db));
});

// Get settle-up transactions
app.get("/api/settlements", (req, res) => {
  const db = readDB();
  const balances = calculateBalances(db);
  res.json(calculateSettlements(balances));
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
