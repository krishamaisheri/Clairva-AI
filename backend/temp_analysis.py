import pandas as pd
h = pd.read_csv('c:/Users/krish/OneDrive/Desktop/Bazinga-_KrishilParikh/backend/hospitals.csv')

with open('optimization_check3.txt', 'w', encoding='utf-8') as f:
    for i, row in h.iterrows():
        f.write(f"{row.get('Name', 'Unknown')}: Beds_Avail={row.get('Beds_Available', 'N/A')}, Staff_Avail={row.get('Staff_Available', 'N/A')}, Vents={row.get('Ventilators', 'N/A')}\n")
