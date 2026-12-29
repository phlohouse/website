---
title: What I'm building, and why
description: An introduction to phlo, the lakehouse framework I work on, and to what I'll be writing about here.
date: 2027-01-05
---

In October 2025 I started a data platform. The first commit described eleven services, six of which were one optional tool for copying data. Four days later there were twenty-one. There was something to run jobs on a timetable, something to draw charts, a catalogue of the data with its own search engine, and two kinds of database.

![The services grouped by job. On 7 October 2025 there are eleven: two run jobs, one draws charts, two store data and six copy data. On 11 October there are twenty-one: seven copy data, and nine more are for a data catalogue.](/blog/images/eleven-services.svg)

I've been working on it ever since, and it has turned into something other people could use. This is the first post here, so I'll explain what it is, and what I plan to write about.

---

It's called phlo, and it's an open-source framework for building a lakehouse in Python.

"Lakehouse" is an awkward word for a fairly simple idea. A data warehouse usually keeps your tables inside one product, and you go through that product to use them. A lakehouse keeps them as ordinary files, in storage you control and in an open format, plus a record of which files make up each table, so that rows can be added and changed safely. Different tools can read the same tables, and if you change the one you query with, the data can stay where it is.

![A warehouse is one product, with its own query engine over tables in its own storage. In a lakehouse, Trino, DuckDB and Spark all read the same files, through a record of which files belong to which table.](/blog/images/warehouse-and-lakehouse.svg)

The catch is that you have to assemble it. Something has to load the data, check it, store it, keep a list of the tables, answer queries, and run the whole lot again tomorrow morning. There are good open-source tools for every one of those jobs. Each was written by people who couldn't know which of the others you'd pick, so joining them up is left to you.

Two tools need the same password, or have to start in the right order, or disagree about what a date is. None of that is hard, but it takes time, and at the end of it you still haven't loaded anything. phlo does the joining up for you.

---

Say a shop exports its orders every night, and you want them in a table by the morning.

With phlo you write a Python function that reads the export, and a short description of what a good row looks like: every order has a number, and no amount is negative. phlo runs the function each day and checks the rows before it writes any of them. If one is wrong, the run stops, tells you which rule was broken, and leaves the table as it was. By default, loading the same day twice doesn't give you the orders twice. After that you write SQL to turn the orders into whatever people want to look at.

![Two nights of orders. When every row passes the check, the orders are added to the table. When one amount is below 0, the run stops and the table is unchanged.](/blog/images/a-night-of-orders.svg)

The function doesn't say where the table is kept or what runs it. Those are separate packages, and you can change them without rewriting it. There are limits to that. If you change the tool that does the loading, you rewrite the loading, and SQL that works in one query engine may need changes for another.

---

The first drawing of all this had DuckDB, which runs queries, and DuckLake, which keeps track of tables. Two weeks later the project had moved to Iceberg, Nessie and Trino, which are built for larger setups and are more work to run. It stayed there for over a year.

Last month I added a small version, for one person on one machine, with no Docker and no servers to run. It uses DuckDB and DuckLake.

So it's back where it started, with one difference. A project can begin on the small version and move to the big one later. A command lists any SQL that needs changing and copies the tables across, and the loading code is the same on both. The small version isn't in a release yet, so for now you'd install it from GitHub.

![The same loading code runs on two versions. The small one uses DuckLake, DuckDB, DBOS and a folder. The big one uses Iceberg and Nessie, Trino, Dagster and MinIO.](/blog/images/the-same-code.svg)

---

I'll mostly be writing about building phlo, including what went wrong. Next week it's the small version: what I took away to get there, what that costs you, and how it compares with the big one. After that there's what happened when a project moved from one to the other, a feature for stopping bad data that let some through, and a package that passed its tests and could never have worked.

Posts about how other organisations run their data will come later. I keep a list of them [on this site](/stacks/), with a link to where each entry came from.

As for phlo, it's still alpha. Commands and settings change between releases, so please don't build anything on it that must never break. If you'd like to see what it's like, there's [a course](/docs/learn/) that builds a lakehouse for a small shop, starting from an empty folder. It doesn't need Docker, or any background in data engineering beyond a little Python and SQL. Like the small version, it installs phlo from GitHub for now.

And if you've joined these tools together yourself, tell me which part took you longest. The easiest place is [an issue on GitHub](https://github.com/phlohouse/phlo/issues).
