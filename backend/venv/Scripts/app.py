
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from database import get_db_connection
from datetime import date
import csv
import io

app = Flask(__name__)
CORS(app)

# Helper function
def query_db(sql, values=(), fetch=True):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(sql, values)

        if fetch:
            result = cursor.fetchall()
        else:
            conn.commit()
            result = {"id": cursor.lastrowid}

        return result
    finally:
        cursor.close()
        conn.close()


# HOME
@app.route("/")
def home():
    return jsonify({"message": "Wipro Management API is running"})


# DASHBOARD
@app.route("/api/dashboard")
def dashboard():
    result = {}

    result["queries"] = query_db(
        "SELECT COUNT(*) AS total FROM customer_queries"
    )[0]["total"]

    result["open"] = query_db(
        "SELECT COUNT(*) AS total FROM customer_queries WHERE status='Open'"
    )[0]["total"]

    result["resolved"] = query_db(
        "SELECT COUNT(*) AS total FROM customer_queries WHERE status='Resolved'"
    )[0]["total"]

    result["employees"] = query_db(
        "SELECT COUNT(*) AS total FROM employees"
    )[0]["total"]

    return jsonify(result)


# CUSTOMER QUERY MANAGEMENT

@app.route("/api/queries", methods=["GET"])
def get_queries():
    data = query_db(
        "SELECT * FROM customer_queries ORDER BY created_at DESC"
    )
    return jsonify(data)


@app.route("/api/queries", methods=["POST"])
def add_query():
    data = request.json or {}

    required = [
        "customer_name",
        "category",
        "subject"
    ]

    if not all(data.get(field) for field in required):
        return jsonify({"error": "Required fields are missing"}), 400

    result = query_db("""
        INSERT INTO customer_queries
        (customer_name, email, phone, category,
         subject, description, priority, follow_up_date)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        data["customer_name"],
        data.get("email"),
        data.get("phone"),
        data["category"],
        data["subject"],
        data.get("description"),
        data.get("priority", "Medium"),
        data.get("follow_up_date") or None
    ), fetch=False)

    return jsonify({
        "message": "Query created successfully",
        "id": result["id"]
    }), 201


@app.route("/api/queries/<int:id>", methods=["PUT"])
def update_query(id):
    data = request.json or {}

    query_db("""
        UPDATE customer_queries
        SET status=%s, resolution=%s, priority=%s,
            follow_up_date=%s
        WHERE id=%s
    """, (
        data.get("status", "Open"),
        data.get("resolution"),
        data.get("priority", "Medium"),
        data.get("follow_up_date") or None,
        id
    ), fetch=False)

    return jsonify({"message": "Query updated successfully"})


# EMPLOYEE MANAGEMENT

@app.route("/api/employees", methods=["GET"])
def get_employees():
    data = query_db(
        "SELECT * FROM employees ORDER BY id DESC"
    )
    return jsonify(data)


@app.route("/api/employees", methods=["POST"])
def add_employee():
    data = request.json or {}

    if not data.get("employee_name") or not data.get("email"):
        return jsonify({"error": "Name and email are required"}), 400

    result = query_db("""
        INSERT INTO employees
        (employee_name, email, department, designation)
        VALUES (%s,%s,%s,%s)
    """, (
        data["employee_name"],
        data["email"],
        data.get("department"),
        data.get("designation")
    ), fetch=False)

    return jsonify({
        "message": "Employee added successfully",
        "id": result["id"]
    }), 201


# ATTENDANCE MANAGEMENT

@app.route("/api/attendance", methods=["GET"])
def get_attendance():
    data = query_db("""
        SELECT a.id, e.employee_name, e.department,
               a.attendance_date, a.status
        FROM attendance a
        JOIN employees e ON a.employee_id = e.id
        ORDER BY a.attendance_date DESC
    """)
    return jsonify(data)


@app.route("/api/attendance", methods=["POST"])
def mark_attendance():
    data = request.json or {}

    required = ["employee_id", "attendance_date", "status"]

    if not all(data.get(field) for field in required):
        return jsonify({"error": "Missing attendance details"}), 400

    if data["status"] not in ["Present", "Absent", "Leave"]:
        return jsonify({"error": "Invalid attendance status"}), 400

    query_db("""
        INSERT INTO attendance
        (employee_id, attendance_date, status)
        VALUES (%s,%s,%s)
        ON DUPLICATE KEY UPDATE status=VALUES(status)
    """, (
        data["employee_id"],
        data["attendance_date"],
        data["status"]
    ), fetch=False)

    return jsonify({"message": "Attendance saved successfully"})


# MONTHLY ATTENDANCE REPORT

@app.route("/api/attendance/report")
def attendance_report():
    month = request.args.get("month")

    try:
        date.fromisoformat(month + "-01")
    except (TypeError, ValueError):
        return jsonify({"error": "Use YYYY-MM for month"}), 400

    data = query_db("""
        SELECT e.id, e.employee_name, e.department,
        SUM(a.status='Present') AS present_days,
        SUM(a.status='Absent') AS absent_days,
        SUM(a.status='Leave') AS leave_days
        FROM employees e
        LEFT JOIN attendance a
        ON e.id = a.employee_id
        AND DATE_FORMAT(a.attendance_date, '%Y-%m') = %s
        GROUP BY e.id, e.employee_name, e.department
        ORDER BY e.employee_name
    """, (month,))

    return jsonify(data)


# CSV EXPORT FOR EXCEL

@app.route("/api/attendance/export")
def export_attendance():
    month = request.args.get("month")

    try:
        date.fromisoformat(month + "-01")
    except (TypeError, ValueError):
        return jsonify({"error": "Use YYYY-MM for month"}), 400

    rows = query_db("""
        SELECT e.employee_name, e.department,
               a.attendance_date, a.status
        FROM attendance a
        JOIN employees e ON e.id = a.employee_id
        WHERE DATE_FORMAT(a.attendance_date, '%Y-%m') = %s
        ORDER BY a.attendance_date, e.employee_name
    """, (month,))

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Employee Name",
        "Department",
        "Date",
        "Attendance Status"
    ])

    for row in rows:
        writer.writerow([
            row["employee_name"],
            row["department"],
            row["attendance_date"],
            row["status"]
        ])

    return Response(
        "\ufeff" + output.getvalue(),
        mimetype="text/csv",
        headers={
            "Content-Disposition":
            f"attachment; filename=attendance-{month}.csv"
        }
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
