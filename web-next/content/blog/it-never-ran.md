---
title: It passed its tests, and it could never have worked
description: phlo has shipped a package for running Airbyte since September. In December it got started for the first time.
date: 2027-02-02
---

You find a tool that says it works with the thing you already use. It's on the list, there's a page about it, and there's one command to run. You run it, and it doesn't start. So you spend the evening working out what you did wrong.

Airbyte is an open-source tool that copies data from other systems, and it has ready-made connectors for hundreds of them. It was in phlo from the first commit, and it made up six of the eleven services I mentioned in [the first post](/blog/what-im-building/). A week later I replaced it with dlt, a Python library that does the same sort of job without any services at all.

In September 2026 it came back, as an optional package. You'd run `phlo services add airbyte`, phlo would start Airbyte next to your other tools, and its syncs would run on phlo's schedule. It was labelled a preview, and it's still in the latest release, 0.20.

It never ran a single sync, and it couldn't have.

---

The package had tests, and they passed. They checked that the package was found, that its settings had the right shape, and that the exact version of Airbyte was pinned. They checked the code that talks to Airbyte, too, using a pretend Airbyte that gave the expected answers.

None of them started it.

In December that finally happened, and it took four goes to reach the bottom.

First, the package you'd install was missing three files that it needed to start. They were in the repository, so it looked complete there. That was fixed.

Then the step that prepares Airbyte's database failed, because it was putting its tables in the wrong place. Fixed too, and the output said `Migration finished!`.

Then it turned out that nothing in a normal project ever ran that step. And when it did run, Airbyte and Dagster, sharing one database, both wanted a table called `jobs`. So Airbyte got a database of its own.

That left the last one. With all of that out of the way, Airbyte started up, looked for a Kubernetes secret, didn't find one, and stopped.

![Four problems, one behind the other: three files missing from the package, tables in the wrong place, two tools wanting a table called jobs, and at the bottom, Airbyte needing Kubernetes.](/blog/images/four-problems-deep.svg)

Airbyte stopped supporting Docker Compose with version 1.0. It runs on Kubernetes, and every sync is a pod of its own. phlo runs its services with Docker Compose. The first three fixes were correct, and none of them could have helped.

---

A preview is allowed to be broken, up to a point. That's partly what the word is for, and the package's own page did say that syncs needed a full Airbyte installed somewhere else. But it also gave you a command to start one, and that command couldn't work. Calling something a preview tells people it might let them down. It doesn't tell them that nobody has tried it.

There was a way to make it work, which was to put a small Kubernetes inside phlo. It would have needed about 8 GB of memory and a container with full control of the machine, to run a tool whose makers already provide an installer. There was an older Airbyte that still ran under Compose, too, but nobody maintains it.

So the next release of phlo won't start Airbyte at all. You run Airbyte yourself, or pay for their cloud version, and give phlo its address and a key. phlo starts the syncs, waits for them, and fails the run if one fails. It promises less than before, and this part works.

---

The more important change is the test. It installs a real Airbyte on an empty machine, creates a connection, runs a sync through phlo, and counts the rows that arrive in the table. There should be 50. It takes about twelve minutes, so it runs at night.

A test like that, pointed at the Airbyte phlo used to start, would have failed on the first day.

I don't think the old tests were bad. Each one checked something true. But the pretend Airbyte was written from the same assumptions as the code it was testing, so it was never going to disagree. If a test needs a stand-in for the other side, it can tell you that your code does what you meant. It can't tell you that you were right about the other side.

There's a good argument against testing with the real thing, which is that it's slow and it breaks for reasons that aren't yours. Twelve minutes is a long time to wait for one package, and one day that test will fail because a download server is having a bad night.[^1] So the stand-ins are still there, and they run on every change. But they're for speed. Something, somewhere, has to talk to the real one.

---

If you look after something that depends on other people's software, here's a cheap version of the same check. List everything your project says it works with. Beside each one, write the last date that anybody saw it work, with the real thing on the other end, and how you know.

If I'd written that list for phlo, it would have had blanks. Now most of the optional packages get started and used for real every night. Not all of them, though.

Then take the oldest blank on your list, and run the command from your own documentation, on an empty machine, the way a stranger would. It'll cost you an evening. The other way, it costs somebody else theirs.

If you use Airbyte, [this guide](/docs/guides/sync-airbyte-connections/) shows how to connect it. That version isn't in a release yet, so you'd [install phlo from GitHub](/docs/getting-started/install/).

[^1]: Probably the night before you wanted to release something.
