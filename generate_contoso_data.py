"""Generate the Contoso Finance demo dataset (synthetic, seeded, stdlib only).

Usage: python generate_contoso_data.py [output_dir]   (default: ./data)
All names are fictional. Re-running with the same seed reproduces identical files.
"""
import csv
import datetime as dt
import math
import os
import random
import sys
from collections import defaultdict

SEED = 20240101
random.seed(SEED)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
os.makedirs(OUT, exist_ok=True)

TARGET_LINES = 60000
START, END = dt.date(2024, 1, 1), dt.date(2026, 10, 31)
WEST_Q3_2026_ATTAINMENT = 0.92  # West misses budget by ~8% in Q3 2026
ACC_2026_UPLIFT = {1: 0.03, 2: 0.06, 3: 0.09, 4: 0.12}  # Accessories discount uplift by 2026 quarter
SEASON = {1: 0.86, 2: 0.84, 3: 0.97, 4: 0.94, 5: 0.98, 6: 1.00,
          7: 0.93, 8: 0.95, 9: 1.01, 10: 1.04, 11: 1.48, 12: 1.62}
ANNUAL_GROWTH = 1.05


def money(x):
    return f"{x:.2f}"


# --------------------------------------------------------------------------- DimRegion
REGIONS = [
    (1, "West", "Americas", "AM-W", {"United States": ["Seattle", "Portland", "San Francisco", "Los Angeles", "San Diego", "Denver", "Phoenix", "Salt Lake City"], "Canada": ["Vancouver", "Calgary"]}, 0.17),
    (2, "East", "Americas", "AM-E", {"United States": ["New York", "Boston", "Atlanta", "Chicago", "Philadelphia", "Miami", "Washington", "Charlotte"], "Canada": ["Toronto", "Montreal", "Ottawa"]}, 0.20),
    (3, "Latin America", "Americas", "AM-L", {"Mexico": ["Mexico City", "Monterrey", "Guadalajara"], "Brazil": ["Sao Paulo", "Rio de Janeiro"], "Chile": ["Santiago"], "Colombia": ["Bogota", "Medellin"], "Argentina": ["Buenos Aires"]}, 0.09),
    (4, "Northern Europe", "EMEA", "EM-N", {"United Kingdom": ["London", "Manchester", "Edinburgh"], "Ireland": ["Dublin"], "Sweden": ["Stockholm"], "Norway": ["Oslo"], "Denmark": ["Copenhagen"], "Netherlands": ["Amsterdam", "Rotterdam"]}, 0.12),
    (5, "Central Europe", "EMEA", "EM-C", {"Germany": ["Berlin", "Munich", "Hamburg", "Frankfurt"], "France": ["Paris", "Lyon"], "Switzerland": ["Zurich"], "Austria": ["Vienna"], "Poland": ["Warsaw"]}, 0.14),
    (6, "Southern Europe & Middle East", "EMEA", "EM-S", {"Spain": ["Madrid", "Barcelona"], "Italy": ["Milan", "Rome"], "Portugal": ["Lisbon"], "United Arab Emirates": ["Dubai"], "Saudi Arabia": ["Riyadh"]}, 0.09),
    (7, "ANZ", "APAC", "AP-A", {"Australia": ["Sydney", "Melbourne", "Brisbane", "Perth"], "New Zealand": ["Auckland", "Wellington"]}, 0.08),
    (8, "North & Southeast Asia", "APAC", "AP-S", {"Japan": ["Tokyo", "Osaka"], "Singapore": ["Singapore"], "India": ["Bengaluru", "Mumbai"], "South Korea": ["Seoul"]}, 0.11),
]

# --------------------------------------------------------------------------- DimProduct
BRANDS = ["Contoso", "Fabrikam", "Litware", "Proseware", "Northwind", "Adventure Works", "Tailspin", "Wingtip"]
CATALOG = {  # Category -> [(Subcategory, min price, max price, cost ratio, [6 item types])]
    "Computers": [
        ("Laptops", 649, 2499, 0.72, ["13-inch Ultrabook", "14-inch Laptop", "15-inch Laptop", "16-inch Creator Laptop", "17-inch Gaming Laptop", "2-in-1 Convertible"]),
        ("Desktops", 549, 1999, 0.70, ["Mini PC", "Tower Desktop", "All-in-One 24-inch", "All-in-One 27-inch", "Workstation", "Gaming Desktop"]),
        ("Monitors", 179, 1199, 0.68, ["24-inch FHD Monitor", "27-inch QHD Monitor", "27-inch 4K Monitor", "32-inch 4K Monitor", "34-inch Ultrawide Monitor", "Portable 15-inch Monitor"]),
        ("Tablets", 299, 1299, 0.70, ["8-inch Tablet", "10-inch Tablet", "11-inch Tablet Pro", "12-inch Tablet Pro", "Rugged Tablet", "Kids Tablet"]),
    ],
    "Phones": [
        ("Smartphones", 299, 1399, 0.71, ["Smartphone 6.1-inch", "Smartphone 6.7-inch", "Smartphone Lite", "Smartphone Pro", "Foldable Smartphone", "Rugged Smartphone"]),
        ("Smartwatches", 149, 799, 0.62, ["Smartwatch 41mm", "Smartwatch 45mm", "Sport Smartwatch", "Smartwatch LTE", "Kids Smartwatch", "Outdoor Smartwatch"]),
        ("Fitness Trackers", 49, 249, 0.55, ["Fitness Band", "Fitness Band HR", "Sleep Tracker Ring", "Swim Tracker", "Clip Activity Tracker", "Fitness Band GPS"]),
    ],
    "Audio": [
        ("Headphones", 39, 449, 0.52, ["Wireless Earbuds", "Noise-Cancelling Headphones", "Sport Earbuds", "Studio Headphones", "On-Ear Headphones", "Gaming Headset"]),
        ("Speakers", 49, 599, 0.55, ["Portable Bluetooth Speaker", "Smart Speaker", "Bookshelf Speakers", "Party Speaker", "Waterproof Speaker", "Desktop Speakers"]),
        ("Soundbars", 149, 999, 0.60, ["Compact Soundbar", "2.1 Soundbar", "3.1 Soundbar", "5.1 Soundbar System", "Atmos Soundbar", "Soundbar with Subwoofer"]),
    ],
    "Cameras": [
        ("Digital Cameras", 399, 2999, 0.68, ["Compact Camera", "Mirrorless Camera Body", "Mirrorless Camera Kit", "Full-Frame Camera", "Bridge Camera", "Vlogging Camera"]),
        ("Camcorders", 249, 1499, 0.66, ["HD Camcorder", "4K Camcorder", "Action Camera", "360 Camera", "Pro Camcorder", "Dash Camera"]),
        ("Lenses", 199, 1899, 0.60, ["50mm Prime Lens", "24-70mm Zoom Lens", "70-200mm Zoom Lens", "Wide-Angle Lens", "Macro Lens", "Telephoto Lens"]),
    ],
    "Home Appliances": [
        ("Kitchen Appliances", 59, 699, 0.60, ["Coffee Maker", "Espresso Machine", "Air Fryer", "Blender", "Stand Mixer", "Microwave Oven"]),
        ("Vacuum Cleaners", 99, 799, 0.58, ["Robot Vacuum", "Cordless Stick Vacuum", "Upright Vacuum", "Handheld Vacuum", "Wet-Dry Vacuum", "Robot Vacuum and Mop"]),
        ("Air Purifiers", 89, 649, 0.57, ["Compact Air Purifier", "Room Air Purifier", "Large Room Air Purifier", "Purifier Fan", "Humidifier Purifier", "Smart Air Purifier"]),
    ],
    "Accessories": [
        ("Cables & Adapters", 9, 79, 0.38, ["USB-C Cable 1m", "USB-C Cable 2m", "USB-C to HDMI Adapter", "HDMI Cable 2m", "USB-C Hub 7-in-1", "Ethernet Adapter"]),
        ("Chargers & Power", 19, 149, 0.42, ["20W USB-C Charger", "65W GaN Charger", "Wireless Charging Pad", "Power Bank 10000mAh", "Power Bank 20000mAh", "Car Charger"]),
        ("Bags & Cases", 19, 189, 0.40, ["Laptop Sleeve", "Laptop Backpack", "Tablet Case", "Phone Case", "Camera Bag", "Rolling Laptop Bag"]),
        ("Keyboards & Mice", 19, 229, 0.45, ["Wireless Mouse", "Ergonomic Mouse", "Wireless Keyboard", "Mechanical Keyboard", "Keyboard and Mouse Combo", "Trackpad"]),
    ],
}
CAT_LINE_WEIGHT = {"Computers": 0.15, "Phones": 0.15, "Audio": 0.15, "Cameras": 0.08, "Home Appliances": 0.12, "Accessories": 0.35}
CAT_QTY_FACTOR = {"Computers": 1.0, "Phones": 1.0, "Audio": 1.4, "Cameras": 0.7, "Home Appliances": 0.9, "Accessories": 2.2}

products = []
pk = 1
for ci, (cat, subs) in enumerate(CATALOG.items(), start=1):
    for si, (sub, lo, hi, ratio, types) in enumerate(subs, start=1):
        for ti, t in enumerate(types):
            price = lo + (hi - lo) * (ti + random.uniform(0.0, 1.0)) / 6
            price = max(lo, round(price) - 0.01)
            cost = round(price * ratio * random.uniform(0.95, 1.05), 2)
            brand = random.choice(BRANDS)
            products.append({
                "ProductKey": pk, "SKU": f"C{ci}-{si:02d}-{ti + 1:03d}",
                "ProductName": f"{brand} {t}", "Brand": brand, "Subcategory": sub, "Category": cat,
                "ListPrice": round(price, 2), "StandardCost": cost,
                "_pop": random.lognormvariate(0, 0.45),
            })
            pk += 1
prod_by_cat = defaultdict(list)
for p in products:
    prod_by_cat[p["Category"]].append(p)

# --------------------------------------------------------------------------- DimCustomer
NAME_A = ["Alder", "Bluewater", "Cedar", "Summit", "Ironwood", "Silverline", "Brightpath", "Harborview", "Oakridge", "Redstone",
          "Clearwater", "Granite", "Evergreen", "Northgate", "Sunfield", "Westbrook", "Pinecrest", "Riverside", "Stonebridge", "Maple",
          "Copperleaf", "Highland", "Lakeshore", "Falcon", "Crescent", "Meridian", "Horizon", "Keystone", "Bayside", "Fairview",
          "Aurora", "Beacon", "Cobalt", "Driftwood", "Emerald", "Foxglove", "Goldcrest", "Hawthorn", "Juniper", "Kestrel"]
NAME_B = ["", "", "", "Ridge", "Point", "Valley", "Bay", "Peak", "Harbor", "Field", "Creek", "Park"]
INDUSTRY = ["Logistics", "Analytics", "Manufacturing", "Health Partners", "Engineering", "Retail Group", "Consulting", "Energy",
            "Foods", "Media", "Software", "Financial Services", "Construction", "Labs", "Hospitality", "Systems", "Medical Supply",
            "Outfitters", "Architects", "Freight", "Pharma", "Telecom", "Education Services", "Insurance Brokers", "Studios",
            "Automotive", "Robotics", "Holdings", "Distribution", "Marine"]
LEGAL = {"United States": ["Inc.", "LLC", "Corp."], "Canada": ["Inc.", "Ltd."], "Mexico": ["S.A. de C.V."], "Brazil": ["Ltda."],
         "Chile": ["S.A."], "Colombia": ["S.A.S."], "Argentina": ["S.A."], "United Kingdom": ["Ltd", "plc"], "Ireland": ["Ltd"],
         "Sweden": ["AB"], "Norway": ["AS"], "Denmark": ["A/S"], "Netherlands": ["B.V."], "Germany": ["GmbH", "AG"],
         "France": ["SAS", "S.A."], "Switzerland": ["AG"], "Austria": ["GmbH"], "Poland": ["Sp. z o.o."], "Spain": ["S.L."],
         "Italy": ["S.p.A.", "S.r.l."], "Portugal": ["Lda."], "United Arab Emirates": ["LLC"], "Saudi Arabia": ["Co."],
         "Australia": ["Pty Ltd"], "New Zealand": ["Ltd"], "Japan": ["K.K."], "Singapore": ["Pte. Ltd."], "India": ["Pvt. Ltd."],
         "South Korea": ["Co., Ltd."]}
SEGMENTS = [("Enterprise", 0.15, 3.0), ("Mid Market", 0.35, 1.5), ("Small Business", 0.50, 0.6)]

customers, used = [], set()
region_weights = [r[5] for r in REGIONS]
for ck in range(1, 2001):
    region = random.choices(REGIONS, weights=region_weights)[0]
    country = random.choice(list(region[4].keys()))
    city = random.choice(region[4][country])
    seg = random.choices(SEGMENTS, weights=[s[1] for s in SEGMENTS])[0]
    while True:
        a, b = random.choice(NAME_A), random.choice(NAME_B)
        base = f"{a}{' ' + b if b else ''} {random.choice(INDUSTRY)}"
        if base not in used:
            used.add(base)
            break
    customers.append({
        "CustomerKey": ck, "CustomerCode": f"CUST-{ck:05d}", "CustomerName": f"{base} {random.choice(LEGAL[country])}",
        "Segment": seg[0], "Country": country, "City": city,
        "_region": region[0], "_w": seg[2] * random.lognormvariate(0, 0.6),
    })
cust_weights = [c["_w"] for c in customers]

# --------------------------------------------------------------------------- FactSales (pre-shock)
months = []
d = START
while d <= END:
    months.append((d.year, d.month))
    d = dt.date(d.year + (d.month == 12), d.month % 12 + 1, 1)


def month_weight(y, m):
    t = (y - 2024) + (m - 1) / 12
    return ANNUAL_GROWTH ** t * SEASON[m]


wsum = sum(month_weight(y, m) for y, m in months)
WEEKDAY_W = [1.0, 1.05, 1.05, 1.0, 0.95, 0.35, 0.25]
LINES_BY_SEG = {"Enterprise": ([1, 2, 3, 4, 5, 6], [15, 22, 22, 18, 13, 10]),
                "Mid Market": ([1, 2, 3, 4], [35, 30, 22, 13]),
                "Small Business": ([1, 2, 3], [55, 30, 15])}
QTY_BY_SEG = {"Enterprise": (2, 22), "Mid Market": (1, 9), "Small Business": (1, 4)}


def base_discount(seg):
    if seg == "Enterprise":
        return random.uniform(0.06, 0.14)
    if seg == "Mid Market":
        return random.uniform(0.02, 0.09)
    return 0.0 if random.random() < 0.5 else random.uniform(0.01, 0.05)


cats = list(CAT_LINE_WEIGHT)


def make_order(y, m, days, dw):
    cust = random.choices(customers, weights=cust_weights)[0]
    seg = cust["Segment"]
    q = (m - 1) // 3 + 1
    n = random.choices(*LINES_BY_SEG[seg])[0]
    chosen, lines = set(), []
    while len(lines) < n:
        cat = random.choices(cats, weights=[CAT_LINE_WEIGHT[c] for c in cats])[0]
        p = random.choices(prod_by_cat[cat], weights=[x["_pop"] for x in prod_by_cat[cat]])[0]
        if p["ProductKey"] in chosen:
            continue
        chosen.add(p["ProductKey"])
        lo, hi = QTY_BY_SEG[seg]
        qty = max(1, round(random.triangular(lo, hi, lo) * CAT_QTY_FACTOR[cat]))
        disc = base_discount(seg)
        if cat == "Accessories" and y == 2026:
            disc += ACC_2026_UPLIFT[q] * random.uniform(0.8, 1.2)
        disc = round(min(disc, 0.35), 2)
        sales = round(qty * p["ListPrice"] * (1 - disc), 2)
        cost = round(qty * p["StandardCost"], 2)
        lines.append({"ProductKey": p["ProductKey"], "Category": cat, "Quantity": qty, "UnitPrice": p["ListPrice"],
                      "DiscountPct": disc, "SalesAmount": sales, "CostAmount": cost})
    return {"date": random.choices(days, weights=dw)[0], "cust": cust, "lines": lines}


def month_days(y, m):
    ndays = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).day
    days = [dt.date(y, m, i) for i in range(1, ndays + 1)]
    return days, [WEEKDAY_W[x.weekday()] for x in days]


# Pilot run to estimate average line value, so monthly revenue targets yield ~TARGET_LINES lines.
_state = random.getstate()
pilot = [make_order(2024, 6, *month_days(2024, 6)) for _ in range(6000)]
avg_line = sum(l["SalesAmount"] for o in pilot for l in o["lines"]) / sum(len(o["lines"]) for o in pilot)
random.setstate(_state)
REV_PER_WEIGHT = TARGET_LINES * avg_line / wsum

orders = []  # each: dict(date, customer, lines=[...])
for y, m in months:
    target_rev = REV_PER_WEIGHT * month_weight(y, m) * random.uniform(0.99, 1.01)
    days, dw = month_days(y, m)
    rev = 0.0
    while rev < target_rev:
        o = make_order(y, m, days, dw)
        orders.append(o)
        rev += sum(l["SalesAmount"] for l in o["lines"])


def agg(order_list):
    s = defaultdict(float)
    c = defaultdict(float)
    for o in order_list:
        for ln in o["lines"]:
            k = (o["date"].year, o["date"].month, o["cust"]["_region"], ln["Category"])
            s[k] += ln["SalesAmount"]
            c[k] += ln["CostAmount"]
    return s, c


pre_s, pre_c = agg(orders)

# --------------------------------------------------------------------------- FactBudget (from pre-shock plan)
# Budget = blend of the cell's pre-shock run-rate and a smooth share-based expectation, plus planning noise.
year_tot = defaultdict(float)
year_rc = defaultdict(float)
year_rc_cost = defaultdict(float)
month_tot = defaultdict(float)
for (y, m, r, c), v in pre_s.items():
    year_tot[y] += v
    year_rc[(y, r, c)] += v
    year_rc_cost[(y, r, c)] += pre_c[(y, m, r, c)]
    month_tot[(y, m)] += v

budget_rows = []
budget = {}
for y in (2024, 2025, 2026):
    for m in range(1, 13):
        for r in range(1, 9):
            for c in cats:
                if (y, m) in month_tot:
                    share = year_rc[(y, r, c)] / year_tot[y]
                    smooth = month_tot[(y, m)] * share
                    cell = pre_s.get((y, m, r, c), 0.0)
                    ratio = year_rc_cost[(y, r, c)] / year_rc[(y, r, c)]
                else:  # Nov-Dec 2026: no actuals yet -> plan off prior year +5%
                    share = year_rc[(2026, r, c)] / year_tot[2026]
                    smooth = month_tot[(2025, m)] * ANNUAL_GROWTH * share
                    cell = pre_s.get((2025, m, r, c), 0.0) * ANNUAL_GROWTH
                    ratio = year_rc_cost[(2026, r, c)] / year_rc[(2026, r, c)]
                b = (0.9 * cell + 0.1 * smooth) * random.gauss(1.005, 0.015)
                b = round(b, 2)
                bc = round(b * ratio * random.uniform(0.99, 1.01), 2)
                budget[(y, m, r, c)] = b
                budget_rows.append({"MonthStart": f"{y}-{m:02d}-01", "RegionKey": r, "ProductCategory": c,
                                    "BudgetSales": money(b), "BudgetCost": money(bc)})

# --------------------------------------------------------------------------- Plant: West misses Q3 2026 by ~8%
# Drop (cancel) whole West orders in Jul-Sep 2026 until each month is at ~92% of budget.
kept = []
for m in (7, 8, 9):
    wb = sum(budget[(2026, m, 1, c)] for c in cats)
    west = [o for o in orders if o["date"].year == 2026 and o["date"].month == m and o["cust"]["_region"] == 1]
    actual = sum(ln["SalesAmount"] for o in west for ln in o["lines"])
    target = WEST_Q3_2026_ATTAINMENT * wb
    random.shuffle(west)
    drop = set()
    for o in west:
        if actual <= target:
            break
        v = sum(ln["SalesAmount"] for ln in o["lines"])
        if actual - v >= target * 0.995:
            drop.add(id(o))
            actual -= v
    orders = [o for o in orders if id(o) not in drop]

# --------------------------------------------------------------------------- Write files
orders.sort(key=lambda o: (o["date"], o["cust"]["CustomerKey"]))
sales_rows = []
for i, o in enumerate(orders, start=1):
    oid = f"SO{100000 + i}"
    for ln in o["lines"]:
        sales_rows.append({"OrderID": oid, "OrderDate": o["date"].isoformat(), "CustomerKey": o["cust"]["CustomerKey"],
                           "ProductKey": ln["ProductKey"], "RegionKey": o["cust"]["_region"], "Quantity": ln["Quantity"],
                           "UnitPrice": money(ln["UnitPrice"]), "DiscountPct": f"{ln['DiscountPct']:.2f}",
                           "SalesAmount": money(ln["SalesAmount"]), "CostAmount": money(ln["CostAmount"])})


def write(name, cols, rows):
    with open(os.path.join(OUT, name), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)
    print(f"{name:18s} {len(rows):>7,d} rows")


write("FactSales.csv", ["OrderID", "OrderDate", "CustomerKey", "ProductKey", "RegionKey", "Quantity", "UnitPrice",
                        "DiscountPct", "SalesAmount", "CostAmount"], sales_rows)
write("FactBudget.csv", ["MonthStart", "RegionKey", "ProductCategory", "BudgetSales", "BudgetCost"], budget_rows)
write("DimProduct.csv", ["ProductKey", "SKU", "ProductName", "Brand", "Subcategory", "Category", "ListPrice", "StandardCost"],
      [{**p, "ListPrice": money(p["ListPrice"]), "StandardCost": money(p["StandardCost"])} for p in products])
write("DimCustomer.csv", ["CustomerKey", "CustomerCode", "CustomerName", "Segment", "Country", "City"], customers)
write("DimRegion.csv", ["RegionKey", "RegionCode", "RegionName", "Area"],
      [{"RegionKey": r[0], "RegionCode": r[3], "RegionName": r[1], "Area": r[2]} for r in REGIONS])
