"""Buat file uji unggah CSV/XLSX untuk E2E."""

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".tmp-gen"
OUT.mkdir(parents=True, exist_ok=True)

rows = []
cities = ["Jakarta", "Bandung", "Surabaya"]
promos = ["ya", "tidak"]
for index in range(64):
    age = 20 + (index * 7) % 45
    score = 20 + (index * 13) % 75
    city = cities[index % 3]
    promo = promos[(index // 3) % 2]
    bought = "ya" if (score > 55 or (promo == "ya" and age < 40)) else "tidak"
    rows.append(
        {
            "id": index + 1,
            "usia": None if index % 19 == 0 else age,
            "kota": city,
            "skor": None if index % 23 == 0 else score,
            "promosi": promo,
            "catatan": "suka, sering" if index % 7 == 0 else "biasa",
            "membeli": bought,
        }
    )

frame = pd.DataFrame(rows)
frame.to_csv(OUT / "upload-test.csv", index=False)
with pd.ExcelWriter(OUT / "upload-test.xlsx", engine="openpyxl") as writer:
    frame.to_excel(writer, sheet_name="Data", index=False)
    pd.DataFrame({"catatan": ["sheet pertama yang dibaca"]}).to_excel(
        writer, sheet_name="Info", index=False
    )
print((OUT / "upload-test.csv").resolve())
print((OUT / "upload-test.xlsx").resolve())
