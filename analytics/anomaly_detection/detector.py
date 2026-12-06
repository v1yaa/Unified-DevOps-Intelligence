import numpy as np
import pandas as pd
from typing import List, Dict, Any
import logging

logger = logging.getLogger(__name__)


class AnomalyDetector:
    """Detects anomalies in time-series metrics using the Z-score method."""

    SEVERITY_THRESHOLDS = {
        "low": (2.5, 3.0),
        "medium": (3.0, 3.5),
        "high": (3.5, 4.0),
        "critical": (4.0, float("inf")),
    }

    def __init__(self, threshold: float = 2.5):
        self.threshold = threshold
        self.anomalies: List[Dict[str, Any]] = []

    # ------------------------------------------------------------------
    # Core detection
    # ------------------------------------------------------------------

    def detect_zscore(
        self, df: pd.DataFrame, columns: List[str]
    ) -> pd.DataFrame:
        """
        Detect anomalies using Z-score method.

        Z = (X - mean) / std
        A row is flagged as anomalous when |Z| > threshold for ANY column.

        Returns:
            df copy with added columns:
              - ``<col>_zscore`` for every analysed column
              - ``is_anomaly``  (bool)
        """
        result = df.copy()
        result["is_anomaly"] = False

        for col in columns:
            if col not in result.columns:
                logger.warning("Column %s not found — skipping", col)
                continue

            series = result[col].copy()
            mean = series.mean()
            std = series.std()

            if std == 0 or np.isnan(std):
                result[f"{col}_zscore"] = 0.0
                continue

            z_scores = (series - mean) / std
            result[f"{col}_zscore"] = z_scores
            result["is_anomaly"] = result["is_anomaly"] | (z_scores.abs() > self.threshold)

        # Build the anomaly list
        anomaly_rows = result[result["is_anomaly"]].copy()
        self.anomalies = []

        for _, row in anomaly_rows.iterrows():
            ts = str(row.get("timestamp", ""))
            for col in columns:
                z_col = f"{col}_zscore"
                if z_col not in row:
                    continue
                z = float(row[z_col])
                if abs(z) > self.threshold:
                    self.anomalies.append(
                        {
                            "timestamp": ts,
                            "metric": col,
                            "value": float(row[col]) if col in row else None,
                            "z_score": round(z, 4),
                            "severity": self.classify_severity(abs(z)),
                        }
                    )

        return result

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def classify_severity(self, z_score: float) -> str:
        """Return severity label: low / medium / high / critical."""
        abs_z = abs(z_score)
        for severity, (lo, hi) in self.SEVERITY_THRESHOLDS.items():
            if lo <= abs_z < hi:
                return severity
        return "critical"

    def get_anomaly_summary(self) -> Dict[str, int]:
        """Return count of anomalies by severity."""
        summary: Dict[str, int] = {
            "low": 0,
            "medium": 0,
            "high": 0,
            "critical": 0,
            "total": len(self.anomalies),
        }
        for anomaly in self.anomalies:
            sev = anomaly.get("severity", "low")
            if sev in summary:
                summary[sev] += 1
        return summary

    def get_anomalies(self) -> List[Dict[str, Any]]:
        """Return the full anomaly list from the last detection run."""
        return self.anomalies
