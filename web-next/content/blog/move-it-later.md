---
title: The day the table doubled
description: Copying a project's tables to a bigger setup was the easy part. Then a load ran again.
date: 2027-01-19
---

Everyone who sets up a data platform gets the same advice: pick the big one now, because moving later will hurt. It's how you end up with a platform for a hundred people and a team of two.

Last week I wrote about [the smallest version of phlo](/blog/a-lakehouse-for-one-person/), which keeps its tables in a folder and needs no servers. My answer to that advice was that one command moves a project to the big version when you need it. That's easy to say. This is about how the command came to exist, and what happened when the move was done without it.

---

The test project was small on purpose. It ran on DuckLake and DuckDB, the same two tools the small version uses for its tables, with Dagster as the scheduler. It had nine tables, loaded in most of the ways phlo can load one. Some loads add rows to the end of a table. Some replace the rows that match. Some read files, some build one table from others.

Moving it by hand meant copying every table out of DuckLake and into Iceberg, pointing the settings at the new tools, and starting it up. Both formats keep their rows in Parquet files, so the copying was straightforward. All nine tables arrived with the same values, and all nine went back again.

If you'd stopped there, you'd have called it a success. The tables were right.

---

Then came the first load on the new side.

The new setup came with a new, empty scheduler, and a scheduler keeps its own notes on what it has done. The new one had no notes. The project covered 720 days. Two had been loaded, and it said none had.

That looks like a cosmetic problem, until somebody sees a missing day and loads it, which is what you're supposed to do with a missing day. The table that replaces matching rows was fine. The table that adds rows to the end went from ten rows to twenty.

![The old scheduler knows which days are loaded. After copying only the tables, the new one shows every day as missing, and loading a day again takes a table from 10 rows to 20.](/blog/images/a-doubled-table.svg)

There was no error. The load had been told a day was missing, and it loaded it.

I think this is the real reason people say moving hurts. The data is the part everyone plans for. What gets left behind is what the old system knew: which days are done, how far each load had read, which views were built on which tables. None of it is in the tables, so you can compare every row and still miss it.

---

The rest of the list was smaller. A view isn't copied when you copy tables, and one model failed until its view was built again. A few lines of SQL had to change, because DuckDB accepts things that Trino doesn't. One rule for hiding a column used a function that Trino hasn't got in that form. The settings were accepted, and then every query on that table failed.

Moving a project also turned out to be a good way of finding bugs that had nothing to do with moving. The worst was in loads that remember how far they've read. If the check failed, the rows were refused, as they should be. But the bookmark had already moved past them. The next run carried on from the bookmark, skipped 500 rows, and reported success.

That one could have hit anybody. It's fixed now, and the bookmark moves only once the rows are in the table.[^1]

---

So the command does the parts you'd forget. It's called `phlo migrate stack`, and in order, it:

1. Checks your SQL against the new tools, and stops there if something won't work. You can run only this step, and it changes nothing.
2. Installs the new tools, checks your settings against them, and copies the tables.
3. Reads every table back and compares each column with the original: how many empty values, the lowest, the highest, the total.
4. Tells the new setup which days are already loaded, and when.
5. Builds the views again.

On a test project, all 1,170 rows matched when a separate script compared them. If a step fails, the project goes back to how it was, because the old tables are only read. A first move to the big version takes about nine minutes, and nearly all of that is Docker building images.

You can also change your mind, up to a point. `--undo` took 41 seconds. It refuses once you've loaded something on the new side, because going back would lose those rows without telling you. Then you have to move again, in the other direction, and take the rows with you.

---

It isn't magic. The older versions of your tables stay behind, and so does the old scheduler's list of runs. SQL that means slightly different things on the two engines is listed for you to read, because the command can't tell which meaning you wanted. And I've only tried it on small projects. Copying a few thousand rows says little about copying a few billion, so if that's you, try it on a copy first.

You also need the space for everything twice, until you're happy enough to delete the old one.

But it changes the advice. "Pick the big one now" makes sense if moving is a project of its own, with a plan and a weekend. If it's a command that checks its work and can go back, you can pick what suits you today.

And if you're moving between tools that have nothing to do with phlo, the lesson still works. Comparing rows is worth doing, but before you do, write down what the old system knows that isn't in a table. Then load one day twice on the new one, on purpose, and count.

The [guide](/docs/guides/move-between-stacks/) has the whole thing, including the steps by hand. It isn't in a release yet, so for now [install phlo from GitHub](/docs/getting-started/install/).

[^1]: The fix has a sting of its own. The bookmarks now live somewhere else, so the first load after upgrading an existing project reads those sources from the start. A table that only adds rows gets them again, which you may recognise.
