import os
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE_DIR, "indonesia_mbg_nationwide_enriched_2026-selected-columns.csv")
MODELS_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

df = pd.read_csv(CSV_PATH)

features = ["delivery_distance_km", "delivery_transport_mode", "regional_cluster"]
target = "transit_time_minutes"

df_clean = df[features + [target]].dropna().copy()
X = df_clean[features]
y = df_clean[target]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

preprocessor = ColumnTransformer(
    transformers=[
        ("num", StandardScaler(), ["delivery_distance_km"]),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["delivery_transport_mode", "regional_cluster"]),
    ]
)

gb_model = GradientBoostingRegressor(
    n_estimators=100,
    learning_rate=0.1,
    max_depth=3,
    random_state=42
)

pipeline = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        ("model", gb_model),
    ]
)

pipeline.fit(X_train, y_train)
y_pred = pipeline.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
rmse = root_mean_squared_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print(f"Evaluasi Test Set -> MAE: {mae:.2f} menit | RMSE: {rmse:.2f} menit | R2: {r2:.4f}")

# Simpan pipeline lengkap & komponen terpisah dengan scikit-learn versi lokal saat ini
joblib.dump(pipeline, os.path.join(MODELS_DIR, "pipeline_mbg_lengkap.pkl"))
preprocessor_fitted = pipeline.named_steps["preprocessor"]
model_fitted = pipeline.named_steps["model"]
joblib.dump(preprocessor_fitted, os.path.join(MODELS_DIR, "preprocessor_mbg.pkl"))
joblib.dump(model_fitted, os.path.join(MODELS_DIR, "model_mbg_best.pkl"))

print("Berhasil menimpa file .pkl di folder models/ sesuai versi scikit-learn lokal!")