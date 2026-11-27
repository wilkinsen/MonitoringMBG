from datetime import datetime
import sqlite3

DB_NAME = "mbg_transit.db"


def get_connection():
  conn = sqlite3.connect(DB_NAME)
  conn.row_factory = sqlite3.Row
  return conn


def init_db():
  with get_connection() as conn:
    conn.execute("""
            CREATE TABLE IF NOT EXISTS prediksi_mbg (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                delivery_distance_km REAL NOT NULL,
                delivery_transport_mode TEXT NOT NULL,
                regional_cluster TEXT NOT NULL,
                predicted_transit_time REAL NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
    conn.commit()


def simpan_prediksi(
    delivery_distance_km,
    delivery_transport_mode,
    regional_cluster,
    predicted_transit_time,
):
  created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
  with get_connection() as conn:
    cursor = conn.execute(
        """
            INSERT INTO prediksi_mbg (
                delivery_distance_km,
                delivery_transport_mode,
                regional_cluster,
                predicted_transit_time,
                created_at
            ) VALUES (?, ?, ?, ?, ?)
            """,
        (
            float(delivery_distance_km),
            str(delivery_transport_mode),
            str(regional_cluster),
            float(predicted_transit_time),
            created_at,
        ),
    )
    conn.commit()
    return cursor.lastrowid


def ambil_semua_prediksi():
  with get_connection() as conn:
    rows = conn.execute("""
            SELECT id, delivery_distance_km, delivery_transport_mode,
                   regional_cluster, predicted_transit_time, created_at
            FROM prediksi_mbg
            ORDER BY id DESC
        """).fetchall()
  return [dict(row) for row in rows]