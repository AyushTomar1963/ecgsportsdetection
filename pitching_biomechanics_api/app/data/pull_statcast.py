import pandas as pd
from pybaseball import statcast_pitcher

def get_pitcher_data(player_id: int, start_date: str, end_date: str) -> pd.DataFrame:
    """
    Pulls and cleans Statcast data for a specific pitcher.
    """
    # Fetch raw data
    df = statcast_pitcher(start_date, end_date, player_id)
    
    if df.empty:
        return df

    # We only care about actual pitches, not pickoffs or pitchouts
    valid_pitches = ['FF', 'SL', 'CH', 'CU', 'SI', 'FC', 'FS', 'ST', 'SV']
    df = df[df['pitch_type'].isin(valid_pitches)]

    # Target biomechanical columns
    target_cols = [
        'game_date', 'pitch_type', 
        'release_pos_x', 'release_pos_z', 
        'release_speed', 'release_extension'
    ]
    
    df = df[target_cols].copy()
    
    # Drop rows where the Statcast cameras missed the read
    df = df.dropna()
    
    # Sort chronologically (oldest to newest)
    df = df.sort_values(by='game_date').reset_index(drop=True)
    
    return df
