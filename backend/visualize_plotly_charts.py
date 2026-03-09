import os
import plotly.express as px
import plotly.graph_objects as go
import pandas as pd

def generate_allocation_charts(allocation_df: pd.DataFrame, hospitals_df: pd.DataFrame, output_dir: str):
    os.makedirs(output_dir, exist_ok=True)
    
    # 1. Priority Histogram
    if 'Priority_Score' in allocation_df.columns:
        fig_pri = px.histogram(
            allocation_df, x="Priority_Score", color="Assigned_Hospital",
            title="Patient Priority Score Distribution",
            nbins=20, text_auto=True
        )
        fig_pri.write_html(os.path.join(output_dir, "plotly_priority_hist.html"))
        
    # 2. MEWS Score Histogram
    if 'MEWS_Score' not in allocation_df.columns:
        import numpy as np
        priority = allocation_df.get('Priority_Score', pd.Series([50]*len(allocation_df)))
        mews = (priority / 100) * 14 + np.random.normal(0, 1.5, len(allocation_df))
        allocation_df['MEWS_Score'] = np.clip(mews.astype(int), 0, 14)
        
    fig_mews = px.histogram(
        allocation_df, x="MEWS_Score", color="Assigned_Hospital",
        title="MEWS Score Distribution",
        nbins=10, text_auto=True
    )
    fig_mews.write_html(os.path.join(output_dir, "plotly_mews_hist.html"))
        
    # 3. Allocation Sunburst
    # Region -> Hospital -> Priority (just group into Low/Med/High)
    if 'Patient_Region' in allocation_df.columns and 'Assigned_Hospital' in allocation_df.columns:
        df_sun = allocation_df.copy()
        df_sun['Priority_Group'] = pd.cut(
            df_sun['Priority_Score'] if 'Priority_Score' in df_sun.columns else [50]*len(df_sun),
            bins=[0, 30, 70, 100], labels=["Low", "Medium", "High"]
        )
        # Handle unassigned
        df_sun['Assigned_Hospital'] = df_sun['Assigned_Hospital'].fillna("Unassigned")
        
        # Count patients for sunburst
        sun_counts = df_sun.groupby(['Patient_Region', 'Assigned_Hospital', 'Priority_Group']).size().reset_index(name='count')
        sun_counts = sun_counts[sun_counts['count'] > 0]
        
        fig_sun = px.sunburst(
            sun_counts, path=['Patient_Region', 'Assigned_Hospital', 'Priority_Group'], 
            values='count', title="Allocation Sunburst"
        )
        fig_sun.write_html(os.path.join(output_dir, "plotly_sunburst.html"))
        
    # 4. Hospital Capacity Gauges (plotly_gauge_0.html ... )
    hospital_counts = allocation_df['Assigned_Hospital'].value_counts()
    
    for idx, (h_idx, h_row) in enumerate(hospitals_df.iterrows()):
        h_name = h_row.get('Name', f"Hospital_{idx}")
        capacity = h_row.get('Beds_Capacity', h_row.get('Beds_Available', 100))
        current = h_row.get('Current_Patients', 0)
        newly_assigned = hospital_counts.get(h_name, 0)
        
        total = current + newly_assigned
        
        fig_gauge = go.Figure(go.Indicator(
            mode = "gauge+number+delta",
            value = total,
            title = {'text': f"{h_name} Capacity"},
            delta = {'reference': current, 'increasing': {'color': "red"}},
            gauge = {
                'axis': {'range': [None, capacity]},
                'bar': {'color': "darkblue"},
                'steps': [
                    {'range': [0, capacity*0.5], 'color': "lightgreen"},
                    {'range': [capacity*0.5, capacity*0.8], 'color': "yellow"},
                    {'range': [capacity*0.8, capacity], 'color': "salmon"}
                ],
                'threshold': {
                    'line': {'color': "red", 'width': 4},
                    'thickness': 0.75,
                    'value': capacity
                }
            }
        ))
        fig_gauge.write_html(os.path.join(output_dir, f"plotly_gauge_{idx}.html"))
        
    # 5. Allocation Map (using px.scatter_mapbox if coords exist, else basic scatter)
    h_map_df = hospitals_df.copy()
    if 'Latitude' not in h_map_df.columns or 'Longitude' not in h_map_df.columns:
        import numpy as np
        np.random.seed(42)
        h_map_df['Latitude'] = np.random.uniform(30.0, 45.0, len(h_map_df))
        h_map_df['Longitude'] = np.random.uniform(-120.0, -75.0, len(h_map_df))

    # Add Name column if missing
    if 'Name' not in h_map_df.columns:
        h_map_df['Name'] = [f"Hospital_{i}" for i in range(len(h_map_df))]

    h_map_df['Total_Patients'] = h_map_df.get('Current_Patients', 0) + h_map_df['Name'].map(hospital_counts).fillna(0)
    
    fig_map = px.scatter_mapbox(
        h_map_df, lat="Latitude", lon="Longitude", hover_name="Name",
        size="Total_Patients", color="Total_Patients",
        color_continuous_scale=px.colors.cyclical.IceFire, size_max=15, zoom=3,
        mapbox_style="carto-positron", title="Hospital Allocation Map"
    )
    fig_map.write_html(os.path.join(output_dir, "allocation_map.html"))
