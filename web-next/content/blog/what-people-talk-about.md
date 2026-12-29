---
title: What people talk about, and what they run
description: I compared what gets mentioned at data conferences with what organisations and engineers say they use.
date: 2027-02-23
draft: true
---

If you went to a data conference in the last two years, you heard about Iceberg. You may have come home feeling like the last person who hadn't migrated to it.

I had transcripts of 3,055 conference talks, collected for a [project about how organisations run their data](/stacks/), and a separate list of what 858 of those organisations say they use. So I could check whether the talks and the stacks agree.

---

Leaving out the Iceberg project's own conference, 17% of the talks mention Iceberg. Of the 858 organisations, 85 do, which is 10%. And when dbt Labs asked people for its 2026 survey, 9% said they had it in production and 68% had no current plans for it.

The interest is real. In Hacker News hiring posts, Iceberg went from one mention in all of 2022 to 13 in 2025, and 9 in 2026 up to early December. But the best-known users, such as Airbnb and Netflix, have a platform team to run it, and most places don't.

I use Iceberg, and I think it's a good idea. It's just more common on stage than in production.

---

DuckDB is the other way round.

It comes up in 3% of the talks, not counting the one run by MotherDuck, which sells a cloud version of it. Only 20 of the 858 organisations name it. By either measure you'd call it a niche tool. Then you look at what individual people say they use. This is the share of data engineers in the Stack Overflow survey who had worked with each in the past year:

| | 2023 | 2024 | 2025 | 2026 |
| --- | --- | --- | --- | --- |
| DuckDB | 5% | 10% | 17% | 29% |
| Databricks | not asked | 19% | 23% | 33% |

In three years it went from one data engineer in twenty to nearly one in three. The 2026 column rests on 224 people, and Databricks jumped that year too, so some of the last step may be who answered. It has still risen every year.

I think it goes unmentioned because nobody has to decide on it. Somebody installs it on a Tuesday afternoon to look at a Parquet file, it stays in the script, and the script ends up in a pipeline. No meeting happens, so nobody gives a talk about the meeting.

---

Which made me wonder who does decide what gets talked about. That turned out to be easy to answer. 84% of those talks were given at an event run by a supplier, or by a project about itself.

I'm not complaining. I like those conferences, and the recordings are free. But the host shapes the programme. At Databricks' summit, 12% of talks mention Snowflake. At Snowflake's events, 5% mention Databricks. At Big Data LDN, which sells neither, you hear about both. Iceberg comes up in 11% of talks there, much closer to what the stacks say.

It matters most when somebody describes a migration. I found 66 cases of a user organisation saying on stage which tool it had moved to. In 48 of them, the talk was at the conference of the tool it had moved to. Some of that is arithmetic, since most of the user talks I have are from Databricks' summit, and the people there tend to use Databricks. Still, nobody invites you to their own event to explain why you left.

---

So why do people move, when they do?

I had expected a lot of Snowflake to Databricks and back, since that's the contest everybody follows. In a separate list of 55 migrations that companies or their suppliers had written up, only 8 were between Snowflake, Databricks and BigQuery, in various directions. In 43 the thing being left was something else, such as Hadoop, Oracle, Teradata, SQL Server, Redshift, or a lake they ran themselves.

The reasons people give are ordinary ones. Of 58 organisations that described a move on stage, 24 said they wanted less upkeep. Cost and being easier to work with got 11 each, governance and scale 10 each, and speed 7. Some gave more than one.

Benchmarks are nearly always about speed. Upkeep is harder to put on a slide, because it looks like a person being woken up at three in the morning, or the one colleague who understood the cluster handing in their notice.[^1]

Some went the other way. Trendyol moved off BigQuery to its own Iceberg lake, and Cloudinary moved its storage off Snowflake to cut the cost. I'd guess both have a lot of data and the people to look after it.

---

All of this has holes. The talks are the ones with a transcript, and 39% of them come from a single conference. A mention isn't a recommendation: a talk that says "we don't use Iceberg" counts as a mention. Companies write up the migrations that worked. Nearly half of the 858 are described by a supplier, which has [already caught me out once](/blog/whose-website-i-read/). A talk that mentions a tool, a company that runs it and a person who tried it in the past year are three different things, and I've set them side by side. And 55 migrations is not many.

I still trust the general shape, because the sources are so different. Surveys, hiring posts and published stacks put Iceberg behind its reputation. The survey puts DuckDB well ahead of its own, and so do its downloads, which went from 17 million in 2023 to 588 million in 2026, up to early December, on Python's package index.[^2]

Talks are a good way to find out what's interesting. I'd also been using them to judge what's normal, and they're poor at that. If you came home from a conference feeling behind, ask the next three data engineers you meet what they ran yesterday. You'll probably feel better.

The [talk counts](/stacks/ideas/) and the [migrations](/stacks/change/) are on this site, with links to the recordings.

[^1]: The most common tool to be leaving on stage was SQL Server. Nobody has ever written a think piece about that.

[^2]: A lot of downloads are build servers fetching the same thing again and again, so this says "growing fast" and nothing more precise than that.
