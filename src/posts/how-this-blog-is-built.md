---
title: How this blog is built
date: 2026-01-11
---

Each change starts as a GitHub issue. Adding the `agent` label starts a coding
agent, which opens a pull request. A second agent reviews it, CI builds it and
scans it for secrets, and a human approves the deploy to GitHub Pages.
