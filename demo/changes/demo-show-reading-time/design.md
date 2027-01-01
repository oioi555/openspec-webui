# Design

## Context

See proposal.md for motivation. This is a demo sample, not a planned feature.

## Goals / Non-Goals

**Goals:**

- An estimate that is good enough to decide between now and later.

**Non-Goals:**

- Learning how fast one person reads.

## Decisions

**Count words, and characters for Chinese and Japanese.** These languages have no spaces between words, so a word count would report one minute for everything.

| Text | Speed |
| --- | --- |
| Words | 200 per minute |
| Chinese and Japanese characters | 500 per minute |
| Code | half of that |

**Round up to full minutes.** "1 min" is honest for a short text, and nobody plans with seconds.

## Risks / Trade-offs

- [Tables and lists read faster than prose] → Accepted. The number is an estimate, and the text says "about".
