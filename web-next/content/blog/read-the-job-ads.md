---
title: Read the job ads
description: I checked what suppliers say companies run against what those companies are hiring for.
date: 2027-02-09
draft: true
---

Try to find out how another company runs its data. You search for its name and "data platform", and near the top is a supplier's customer story. There's a photo of the head of data, a quote about unlocking something, and a number that went up by 300%. Often there's no date, and nothing to tell you whether any of it is still running.

I've read a lot of these, because I've been [collecting how organisations run their data](/stacks/). Of the 858 I could describe in detail, 406 came from a supplier. That's nearly half of what I know, told to me by the people who made the sale.

I don't think customer stories are lies. But they get written once, close to the happiest day of the project, and nobody has a reason to go back and update them. I wanted to know how well they age.

---

The check I settled on was job ads.

Many companies publish theirs through a handful of hiring services, where they are easy to read in bulk. They also have an unusual quality for something a company writes about itself: being wrong is expensive. If you ask for three years of Snowflake and you left Snowflake last spring, you'll spend a month interviewing the wrong people.

So for every company with current data job ads, I took the tools its sources named and looked for them in the ads. Some of my entries came from job ads in the first place, and checking those against job ads would have been marking my own homework. I left them out.

| Where the tool was named | Company and tool pairs | Also in the job ads |
| --- | --- | --- |
| The company's own blog, talk or paper | 418 | 290 (69%) |
| Only a supplier's story | 298 | 49 (16%) |

When a company's own engineers had written about a tool, it was in the ads about seven times in ten. When only the supplier had, it was about one time in six.

I'd expected a gap, though a much smaller one.

---

Some of it is innocent, and the suppliers deserve a fair hearing.

You don't hire someone to run Fivetran. Not having to is the reason you bought it. Any tool that does its job quietly is likely to be missing from job ads, and the two columns don't hold the same mix of tools. So compare like with like. Six tools have enough results in both to compare: Snowflake, BigQuery, Databricks, dbt, Airflow and Spark. Across those, first-hand claims held up 75% of the time (168 of 224) and suppliers' claims 27% (39 of 146). Snowflake is the kindest case for the suppliers, at 42% against 81%, and that's still about half.

A missing tool also isn't proof that it has gone. Ads are short, and teams leave things out. In my list, the small companies are nearly all there because of a supplier, and I'd guess small companies post fewer ads, so there are fewer places for a tool to show up. Many of the supplier rows were also gathered by an automated sweep and haven't been read line by line, so some of the misses may be my own errors. And the check only covers companies that use those hiring services, which favours tech firms. A hospital trust is unlikely to be in it.

So I wouldn't read 16% as "five out of six customer stories are out of date". I'd read it as "a customer story, on its own, tells you much less than it seems to". Many describe a pilot, or one team in a big company, and leave you to assume the rest.

---

There's a second problem, which no check on individual stories would catch: who gets written about, and by whom.

Teams that build their own platform like to write about it. They have an engineering blog, they give talks, and they'd like to hire people who enjoy reading that sort of thing. Teams that buy a platform seem less likely to, so they often appear when the supplier writes about them. Read only the blogs and you'll conclude that everybody builds. Read only the customer stories and you'll conclude that everybody buys.

The team with a warehouse, forty dbt models and no complaints barely appears in either. I suspect there are a lot of those, and I have no way to count them.[^1]

---

This is the order I trust things in now:

1. The company's own engineers, in a post, a paper or a talk. A talk at a supplier's conference counts, if it's their own staff on stage.
2. The company's current job ads.
3. Everything else, including customer stories and press.

Job ads have their own weakness, which is that they say what a team uses and never how, or whether it's happy. For that you still need the first kind. But they're current and free.

On the stacks page, each row says which kind of source it came from, and has a tick if current ads name some of its tools as well. I checked those in December 2026, so they'll go stale too.

If you're choosing a platform and somebody sends you a customer story, look for the date first. Then open that company's careers page and search the data engineering ads for the product's name. If it isn't there, that's a good question for the next call with the supplier.

The [job ad check](/stacks/method/) is on this site, tool by tool.

[^1]: If you're on one of these teams, I'd like to hear from you. "It's fine, we don't think about it much" is the least published sentence in data engineering.
