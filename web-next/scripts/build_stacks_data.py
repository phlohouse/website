"""Build the stacks page's extra data from the stacks research database.

Reads the stacks DuckDB (stacks_full.duckdb, enhanced with enhance.sql) and the
hand-researched rows in src/data/stacks.json, and writes:

  src/data/stacks-extra.json    organisations the hand-researched rows do not cover,
                                plus, for covered rows, the tools their own current
                                job ads name
  src/data/stacks-signals.json  independent signals: the job-ad check, Hacker News
                                hiring trends, Stack Overflow use by company size and
                                year, and recorded migrations

stacks.json is never changed, so the script can be re-run on a newer database.

    uv run --with duckdb python scripts/build_stacks_data.py path/to/stacks_full.duckdb
"""

from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent.parent
BASE = HERE / "src/data/stacks.json"
EXTRA = HERE / "src/data/stacks-extra.json"
SIGNALS = HERE / "src/data/stacks-signals.json"

PLATFORM = {
    "BigQuery": "Google Cloud / BigQuery",
    "Snowflake": "Snowflake",
    "Databricks": "Databricks",
    "Open lakehouse (Iceberg/Trino/Spark)": "Self-built open lake",
    "Self-managed data lake (Hadoop/S3/Hive)": "Self-built open lake",
    "Redshift": "AWS-native lake",
    "Athena": "AWS-native lake",
    "ClickHouse": "ClickHouse",
    "DuckDB/MotherDuck": "DuckDB / MotherDuck",
    "Palantir Foundry": "Palantir Foundry",
}
SIZE = {
    "Small (<500)": "Small (under 500)",
    "Mid-size (500-4,999)": "Mid-size (500 to 4,999)",
    "Large (5,000-19,999)": "Large (5,000 to 19,999)",
    "Enterprise (20,000+)": "Enterprise (20,000+)",
}
SECTOR = {
    "Financial services": "Financial services",
    "Retail, e-commerce and consumer": "Retail, e-commerce and travel",
    "Travel, transport and logistics": "Retail, e-commerce and travel",
    "Manufacturing, energy and industry": "Manufacturing, energy and logistics",
    "Life sciences and healthcare": "Healthcare and life sciences",
    "Public sector and education": "Public sector",
    "Technology and software": "SaaS and consumer tech",
    "Media, gaming and advertising": "SaaS and consumer tech",
    "Telecom": "SaaS and consumer tech",
}
AUNZ = {"AU", "NZ"}
# Tool names as the hand-researched rows spell them.
TOOL = {"DuckDB/MotherDuck": "DuckDB", "Trino/Presto/Starburst": "Trino", "Hadoop/HDFS": "Hadoop"}


def region_of(region: str | None, country: str | None) -> str:
    if not region:
        return "Not stated"
    if region == "Asia-Pacific":
        return "Australia and New Zealand" if (country or "").upper() in AUNZ else "Asia"
    return {
        "UK & Ireland": "UK and Ireland",
        "Europe (ex-UK)": "Europe",
        "Middle East": "Middle East and Africa",
        "Africa": "Middle East and Africa",
    }.get(region, region)


def key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\(.*?\)", "", (name or "").lower()))


def host(url: str | None) -> str:
    u = re.sub(r"^https?://", "", (url or "").lower())
    return re.sub(r"^www\.", "", u).split("/")[0]


def slug(name: str, taken: set[str]) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "org"
    s, i = base, 2
    while s in taken:
        s, i = f"{base}-{i}", i + 1
    taken.add(s)
    return s


def clean(v) -> str:
    v = (v or "").strip()
    return "" if v.lower() in {"", "—", "-", "none", "unknown", "n/a"} else v


def platform_of(primary: str | None) -> str:
    parts = [p.strip() for p in (primary or "").split(",") if p.strip()]
    if len(parts) > 1:
        return "Several platforms"
    return PLATFORM.get(parts[0], "Not named") if parts else "Not named"


def evidence_of(source_type: str, list_only: bool) -> str:
    s = (source_type or "").lower()
    if list_only:
        return "Adopter list"
    if "talk" in s or "engineering blog" in s or "blog" in s:
        return "First-hand"
    if "job post" in s or "job postings" in s:
        return "Job ad"
    if "vendor" in s:
        return "Vendor"
    if "oss_adopter" in s:
        return "Adopter list"
    return "Press"


def link_kind(source_type: str) -> str:
    s = (source_type or "").lower()
    if "job" in s:
        return "Job ad"
    if "vendor" in s:
        return "Vendor"
    if "adopter" in s:
        return "Adopter list"
    if "talk" in s or "transcript" in s:
        return "First-hand"
    return "Source"


def main(db_path: str) -> None:
    con = duckdb.connect(db_path, read_only=True)
    base = json.loads(BASE.read_text())
    by_key = {key(r["name"]): r["id"] for r in base}
    by_host = {host(r.get("site")): r["id"] for r in base if r.get("site")}
    taken = {r["id"] for r in base}

    q = lambda sql, *a: con.execute(sql, list(a)).fetchall()  # noqa: E731

    tools = defaultdict(list)
    for cid, tool in q("select distinct company_id, tool from current_tools order by tool"):
        tools[cid].append(TOOL.get(tool, tool))
    confirmed = defaultdict(list)
    for cid, tool in q(
        "select distinct company_id, tool from company_tools where status = 'current' and job_ad_confirmed order by tool"
    ):
        confirmed[cid].append(tool)
    # Tools a company's own current ads name, whatever the row's other sources say.
    # Only data-stack tools: general engineering tools (Kubernetes, Slack...) are left out.
    not_stack = {"Kubernetes", "Docker", "Azure", "Salesforce", "Datadog", "Slack", "Google Sheets", "Microsoft Teams",
                 "Pydantic", "Celery", "SFTP", "OpenTelemetry", "MySQL", "Postgres", "MSSQL", "Oracle", "S3", "GCS",
                 "Temporal", "pandas"}
    in_ads = defaultdict(list)
    for cid, tool in q("select distinct company_id, tool from ats_company_tools order by lower(tool)"):
        if tool not in not_stack:
            in_ads[cid].append(TOOL.get(tool, tool))

    links = defaultdict(list)
    for cid, url, st, role, snippet in q(
        """select company_id, url, source_type, role, snippet from evidence
           where url like 'http%' order by company_id, evidence_id"""
    ):
        if len(links[cid]) >= 6 or any(l[0] == url for l in links[cid]):
            continue
        kind = link_kind(st)
        if kind == "Adopter list":
            continue  # added below with the project's name
        if "news.ycombinator.com" in url:
            title = "Hacker News “Who is hiring” post"
        elif kind == "Job ad":
            title = f"Job ad: {role}" if role and role not in ("stack", "hiring") else "Job ad"
        elif "talk" in (st or "").lower() or "transcript" in (st or "").lower():
            title = "Conference talk"
        elif "vendor" in (st or "").lower():
            title = f"Supplier story ({host(url)})"
        else:
            title = (st or "Source").capitalize()
        links[cid].append([url, title, kind])
    for cid, project, url in q(
        "select distinct company_id, project, list_url from oss_adopters where company_id is not null and list_url like 'http%'"
    ):
        if not any(l[0] == url for l in links[cid]):
            links[cid].append([url, f"{project} adopters list", "Adopter list"])

    years = {}
    for cid, d in q("select company_id, max(published_date) from evidence where published_date is not null group by 1"):
        m = re.match(r"(20\d\d)", d or "")
        if m:
            years[cid] = int(m.group(1))

    rows, enrich = [], {}
    cols = [
        "company_id", "company", "website", "industry_clean", "industry_group", "region", "hq_country",
        "size_band", "primary_platform", "warehouse_lakehouse", "table_format", "storage", "ingestion_elt",
        "transformation", "orchestration", "streaming", "bi_analytics", "catalog_governance_lineage",
        "ml_ai_platform", "cloud", "notable_details", "source_type", "oss_list_only", "evidence_class", "duplicate_of",
    ]
    for rec in q(f"select {', '.join(cols)} from companies order by company"):
        c = dict(zip(cols, rec))
        cid = c["company_id"]
        if c["duplicate_of"] is not None:
            continue  # the same organisation under another name
        match = by_key.get(key(c["company"])) or (by_host.get(host(c["website"])) if c["website"] else None)
        if match:
            if in_ads.get(cid):
                enrich[match] = in_ads[cid]
            continue
        site = c["website"] or ""
        if site and not site.startswith("http"):
            site = "https://" + site
        facts = [
            [label, clean(c[field])]
            for label, field in [
                ("Warehouse or lake", "warehouse_lakehouse"), ("Table format", "table_format"),
                ("Storage", "storage"), ("Orchestration", "orchestration"), ("Streaming", "streaming"),
                ("BI", "bi_analytics"), ("Catalogue", "catalog_governance_lineage"),
                ("ML and AI", "ml_ai_platform"), ("Cloud", "cloud"),
            ]
            if clean(c[field])
        ]
        store = ", ".join(x for x in [clean(c["warehouse_lakehouse"]), clean(c["table_format"])] if x)
        row = {
            "id": slug(c["company"], taken),
            "name": c["company"],
            "group": "Companies",
            "sector": SECTOR.get(c["industry_group"] or "", "Not stated"),
            "type": clean(c["industry_clean"]) if c["industry_clean"] and len(c["industry_clean"]) <= 40 else "",
            "platform": platform_of(c["primary_platform"]),
            "store": store or "—",
            "ingestion": clean(c["ingestion_elt"]) or "—",
            "transform": clean(c["transformation"]) or clean(c["orchestration"]) or "—",
            "pattern": "—",
            "published": "",
            "tools": "|".join(tools.get(cid, [])),
            "context": clean(c["notable_details"])[:400],
            "lesson": "",
            "facts": json.dumps(facts),
            "links": json.dumps(links.get(cid, [])),
            "region": region_of(c["region"], c["hq_country"]),
            "country": c["hq_country"] or "",
            "evidence": evidence_of(c["source_type"], bool(c["oss_list_only"])),
            "year": years.get(cid, ""),
            "size": SIZE.get(c["size_band"] or "", ""),
            "site": site,
            "src": "stacks-db",
        }
        if c["oss_list_only"]:
            row["list"] = True
        if in_ads.get(cid):
            row["jobAds"] = in_ads[cid]
        rows.append(row)

    EXTRA.write_text(json.dumps({"checked": "2026-12-12", "rows": rows, "jobAds": enrich}, ensure_ascii=False))

    # --- Independent signals ---------------------------------------------------------------
    check_tools = ["Snowflake", "BigQuery", "Databricks", "dbt", "Airflow", "Spark", "Kafka", "Looker", "Tableau", "Fivetran"]
    job_check = []
    for tool in check_tools:
        for cls, label in [("first-hand", "First-hand"), ("vendor only", "Vendor only")]:
            r = q("select links_checked, confirmed from job_ad_confirmation where tool = ? and evidence_class = ?", tool, cls)
            if r and r[0][0] >= 8:
                job_check.append({"tool": tool, "kind": label, "checked": r[0][0], "confirmed": r[0][1]})
    totals = {}
    for cls, label in [("first-hand", "First-hand"), ("vendor only", "Vendor only")]:
        n, k = q(
            """select count(*), count(*) filter (where ct.job_ad_confirmed) from company_tools ct join companies c using (company_id)
               where ct.job_ad_confirmed is not null and ct.status = 'current' and c.evidence_class = ?""",
            cls,
        )[0]
        totals[label] = {"checked": n, "confirmed": k}

    hn_tools = ["Hadoop/HDFS", "Spark", "Kafka", "Redshift", "Snowflake", "Databricks", "BigQuery", "ClickHouse",
                "dbt", "Airflow", "Dagster", "DuckDB/MotherDuck", "Iceberg", "Fivetran", "Temporal"]
    hn = defaultdict(list)
    for year, tool, mentions, postings, per in q(
        "select year, tool, mentions, postings, per_1000_postings from tool_trends order by year"
    ):
        if tool in hn_tools and "2018" <= year <= "2026":
            hn[tool].append({"year": int(year), "n": mentions, "per1000": per})
    postings = {int(y): n for y, n in q("select substr(month, 1, 4), count(*) from hn_postings where counted group by 1") if "2018" <= y <= "2026"}

    so_size = [
        {"tool": t, "size": s, "pct": p, "n": n}
        for t, s, p, n in q(
            """select tool, segment, used_pct, answered_n from so_tool_usage_segments
               where segment_type = 'org_size' and year = 2025
                 and tool in ('Databricks', 'Snowflake', 'BigQuery', 'DuckDB', 'ClickHouse')"""
        )
    ]
    so_de = [
        {"tool": t, "year": y, "pct": p, "n": n}
        for t, y, p, n in q(
            """select tool, year, used_pct, answered_n from so_tool_usage_segments
               where segment_type = 'role' and year >= 2023
                 and tool in ('Databricks', 'Snowflake', 'BigQuery', 'DuckDB', 'ClickHouse', 'PostgreSQL') order by year"""
        )
    ]
    moves = [
        {"company": c, "from": f, "to": t, "kind": k, "status": s, "url": u}
        for c, f, t, k, s, u in q(
            "select company, from_platform, to_platform, kind, status, source_url from migrations order by from_platform, to_platform, company"
        )
    ]
    survey = [
        {"survey": s, "publisher": p, "year": y, "n": n, "metric": m, "tool": t, "value": v, "url": u}
        for s, p, y, n, m, t, v, u in q(
            """select survey, publisher, edition_year, n_respondents, metric, tool, value, source_url from survey_figures
               where (survey = 'State of Analytics Engineering' and edition_year = 2026 and tool = 'Iceberg')
                  or metric in ('no orchestrator', 'no orchestration')"""
        )
    ]
    SIGNALS.write_text(json.dumps({
        "checked": "2026-12-12",
        "jobCheck": job_check,
        "jobCheckTotals": totals,
        "hn": hn,
        "hnPostings": postings,
        "soSize": so_size,
        "soDataEngineers": so_de,
        "migrations": moves,
        "surveys": survey,
    }, ensure_ascii=False))
    print(f"{len(rows)} new rows ({sum(1 for r in rows if r.get('list'))} adopter-list names), "
          f"{len(enrich)} existing rows with job-ad tools, {len(moves)} migrations")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
