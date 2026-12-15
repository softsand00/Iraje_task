
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api/students";

function App() {
  const [students, setStudents] = useState([]);

  const [name, setName] = useState("");
  const [marks1, setMarks1] = useState("");
  const [marks2, setMarks2] = useState("");
  const [marks3, setMarks3] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Get all students from backend
  const loadStudents = async () => {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Unable to load students.");
      }

      const data = await response.json();
      setStudents(data);
    } catch (err) {
      setError("Cannot connect to backend. Start your server.");
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  // Add student
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const marks = [
      Number(marks1),
      Number(marks2),
      Number(marks3)
    ];

    // Frontend validation
    const invalid = marks.some(
      mark =>
        !Number.isInteger(mark) ||
        mark < 0 ||
        mark > 100
    );

    if (invalid || marks1 === "" || marks2 === "" || marks3 === "") {
      setError("Marks must be between 0 and 100");
      return;
    }

    if (!name.trim()) {
      setError("Please enter student name.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          marks1: marks[0],
          marks2: marks[1],
          marks3: marks[2]
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      setSuccess("Student added successfully!");

      setName("");
      setMarks1("");
      setMarks2("");
      setMarks3("");

      await loadStudents();

    } catch (err) {
      setError(err.message || "Failed to add student.");
    } finally {
      setLoading(false);
    }
  };

  const getGradeClass = (grade) => {
    if (grade === "A") return "grade-a";
    if (grade === "B") return "grade-b";
    if (grade === "C") return "grade-c";
    return "grade-fail";
  };

  return (
    <div className="app">

      <header className="header">
        <h1>Student Marks & Grades</h1>
        <p>Manage student marks and calculate grades easily.</p>
      </header>

      <main className="container">

        {/* Student Form */}
        <section className="card">

          <h2>Add New Student</h2>

          <form onSubmit={handleSubmit}>

            <div className="form-group">
              <label>Student Name</label>

              <input
                type="text"
                placeholder="Enter student name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="marks-grid">

              <div className="form-group">
                <label>Subject 1</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="0 - 100"
                  value={marks1}
                  onChange={(e) => setMarks1(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Subject 2</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="0 - 100"
                  value={marks2}
                  onChange={(e) => setMarks2(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Subject 3</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="0 - 100"
                  value={marks3}
                  onChange={(e) => setMarks3(e.target.value)}
                  required
                />
              </div>

            </div>

            {error && (
              <div className="message error">
                {error}
              </div>
            )}

            {success && (
              <div className="message success">
                {success}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Student"}
            </button>

          </form>

        </section>

        {/* Students Table */}
        <section className="card">

          <div className="table-heading">
            <h2>Student Results</h2>
            <span>{students.length} Students</span>
          </div>

          {students.length === 0 ? (
            <p className="empty">
              No students added yet.
            </p>
          ) : (

            <div className="table-wrapper">

              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Subject 1</th>
                    <th>Subject 2</th>
                    <th>Subject 3</th>
                    <th>Total</th>
                    <th>Percentage</th>
                    <th>Grade</th>
                  </tr>
                </thead>

                <tbody>

                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>{student.name}</td>
                      <td>{student.marks1}</td>
                      <td>{student.marks2}</td>
                      <td>{student.marks3}</td>
                      <td><strong>{student.total}</strong></td>
                      <td>{student.percentage}%</td>
                      <td>
                        <span className={`grade ${getGradeClass(student.grade)}`}>
                          {student.grade}
                        </span>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>

            </div>

          )}

        </section>

      </main>
    </div>
  );
}

export default App;
