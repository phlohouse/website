---
title: A lakehouse for one person
description: My framework's big setup starts a small fleet of services. I wanted to know how much of it one person needs.
date: 2027-01-12
---

Say you have a CSV, and you'd like it to be a table. You'd like it loaded again tomorrow without you, and you'd like to be told if tomorrow's is broken. That's the whole request. It's one file.

I build a lakehouse framework called phlo, and until recently this is what it did about that. You start a project and get Iceberg tables, a Nessie catalogue, Trino to query them, MinIO to hold the files, Dagster to run everything, and PostgreSQL behind it, all in Docker. It's a good setup. It's also a large company's platform, running on a laptop, for a CSV.

So I spent part of December finding out what happens when you take things away.

---

Storage and queries were the easy part, because other people had already done the work. DuckDB runs queries inside your own process. DuckLake, from the same people, keeps tables as Parquet files and the list of tables in a small database, which can be a single SQLite file. Between them they do the jobs of Iceberg, Nessie, MinIO and Trino, with a folder on disk and no services to start.

That left the scheduler. Dagster does a great deal, and it expects to stay running. I measured it against two lighter options on a four-core machine, with the same three small tables:

| | One run | Memory when idle | After killing it mid-run |
| --- | --- | --- | --- |
| Dagster | 9 s | 813 MB | The run says "started" for ever |
| Dagu | 9 s | 157 MB | Fails after two minutes, then can be retried |
| DBOS | 5 s | 235 MB | Carries on from the last finished step |

Dagster was running in its development mode here, and without the run monitoring that phlo's full setup turns on to fail runs whose process has died. That's fair for a laptop, and unfair as a verdict on Dagster.

I picked DBOS, mostly for the last column. It's a Python library that writes down each finished step in a database. If your laptop dies halfway through a load, you can tell phlo to resume that load, and it picks up from the last finished step. That record lives in SQLite here, where DBOS recommends PostgreSQL for anything serious, but on a personal machine I can live with it. And on a personal machine, dying halfway happens more often than on a server, because servers don't have lids. Schedules still need something running, a `phlo worker` command that you leave open.

---

The table makes DBOS look quicker, and I'd have liked to tell you it is. Once both were built in, one small table took about five seconds with either. Then I loaded 25 small tables, and the new setup took 43 seconds. The same work under Dagster took 27.

Most of that turned out to be my fault. Every write opened a new connection and loaded DuckDB's extensions again, and several writers were queueing for the same SQLite file in the slowest possible way. With those fixed, it's 19.5 seconds with DBOS and 14.9 with Dagster. Both are much better, and Dagster still wins when there are many tables, probably because it spreads them over several processes.

So swapping the scheduler didn't make it quicker. What I got for taking things away is less to start and less to keep running.

---

You do give things up.

**It's for one person.** If a second person needs to write to the tables, a SQLite file is the wrong place to keep the list of them. There's a middle size for that, which moves the list into PostgreSQL and does need Docker.

**There's no private copy to check data on.** The full setup can load a night's data out of sight and publish it only if the checks pass. That took a lot of work to get right, and it'll have a post of its own. DuckLake has no branches, so neither of the smaller setups can do it. Rows are still checked before they go into a table, but you can't hold several tables back and publish them together.

**It isn't tiny.** There's no Docker, but the Python packages take up about 840 MB.[^2]

---

The three sizes needed names. "Small", "team" and "production" were the obvious ones, but "production" is a claim about how carefully you run something, and I couldn't promise that on anyone's behalf. They're called puddle, pond and lake. A puddle is one person on one machine. A pond is a small team sharing one. A lake is what I'd built in the first place.

![A puddle, a pond and a lake. The puddle and the pond keep tables in DuckLake and query them with DuckDB, a lake uses Iceberg and Trino. Files go in a folder, SeaweedFS or MinIO, the list of tables in SQLite, PostgreSQL or Nessie, and jobs run on DBOS, DBOS or Dagster.](/blog/images/three-sizes.svg)

The code that loads and checks your data is the same on all three, and one command moves a project, with its tables, from one to another. I think that matters more than any of the measurements. If moving is a command, you can start with what you need this week.[^1]

It took phlo more than a year to get here. For all that time it was built like the platforms in the conference talks, whoever was using it and however little data they had.

If you want to try a puddle, the [guide](/docs/guides/run-a-puddle-or-pond/) has three short steps. I had them timed on a fast, empty cloud machine for this post. The install took about a minute and the first load eleven seconds, some of which was a one-off download. Allow a few minutes on yours. It isn't in a release yet, so for now [install phlo from GitHub](/docs/getting-started/install/). phlo is still alpha, so use it for something you can afford to load twice.

If you have a budget and a couple of colleagues, a warehouse you pay for is probably less work than any of this. But if you're about to set up a platform for a team of one, whichever tools you had in mind, write down what each service is for. If the answer is "for when there are more of us", leave it out until there are.

[^1]: There are limits. Older versions of your tables stay behind. The bigger one is SQL: DuckDB and Trino disagree about dates more than you'd hope, and the command lists what won't work before it moves anything.

[^2]: Nobody has ever accused the Python data ecosystem of travelling light.
