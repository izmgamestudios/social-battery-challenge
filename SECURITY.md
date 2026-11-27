# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Use GitHub's [private vulnerability reporting](https://github.com/izmgamestudios/social-battery-challenge/security/advisories/new) or email **izmgamestudios@gmail.com**.

Include steps to reproduce and the impact. You will get a reply within 7 days.

## Scope

The app has no backend and stores data only in the browser's localStorage. Relevant issues include:

- script injection through task text, translations or stored data (all stored data is validated on load and rendered as text)
- links in the app that could lead users somewhere unsafe
- dependencies with known vulnerabilities

## Supported versions

Only the latest release on `main` receives fixes.
