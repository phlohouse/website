---
title: I measured whose website I'd read
description: My favourite finding, that company size decides the data platform, fell apart when I checked where each story came from.
date: 2027-01-05
---

In December this site told you that small companies pick Snowflake and large ones pick Databricks. There was a chart. It was the first finding on the page, because it was the one I liked best, and it's the kind of thing you can repeat in a meeting without anybody asking a follow-up question.

I've taken it down. The numbers were right, but they weren't measuring what I said they were.

---

Some background. I build an open-source lakehouse framework, and I kept catching myself saying "most teams use" followed by a word I couldn't back up with anything better than conference talks. So I started a list of organisations and what they run. It got out of hand, and now has 3,251 organisations in it. Most are only a name on a customer page or a list of users.[^1] But 858 are described in enough detail, by their own engineers, their suppliers or their job ads, to say something about what they run.

I expected to sort those by industry. The pattern that kept turning up was the number of staff:

| | Under 500 staff | 20,000 or more |
| --- | --- | --- |
| Snowflake at the centre | 46% | 14% |
| Databricks at the centre | 6% | 37% |
| Names Fivetran | 48% | 8% |
| Names Spark | 10% | 56% |

You can see why I liked it. It even comes with an explanation. A company of 200 has two or three data people, so it buys the loading, writes some SQL and gets on with its life. A company of 20,000 can afford a room full of data engineers, and they write Spark.

I had the explanation ready about a minute after I had the chart. That should have worried me more than it did.

---

While I was writing this post, which was going to be about how many people work at your company, I split the chart by who had written each source. I'd meant it as a formality, for the paragraph near the end where you list your caveats.

Of the 155 small organisations, 145 were there because a supplier had written about them. So I looked at which suppliers.

75 of the small ones name Fivetran. For 63 of those, one of the sources is a customer story on Fivetran's own website. At the other end, 32 of the very large organisations have Databricks at the centre, and 27 of them have a story on Databricks' website.

Much of my list came from going through suppliers' story libraries, and those are two big ones. Of the 406 detailed entries that rest on a supplier, 117 link to Fivetran's website and 102 to Databricks'. More than half of the Fivetran ones are about small companies. Databricks' are mostly about large ones, or at least the ones I could put a size on are. I had read both, put them in one table, sorted it by size, and found Fivetran's customers at one end and Databricks' customers at the other.

Snowflake is the part I find funniest. Its strength among small companies isn't even its own doing. Of the 72 small organisations with Snowflake at the centre, 32 have a story on Fivetran's website and 19 on dbt's, with a few on both. If you're writing about a tool that loads or transforms data in a warehouse, there will be a warehouse in the story.

---

The obvious repair is to leave the suppliers out and draw it again.

At the small end, that finishes it. Ten organisations are left, and you can't say anything about small companies from ten of them.

There are more at the other sizes, described by their own engineers or their job ads:

| No supplier stories | 500 to 4,999 staff | 5,000 to 19,999 | 20,000 or more |
| --- | --- | --- | --- |
| Organisations | 71 | 41 | 36 |
| Databricks at the centre | 15% | 17% | 11% |
| Snowflake at the centre | 13% | 17% | 19% |
| Names Spark | 54% | 51% | 36% |

The Databricks slope has gone. Spark, which was supposed to be the big companies' tool, is named least often by the biggest of the three. These are small groups, so I wouldn't build a new theory on that either.

There is one outside check, the 2025 Stack Overflow survey, which asks developers what they worked with in the past year and how big their employer is. Databricks goes from 1.3% at companies with fewer than 20 people to 6.9% at companies with 10,000 or more. In December I wrote that developer surveys showed the same pattern. Snowflake goes from 2.1% to 6.2%, so it is commoner at big companies too, which is not what my chart said. Databricks does climb faster, from a little behind Snowflake to a little ahead, so size may matter somewhat. It's nothing like the gap I drew.

---

What annoys me is that I knew. The page the chart was on already said that teams that build write about it, and teams that buy show up in the seller's case study. I had written the warning down, and then put a finding above it that ignored it.

I think that's how it usually goes. A caveat at the bottom of the page feels like dealing with the problem. It tells the reader to be careful, and the author gets to carry on. The only thing that would have caught this was redrawing the chart without the rows I'd warned about, which took a few minutes.

So that's the thing I'd pass on. If you have a chart you're proud of, and its rows came from more than one place, count them by where they came from before you count them by anything else. If one end of your chart is mostly one source, you may have a chart of your sources.

It works on other people's charts too. When a report tells you what companies of your size are using, look at who paid for it, and then at whose customers were easiest to ask.[^2]

---

Some of the list survives. Among the 452 organisations described by anyone other than a supplier, 49% name Airflow, 30% name Spark and 26% name dbt. Fivetran, named by 19% of all 858, is named by 5% of these. These lean towards companies with engineering blogs and data jobs to advertise, so they aren't a picture of everybody. But at least I know which way they lean.

I still don't know what small companies run. I'd guess that plenty of them do buy a warehouse and a loading tool, and that Fivetran's customer stories are perfectly accurate about the people in them. I only know that I can't show it with this list, and that I said I could.

If you were in a meeting where somebody repeated it, I'm sorry. You can tell them the follow-up question is "who wrote it down?"

The [table](/stacks/table/) is on this site, with a link to the source of every row and a filter for who wrote it.

[^1]: Mostly the customer pages of Google Cloud and Snowflake, and lists of users kept by ClickHouse and by open-source projects. I doubt many names ever come off those, so for all I know half of them tried the tool once in 2019. They are in the table and in none of the numbers here.

[^2]: This includes me. I make a lakehouse framework, so I'd have been delighted by a chart saying that everyone needs a lakehouse. I didn't find one.
