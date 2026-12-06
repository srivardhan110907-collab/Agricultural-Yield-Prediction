import pandas as pd
import joblib
import json
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# -----------------------------------
# 1. Initialize FastAPI
# -----------------------------------

app = FastAPI(
    title="Agricultural Yield Prediction API",
    description="Predict crop yield using a trained Random Forest model.",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "https://agricultural-yield-frontend-6fsm.onrender.com"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
# -----------------------------------
# 2. Load trained model
# -----------------------------------

MODEL_PATH = "models/random_forest_small.pkl"
MAPPING_PATH = "outputs/category_mappings.json"

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if not os.path.exists(MAPPING_PATH):
    raise FileNotFoundError(f"Mappings not found: {MAPPING_PATH}")

model = joblib.load(MODEL_PATH)

with open(MAPPING_PATH, "r") as file:
    mappings = json.load(file)

area_mapping = mappings["area_mapping"]
item_mapping = mappings["item_mapping"]

# -----------------------------------
# 3. Define input data
# -----------------------------------

class PredictionInput(BaseModel):
    area: str
    crop: str
    year: int = Field(ge=1961, le=2024)
    area_harvested: float = Field(gt=0)


# -----------------------------------
# 4. Home endpoint
# -----------------------------------

@app.get("/")
def home():
    return {
        "message": "Agricultural Yield Prediction API is running!",
        "docs": "/docs",
        "prediction_endpoint": "/predict"
    }


# -----------------------------------
# 5. Health check endpoint
# -----------------------------------

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "model": "Random Forest",
        "model_loaded": model is not None
    }


# -----------------------------------
# 6. Get available areas
# -----------------------------------

@app.get("/areas")
def get_areas():
    return {
        "total_areas": len(area_mapping),
        "areas": list(area_mapping.keys())
    }


# -----------------------------------
# 7. Get available crops
# -----------------------------------

@app.get("/crops")
def get_crops():
    return {
        "total_crops": len(item_mapping),
        "crops": list(item_mapping.keys())
    }


# -----------------------------------
# 8. Predict crop yield
# -----------------------------------

@app.post("/predict")
def predict_yield(data: PredictionInput):

    # Check whether area exists
    if data.area not in area_mapping:
        raise HTTPException(
            status_code=400,
            detail="Area not found. Check the available areas using /areas."
        )

    # Check whether crop exists
    if data.crop not in item_mapping:
        raise HTTPException(
            status_code=400,
            detail="Crop not found. Check the available crops using /crops."
        )

    # Convert names into the original numerical codes
    area_encoded = area_mapping[data.area]
    item_encoded = item_mapping[data.crop]

    # Calculate decade
    decade = (data.year // 10) * 10

    # Prepare model input
    input_data = pd.DataFrame([{
        "Area_Encoded": area_encoded,
        "Item_Encoded": item_encoded,
        "Year": data.year,
        "Decade": decade,
        "Area_Harvested": data.area_harvested
    }])

    # Generate prediction
    prediction = model.predict(input_data)[0]

    return {
        "area": data.area,
        "crop": data.crop,
        "year": data.year,
        "area_harvested_ha": data.area_harvested,
        "predicted_yield_kg_per_ha": round(float(prediction), 2),
        "model": "Random Forest"
    }

