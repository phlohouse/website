"""Build the stacks page's extra data from the stacks research database.

Reads the stacks DuckDB (stacks_full.duckdb, enhanced with enhance.sql) and the
hand-researched rows in src/data/stacks.json, and writes:

  src/data/stacks-extra.json    organisations the hand-researched rows do not cover,
                                plus, for covered rows, the tools their own current
                                job ads name and what their own staff said in
                                conference talks
  src/data/stacks-signals.json  independent signals: the job-ad check, Hacker News
                                hiring trends, Stack Overflow use by company size and
                                year, recorded migrations, and what conference talk
                                transcripts show (which events they come from, the
                                moves speakers describe, the problems they raise)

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
CHECKED = "2026-12-12"  # when the job ads were last checked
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


# Who runs each conference's video channel, as the playlists name it, and the products each
# host sells or stewards. A move "to Databricks" told at Databricks' own summit counts as
# told on the destination's own stage.
HOST_TOOLS = {
    "Databricks": {"Databricks", "Unity Catalog", "Delta Lake", "MLflow"},
    "Delta Lake": {"Databricks", "Unity Catalog", "Delta Lake", "MLflow"},
    "dbt Labs": {"dbt"},
    "Snowflake": {"Snowflake"},
    "Confluent": {"Kafka"},
    "Apache Iceberg": {"Iceberg"},
    "Trino": {"Trino/Presto/Starburst"},
    "Apache Airflow": {"Airflow"},
    "Flink Forward": {"Flink"},
    "MotherDuck": {"DuckDB/MotherDuck"},
    "Dremio": {"Dremio"},
}
# Organisers that do not sell a data platform themselves.
INDEPENDENT = {"Big Data LDN", "Data Council", "PyData", "Open Source Data Summit", "Netflix"}
REASON = {
    "maintenance burden": "Less upkeep", "developer experience": "Easier to work with", "governance": "Governance and access",
    "cost": "Cost", "scale": "Scale", "performance": "Speed", "real-time": "Fresher data", "open source / lock-in": "Openness, less lock-in",
}
# Ideas whose share of talks is tracked by year. Word matching on the transcripts.
TERMS = {
    "AI agents": r"\bagent(s|ic)?\b",
    "LLMs and generative AI": r"\b(llms?|large language models?|gen ?ai|generative ai|chatgpt|gpt-?4)\b",
    "Semantic layer": r"semantic (layer|model)",
    "Data mesh": r"data mesh",
    "Data contracts": r"data contracts?",
    "Iceberg": r"\biceberg\b",
    "Lakehouse": r"lake ?house",
    "Real-time and streaming": r"real[- ]time|streaming",
    "Unstructured data": r"unstructured",
    "Vendor lock-in": r"lock-?in",
    "Governance": r"governance",
    "Data quality": r"data quality",
    "Cost": r"\b(cost|costs|expensive)\b",
}
TALK_TOOLS = {
    "Databricks": r"data ?bricks", "Snowflake": r"snowflake", "BigQuery": r"big ?query", "dbt": r"\bdbt\b",
    "Iceberg": r"\biceberg\b", "Delta Lake": r"delta (lake|table)", "Spark": r"\bspark\b", "Kafka": r"\bkafka\b",
    "Airflow": r"\bairflow\b", "DuckDB": r"duck ?db", "Trino": r"\b(trino|presto)\b", "ClickHouse": r"click ?house",
    "Dagster": r"\bdagster\b", "Fivetran": r"five ?tran",
}
PYPI = ["apache-airflow", "dagster", "prefect", "dbt-core", "sqlmesh", "duckdb", "polars", "pyspark", "pyiceberg", "deltalake",
        "snowflake-connector-python", "databricks-sql-connector", "google-cloud-bigquery", "clickhouse-connect", "trino", "dlt",
        "airbyte", "great-expectations", "confluent-kafka", "mlflow"]
# Problem categories as the page names them.
PROBLEM = {
    "cost": "Cost", "scaling": "Scale", "governance and access": "Governance and access",
    "performance": "Performance", "tool sprawl and silos": "Tool sprawl and silos",
    "observability": "Monitoring and debugging", "complexity and onboarding": "Complexity and onboarding",
    "data freshness": "Freshness", "maintenance and ops burden": "Upkeep and upgrades",
    "lineage": "Lineage", "orchestration": "Orchestration", "data quality": "Data quality",
    "testing": "Testing", "backfills": "Backfills and reruns", "schema changes": "Schema changes",
    "local dev": "Local development",
}


def build_talk_signals(q) -> dict:
    """What 3,000 conference talk transcripts add: where the talks come from, the moves
    speakers from user organisations describe, and the problems they raise."""
    # One kind and one host per talk. A talk counts as an end user's when the agenda, title
    # or description names a speaker from a user organisation.
    q("""create or replace temp view _talk as
         select v.video_id, v.title, v.conference, v.year::int as year, p.organiser as host,
                coalesce(k.kind, 'unknown') as kind, t.video_id is not null as transcribed
         from yt_videos v
         join (select playlist_id, any_value(organiser) as organiser from yt_playlists group by 1) p using (playlist_id)
         left join (select video_id,
                           case when bool_or(speaker_kind = 'end user') then 'end user'
                                when bool_or(speaker_kind = 'vendor or organiser') then 'vendor' else 'unknown' end as kind
                    from transcript_video_company group by 1) k using (video_id)
         left join (select distinct video_id from yt_transcripts) t using (video_id)""")
    conferences = [
        {"conference": c, "host": h, "talks": n, "user": u, "independent": h in INDEPENDENT}
        for c, h, n, u in q(
            """select conference, mode(host), count(*) filter (where transcribed),
                      count(*) filter (where transcribed and kind = 'end user')
               from _talk group by conference order by 3 desc, 1"""
        )
    ]
    totals = dict(zip(("talks", "user", "vendor", "first", "last"), q(
        """select count(*) filter (where transcribed), count(*) filter (where transcribed and kind = 'end user'),
                  count(*) filter (where transcribed and kind = 'vendor'), min(year), max(year) from _talk"""
    )[0]))

    # Moves a user organisation's own speaker describes in the first person. The extraction is
    # pattern-based; these were read and are not moves (a plan, a data flow, a product name).
    not_moves = {("Quantum Capital Group", "Databricks"), ("Slack", "Hive"), ("Grainger", "Databricks"),
                 ("Cisco Talos", "Kafka"), ("Green Mountain Data Solutions", "Snowflake"), ("ML Teams", "Snowflake"),
                 ("Afresh Technologies", "dbt"), ("Ecolab", "dbt")}
    pairs = defaultdict(list)
    for to, company, frm, url, host, conf, yr in q(
        """select m.to_tool, m.company, m.from_tool, m.url, t.host, t.conference, t.year
           from transcript_migrations m join _talk t using (video_id)
           where m.speaker_kind = 'end user' and m.first_person and m.company is not null and m.to_tool is not null
           order by m.to_tool, m.company, m.from_tool nulls last, t.year, m.url"""
    ):
        if (company, to) in not_moves:
            continue
        pairs[(to, company)].append({"from": frm, "url": url, "host": host, "conf": f"{conf} {yr}"})
    dest = defaultdict(lambda: {"orgs": []})
    for (to, company), items in pairs.items():
        own = all(to in HOST_TOOLS.get(i["host"], set()) for i in items)
        frm = next((i["from"] for i in items if i["from"]), None)
        first = items[0]
        dest[TOOL.get(to, to)]["orgs"].append(
            {"company": company, "from": TOOL.get(frm, frm) if frm else None, "url": first["url"], "conf": first["conf"], "own": own}
        )
    moves = sorted(
        ({"to": to, **d, "n": len(d["orgs"]), "own": sum(o["own"] for o in d["orgs"])} for to, d in dest.items()),
        key=lambda d: (-d["n"], d["to"]),
    )
    left = defaultdict(set)
    for (to, company), items in pairs.items():
        for i in items:
            if i["from"] and i["from"] != to:
                left[TOOL.get(i["from"], i["from"])].add(company)
    leaving = sorted(({"tool": t, "n": len(cs), "orgs": sorted(cs)} for t, cs in left.items()), key=lambda d: (-d["n"], d["tool"]))

    # Problem words in talks, as a share of transcribed talks of each kind.
    problems = []
    for cat, kind, n, of in q(
        """select p.category, t.kind, count(distinct p.video_id),
                  (select count(*) from _talk x where x.transcribed and x.kind = t.kind)
           from transcript_pain_points p join _talk t using (video_id)
           where t.kind in ('end user', 'vendor') group by 1, 2 order by 1, 2"""
    ):
        problems.append({"category": PROBLEM.get(cat, cat), "kind": kind, "talks": n, "of": of})
    words = defaultdict(list)
    for cat, kw in q(
        """select category, lower(keyword) from transcript_pain_points group by 1, 2
           qualify row_number() over (partition by category order by count(*) desc, 2) <= 4 order by 1, count(*) desc"""
    ):
        words[PROBLEM.get(cat, cat)].append(kw)
    # Why speakers say they moved: the reason categories on the same moves as above.
    reasons = defaultdict(set)
    for company, to, cats in q(
        """select company, to_tool, reason_categories from transcript_migrations
           where speaker_kind = 'end user' and first_person and company is not null and to_tool is not null"""
    ):
        if (company, to) in not_moves:
            continue
        for r in cats or []:
            reasons[r].add(company)
    reason_list = sorted(({"reason": REASON.get(r, r), "n": len(cs)} for r, cs in reasons.items()), key=lambda d: (-d["n"], d["reason"]))
    movers = len({c for (t, c) in pairs})

    # Words and tools in the transcripts, by year and by host.
    q("""create or replace temp table _tx as
         select t.video_id, t.year, t.host, t.conference, lower(x.text) as tx
         from _talk t join yt_transcripts x using (video_id) where t.transcribed""")
    def share_sel(patterns):
        return ", ".join(f"count(*) filter (where regexp_matches(tx, '{p}'))" for p in patterns.values())
    series = {"dbt Labs": "host = 'dbt Labs'", "Databricks": "host in ('Databricks', 'Delta Lake')", "All conferences": "true"}
    terms = []
    for name, where in series.items():
        for row in q(f"select year, count(*), {share_sel(TERMS)} from _tx where {where} group by 1 order by 1"):
            yr, n, *hits = row
            terms.append({"series": name, "year": yr, "n": n, "pct": {k: round(100 * h / n, 1) for k, h in zip(TERMS, hits)}})
    host_rows = []
    for row in q(f"""select case when host = 'Delta Lake' then 'Databricks' else host end as h, count(*), {share_sel(TALK_TOOLS)}
                     from _tx group by 1 having count(*) >= 30 order by 2 desc"""):
        h, n, *hits = row
        host_rows.append({"host": h, "n": n, "independent": h in INDEPENDENT, "pct": {k: round(100 * x / n) for k, x in zip(TALK_TOOLS, hits)}})
    # Talk share of each tool at events not run by its own maker, to compare with how many stacks name it.
    outside = []
    for tool, pat in TALK_TOOLS.items():
        own = [h for h, ts in HOST_TOOLS.items() if tool in ts or (tool == "Trino" and "Trino/Presto/Starburst" in ts) or (tool == "DuckDB" and "DuckDB/MotherDuck" in ts)]
        excl = ", ".join(f"'{h}'" for h in own) or "''"
        n, hit = q(f"select count(*), count(*) filter (where regexp_matches(tx, '{pat}')) from _tx where host not in ({excl})")[0]
        outside.append({"tool": tool, "n": n, "talks": hit, "excluded": own})

    return {"totals": totals, "conferences": conferences, "moves": moves, "leaving": leaving,
            "problems": problems, "problemWords": words, "reasons": reason_list, "movers": movers,
            "terms": terms, "termOrder": list(TERMS), "hosts": host_rows, "toolOrder": list(TALK_TOOLS), "outside": outside}


def build_more_signals(q) -> dict:
    """PyPI downloads, other surveys and GitHub issue themes."""
    pypi = defaultdict(list)
    for pkg, yr, n in q(
        f"""select package, window_ending_nov, downloads from pypi_trailing_12m
            where package in ({', '.join(f"'{p}'" for p in PYPI)}) and window_ending_nov >= 2020 order by 1, 2"""
    ):
        pypi[pkg].append({"year": yr, "n": n})
    surveys = [
        {"survey": s, "publisher": p, "year": y, "n": n, "population": pop, "metric": m, "tool": t, "value": v, "url": u}
        for s, p, y, n, pop, m, t, v, u in q(
            """select survey, publisher, edition_year, n_respondents, population, metric, tool, value, source_url from survey_figures
               where unit = 'pct' and (metric in ('orchestrator used', 'no orchestrator', 'no orchestration', 'data warehouse used', 'lakehouse used',
                      'no lakehouse', 'architecture: warehouse', 'architecture: lakehouse', 'architecture: hybrid', 'data platform used',
                      'Iceberg in production', 'ETL tool used')) order by survey, edition_year desc, metric, value desc"""
        )
    ]
    gh = [
        {"project": p, "theme": t, "issues": i}
        for p, t, i in q(
            """select project, theme, issues from gh_theme_counts
               where project <> 'phlo' and kind = 'feature request' order by project, theme"""
        )
    ]
    gh_tot = {p: n for p, n in q("select project, count(*) from gh_issues where project <> 'phlo' and kind = 'feature request' group by 1")}
    top = [
        {"project": p, "title": t, "votes": v, "url": u, "year": y}
        for p, t, v, u, y in q(
            """select project, title, plus1, url, y from (
                 select project, title, plus1, url, year(created_at) y,
                        row_number() over (partition by project order by plus1 desc) rn
                 from gh_unmet_requests where project <> 'phlo' and url like 'https://github.com/%')
               where rn <= 2 and plus1 >= 5 order by plus1 desc"""
        )
    ]
    return {"pypi": pypi, "surveys": surveys, "ghThemes": gh, "ghTotals": gh_tot, "ghTop": top}



DEEP_TOOLS = ["Snowflake", "Databricks", "BigQuery", "DuckDB", "ClickHouse", "Redshift"]
REDDIT_TOOLS = ["Databricks", "Snowflake", "dbt", "Spark", "Airflow", "Iceberg", "DuckDB/MotherDuck", "Kafka",
                "BigQuery", "Redshift", "ClickHouse", "Dagster", "Fivetran", "Polars", "SQLMesh"]
AI_ADS = r"\b(llm|llms|genai|generative ai|ai agents?|agentic|rag)\b"


def build_deep_signals(q) -> dict:
    """Tool families, job ads by role, developer verdicts, countries, forum trends, complaints by year."""
    fh = """select distinct t.company_id, t.tool from current_tools t join page_companies p using (company_id)
            where p.evidence_class in ('first-hand', 'first-hand and vendor')"""
    (fh_n,) = q(f"select count(distinct company_id) from ({fh})")[0]
    pair_sql = f"""with fh as ({fh}), tn as (select tool, count(*) n from fh group by 1),
        p as (select a.tool ta, b.tool tb, count(*) both_n from fh a join fh b on a.company_id = b.company_id and a.tool < b.tool group by 1, 2)
        select na.tool, nb.tool, coalesce(both_n, 0), na.n, nb.n, coalesce(both_n, 0) * {fh_n}.0 / (na.n * nb.n)
        from tn na join tn nb on na.tool < nb.tool left join p on p.ta = na.tool and p.tb = nb.tool"""
    pairs = [
        {"a": a, "b": b, "both": n, "na": na, "nb": nb, "lift": round(l, 2)}
        for a, b, n, na, nb, l in q(pair_sql + " where coalesce(both_n, 0) >= 8 order by 6 desc limit 14")
    ]
    apart = [
        {"a": a, "b": b, "both": n, "na": na, "nb": nb, "lift": round(l, 2)}
        for a, b, n, na, nb, l in q(pair_sql + " where na.n >= 45 and nb.n >= 45 order by 6 limit 8")
    ]
    roles = ["data engineering", "analytics engineering", "analytics and BI", "data science and ML"]
    role_n = {r: n for r, n in q(f"select role_family, count(*) from ats_jobs where role_family in ({', '.join(repr(r) for r in roles)}) group by 1")}
    role_ai = {r: round(100 * v, 1) for r, v in q(
        f"select role_family, avg(case when regexp_matches(lower(text), '{AI_ADS}') then 1 else 0 end) from ats_jobs group by 1")}
    role_tools = [
        {"role": r, "tool": t, "ads": a}
        for r, t, a in q(f"""select j.role_family, t.tool, count(distinct j.job_id) ads from ats_jobs j join ats_job_tools t using (job_id)
               where t.excluded_as is null and j.role_family in ({', '.join(repr(r) for r in roles)}) group by 1, 2""")
    ]
    (so_year,) = q("select max(year) from so_tool_usage where tool is not null")[0]
    admired = [
        {"tool": t, "used": round(u, 1), "want": round(w, 1), "admired": round(a, 1), "n": n}
        for t, u, w, a, n in q(f"""select tool, used_pct, want_pct, admired_pct_of_users, used_n from so_tool_usage
               where year = {so_year} and category = 'database' and tool is not null and used_n >= 200 order by admired_pct_of_users desc""")
    ]
    tl = ", ".join(f"'{t}'" for t in DEEP_TOOLS)
    country = [
        {"country": c, "tool": t, "pct": round(p, 1), "n": n}
        for c, t, p, n in q(f"""select segment, tool, used_pct, answered_n from so_tool_usage_segments
               where segment_type = 'country' and year = {so_year} and tool in ({tl}) and answered_n >= 400""")
    ]
    hn = [
        {"tool": t, "y23": a, "y26": b, "y19": c}
        for t, a, b, c in q("""select t.tool, max(per_1000_postings) filter (where year = 2023), max(per_1000_postings) filter (where year = 2026),
               max(per_1000_postings) filter (where year = 2019) from tool_trends t group by 1
               having max(per_1000_postings) filter (where year = 2026) >= 2 or max(per_1000_postings) filter (where year = 2023) >= 2""")
    ]
    posts = {y: n for y, n in q("select year(created_at), count(*) from reddit_posts where year(created_at) >= 2022 group by 1")}
    (last_post,) = q("select max(created_at)::date::varchar from reddit_posts")[0]
    rl = ", ".join(f"'{t}'" for t in REDDIT_TOOLS)
    reddit = [
        {"tool": t, "year": y, "threads": n, "pct": round(100 * n / posts[y], 1)}
        for t, y, n in q(f"select tool, year, threads from reddit_tool_by_year where year >= 2022 and tool in ({rl})")
    ]
    pain = [
        {"category": c, "year": y, "talks": t, "of": u, "pct": p}
        for c, y, t, u, p in q("select category, year, talks, user_talks, share_pct from transcript_pain_by_year where year >= 2024")
    ]
    asks = [
        {"tool": t, "requests": r, "projects": p, "votes": v}
        for t, r, p, v in q("""select tool, sum(requests), count(*), sum(plus1_total) from gh_integration_requests
               where project <> 'phlo' group by 1 order by 2 desc limit 14""")
    ]
    return {"deep": {
        "firstHand": fh_n, "pairs": pairs, "apart": apart,
        "roleN": role_n, "roleAi": role_ai, "roleTools": role_tools,
        "soYear": so_year, "admired": admired, "country": country,
        "hn": hn, "reddit": reddit, "redditPosts": posts, "redditTo": last_post,
        "pain": pain, "asks": asks,
    }}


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
        "select distinct company_id, project, list_url from oss_adopters where company_id is not null and list_url like 'http%' order by company_id, project, list_url"
    ):
        if not any(l[0] == url for l in links[cid]):
            links[cid].append([url, f"{project} adopters list", "Adopter list"])

    # What an organisation's own staff said on stage: "we use X" statements from conference
    # talk transcripts, one per tool, strongest first.
    talk_tools = {"Kubernetes", "Excel", "cron", "stored procedures", "MySQL", "Postgres", "Oracle", "SQL Server"}
    talks = defaultdict(list)
    for cid, tool, quote, url, title, conf, yr in q(
        """select u.company_id, u.tool, u.quote, u.url, v.title, v.conference, v.year
           from transcript_usage_statements u join yt_videos v using (video_id)
           where u.company_id is not null and u.url like 'https://www.youtube.com/%'
           qualify row_number() over (partition by u.company_id, u.tool order by u.n_tight desc, u.n desc, u.url) = 1
           order by u.company_id, u.n_tight desc, u.n desc, u.tool"""
    ):
        if tool in talk_tools or len(talks[cid]) >= 4:
            continue
        talks[cid].append([TOOL.get(tool, tool), re.sub(r"\s+", " ", quote).strip()[:260], url, f"{title} ({conf} {yr})"])

    years = {}
    for cid, d in q("select company_id, max(published_date) from evidence where published_date is not null group by 1"):
        m = re.match(r"(20\d\d)", d or "")
        if m:
            years[cid] = int(m.group(1))

    rows, enrich, said = [], {}, {}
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
            if talks.get(cid):
                said[match] = talks[cid]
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
        if talks.get(cid):
            row["talks"] = talks[cid]
        rows.append(row)

    EXTRA.write_text(json.dumps({"checked": CHECKED, "rows": rows, "jobAds": enrich, "talks": said}, ensure_ascii=False))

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
        "select year, tool, mentions, postings, per_1000_postings from tool_trends order by year, tool"
    ):
        if tool in hn_tools and "2018" <= year <= "2026":
            hn[tool].append({"year": int(year), "n": mentions, "per1000": per})
    postings = {int(y): n for y, n in q("select substr(month, 1, 4), count(*) from hn_postings where counted group by 1 order by 1") if "2018" <= y <= "2026"}

    so_size = [
        {"tool": t, "size": s, "pct": p, "n": n}
        for t, s, p, n in q(
            """select tool, segment, used_pct, answered_n from so_tool_usage_segments
               where segment_type = 'org_size' and year = 2025 and category = 'database'
                 and tool in ('Databricks', 'Snowflake', 'BigQuery', 'DuckDB', 'ClickHouse') order by tool, segment"""
        )
    ]
    so_de = [
        {"tool": t, "year": y, "pct": p, "n": n}
        for t, y, p, n in q(
            """select tool, year, used_pct, answered_n from so_tool_usage_segments
               where segment_type = 'role' and year >= 2023 and category = 'database'
                 and tool in ('Databricks', 'Snowflake', 'BigQuery', 'DuckDB', 'ClickHouse', 'PostgreSQL') order by year, tool"""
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
                  or metric in ('no orchestrator', 'no orchestration') order by survey, edition_year, metric, tool"""
        )
    ]
    talk_signals = build_talk_signals(q)
    more = build_more_signals(q)
    more.update(build_deep_signals(q))

    SIGNALS.write_text(json.dumps({
        "checked": CHECKED,
        "jobCheck": job_check,
        "jobCheckTotals": totals,
        "hn": hn,
        "hnPostings": postings,
        "soSize": so_size,
        "soDataEngineers": so_de,
        "migrations": moves,
        "surveys": survey,
        "talks": talk_signals,
        **more,
    }, ensure_ascii=False))
    print(f"{len(rows)} new rows ({sum(1 for r in rows if r.get('list'))} adopter-list names), "
          f"{len(enrich)} existing rows with job-ad tools, {len(moves)} migrations, "
          f"{len(said) + sum(1 for r in rows if r.get('talks'))} organisations quoted from talks")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
