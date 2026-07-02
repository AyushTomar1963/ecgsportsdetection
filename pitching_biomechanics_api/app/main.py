from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.data.pull_statcast import get_pitcher_data
from app.features.wavelet_features import extract_season_features
from app.models.risk_model import PipelineConfig, evaluate_risk

STATIC_DIR = Path(__file__).parent / "static"
FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"

app = FastAPI(title="Pitching Biomechanics Risk API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="frontend-assets")

@app.get("/health")
def health_check():
    return {"status": "operational", "model": "DWT-MAD-v1"}

@app.get("/config")
def get_default_config():
    return PipelineConfig().model_dump()

@app.get("/pitcher/{player_id}/risk")
def get_pitcher_risk(
    player_id: int,
    start_date: str,
    end_date: str,
    config: PipelineConfig = Depends(),
):
    """
    End-to-end pipeline: Fetch -> Extract Wavelets -> Score Risk
    """
    try:
        raw_df = get_pitcher_data(player_id, start_date, end_date)
        if raw_df.empty:
            raise HTTPException(status_code=404, detail="No pitch data found for given parameters.")

        features_df = extract_season_features(raw_df, config)
        risk_df = evaluate_risk(features_df, config)

        if risk_df.empty:
            return {
                "player_id": player_id,
                "message": "Not enough outings to establish baseline (minimum 6 required)."
            }

        return risk_df.to_dict(orient="records")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def serve_frontend():
    if FRONTEND_DIST.exists():
        return FileResponse(FRONTEND_DIST / "index.html")
    return FileResponse(STATIC_DIR / "index.html")
