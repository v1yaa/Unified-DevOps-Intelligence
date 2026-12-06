import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

METRICS = [
    "cpu_usage",
    "memory_usage",
    "response_time",
    "request_count",
    "error_rate",
    "availability",
]


class DataProcessor:
    """Loads, cleans, and analyses performance_metrics.csv."""

    def __init__(self, data_path: str):
        self.data_path = Path(data_path)
        self.df: pd.DataFrame | None = None

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def load_data(self) -> pd.DataFrame:
        """Load and validate CSV data."""
        if not self.data_path.exists():
            raise FileNotFoundError(f"Data file not found: {self.data_path}")

        df = pd.read_csv(self.data_path)

        required_cols = {"timestamp"} | set(METRICS)
        missing = required_cols - set(df.columns)
        if missing:
            raise ValueError(f"CSV is missing columns: {missing}")

        self.df = df
        logger.info("Loaded %d rows from %s", len(df), self.data_path)
        return self.df

    def clean_data(self) -> pd.DataFrame:
        """Remove nulls, fix types, sort by timestamp."""
        if self.df is None:
            self.load_data()

        df = self.df.copy()

        # Parse timestamps
        df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
        df = df.dropna(subset=["timestamp"])

        # Coerce metric columns to numeric
        for col in METRICS:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors="coerce")

        # Drop rows where ALL metrics are NaN
        df = df.dropna(subset=METRICS, how="all")

        # Sort chronologically
        df = df.sort_values("timestamp").reset_index(drop=True)

        self.df = df
        return self.df

    def calculate_statistics(self) -> dict:
        """Return dict of descriptive stats per metric."""
        if self.df is None:
            self.clean_data()

        stats: dict = {}
        for metric in METRICS:
            if metric not in self.df.columns:
                continue
            series = self.df[metric].dropna()
            stats[metric] = {
                "mean": float(series.mean()),
                "median": float(series.median()),
                "std": float(series.std()),
                "min": float(series.min()),
                "max": float(series.max()),
                "percentile_25": float(np.percentile(series, 25)),
                "percentile_75": float(np.percentile(series, 75)),
                "percentile_95": float(np.percentile(series, 95)),
                "count": int(series.count()),
            }
        return stats

    def get_time_series(self, metric: str, resample: str = "1H") -> list[dict]:
        """Return time-series data resampled by the given frequency."""
        if self.df is None:
            self.clean_data()

        if metric not in self.df.columns:
            raise ValueError(f"Unknown metric: {metric}")

        ts = (
            self.df.set_index("timestamp")[metric]
            .resample(resample)
            .mean()
            .dropna()
            .reset_index()
        )
        return [
            {
                "timestamp": str(row["timestamp"]),
                "value": float(row[metric]) if not np.isnan(row[metric]) else None,
            }
            for _, row in ts.iterrows()
        ]

    def get_dataframe(self) -> pd.DataFrame:
        """Return the cleaned dataframe, loading if necessary."""
        if self.df is None:
            self.clean_data()
        return self.df
