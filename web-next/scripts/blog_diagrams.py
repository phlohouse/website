"""Draw the diagrams of the blog posts, in the same look as the documentation's, once for each theme of the site.

The canvas comes from phlo's repository: run this from web-next after building docs-site once, or set PHLO_DIR to a
checkout. Then: python3 scripts/blog_diagrams.py
"""

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, os.environ.get("PHLO_DIR") or str(ROOT.parent / "docs-site/.phlo-src"))

from scripts.docs_diagrams.canvas import INK, MUTED, TONES, Diagram  # noqa: E402

LIGHT_INK, LIGHT_MUTED = "#16181d", "#565c66"
LIGHT_TONES = {
    "plain": ("#ffffff", "#ccd1d9", LIGHT_INK),
    "ghost": ("none", "#b4bac4", LIGHT_MUTED),
    "blue": ("#e8f1fc", "#6a9fdc", "#1c5797"),
    "green": ("#e6f5ec", "#5fae86", "#1c6843"),
    "amber": ("#fdf2dd", "#cf9c4a", "#80540c"),
    "red": ("#fdeceb", "#d9786f", "#a3322a"),
    "violet": ("#f0ecfc", "#9b86da", "#5a41aa"),
}
LIGHT = {INK: LIGHT_INK, MUTED: LIGHT_MUTED, "#0f1115": "#f7f8fa", "#2b3039": "#dde1e7"}
for tone, colors in TONES.items():
    LIGHT |= {dark: light for dark, light in zip(colors, LIGHT_TONES[tone]) if dark != "none"}


def for_light_theme(svg: str) -> str:
    return re.sub(r"#[0-9a-f]{6}\b", lambda color: LIGHT[color[0]], svg)


def eleven_services() -> Diagram:
    d = Diagram("The services on 7 October 2025, eleven, and on 11 October 2025, twenty-one")
    days = [
        ("7 October 2025", "11 services", [("Run jobs", 2, "violet"), ("Draw charts", 1, "violet"), ("Store data", 2, "green"), ("Copy data", 6, "blue")]),
        ("11 October 2025", "21 services", [("Run jobs", 2, "violet"), ("Draw charts", 1, "violet"), ("Store data", 2, "green"), ("Copy data", 7, "blue"), ("Data catalogue", 9, "amber")]),
    ]
    y = 34.0
    for day, total, jobs in days:
        d.heading(y, day)
        d.text(420, y, total, size=14, anchor="end")
        y += 16
        for name, count, tone in jobs:
            d.text(20, y + 18, name, size=14, color=TONES[tone][2])
            for n in range(count):
                d.rect(140 + n * 31.5, y, 26, 26, tone=tone, radius=6)
            y += 34
        y += 34
    return d


def warehouse_and_lakehouse() -> Diagram:
    d = Diagram("A warehouse has one way to its tables. A lakehouse keeps files that several tools can read.")
    d.heading(34, "Warehouse")
    d.text(420, 34, "one product, one way in", size=13, anchor="end")
    d.rect(20, 46, 400, 130)
    d.box(34, 60, 372, 40, "Its own query engine", tone="violet", size=14)
    d.path((220, 100), (220, 119))
    d.box(34, 122, 372, 40, "Tables in its own storage", tone="blue", size=14)
    d.heading(214, "Lakehouse")
    d.text(420, 214, "files that many tools can read", size=13, anchor="end")
    d.rect(20, 226, 400, 204)
    for n, name in enumerate(("Trino", "DuckDB", "Spark")):
        d.box(34 + n * 126, 240, 120, 40, name, tone="violet", size=14)
        d.path((94 + n * 126, 280), (94 + n * 126, 299))
    d.box(34, 302, 372, 50, "A record of the tables", "which files belong to which table", tone="green")
    d.path((220, 352), (220, 367))
    for n in range(4):
        d.box(34 + n * 94, 370, 88, 46, "file", tone="blue", size=13, mono=True)
    return d


def a_night_of_orders() -> Diagram:
    d = Diagram("If every row passes the check, the orders go into the table. If one fails, the run stops and the table stays as it was.")
    columns = [("order", 80.0), ("amount", 100.0)]
    d.heading(34, "Tonight's file")
    d.table(20, 46, columns, [("1041", "24.00"), ("1042", "9.50")])
    d.table(240, 46, columns, [("1041", "24.00"), ("1042", "-9.50")], rows_tone={1: "red"})
    for x, tone, label, note in ((20, "green", "Every row passes", "no amount below 0"), (240, "red", "One row fails", "amount is below 0")):
        d.path((x + 90, 124), (x + 90, 147))
        d.box(x, 150, 180, 54, label, note, tone=tone)
        d.path((x + 90, 204), (x + 90, 227))
    d.box(20, 230, 180, 54, "Orders are added", "to the table", tone="blue")
    d.box(240, 230, 180, 54, "The run stops", "the table is unchanged")
    return d


def the_same_code() -> Diagram:
    d = Diagram("The same loading code runs on the small version and on the big one, with different tools underneath")
    d.box(20, 20, 400, 54, "Your loading code", "the same on both", tone="violet")
    for x, name, note in ((112, "Small", "one person, one machine"), (270, "Big", "a team, with Docker")):
        d.path((x + 75, 74), (x + 75, 97))
        d.text(x + 75, 118, name, size=15, color=TONES["plain"][2], bold=True, anchor="middle")
        d.text(x + 75, 136, note, size=12, anchor="middle")
    rows = [("Tables", "DuckLake", "Iceberg, Nessie"), ("Queries", "DuckDB", "Trino"), ("Schedules", "DBOS", "Dagster"), ("Files", "a folder", "MinIO")]
    for n, (job, small, big) in enumerate(rows):
        y = 148 + n * 46
        d.text(20, y + 25, job, size=14, color=MUTED)
        d.box(112, y, 150, 38, small, tone="green", size=14)
        d.box(270, y, 150, 38, big, tone="blue", size=14)
    return d


def three_sizes() -> Diagram:
    d = Diagram("What a puddle, a pond and a lake are made of")
    sizes = [("Puddle", "one person", "green"), ("Pond", "a small team", "blue"), ("Lake", "many people", "violet")]
    rows = [
        ("Tables", ("DuckLake", "DuckLake", "Iceberg")),
        ("Files", ("a folder", "SeaweedFS", "MinIO")),
        ("Table list", ("SQLite", "PostgreSQL", "Nessie")),
        ("Queries", ("DuckDB", "DuckDB", "Trino")),
        ("Jobs", ("DBOS", "DBOS", "Dagster")),
        ("Docker", ("no", "yes", "yes")),
    ]
    for column, (name, who, tone) in enumerate(sizes):
        x = 98 + column * 110
        d.text(x + 51, 32, name, size=15, color=TONES[tone][2], bold=True, anchor="middle")
        d.text(x + 51, 50, who, size=12, anchor="middle")
        for n, (_, parts) in enumerate(rows):
            d.box(x, 64 + n * 44, 102, 36, parts[column], tone=tone, size=14)
    for n, (job, _) in enumerate(rows):
        d.text(20, 87 + n * 44, job, size=14)
    return d


def a_doubled_table() -> Diagram:
    d = Diagram("After copying only the tables, the new scheduler thinks loaded days are missing, and loading one again doubles the table")
    for y, name, tone, note, rows in (
        (20, "Before", "green", "Monday is loaded", "10 rows"),
        (164, "After copying the tables", "red", "nothing is loaded", "10 rows"),
    ):
        d.heading(y + 14, name)
        d.box(20, y + 28, 250, 54, "The scheduler says", note, tone=tone)
        d.box(290, y + 28, 130, 54, "The table", rows, tone="blue")
        for n, day in enumerate(("Mon", "Tue", "Wed", "Thu")):
            done = tone == "green" and n < 1
            d.box(20 + n * 64, y + 92, 58, 28, day, tone="green" if done else "ghost", dashed=not done, size=13)
    d.path((355, 246), (355, 325))
    d.text(20, 316, "Someone loads Monday, because it looks missing", size=13)
    d.box(290, 328, 130, 54, "The table", "20 rows", tone="red")
    d.box(20, 328, 250, 54, "The load succeeds", "Monday is now in there twice")
    return d


def the_wrong_table() -> Diagram:
    d = Diagram("The next model read the published table instead of the private copy, so the checks passed on yesterday's rows")
    d.box(20, 20, 190, 54, "Tonight's load", "writes new rows", tone="violet")
    d.path((115, 74), (115, 101))
    d.box(20, 104, 190, 54, "Private copy", "tonight's rows", tone="green")
    d.box(230, 104, 190, 54, "Published table", "yesterday's rows", tone="amber")
    d.path((115, 158), (115, 209), dashed=True)
    d.text(125, 184, "should read", size=13)
    d.path((325, 158), (325, 209), tone="red")
    d.text(335, 184, "did read", size=13, color=TONES["red"][2])
    d.box(20, 212, 400, 54, "The next model", "built from yesterday's rows", tone="red")
    d.path((220, 266), (220, 293))
    d.box(20, 296, 400, 54, "Checks pass, run is published", "nothing looks wrong", tone="plain")
    return d


def four_problems_deep() -> Diagram:
    d = Diagram("Each problem hid the next one. The last could not be fixed inside phlo.")
    steps = [
        ("Three files missing from the package", "fixed", "green"),
        ("Tables created in the wrong place", "fixed", "green"),
        ("Two tools want a table called jobs", "fixed", "green"),
        ("Airbyte only runs on Kubernetes", "phlo uses Docker Compose", "red"),
    ]
    for n, (problem, note, tone) in enumerate(steps):
        y = 20 + n * 80
        d.box(20, y, 400, 54, f"{n + 1}. {problem}", note, tone=tone)
        if n < 3:
            d.path((220, y + 54), (220, y + 77))
    return d


DIAGRAMS = (
    eleven_services,
    warehouse_and_lakehouse,
    a_night_of_orders,
    the_same_code,
    three_sizes,
    a_doubled_table,
    the_wrong_table,
    four_problems_deep,
)
for draw in DIAGRAMS:
    svg = draw().render()
    name = draw.__name__.replace("_", "-")
    for file, content in ((f"{name}.svg", svg), (f"{name}-light.svg", for_light_theme(svg))):
        (ROOT / "public/blog/images" / file).write_text(content, encoding="utf-8")
        print(file)
