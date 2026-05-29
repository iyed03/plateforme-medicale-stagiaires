"""Aperçu rapide des comptes dans medical_platform.db"""
import sqlite3
from pathlib import Path

DB = Path(__file__).resolve().parents[1] / "medical_platform.db"

def main():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    print("=== TABLES ===")
    for row in cur.fetchall():
        print(f"  - {row['name']}")

    cur.execute("""
        SELECT id, email, full_name, role, medical_specialty,
               mission_start_date, mission_end_date, is_active, created_at
        FROM users
        ORDER BY role, id
    """)
    rows = cur.fetchall()
    print(f"\n=== COMPTES ({len(rows)}) ===\n")
    for row in rows:
        print(f"ID {row['id']} | {row['role']:10} | {row['full_name']}")
        print(f"       Email: {row['email']}")
        print(f"       Spécialité: {row['medical_specialty'] or '-'}")
        print(f"       Mission: {row['mission_start_date'] or '-'} -> {row['mission_end_date'] or '-'}")
        print(f"       Actif: {row['is_active']} | Créé: {row['created_at']}")
        print()

    conn.close()

if __name__ == "__main__":
    main()
