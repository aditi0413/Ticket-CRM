"""
Ticket Management System - Flask Backend
Customer Support CRM
"""

from flask import Flask, request, jsonify, render_template
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)

# ─── Database Setup ─────────────────────────────────────────────────────────

DB_PATH = os.path.join(os.path.dirname(__file__), 'database', 'tickets.db')


def get_db_connection():
    """Create and return a database connection."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Returns rows as dict-like objects
    return conn


def init_db():
    """Initialize the database and create tables if they don't exist."""
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tickets (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            email       TEXT,
            issue       TEXT    NOT NULL,
            priority    TEXT    NOT NULL CHECK(priority IN ('High', 'Medium', 'Low')),
            status      TEXT    NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'In Progress', 'Resolved')),
            category    TEXT    DEFAULT 'General',
            created_at  TEXT    NOT NULL,
            updated_at  TEXT    NOT NULL
        )
    ''')
    conn.commit()
    conn.close()
    print("✅ Database initialized successfully.")


# ─── Routes ─────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    """Serve the main dashboard page."""
    return render_template('index.html')


@app.route('/tickets', methods=['GET'])
def get_tickets():
    """
    GET /tickets
    Returns all tickets, optionally filtered by priority or status.
    Query params:
        priority: High | Medium | Low
        status:   Pending | In Progress | Resolved
        search:   string (searches name and issue)
    """
    priority = request.args.get('priority', '')
    status   = request.args.get('status', '')
    search   = request.args.get('search', '').strip()

    conn  = get_db_connection()
    query = 'SELECT * FROM tickets WHERE 1=1'
    params = []

    if priority:
        query += ' AND priority = ?'
        params.append(priority)

    if status:
        query += ' AND status = ?'
        params.append(status)

    if search:
        query += ' AND (name LIKE ? OR issue LIKE ? OR email LIKE ?)'
        like = f'%{search}%'
        params.extend([like, like, like])

    query += ' ORDER BY created_at DESC'

    tickets = conn.execute(query, params).fetchall()
    conn.close()

    # Convert Row objects to plain dicts
    tickets_list = [dict(t) for t in tickets]

    # ── Stats ──────────────────────────────────────────────────────────────
    conn2   = get_db_connection()
    stats_q = conn2.execute('''
        SELECT
            COUNT(*)                                         AS total,
            SUM(CASE WHEN status = "Pending"     THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = "In Progress" THEN 1 ELSE 0 END) AS in_progress,
            SUM(CASE WHEN status = "Resolved"    THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN priority = "High"      THEN 1 ELSE 0 END) AS high,
            SUM(CASE WHEN priority = "Medium"    THEN 1 ELSE 0 END) AS medium,
            SUM(CASE WHEN priority = "Low"       THEN 1 ELSE 0 END) AS low
        FROM tickets
    ''').fetchone()
    conn2.close()

    stats = dict(stats_q)

    return jsonify({
        'success': True,
        'tickets': tickets_list,
        'count':   len(tickets_list),
        'stats':   stats
    })


@app.route('/add_ticket', methods=['POST'])
def add_ticket():
    """
    POST /add_ticket
    Expects JSON body:
        name     (required)
        issue    (required)
        priority (required): High | Medium | Low
        email    (optional)
        category (optional)
    """
    data = request.get_json()

    if not data:
        return jsonify({'success': False, 'error': 'No JSON body provided.'}), 400

    name     = data.get('name', '').strip()
    issue    = data.get('issue', '').strip()
    priority = data.get('priority', '').strip()
    email    = data.get('email', '').strip()
    category = data.get('category', 'General').strip()

    # ── Validation ─────────────────────────────────────────────────────────
    errors = []
    if not name:
        errors.append('Customer name is required.')
    if not issue:
        errors.append('Issue description is required.')
    if priority not in ('High', 'Medium', 'Low'):
        errors.append('Priority must be High, Medium, or Low.')
    if len(name) > 100:
        errors.append('Name must be 100 characters or fewer.')
    if len(issue) > 1000:
        errors.append('Issue description must be 1000 characters or fewer.')

    if errors:
        return jsonify({'success': False, 'errors': errors}), 422

    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    conn   = get_db_connection()
    cursor = conn.execute(
        '''INSERT INTO tickets (name, email, issue, priority, status, category, created_at, updated_at)
           VALUES (?, ?, ?, ?, "Pending", ?, ?, ?)''',
        (name, email, issue, priority, category, now, now)
    )
    new_id = cursor.lastrowid
    conn.commit()

    # Fetch the newly created ticket to return it
    ticket = conn.execute('SELECT * FROM tickets WHERE id = ?', (new_id,)).fetchone()
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Ticket #{new_id} created successfully.',
        'ticket':  dict(ticket)
    }), 201


@app.route('/update_status', methods=['POST'])
def update_status():
    """
    POST /update_status
    Expects JSON body:
        id     (required): ticket ID
        status (required): Pending | In Progress | Resolved
    """
    data = request.get_json()

    if not data:
        return jsonify({'success': False, 'error': 'No JSON body provided.'}), 400

    ticket_id  = data.get('id')
    new_status = data.get('status', '').strip()

    if not ticket_id:
        return jsonify({'success': False, 'error': 'Ticket ID is required.'}), 400
    if new_status not in ('Pending', 'In Progress', 'Resolved'):
        return jsonify({'success': False, 'error': 'Invalid status value.'}), 422

    now  = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    conn = get_db_connection()

    ticket = conn.execute('SELECT * FROM tickets WHERE id = ?', (ticket_id,)).fetchone()
    if not ticket:
        conn.close()
        return jsonify({'success': False, 'error': f'Ticket #{ticket_id} not found.'}), 404

    conn.execute(
        'UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?',
        (new_status, now, ticket_id)
    )
    conn.commit()

    updated = conn.execute('SELECT * FROM tickets WHERE id = ?', (ticket_id,)).fetchone()
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Ticket #{ticket_id} updated to "{new_status}".',
        'ticket':  dict(updated)
    })


@app.route('/delete_ticket/<int:ticket_id>', methods=['DELETE'])
def delete_ticket(ticket_id):
    """
    DELETE /delete_ticket/<id>
    Permanently deletes a ticket.
    """
    conn   = get_db_connection()
    ticket = conn.execute('SELECT * FROM tickets WHERE id = ?', (ticket_id,)).fetchone()

    if not ticket:
        conn.close()
        return jsonify({'success': False, 'error': f'Ticket #{ticket_id} not found.'}), 404

    conn.execute('DELETE FROM tickets WHERE id = ?', (ticket_id,))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Ticket #{ticket_id} deleted successfully.'
    })


@app.route('/stats', methods=['GET'])
def get_stats():
    """GET /stats — Returns summary statistics."""
    conn = get_db_connection()
    row  = conn.execute('''
        SELECT
            COUNT(*)                                              AS total,
            SUM(CASE WHEN status    = "Pending"     THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status    = "In Progress" THEN 1 ELSE 0 END) AS in_progress,
            SUM(CASE WHEN status    = "Resolved"    THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN priority  = "High"        THEN 1 ELSE 0 END) AS high,
            SUM(CASE WHEN priority  = "Medium"      THEN 1 ELSE 0 END) AS medium,
            SUM(CASE WHEN priority  = "Low"         THEN 1 ELSE 0 END) AS low
        FROM tickets
    ''').fetchone()
    conn.close()

    return jsonify({'success': True, 'stats': dict(row)})


# ─── Entry Point ─────────────────────────────────────────────────────────────

if __name__ == '__main__':
    init_db()
    print("🚀 Ticket Management System running at http://127.0.0.1:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
