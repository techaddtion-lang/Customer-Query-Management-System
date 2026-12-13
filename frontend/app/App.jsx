
import { useEffect, useState } from "react";
import api from "./services/api";
import "./App.css";

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [dashboard, setDashboard] = useState({});
  const [queries, setQueries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [report, setReport] = useState([]);
  const [month, setMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const [queryForm, setQueryForm] = useState({
    customer_name: "",
    email: "",
    phone: "",
    category: "Technical Support",
    subject: "",
    description: "",
    priority: "Medium"
  });

  const [employeeForm, setEmployeeForm] = useState({
    employee_name: "",
    email: "",
    department: "",
    designation: ""
  });

  const [attendanceForm, setAttendanceForm] = useState({
    employee_id: "",
    attendance_date: new Date().toISOString().slice(0, 10),
    status: "Present"
  });

  async function loadData() {
    try {
      const [d, q, e, a] = await Promise.all([
        api.get("/dashboard"),
        api.get("/queries"),
        api.get("/employees"),
        api.get("/attendance")
      ]);

      setDashboard(d.data);
      setQueries(q.data);
      setEmployees(e.data);
      setAttendance(a.data);
    } catch (error) {
      alert(error.response?.data?.error || "Unable to connect to backend");
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function submitQuery(event) {
    event.preventDefault();

    try {
      await api.post("/queries", queryForm);

      alert("Customer query added successfully!");

      setQueryForm({
        customer_name: "",
        email: "",
        phone: "",
        category: "Technical Support",
        subject: "",
        description: "",
        priority: "Medium"
      });

      loadData();
    } catch (error) {
      alert(error.response?.data?.error || "Error adding query");
    }
  }

  async function updateQuery(id, status) {
    const current = queries.find(q => q.id === id);

    const resolution = status === "Resolved"
      ? prompt("Enter resolution details:") 
      : current.resolution;

    if (status === "Resolved" && resolution === null) return;

    try {
      await api.put(`/queries/${id}`, {
        status,
        resolution,
        priority: current.priority,
        follow_up_date: current.follow_up_date
      });

      loadData();
    } catch (error) {
      alert("Unable to update query");
    }
  }

  async function submitEmployee(event) {
    event.preventDefault();

    try {
      await api.post("/employees", employeeForm);
      alert("Employee added successfully!");

      setEmployeeForm({
        employee_name: "",
        email: "",
        department: "",
        designation: ""
      });

      loadData();
    } catch (error) {
      alert(error.response?.data?.error || "Error adding employee");
    }
  }

  async function markAttendance(event) {
    event.preventDefault();

    try {
      await api.post("/attendance", attendanceForm);
      alert("Attendance saved successfully!");
      loadData();
    } catch (error) {
      alert(error.response?.data?.error || "Attendance error");
    }
  }

  async function loadReport() {
    try {
      const result = await api.get(
        `/attendance/report?month=${month}`
      );
      setReport(result.data);
    } catch (error) {
      alert("Unable to load report");
    }
  }

  function exportExcel() {
    window.open(
      `http://localhost:5000/api/attendance/export?month=${month}`,
      "_blank"
    );
  }

  return (
    <div className="app">

      <aside className="sidebar">
        <h2>Wipro Manager</h2>
        <p>Management Portal</p>

        {[
          ["dashboard", "Dashboard"],
          ["queries", "Customer Queries"],
          ["addQuery", "Add New Query"],
          ["employees", "Employees"],
          ["attendance", "Attendance"],
          ["reports", "Monthly Reports"]
        ].map(([key, label]) => (
          <button
            key={key}
            className={page === key ? "active" : ""}
            onClick={() => setPage(key)}
          >
            {label}
          </button>
        ))}
      </aside>

      <main className="main">
        <header>
          <div>
            <h1>Management Dashboard</h1>
            <p>Customer Support & Employee Management</p>
          </div>
          <button onClick={loadData}>Refresh Data</button>
        </header>

        {page === "dashboard" && (
          <>
            <div className="cards">
              <div className="card">
                <h3>Total Queries</h3>
                <h1>{dashboard.queries ?? 0}</h1>
              </div>

              <div className="card">
                <h3>Open Queries</h3>
                <h1>{dashboard.open ?? 0}</h1>
              </div>

              <div className="card">
                <h3>Resolved Queries</h3>
                <h1>{dashboard.resolved ?? 0}</h1>
              </div>

              <div className="card">
                <h3>Total Employees</h3>
                <h1>{dashboard.employees ?? 0}</h1>
              </div>
            </div>

            <h2>Welcome to Management Portal</h2>
            <p>
              Manage customer complaints, track resolutions,
              maintain employee records and monitor attendance.
            </p>
          </>
        )}

        {page === "addQuery" && (
          <section className="panel">
            <h2>Add Customer Query</h2>

            <form onSubmit={submitQuery}>
              <input
                placeholder="Customer Name"
                required
                value={queryForm.customer_name}
                onChange={e => setQueryForm({
                  ...queryForm,
                  customer_name: e.target.value
                })}
              />

              <input
                type="email"
                placeholder="Email"
                value={queryForm.email}
                onChange={e => setQueryForm({
                  ...queryForm,
                  email: e.target.value
                })}
              />

              <input
                placeholder="Phone"
                value={queryForm.phone}
                onChange={e => setQueryForm({
                  ...queryForm,
                  phone: e.target.value
                })}
              />

              <input
                placeholder="Issue Subject"
                required
                value={queryForm.subject}
                onChange={e => setQueryForm({
                  ...queryForm,
                  subject: e.target.value
                })}
              />

              <select
                value={queryForm.category}
                onChange={e => setQueryForm({
                  ...queryForm,
                  category: e.target.value
                })}
              >
                <option>Technical Support</option>
                <option>Account Issue</option>
                <option>Payment Issue</option>
                <option>Software Issue</option>
                <option>Other</option>
              </select>

              <select
                value={queryForm.priority}
                onChange={e => setQueryForm({
                  ...queryForm,
                  priority: e.target.value
                })}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>

              <textarea
                placeholder="Describe the issue"
                value={queryForm.description}
                onChange={e => setQueryForm({
                  ...queryForm,
                  description: e.target.value
                })}
              />

              <button type="submit">Save Query</button>
            </form>
          </section>
        )}

        {page === "queries" && (
          <section className="panel">
            <h2>Customer Queries</h2>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Subject</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>

                <tbody>
                  {queries.map(q => (
                    <tr key={q.id}>
                      <td>{q.id}</td>
                      <td>{q.customer_name}</td>
                      <td>{q.subject}</td>
                      <td>{q.category}</td>
                      <td>{q.priority}</td>
                      <td>{q.status}</td>
                      <td>
                        <select
                          value={q.status}
                          onChange={e =>
                            updateQuery(q.id, e.target.value)
                          }
                        >
                          <option>Open</option>
                          <option>Pending</option>
                          <option>Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "employees" && (
          <section className="panel">
            <h2>Add Employee</h2>

            <form onSubmit={submitEmployee}>
              <input
                placeholder="Employee Name"
                required
                value={employeeForm.employee_name}
                onChange={e => setEmployeeForm({
                  ...employeeForm,
                  employee_name: e.target.value
                })}
              />

              <input
                type="email"
                placeholder="Employee Email"
                required
                value={employeeForm.email}
                onChange={e => setEmployeeForm({
                  ...employeeForm,
                  email: e.target.value
                })}
              />

              <input
                placeholder="Department"
                value={employeeForm.department}
                onChange={e => setEmployeeForm({
                  ...employeeForm,
                  department: e.target.value
                })}
              />

              <input
                placeholder="Designation"
                value={employeeForm.designation}
                onChange={e => setEmployeeForm({
                  ...employeeForm,
                  designation: e.target.value
                })}
              />

              <button type="submit">Add Employee</button>
            </form>

            <h2>Employee Records</h2>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                </tr>
              </thead>

              <tbody>
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td>{emp.id}</td>
                    <td>{emp.employee_name}</td>
                    <td>{emp.email}</td>
                    <td>{emp.department}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {page === "attendance" && (
          <section className="panel">
            <h2>Mark Employee Attendance</h2>

            <form onSubmit={markAttendance}>
              <select
                required
                value={attendanceForm.employee_id}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  employee_id: e.target.value
                })}
              >
                <option value="">Select Employee</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employee_name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                required
                value={attendanceForm.attendance_date}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  attendance_date: e.target.value
                })}
              />

              <select
                value={attendanceForm.status}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  status: e.target.value
                })}
              >
                <option>Present</option>
                <option>Absent</option>
                <option>Leave</option>
              </select>

              <button type="submit">Save Attendance</button>
            </form>

            <h2>Attendance Records</h2>

            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {attendance.map(a => (
                  <tr key={a.id}>
                    <td>{a.employee_name}</td>
                    <td>{a.department}</td>
                    <td>
                      {String(a.attendance_date).slice(0, 10)}
                    </td>
                    <td>{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {page === "reports" && (
          <section className="panel">
            <h2>Monthly Attendance Report</h2>

            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
            />

            <button onClick={loadReport}>Generate Report</button>

            <button onClick={exportExcel}>
              Export CSV for Excel
            </button>

            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Leave</th>
                </tr>
              </thead>

              <tbody>
                {report.map(r => (
                  <tr key={r.id}>
                    <td>{r.employee_name}</td>
                    <td>{r.department}</td>
                    <td>{r.present_days ?? 0}</td>
                    <td>{r.absent_days ?? 0}</td>
                    <td>{r.leave_days ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

      </main>
    </div>
  );
}
