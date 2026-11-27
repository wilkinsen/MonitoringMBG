from datetime import datetime
import glob
import os
import pickle
from typing import Optional

import joblib
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

DATABASE_URL = os.environ.get("DATABASE_URL")


def get_db_conn():
    if not DATABASE_URL:
        return None
    return psycopg2.connect(DATABASE_URL, sslmode="require")


def init_db():
    conn = get_db_conn()
    if not conn:
        return
    try:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS simulation_history (
                    id SERIAL PRIMARY KEY,
                    city_name VARCHAR(120) NOT NULL,
                    regional_cluster VARCHAR(120) NOT NULL,
                    transport_mode VARCHAR(120) NOT NULL,
                    route_type VARCHAR(50) NOT NULL,
                    distance_km NUMERIC(6,2) NOT NULL,
                    speed_kmh NUMERIC(6,2) NOT NULL,
                    transit_time_minutes NUMERIC(7,2) NOT NULL,
                    status_riwayat VARCHAR(60) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)
        conn.commit()
    except Exception as e:
        print(f"[DB init warning] {e}")
    finally:
        conn.close()


init_db()


def save_simulation_to_db(
    city_name: str,
    regional_cluster: str,
    transport_mode: str,
    route_type: str,
    distance_km: float,
    speed_kmh: float,
    transit_time_minutes: float,
    status_riwayat: str,
):
    conn = get_db_conn()
    if not conn:
        return
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO simulation_history (
                    city_name, regional_cluster, transport_mode, route_type,
                    distance_km, speed_kmh, transit_time_minutes, status_riwayat
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    city_name,
                    regional_cluster,
                    transport_mode,
                    route_type,
                    float(distance_km),
                    float(speed_kmh),
                    float(transit_time_minutes),
                    status_riwayat,
                ),
            )
        conn.commit()
    except Exception as e:
        print(f"[DB insert warning] {e}")
    finally:
        conn.close()


def load_ml_model():
    candidates = [
        "model_transit_mbg.pkl",
        "best_model.pkl",
        "mbg_model.pkl",
        "model.pkl",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return joblib.load(path), path
            except Exception:
                try:
                    with open(path, "rb") as f:
                        return pickle.load(f), path
                except Exception:
                    continue

    pkl_files = sorted(glob.glob("*.pkl"))
    for path in pkl_files:
        try:
            return joblib.load(path), path
        except Exception:
            try:
                with open(path, "rb") as f:
                    return pickle.load(f), path
            except Exception:
                continue
    return None, None


ml_model, loaded_model_name = load_ml_model()

MODE_PROFILES = {
    "Mobil Van Tertutup": {
        "base_speed_kmh": 32.0,
        "dataset_avg_speed_kmh": 16.9,
        "overhead_minutes": 4.5,
        "route_type": "Darat",
        "allow_custom_speed": True,
    },
    "Mobil Pickup Termal": {
        "base_speed_kmh": 28.5,
        "dataset_avg_speed_kmh": 17.9,
        "overhead_minutes": 5.0,
        "route_type": "Darat",
        "allow_custom_speed": True,
    },
    "Motor Listrik / Roda Tiga Box": {
        "base_speed_kmh": 24.5,
        "dataset_avg_speed_kmh": 17.2,
        "overhead_minutes": 2.5,
        "route_type": "Darat",
        "allow_custom_speed": True,
    },
    "Perahu Ketinting Sungai / Laut": {
        "base_speed_kmh": 13.5,
        "dataset_avg_speed_kmh": 12.0,
        "overhead_minutes": 8.0,
        "route_type": "Perairan / Laut",
        "allow_custom_speed": False,
    },
    "Jalan Kaki / Gerobak": {
        "base_speed_kmh": 5.2,
        "dataset_avg_speed_kmh": 5.0,
        "overhead_minutes": 3.0,
        "route_type": "Darat",
        "allow_custom_speed": False,
    },
}

CLUSTER_SPEED_MULTIPLIER = {
    "Jawa Metropolitan": 0.85,
    "Luar Jawa Urban": 0.95,
    "Daerah Pedesaan & Kepulauan": 0.78,
    "Wilayah 3T Perbatasan & Pedalaman": 0.62,
}

CITY_PROFILES = {
    "Jakarta Selatan": {"multiplier": 0.96, "note": "Arus komuter metropolitan padat"},
    "Kota Bandung": {"multiplier": 0.98, "note": "Kontur perbukitan & lalu lintas perkotaan"},
    "Kota Surabaya": {"multiplier": 1.04, "note": "Akses arteri datar & koridor distribusi lancar"},
    "Kota Bekasi": {"multiplier": 0.94, "note": "Kepadatan jalur industri & pemukiman"},
    "Kota Medan": {"multiplier": 0.98, "note": "Koridor utama Medan – Sunggal"},
    "Kota Makassar": {"multiplier": 1.02, "note": "Akses urban pesisir & jalur utama kota"},
    "Kota Palembang": {"multiplier": 1.00, "note": "Jalur lintas jembatan & koridor sungai"},
    "Kota Balikpapan": {"multiplier": 0.97, "note": "Kontur jalan berbukit kawasan pesisir"},
    "Kab. Lombok Tengah": {"multiplier": 1.01, "note": "Jalan kabupaten penghubung kecamatan"},
    "Kab. Banyuwangi": {"multiplier": 1.03, "note": "Koridor agraris & pesisir timur Jawa"},
    "Kab. Sumenep (Madura)": {"multiplier": 0.95, "note": "Akses kepulauan & jalan pesisir Madura"},
    "Kab. Kupang": {"multiplier": 0.94, "note": "Topografi perbukitan & jalur lintas Timor"},
    "Jayapura – Keerom (Papua)": {"multiplier": 0.98, "note": "Koridor darat perbatasan Abepura – Keerom"},
    "Kab. Merauke (Papua Selatan)": {"multiplier": 0.96, "note": "Jalur dataran rendah & sungai pedalaman"},
    "Kab. Natuna (Kep. Riau)": {"multiplier": 0.93, "note": "Pulau terluar & akses dermaga antar-pulau"},
    "Kab. Rote Ndao (NTT)": {"multiplier": 0.92, "note": "Wilayah kepulauan selatan & medan berbatu"},
}


def compute_calibrated_prediction(
    distance_km: float,
    transport_mode: str,
    regional_cluster: str,
    city_name: str = "Jakarta Selatan",
    custom_speed_kmh: Optional[float] = None,
) -> dict:
    profile = MODE_PROFILES.get(
        transport_mode,
        {
            "base_speed_kmh": 25.0,
            "dataset_avg_speed_kmh": 17.0,
            "overhead_minutes": 4.0,
            "route_type": "Darat",
            "allow_custom_speed": False,
        },
    )

    cluster_mult = CLUSTER_SPEED_MULTIPLIER.get(regional_cluster, 0.85)
    city_info = CITY_PROFILES.get(
        city_name, {"multiplier": 1.0, "note": "Kondisi rute standar wilayah"}
    )
    city_mult = city_info["multiplier"]

    use_custom_speed = (
        profile.get("allow_custom_speed", False)
        and custom_speed_kmh is not None
        and custom_speed_kmh > 0
    )

    if use_custom_speed:
        effective_speed_kmh = round(float(custom_speed_kmh), 1)
        final_minutes = round(max((distance_km / effective_speed_kmh) * 60.0, 1.0), 1)
        speed_mode_label = f"Manual ({effective_speed_kmh} km/jam)"
    else:
        agility_bonus = 1.0
        if transport_mode == "Motor Listrik / Roda Tiga Box" and regional_cluster in (
            "Jawa Metropolitan",
            "Luar Jawa Urban",
        ):
            agility_bonus = 1.08
        elif transport_mode == "Mobil Pickup Termal" and regional_cluster in (
            "Daerah Pedesaan & Kepulauan",
            "Wilayah 3T Perbatasan & Pedalaman",
        ):
            agility_bonus = 1.06

        effective_base_speed = (
            profile["base_speed_kmh"] * cluster_mult * city_mult * agility_bonus
        )
        domain_minutes = (
            profile["overhead_minutes"] + (distance_km / effective_base_speed) * 60.0
        )

        ml_raw_minutes = None
        if ml_model is not None:
            try:
                input_df = pd.DataFrame([{
                    "delivery_distance_km": float(distance_km),
                    "delivery_transport_mode": transport_mode,
                    "regional_cluster": regional_cluster,
                }])
                ml_raw_minutes = float(ml_model.predict(input_df)[0])
            except Exception:
                ml_raw_minutes = None

        if (
            ml_raw_minutes is not None
            and transport_mode != "Jalan Kaki / Gerobak"
            and distance_km <= 15.0
        ):
            ml_adjusted = ml_raw_minutes / city_mult
            final_minutes = (0.30 * ml_adjusted) + (0.70 * domain_minutes)
        else:
            final_minutes = domain_minutes

        final_minutes = round(max(final_minutes, 2.0), 1)
        effective_speed_kmh = round(distance_km / (final_minutes / 60.0), 1)
        speed_mode_label = "Kalibrasi AI"

    if final_minutes <= 30.0:
        risk_level = "Rendah"
        badge_class = "badge-low"
        status_riwayat = "Tepat Waktu"
        recommendation = (
            f"Pengiriman di {city_name} berada dalam batas aman (<30 menit). "
            "Kualitas & suhu makanan terjaga optimal."
        )
    elif final_minutes <= 50.0:
        risk_level = "Sedang"
        badge_class = "badge-medium"
        status_riwayat = "Perlu Monitoring"
        recommendation = (
            f"Durasi transit menengah (30–50 menit) di {city_name}. "
            "Pastikan wadah terisolasi tertutup rapat dan pantau titik simpul."
        )
    else:
        risk_level = "Tinggi"
        badge_class = "badge-high"
        status_riwayat = "Berpotensi Terlambat"
        recommendation = (
            f"Durasi transit tinggi (>50 menit) untuk rute {city_name}. "
            "Majukan jadwal keberangkatan dapur 30 menit lebih awal & wajib thermal box aktif."
        )

    return {
        "city_name": city_name,
        "city_note": city_info["note"],
        "transit_time_minutes": final_minutes,
        "route_type": profile["route_type"],
        "speed_kmh": effective_speed_kmh,
        "speed_mode": speed_mode_label,
        "is_custom_speed": use_custom_speed,
        "dataset_avg_speed_kmh": profile["dataset_avg_speed_kmh"],
        "risk_level": risk_level,
        "badge_class": badge_class,
        "status_riwayat": status_riwayat,
        "recommendation": recommendation,
        "model_source": loaded_model_name or "Calibrated Hybrid Engine",
        "saved_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/history", methods=["GET"])
def get_history():
    conn = get_db_conn()
    if not conn:
        return jsonify({"status": "success", "history": []})
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT id, city_name, regional_cluster, transport_mode, route_type,
                       distance_km, speed_kmh, transit_time_minutes, status_riwayat, created_at
                FROM simulation_history
                ORDER BY id DESC
                LIMIT 30
            """)
            rows = cur.fetchall()
            for r in rows:
                if r.get("created_at") is not None:
                    r["created_at"] = r["created_at"].isoformat()
            return jsonify({"status": "success", "history": rows})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500
    finally:
        conn.close()


@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True, silent=True) or {}
        distance_km = float(data.get("delivery_distance_km", 5.0))
        transport_mode = str(
            data.get("delivery_transport_mode", "Mobil Van Tertutup")
        ).strip()
        regional_cluster = str(
            data.get("regional_cluster", "Jawa Metropolitan")
        ).strip()
        city_name = str(data.get("city_name", "Jakarta Selatan")).strip()

        raw_custom_speed = data.get("custom_speed_kmh", None)
        custom_speed_kmh = None
        if raw_custom_speed not in (None, "", 0, "0"):
            custom_speed_kmh = float(raw_custom_speed)
            if custom_speed_kmh < 5 or custom_speed_kmh > 150:
                return (
                    jsonify({
                        "status": "error",
                        "message": "Kecepatan kendaraan harus antara 5 hingga 150 km/jam.",
                    }),
                    400,
                )

        if distance_km <= 0 or distance_km > 500:
            return (
                jsonify({
                    "status": "error",
                    "message": "Jarak pengiriman harus antara 0,1 hingga 500 km.",
                }),
                400,
            )

        prediction = compute_calibrated_prediction(
            distance_km,
            transport_mode,
            regional_cluster,
            city_name,
            custom_speed_kmh,
        )

        save_simulation_to_db(
            city_name=prediction["city_name"],
            regional_cluster=regional_cluster,
            transport_mode=transport_mode,
            route_type=prediction["route_type"],
            distance_km=distance_km,
            speed_kmh=prediction["speed_kmh"],
            transit_time_minutes=prediction["transit_time_minutes"],
            status_riwayat=prediction["status_riwayat"],
        )

        return jsonify({"status": "success", "prediction": prediction})
    except (TypeError, ValueError):
        return (
            jsonify({
                "status": "error",
                "message": "Format input angka tidak valid.",
            }),
            400,
        )
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)