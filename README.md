# 🎫 SupportDesk — Ticket Management System

A clean, production-quality **Customer Support CRM** built with **Python Flask** (backend) and **Vanilla HTML/CSS/JS** (frontend). Manage customer support tickets with a real-time dashboard, priority tagging, status updates, filtering, and search — all powered by SQLite.

---

## 📸 Features

| Feature | Details |
|---|---|
| 🎟 Create Tickets | Name, email, issue, priority (High/Medium/Low), category |
| 📋 View All Tickets | Sortable table with color-coded priorities and statuses |
| 🔄 Update Status | Move tickets between Pending → In Progress → Resolved |
| 🗑 Delete Tickets | Remove tickets permanently with confirmation |
| 🔍 Search | Real-time search across name, email, and issue |
| 🏷 Filter | Filter by priority and/or status independently |
| 📊 Stats Dashboard | Live counts: Total, Pending, In Progress, Resolved |
| ⏱ Timestamps | Created/updated times displayed on every ticket |
| ⌨ Keyboard Shortcuts | `⌘K` search, `⌘N` new ticket, `Esc` close modals |
| 🔁 Auto-refresh | Tickets auto-reload every 30 seconds |

---

## 🖼 Screenshots

> After running the app, you'll see:
> - A dark dashboard with a fixed sidebar and amber accent colors
> - Real-time stats cards at the top
> - A full-featured ticket table with action buttons
> - A modal form for creating tickets

---

## 🗂 Folder Structure

```
ticket-crm/
│
├── app.py                  # Flask backend — all API routes
├── seed_data.py            # Optional: populate DB with demo tickets
├── requirements.txt        # Python dependencies
├── README.md               # This file
│
├── database/
│   └── tickets.db          # SQLite database (auto-created on first run)
│
├── static/
│   ├── css/
│   │   └── style.css       # Complete frontend styles
│   └── js/
│       └── app.js          # Frontend logic (Fetch API, DOM, state)
│
└── templates/
    └── index.html          # Main HTML template (served by Flask)
```

---

## 🚀 Getting Started

### 1. Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

Check your Python version:
```bash
python --version
# or
python3 --version
```

### 2. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ticket-crm.git
cd ticket-crm
```

### 3. Create a Virtual Environment (Recommended)

```bash
# Create virtual environment
python -m venv venv

# Activate it
# On macOS / Linux:
source venv/bin/activate

# On Windows (Command Prompt):
venv\Scripts\activate

# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Run the Application

```bash
python app.py
```

You should see:
```
✅ Database initialized successfully.
🚀 Ticket Management System running at http://127.0.0.1:5000
 * Running on http://0.0.0.0:5000
```

### 6. Open in Browser

Navigate to: **[http://localhost:5000](http://localhost:5000)**

### 7. (Optional) Load Sample Data

In a separate terminal (while the app is running), seed the database with 10 demo tickets:

```bash
python seed_data.py
```

Refresh the browser — you'll see sample tickets of various priorities and statuses.

---

## 🔌 API Reference

All endpoints accept and return JSON.

### `GET /tickets`

Returns all tickets (with optional filters).

**Query Parameters:**

| Param | Type | Description |
|---|---|---|
| `priority` | string | Filter: `High`, `Medium`, `Low` |
| `status` | string | Filter: `Pending`, `In Progress`, `Resolved` |
| `search` | string | Search in name, email, and issue |

**Example:**
```bash
curl "http://localhost:5000/tickets?priority=High&status=Pending"
```

**Response:**
```json
{
  "success": true,
  "tickets": [...],
  "count": 3,
  "stats": {
    "total": 10,
    "pending": 5,
    "in_progress": 2,
    "resolved": 3,
    "high": 3,
    "medium": 4,
    "low": 3
  }
}
```

---

### `POST /add_ticket`

Creates a new ticket.

**Request Body:**
```json
{
  "name": "Priya Sharma",
  "email": "priya@example.com",
  "issue": "Cannot reset my password.",
  "priority": "High",
  "category": "Account"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Ticket #1 created successfully.",
  "ticket": { "id": 1, "name": "Priya Sharma", ... }
}
```

**Validation errors (422):**
```json
{
  "success": false,
  "errors": ["Customer name is required.", "Priority must be High, Medium, or Low."]
}
```

---

### `POST /update_status`

Updates the status of an existing ticket.

**Request Body:**
```json
{
  "id": 1,
  "status": "Resolved"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Ticket #1 updated to \"Resolved\".",
  "ticket": { "id": 1, "status": "Resolved", ... }
}
```

---

### `DELETE /delete_ticket/<id>`

Deletes a ticket permanently.

**Example:**
```bash
curl -X DELETE http://localhost:5000/delete_ticket/1
```

**Response:**
```json
{
  "success": true,
  "message": "Ticket #1 deleted successfully."
}
```

---

### `GET /stats`

Returns summary statistics only.

**Response:**
```json
{
  "success": true,
  "stats": {
    "total": 10,
    "pending": 4,
    "in_progress": 3,
    "resolved": 3,
    "high": 3,
    "medium": 4,
    "low": 3
  }
}
```

---

## 🗃 Database Schema

The app uses **SQLite** with a single `tickets` table:

```sql
CREATE TABLE tickets (
    id          INTEGER  PRIMARY KEY AUTOINCREMENT,
    name        TEXT     NOT NULL,
    email       TEXT,
    issue       TEXT     NOT NULL,
    priority    TEXT     NOT NULL CHECK(priority IN ('High', 'Medium', 'Low')),
    status      TEXT     NOT NULL DEFAULT 'Pending'
                         CHECK(status IN ('Pending', 'In Progress', 'Resolved')),
    category    TEXT     DEFAULT 'General',
    created_at  TEXT     NOT NULL,
    updated_at  TEXT     NOT NULL
);
```

The database file is auto-created at `database/tickets.db` on first run.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3 + Flask 3.x |
| Database | SQLite (via `sqlite3` stdlib) |
| Frontend | Vanilla HTML5 / CSS3 / JavaScript (ES2020) |
| Fonts | Syne, DM Sans, DM Mono (Google Fonts) |
| HTTP Client | Fetch API (browser native) |

**No heavy frameworks.** No React, no Vue, no jQuery. Pure, readable code.

---

## 🎨 Design Highlights

- **Dark industrial theme** with warm amber accents
- **Color-coded priorities**: 🔴 High · 🟡 Medium · 🟢 Low
- **Responsive layout** — works on desktop and mobile
- **Smooth animations** — row entrances, modal transitions, toast notifications
- **Accessibility** — ARIA labels, keyboard navigation, focus management

---

## 🔒 Input Validation

Both client-side and server-side validation are implemented:

- Name: required, max 100 characters
- Issue: required, max 1000 characters
- Priority: must be `High`, `Medium`, or `Low`
- Status: must be `Pending`, `In Progress`, or `Resolved`
- All text inputs are HTML-escaped to prevent XSS

---

## 📦 Deployment Notes

For production deployment, consider:

1. **Use a WSGI server** like Gunicorn instead of Flask's dev server:
   ```bash
   pip install gunicorn
   gunicorn -w 4 -b 0.0.0.0:5000 "app:app"
   ```

2. **Upgrade to PostgreSQL** for multi-user production environments.

3. **Add authentication** (Flask-Login or JWT) before exposing publicly.

4. **Set `debug=False`** in `app.py` for production.

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 🙏 Acknowledgements

Built as a clean, educational Flask project demonstrating CRUD operations, REST API design, and vanilla frontend development without heavy dependencies.
