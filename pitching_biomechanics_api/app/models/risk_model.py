import numpy as np
import pandas as pd
from pydantic import BaseModel

# Define the dynamic configuration schema
class PipelineConfig(BaseModel):
    baseline_outings: int = 5
    buffer_size: int = 15
    watch_threshold: float = 1.50
    elevated_threshold: float = 2.75

    # Feature Weights
    weight_pos_x_jitter: float = 0.15
    weight_pos_z_jitter: float = 0.15
    weight_speed_jitter: float = 0.10
    weight_ext_jitter: float = 0.10
    weight_ext_drift: float = 0.25
    weight_pos_z_drift: float = 0.15
    weight_speed_drift: float = 0.10

def calculate_modified_z_scores(current_val, baseline_series):
    median = np.median(baseline_series)
    mad = np.median(np.abs(baseline_series - median))
    if mad == 0:
        mad = 0.0001
    return 0.6745 * (current_val - median) / mad

def evaluate_risk(season_df: pd.DataFrame, config: PipelineConfig) -> pd.DataFrame:
    if len(season_df) <= config.baseline_outings:
        return pd.DataFrame()

    results = []
    baseline = season_df.head(config.baseline_outings)
    evaluation_set = season_df.tail(len(season_df) - config.baseline_outings)

    feature_weights = {
        'release_pos_x_jitter': config.weight_pos_x_jitter,
        'release_pos_z_jitter': config.weight_pos_z_jitter,
        'release_speed_jitter': config.weight_speed_jitter,
        'release_extension_jitter': config.weight_ext_jitter,
        'release_extension_drift': config.weight_ext_drift,
        'release_pos_z_drift': config.weight_pos_z_drift,
        'release_speed_drift': config.weight_speed_drift
    }

    for _, outing in evaluation_set.iterrows():
        composite_risk = 0.0

        for feature, weight in feature_weights.items():
            if feature not in outing:
                continue
            val = outing[feature]
            base_series = baseline[feature].values

            mod_z = calculate_modified_z_scores(val, base_series)
            if mod_z > 0:
                composite_risk += (mod_z * weight)

        results.append({
            'game_date': outing['game_date'],
            'pitch_count': outing['pitch_count'],
            'raw_risk_score': composite_risk
        })

    results_df = pd.DataFrame(results)
    results_df['smoothed_risk'] = results_df['raw_risk_score'].rolling(window=3, min_periods=1).mean()

    def classify_trend(score):
        if score > config.elevated_threshold: return "ELEVATED"
        if score > config.watch_threshold: return "WATCH"
        return "STABLE"

    results_df['status_flag'] = results_df['smoothed_risk'].apply(classify_trend)
    return results_df
