const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Store students in an array
let students = [];

// Calculate grade
function calculateGrade(percentage) {
  if (percentage >= 75) return "A";
  if (percentage >= 60) return "B";
  if (percentage >= 40) return "C";
  return "Fail";
}

// Add student
app.post("/api/students", (req, res) => {
  const { name, marks1, marks2, marks3 } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      error: "Student name is required."
    });
  }

  const marks = [marks1, marks2, marks3];

  const invalid = marks.some(mark =>
    typeof mark !== "number" ||
    !Number.isInteger(mark) ||
    mark < 0 ||
    mark > 100
  );

  if (invalid) {
    return res.status(400).json({
      error: "Marks must be between 0 and 100"
    });
  }

  const total = marks1 + marks2 + marks3;
  const percentage = (total / 300) * 100;

  const student = {
    id: Date.now(),
    name: name.trim(),
    marks1,
    marks2,
    marks3,
    total,
    percentage: percentage.toFixed(2),
    grade: calculateGrade(percentage)
  };

  students.push(student);

  res.status(201).json({
    message: "Student added successfully!",
    student
  });
});

// Get all students
app.get("/api/students", (req, res) => {
  res.json(students);
});

// Home route
app.get("/", (req, res) => {
  res.send("Student Marks API is running!");
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});