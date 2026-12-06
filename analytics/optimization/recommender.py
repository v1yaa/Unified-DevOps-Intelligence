from typing import Any, Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Default WSM weights for the deployment-option scorer
# ---------------------------------------------------------------------------
DEFAULT_WEIGHTS: Dict[str, float] = {
    "cpuUtilization": 0.25,       # lower is better → inverted
    "memoryUtilization": 0.20,    # lower is better → inverted
    "responseTime": 0.20,         # lower is better → inverted
    "errorRate": 0.15,            # lower is better → inverted
    "resourceAvailability": 0.10, # higher is better
    "deploymentReliability": 0.10,# higher is better
}

# Criteria where a LOWER raw value means BETTER performance
LOWER_IS_BETTER = {
    "cpuUtilization",
    "memoryUtilization",
    "responseTime",
    "errorRate",
}


class PerformanceRecommender:
    """
    Rule-based recommendation engine backed by descriptive statistics.

    Parameters
    ----------
    stats : dict
        Output of ``DataProcessor.calculate_statistics()``:
        ``{metric: {mean, median, std, min, max, ...}}``.
    """

    def __init__(self, stats: Dict[str, Dict[str, float]]):
        self.stats = stats

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def generate_recommendations(self) -> List[Dict[str, Any]]:
        """
        Rule-based recommendation engine.

        Returns list of recommendations ordered by priority (1 = highest).
        Each entry:  {priority, category, issue, recommendation, action, metric, value}
        """
        recommendations: List[Dict[str, Any]] = []
        priority = 1

        avg_cpu = self._avg("cpu_usage")
        avg_mem = self._avg("memory_usage")
        avg_rt = self._avg("response_time")
        avg_err = self._avg("error_rate")
        avg_avail = self._avg("availability")

        # --- CPU ---
        if avg_cpu is not None:
            if avg_cpu > 85:
                recommendations.append(
                    self._rec(
                        priority,
                        "Infrastructure",
                        f"Critical CPU utilisation ({avg_cpu:.1f}%)",
                        "Scale out horizontally immediately",
                        "Add more application instances / nodes",
                        "cpu_usage",
                        avg_cpu,
                    )
                )
                priority += 1
            elif avg_cpu > 70:
                recommendations.append(
                    self._rec(
                        priority,
                        "Infrastructure",
                        f"High CPU utilisation ({avg_cpu:.1f}%)",
                        "Scale out horizontally",
                        "Add 2–4 more application pods or VMs",
                        "cpu_usage",
                        avg_cpu,
                    )
                )
                priority += 1

        # --- Memory ---
        if avg_mem is not None:
            if avg_mem > 90:
                recommendations.append(
                    self._rec(
                        priority,
                        "Infrastructure",
                        f"Critical memory utilisation ({avg_mem:.1f}%)",
                        "Increase memory allocation urgently",
                        "Double memory limit for application containers",
                        "memory_usage",
                        avg_mem,
                    )
                )
                priority += 1
            elif avg_mem > 80:
                recommendations.append(
                    self._rec(
                        priority,
                        "Infrastructure",
                        f"High memory utilisation ({avg_mem:.1f}%)",
                        "Increase memory allocation",
                        "Raise container memory limits by 50%",
                        "memory_usage",
                        avg_mem,
                    )
                )
                priority += 1

        # --- Response time ---
        if avg_rt is not None:
            if avg_rt > 1000:
                recommendations.append(
                    self._rec(
                        priority,
                        "Performance",
                        f"Very high average response time ({avg_rt:.0f} ms)",
                        "Optimize database queries and add caching layers",
                        "Profile slow queries; add Redis/Memcached; use CDN for static assets",
                        "response_time",
                        avg_rt,
                    )
                )
                priority += 1
            elif avg_rt > 500:
                recommendations.append(
                    self._rec(
                        priority,
                        "Performance",
                        f"Elevated average response time ({avg_rt:.0f} ms)",
                        "Optimize database queries or add caching",
                        "Review N+1 queries; add index; introduce read replica",
                        "response_time",
                        avg_rt,
                    )
                )
                priority += 1

        # --- Error rate ---
        if avg_err is not None:
            if avg_err > 10:
                recommendations.append(
                    self._rec(
                        priority,
                        "Reliability",
                        f"Critical error rate ({avg_err:.2f}%)",
                        "Investigate error sources in logs immediately",
                        "Trigger incident response; review error log stream; rollback if needed",
                        "error_rate",
                        avg_err,
                    )
                )
                priority += 1
            elif avg_err > 5:
                recommendations.append(
                    self._rec(
                        priority,
                        "Reliability",
                        f"High error rate ({avg_err:.2f}%)",
                        "Investigate error sources in logs",
                        "Check application logs and exception tracker; identify top error codes",
                        "error_rate",
                        avg_err,
                    )
                )
                priority += 1

        # --- Availability ---
        if avg_avail is not None and avg_avail < 99.0:
            recommendations.append(
                self._rec(
                    priority,
                    "Reliability",
                    f"Below-target availability ({avg_avail:.2f}%)",
                    "Implement redundancy and automatic failover",
                    "Add health-check probes; configure auto-restart; review SLA",
                    "availability",
                    avg_avail,
                )
            )
            priority += 1

        if not recommendations:
            recommendations.append(
                {
                    "priority": 1,
                    "category": "General",
                    "issue": "All metrics within normal range",
                    "recommendation": "No immediate action required",
                    "action": "Continue monitoring; review weekly",
                    "metric": None,
                    "value": None,
                }
            )

        return recommendations

    def wsm_deployment_score(
        self,
        options: List[Dict[str, Any]],
        weights: Optional[Dict[str, float]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Weighted Sum Model — rank deployment options by score.

        Parameters
        ----------
        options : list of dicts
            Each option must have a ``name`` key plus numeric criterion values
            matching the weight keys (see ``DEFAULT_WEIGHTS``).
        weights : dict, optional
            Custom weights that override ``DEFAULT_WEIGHTS``.  Must sum to ~1.

        Returns
        -------
        List of dicts sorted by score descending:
            {name, score, rank, normalised_values, weighted_scores}
        """
        w = {**DEFAULT_WEIGHTS, **(weights or {})}
        criteria = list(w.keys())

        if not options:
            return []

        # Collect raw values per criterion
        raw: Dict[str, List[float]] = {c: [] for c in criteria}
        for opt in options:
            for c in criteria:
                raw[c].append(float(opt.get(c, 0.0)))

        # Min-max normalise per criterion
        norm: Dict[str, List[float]] = {}
        for c in criteria:
            vals = raw[c]
            lo, hi = min(vals), max(vals)
            span = hi - lo if hi != lo else 1.0
            if c in LOWER_IS_BETTER:
                # Invert: best (lowest) → 1.0
                norm[c] = [(hi - v) / span for v in vals]
            else:
                norm[c] = [(v - lo) / span for v in vals]

        # Compute WSM scores
        scored = []
        for idx, opt in enumerate(options):
            norm_vals = {c: norm[c][idx] for c in criteria}
            weighted = {c: w[c] * norm_vals[c] for c in criteria}
            score = sum(weighted.values())
            scored.append(
                {
                    "name": opt.get("name", f"Option {idx + 1}"),
                    "score": round(score, 6),
                    "normalised_values": {c: round(v, 4) for c, v in norm_vals.items()},
                    "weighted_scores": {c: round(v, 6) for c, v in weighted.items()},
                }
            )

        # Rank highest score first
        scored.sort(key=lambda x: x["score"], reverse=True)
        for rank, item in enumerate(scored, start=1):
            item["rank"] = rank

        return scored

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _avg(self, metric: str) -> Optional[float]:
        entry = self.stats.get(metric)
        if not entry:
            return None
        return entry.get("mean")

    @staticmethod
    def _rec(
        priority: int,
        category: str,
        issue: str,
        recommendation: str,
        action: str,
        metric: Optional[str],
        value: Optional[float],
    ) -> Dict[str, Any]:
        return {
            "priority": priority,
            "category": category,
            "issue": issue,
            "recommendation": recommendation,
            "action": action,
            "metric": metric,
            "value": round(value, 4) if value is not None else None,
        }
