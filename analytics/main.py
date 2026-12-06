"""
Unified-DevOps-Intelligence — Analytics Service
FastAPI application exposing performance analytics endpoints.
"""

from __future__ import annotations

import logging
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import uvicorn
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from scipy import stats as scipy_stats

# ---------------------------------------------------------------------------
# Local modules
# ---------------------------------------------------------------------------
sys.path.insert(0, str(Path(__file__).parent))
from anomaly_detection.detector import AnomalyDetector
from optimization.recommender import PerformanceRecommender
from processing.data_processor import DataProcessor

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("analytics")

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
DATA_PATH = os.getenv("DATA_PATH", "./data/performance_metrics.csv")
PORT = int(os.getenv("PORT", "8000"))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/devops-platform")

METRICS = [
    "cpu_usage",
    "memory_usage",
    "response_time",
    "request_count",
    "error_rate",
    "availability",
]

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Unified-DevOps-Intelligence Analytics",
    description="Python analytics engine for the DevOps platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# In-memory cache
# ---------------------------------------------------------------------------
_cache: Dict[str, Any] = {
    "last_analysis": None,
    "last_anomalies": [],
    "last_stats": {},
    "last_run_at": None,
}


# ---------------------------------------------------------------------------
# MongoDB (optional)
# ---------------------------------------------------------------------------
def _get_mongo_collection(collection_name: str):
    """Return a pymongo collection or None if unavailable."""
    try:
        from pymongo import MongoClient  # type: ignore

        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
        client.admin.command("ping")
        db = client["devops-platform"]
        return db[collection_name]
    except Exception as exc:
        logger.warning("MongoDB not available: %s", exc)
        return None


# ---------------------------------------------------------------------------
# Helper — trend detection via linear regression
# ---------------------------------------------------------------------------
def _detect_trends(df: pd.DataFrame) -> Dict[str, str]:
    """Use linear regression on timestamp index vs each metric."""
    trends: Dict[str, str] = {}
    x = np.arange(len(df))
    for metric in METRICS:
        if metric not in df.columns:
            continue
        y = df[metric].values
        mask = ~np.isnan(y)
        if mask.sum() < 2:
            trends[metric] = "stable"
            continue
        slope, _, _, p_value, _ = scipy_stats.linregress(x[mask], y[mask])
        if p_value > 0.05:
            trends[metric] = "stable"
        elif slope > 0:
            trends[metric] = "increasing"
        else:
            trends[metric] = "decreasing"
    return trends


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.get("/health")
def health():
    """Service health check."""
    return {
        "status": "healthy",
        "service": "analytics",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/analytics/process")
def process_analytics(background_tasks: BackgroundTasks):
    """
    Main analytics endpoint.
    Loads CSV → cleans → statistics → anomaly detection → trends →
    recommendations → (optional) MongoDB storage → returns full JSON.
    """
    # 1. Load & clean
    processor = DataProcessor(DATA_PATH)
    try:
        processor.load_data()
        processor.clean_data()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Data load error: {exc}")

    df = processor.get_dataframe()

    # 2. Statistics
    stats = processor.calculate_statistics()

    # 3. Anomaly detection
    detector = AnomalyDetector(threshold=2.5)
    _ = detector.detect_zscore(df, METRICS)
    anomalies = detector.get_anomalies()
    anomaly_summary = detector.get_anomaly_summary()

    # 4. Trends
    trends = _detect_trends(df)

    # 5. Recommendations
    recommender = PerformanceRecommender(stats)
    recommendations = recommender.generate_recommendations()

    # 6. Build result
    result = {
        "processed_at": datetime.now(timezone.utc).isoformat(),
        "row_count": len(df),
        "statistics": stats,
        "anomalies": anomalies,
        "anomaly_summary": anomaly_summary,
        "trends": trends,
        "recommendations": recommendations,
    }

    # 7. Cache
    _cache["last_analysis"] = result
    _cache["last_anomalies"] = anomalies
    _cache["last_stats"] = stats
    _cache["last_run_at"] = result["processed_at"]

    # 8. Store to MongoDB in background (non-blocking)
    def _store(data: Dict[str, Any]):
        col = _get_mongo_collection("analytics_results")
        if col is not None:
            try:
                col.insert_one({**data, "_inserted_at": datetime.now(timezone.utc)})
                logger.info("Analytics result stored in MongoDB")
            except Exception as exc:
                logger.warning("Failed to store to MongoDB: %s", exc)

    background_tasks.add_task(_store, result)

    return result


@app.get("/api/analytics/anomalies")
def get_anomalies():
    """Return cached anomalies from the last /process run."""
    return {
        "anomalies": _cache["last_anomalies"],
        "count": len(_cache["last_anomalies"]),
        "last_run_at": _cache["last_run_at"],
    }


@app.post("/api/analytics/recommendations")
def get_recommendations():
    """
    Generate optimization recommendations based on current metric averages.
    Uses cached stats if available, otherwise runs a quick load.
    """
    stats = _cache["last_stats"]

    if not stats:
        # Quick load
        processor = DataProcessor(DATA_PATH)
        try:
            processor.load_data()
            processor.clean_data()
            stats = processor.calculate_statistics()
            _cache["last_stats"] = stats
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc))

    recommender = PerformanceRecommender(stats)
    recommendations = recommender.generate_recommendations()
    return {"recommendations": recommendations, "generated_at": datetime.now(timezone.utc).isoformat()}


@app.get("/api/analytics/summary")
def get_summary():
    """Return quick stats without full processing."""
    processor = DataProcessor(DATA_PATH)
    try:
        processor.load_data()
        processor.clean_data()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    df = processor.get_dataframe()
    stats = processor.calculate_statistics()

    summary: Dict[str, Any] = {
        "row_count": len(df),
        "time_range": {
            "start": str(df["timestamp"].min()),
            "end": str(df["timestamp"].max()),
        },
        "metrics": {},
    }

    for metric in METRICS:
        if metric in stats:
            summary["metrics"][metric] = {
                "mean": round(stats[metric]["mean"], 4),
                "max": round(stats[metric]["max"], 4),
                "min": round(stats[metric]["min"], 4),
            }

    return summary


@app.post("/api/analytics/generate-report")
def generate_report():
    """
    Generate a full report JSON: statistics + anomalies + trends +
    recommendations.  Runs a fresh analysis every time.
    """
    processor = DataProcessor(DATA_PATH)
    try:
        processor.load_data()
        processor.clean_data()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    df = processor.get_dataframe()
    stats = processor.calculate_statistics()

    detector = AnomalyDetector(threshold=2.5)
    detector.detect_zscore(df, METRICS)
    anomalies = detector.get_anomalies()
    anomaly_summary = detector.get_anomaly_summary()

    trends = _detect_trends(df)

    recommender = PerformanceRecommender(stats)
    recommendations = recommender.generate_recommendations()

    report = {
        "report_generated_at": datetime.now(timezone.utc).isoformat(),
        "metadata": {
            "service": "analytics",
            "data_path": DATA_PATH,
            "row_count": len(df),
            "time_range": {
                "start": str(df["timestamp"].min()),
                "end": str(df["timestamp"].max()),
            },
        },
        "statistics": stats,
        "anomalies": {
            "summary": anomaly_summary,
            "records": anomalies,
        },
        "trends": trends,
        "recommendations": recommendations,
        "time_series": {
            metric: processor.get_time_series(metric) for metric in METRICS
        },
    }

    return report


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=False)
