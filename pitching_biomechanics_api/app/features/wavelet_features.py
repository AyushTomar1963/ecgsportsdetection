import numpy as np
import pandas as pd
import pywt

from app.models.risk_model import PipelineConfig

def calculate_dwt(signal_array):
    """
    Applies DWT with adaptive wavelet selection for small sample sizes.
    Returns high-frequency jitter and low-frequency drift.
    """
    n_samples = len(signal_array)

    if n_samples < 4:
        return 0.0, 0.0

    # Adaptive support base selection
    wavelet = 'db4' if n_samples >= 8 else 'db2'

    # Use symmetric padding to handle edges elegantly without fake spikes
    cA, cD = pywt.dwt(signal_array, wavelet, mode='symmetric')

    # Jitter: high-frequency variance/energy
    jitter = np.sum(np.square(cD)) / len(cD)

    # Drift: macro-change across the series window
    drift_slope = (cA[-1] - cA[0]) / len(cA)

    return jitter, drift_slope

def extract_season_features(df: pd.DataFrame, config: PipelineConfig) -> pd.DataFrame:
    """
    Chronological feature extraction utilizing a rolling pitch-type buffer
    capturing both high-frequency jitter and low-frequency drift.
    """
    pitch_types = df['pitch_type'].unique()
    historical_buffers = {ptype: pd.DataFrame() for ptype in pitch_types}

    outings = df.groupby('game_date')
    season_features = []

    for date, outing_df in outings:
        channels = ['release_pos_x', 'release_pos_z', 'release_speed', 'release_extension']
        outing_features = {'game_date': date, 'pitch_count': len(outing_df)}
        total_pitches_today = len(outing_df)

        # Update rolling pitch-type memory arrays
        for p_type in pitch_types:
            today_pitches = outing_df[outing_df['pitch_type'] == p_type]
            if not today_pitches.empty:
                updated_buffer = pd.concat([historical_buffers[p_type], today_pitches])
                historical_buffers[p_type] = updated_buffer.tail(config.buffer_size)

        # Calculate cross-channel metrics
        for channel in channels:
            channel_jitter_weighted = 0.0
            channel_drift_weighted = 0.0

            for p_type in pitch_types:
                today_pitches = outing_df[outing_df['pitch_type'] == p_type]
                weight = len(today_pitches) / total_pitches_today
                if weight == 0:
                    continue

                buffered_signal = historical_buffers[p_type][channel].values
                jitter, drift = calculate_dwt(buffered_signal)

                channel_jitter_weighted += (jitter * weight)
                # Capture absolute drift speed to isolate steep trendlines
                channel_drift_weighted += (abs(drift) * weight)

            outing_features[f'{channel}_jitter'] = channel_jitter_weighted
            outing_features[f'{channel}_drift'] = channel_drift_weighted

        season_features.append(outing_features)

    return pd.DataFrame(season_features).dropna()
