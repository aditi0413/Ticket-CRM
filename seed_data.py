"""
seed_data.py — Populate the database with sample tickets for demo purposes.
Run AFTER starting the app at least once (so the DB is initialized).

Usage:
    python seed_data.py
"""

import sqlite3, os
from datetime import datetime, timedelta
import random

DB_PATH = os.path.join(os.path.dirname(__file__), 'database', 'tickets.db')

SAMPLE_TICKETS = [
    {
        "name": "Priya Sharma",
        "email": "priya@acmecorp.com",
        "issue": "Unable to reset password. The reset email is not arriving despite multiple attempts. Checked spam folder.",
        "priority": "High",
        "status": "Pending",
        "category": "Account",
    },
    {
        "name": "Rahul Verma",
        "email": "rahul.v@startup.io",
        "issue": "Invoice #INV-2024-089 shows incorrect GST amount. Billed 18% instead of 12%.",
        "priority": "High",
        "status": "In Progress",
        "category": "Billing",
    },
    {
        "name": "Anita Desai",
        "email": "anita@example.com",
        "issue": "Dashboard charts are not rendering in Firefox 124. Works fine in Chrome.",
        "priority": "Medium",
        "status": "Pending",
        "category": "Bug Report",
    },
    {
        "name": "Karan Mehta",
        "email": "karan.mehta@corp.net",
        "issue": "API rate limit seems lower than documented. Getting 429 errors after ~80 requests/min, not 100.",
        "priority": "Medium",
        "status": "In Progress",
        "category": "Technical",
    },
    {
        "name": "Sunita Patel",
        "email": "sunita.p@webmail.com",
        "issue": "Would love a dark mode option in the mobile app. Current white background is too bright at night.",
        "priority": "Low",
        "status": "Pending",
        "category": "Feature Request",
    },
    {
        "name": "Deepak Nair",
        "email": "d.nair@company.co.in",
        "issue": "Export to CSV is missing the 'Category' column. All other columns export correctly.",
        "priority": "Low",
        "status": "Resolved",
        "category": "Bug Report",
    },
    {
        "name": "Meera Iyer",
        "email": "meera@brandstudio.com",
        "issue": "Two-factor authentication code expired before I could enter it. Session timeout seems too short.",
        "priority": "High",
        "status": "Resolved",
        "category": "Account",
    },
    {
        "name": "Arjun Kapoor",
        "email": "arjun.k@enterprise.in",
        "issue": "Bulk import fails silently when CSV has more than 500 rows. No error message is shown.",
        "priority": "High",
        "status": "Pending",
        "category": "Technical",
    },
    {
        "name": "Lakshmi Rao",
        "email": "lakshmi.rao@business.com",
        "issue": "Notification emails have broken image links. The company logo shows as a broken icon.",
        "priority": "Low",
        "status": "In Progress",
        "category": "General",
    },
    {
        "name": "Vikram Singh",
        "email": "vikram@techfirm.com",
        "issue": "Team member cannot be removed from workspace even by the workspace admin. Permission issue?",
        "priority": "Medium",
        "status": "Pending",
        "category": "Account",
    },
]


def seed():
    if not os.path.exists(DB_PATH):
        print("❌  Database not found. Please run `python app.py` first to initialize it.")
        return

    conn = sqlite3.connect(DB_PATH)

    # Check if already seeded
    count = conn.execute('SELECT COUNT(*) FROM tickets').fetchone()[0]
    if count > 0:
        print(f"ℹ️  Database already has {count} ticket(s). Skipping seed.")
        conn.close()
        return

    base_time = datetime.now() - timedelta(days=7)

    for i, ticket in enumerate(SAMPLE_TICKETS):
        offset    = timedelta(hours=random.randint(0, 150))
        created   = (base_time + offset).strftime('%Y-%m-%d %H:%M:%S')
        updated   = (base_time + offset + timedelta(hours=random.randint(0, 24))).strftime('%Y-%m-%d %H:%M:%S')

        conn.execute(
            '''INSERT INTO tickets (name, email, issue, priority, status, category, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
            (ticket['name'], ticket['email'], ticket['issue'],
             ticket['priority'], ticket['status'], ticket['category'],
             created, updated)
        )

    conn.commit()
    conn.close()
    print(f"✅  Seeded {len(SAMPLE_TICKETS)} sample tickets successfully!")


if __name__ == '__main__':
    seed()
