# Security Policy

## Supported Versions

Only the latest minor release receives security fixes. Older versions are
not maintained and should be upgraded.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

Please report vulnerabilities privately. Do **not** open a public issue.

- **Preferred:** Use GitHub's [Private Vulnerability Reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
  via the repository's **Security** tab → **Report a vulnerability**.
- **Fallback:** Email the maintainer at the address listed in the repository
  profile if private reporting is unavailable.

When reporting, include:

- A description of the vulnerability and its impact.
- Steps to reproduce (proof of concept if possible).
- Affected version(s) and environment (browser, OS).
- Any suggested mitigation.

### Response targets

| Stage                  | Target time |
| ---------------------- | ----------- |
| Acknowledgement        | 72 hours    |
| Initial triage         | 7 days      |
| Coordinated disclosure | 90 days     |

We aim to keep you informed throughout triage and remediation. If a fix is
not yet available, we will share a timeline and any workarounds.

## Scope

**In scope:**

- Vulnerabilities in the extension code, build tooling, or bundled
  dependencies shipped in a released version.
- Issues that allow an attacker to execute code, exfiltrate data, or bypass
  the extension's security boundaries.

**Out of scope:**

- Vulnerabilities in third-party services or dependencies that are not
  bundled in a release (report those to the respective upstream project).
- Findings from automated scanners without a reproducible impact.
- Social engineering, denial-of-service against the maintainers, or issues
  requiring physical access.

## Safe Harbor

We support good-faith security research. We will not pursue or support legal
action against researchers who:

- Make a good-faith effort to avoid privacy violations, data destruction, and
  service degradation.
- Do not intentionally exploit the issue beyond what is needed to demonstrate
  it.
- Give us reasonable time to remediate before public disclosure.

## What NOT to do

- Do not open public issues, pull requests, or discussions for security
  reports.
- Do not post about the vulnerability on social media or in public channels
  before coordinated disclosure.
- Do not include credentials or personal data in reports.