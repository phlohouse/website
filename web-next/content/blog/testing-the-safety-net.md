---
title: The safety net was reading the wrong table
description: I built a feature to stop bad data reaching anyone. Then I tested it properly.
date: 2027-01-26
---

A shop's data loads overnight. The orders arrive. The items in those orders don't, because somebody typed a quantity of -1 and a check stopped the load, which is what the check is for. At seven in the morning someone opens a report. Yesterday has orders with nothing in them.

Every check did its job. Each table is right on its own. They just don't belong to the same day.

There's a well-known fix, called write-audit-publish. Netflix was [presenting it in 2017](https://www.slideshare.net/slideshow/whoops-the-numbers-are-wrong-scaling-data-quality-netflix/77278406), under the excellent title "Whoops, the numbers are wrong!". You write the night's data to a private copy, run the checks on the copy, and publish everything at once if they pass. If they don't, readers keep yesterday's tables, which are a day old and agree with each other.

I build a lakehouse framework called phlo, and it has had a version of this since November 2025. In December 2026 I finally had it tested the way it should have been from the start. This is about what turned up.

---

The version I had did work, on the path I'd built it for. You turned on one setting, ran a load, watched a branch appear in the catalogue, saw the checks pass and the branch merge. If a check failed, the branch stayed where it was and the real tables didn't change. There were tests for all that, and they passed.

What I hadn't done was take a new project and use every path a real one would use: a schedule, a retry, a dbt model, an exported file, two runs at once.

The worst bug was in the dbt models. A load would write its new rows to the private copy, as designed. Then the dbt models ran, and they were supposed to read those new rows. But if your dbt sources named the catalogue, as my own documentation told you to, they read the published tables instead. So the staging models were rebuilt from the old data, the checks ran on the result, and the checks passed. Of course they passed. It was yesterday's data, and yesterday's data was fine.

![The load writes tonight's rows to a private copy. The next model should read them there, but it read the published table, which still held yesterday's rows. So the checks passed and the run was published.](/blog/images/the-wrong-table.svg)

Nothing in the output looked wrong. The run was green and it was published.

Exports had their own version of this. A file meant for somebody else was also built from the published tables, so it held the old data, and it was sent *before* the audit had run. The point of the feature is that nothing leaves until tonight's data has passed.

---

There were more than a dozen bugs in that first round. If a step failed and was retried, the run could be published and then sit there marked as unfinished for ever, holding up the runs behind it. The first two scheduled runs in a new project blocked each other. Airflow built an entire dbt project when you'd asked for a few of its models.

I fixed them, and wrote the paths down as scenarios that run every night on a new project. All eleven passed.

Then there was a second round, starting from scratch. It only looked and reported, and the fixes were made separately. It found seven more.

The one I'd least like to explain to somebody is this. You start a load, and it has to wait because another run is using the table. You change your mind and press Ctrl-C. The terminal prints `Aborted`. Inside the container, the load carries on waiting, gets its turn, runs, and publishes.

You could argue that the other bugs were gaps in the feature. That one told you, in writing, that it had stopped.

---

You could say this shows the idea isn't worth it, and for some projects I'd agree. If you're the only reader of your tables, a half-loaded night is an annoyance, and you'll spot it. Write-audit-publish adds up to a minute before new rows appear, and when a check fails, a person has to come and look. That's why it's off in phlo unless you ask for it.

But if other people rely on the tables, I don't know a better answer. Hardly any of those bugs were in the idea itself. They turned up where it met the scheduler, dbt, the exports and the terminal. You're unlikely to look there, because each of those seems fine on its own.

There's an uncomfortable part too. phlo has said for about a year that it protects you from this. Some of these bugs were that old, and some were in parts I'd added days before. The tests covered the path I'd built it for, and few of the others.

---

There are 19 scenarios in the nightly run now. I don't believe that's all of them. But most of what's useful in them isn't specific to my code, and if you have any version of this pattern, home-made or bought, you can try them this week:

1. **Load a row you can recognise, and follow it.** Is it in the private copy? Is it in the *next* table, the one built from the first? That second question is the one that caught me out.
2. **Fail a check on purpose, then look at everything that leaves the building.** Files, emails, dashboards with their own cache. Not just the table.
3. **Make a step fail once and succeed on the retry.** Then see if the run finishes, or gets stuck.
4. **Kill it halfway.** Ctrl-C, then `kill -9`, then turn the machine off.[^1] See what gets published.
5. **Start two at once**, for the same table.

It should take an afternoon. I'd start with the first one, because it needs no tools and it's the bug that never shows up as an error.

The person opening the report at seven doesn't know any of this machinery exists. They'll only find out about it on the morning it doesn't work.

The docs [explain how phlo does it now](/docs/concepts/write-audit-publish/). The fixes came after 0.20 and aren't in a release yet, so if you're using this, [install phlo from GitHub](/docs/getting-started/install/).

[^1]: Preferably one of your own.
