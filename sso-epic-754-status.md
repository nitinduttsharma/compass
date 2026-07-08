I took a deep dive into the Phase 1 implementation work based on my catchup with @ccross and the architecture diagram @hariharpratap shared in his 1:1 a while back. Here is where I think things stand.

@cdaminato-gl @hariharpratap you are both actively working on this.

@o-lluch tagging you as Code Yellow lead to keep you across this and would value your thoughts.

@fviegas sharing for visibility.

---

## SSO Authentication Implementation - Phase 1 - Status Update

**Epic:** #754 | **DRI:** @hariharpratap | **Status:** 🟠 Code Yellow | **Updated:** Apr 22, 2026
**EM:** @nitinduttsharma | **Team:** EA Ecosystems

---

| | |
|--|--|
| Issues closed | **13** |
| Open / in progress | **17** |
| Total issues | **30** |
| Milestones complete | **~43%** |
| Working days before May gap | **7** |
| Target completion | **Late May 2026** |

---

### Risks

Hari is the sole engineer on this epic and is unavailable May 2-18 (PTO + public holidays, 12 working days). Both open issues #11291 (OpenSearch) and #11292 (Grafana) will be on hold during that window. We have roughly 7 working days to make progress before the gap kicks in. Following a discussion with @o-lluch we will explore whether @skoretzGL can support Hari for part of this period to keep things moving.

The active MR is `instrumentor!7489` (opened Apr 20, assigned to @cdaminato-gl) and it covers both OpenSearch and Grafana. It is currently blocked on two things:

1. Still in Draft status
2. Unresolved review discussions (reviewers: @cmiskell @bmckitrick @hariharpratap)

Separately, Grafana cannot go to production until we have a break glass procedure in place. SSO via oauth2-proxy replaces Grafana's existing basic auth and there is no fallback if Okta or Cognito goes down during an incident. We need @cmiskell's input to define this before the MR goes to prod.

---

### Status

**Done**

Common SSO (#960):
- #11254 - Create Cognito User Pool in Amp
- #11255 - Tenant Model Schema Extension for observability_access
- #11256 - Create Admin Group and User Management in Amp
- #11516 - Spike: SSO Authentication Rollout Strategy

OpenSearch (#772):
- #11258 - Instrumentor Cognito App Client for OpenSearch
- #11259 - Instrumentor Cognito Group and User Management
- #11260 - Deploy and Configure oauth2-proxy for OpenSearch
- #11261 - Configure OpenSearch JWT Authentication

Grafana (#775):
- #11269 - Instrumentor Cognito App Client for Grafana
- #11270 - Deploy and Configure oauth2-proxy for Grafana
- #11271 - Configure Grafana JWT Authentication with JWKS Verification
- #11272 - Configure Grafana Role Mapping from Cognito Groups
- #11274 - Extend Switchboard observability-authorization Job for Grafana

**In Progress**

- Epic #960 - Common SSO Infrastructure
  - #12239 - Resolve conflict between Okta shadow user and Cognito user (open, @hariharpratap)
  - #11263 - Create Switchboard observability-authorization Job (open, unassigned)
  - #11257 - Manual Okta Federation Setup (open, unassigned)
- Epic #772 - OpenSearch Implementation (Issue #11291, @ccross) - `instrumentor!7489` in Draft
- Epic #775 - Grafana Implementation (Issue #11292) - same MR, break glass procedure needed before prod

**Not started**

OpenSearch (#772):
- #11262 - Regional Domain Redirect for OpenSearch
- #11264 - Test Environment Validation
- #11265 - Break Glass Procedure and Runbook
- #11266 - Update Documentation and Runbooks
- #11267 - Production Deployment
- #11268 - Decommission Shared Credentials from 1Password

Grafana (#775):
- #11273 - Regional Domain Redirect for Grafana
- #11275 - Test Environment Validation for Grafana
- #11276 - Break Glass Procedure and Runbook for Grafana
- #11277 - Update Documentation and Runbooks for Grafana
- #11278 - Production Deployment for Grafana
- #11279 - Decommission Shared Credentials from 1Password

Other:
- #9922 - Ephemeral access to tenant observability (depends on #772 and #775) - note: issue title has a typo "Ephimeral"
- Team communication (no issue created)

---

### Actions needed before May 2

- [ ] @cdaminato-gl is actively working through the review discussions on `instrumentor!7489` and expects to have it ready before May 2. If anything comes up that puts that at risk, please flag early so we can plan around Hari's availability gap.
- [ ] Clear the open review discussions on `instrumentor!7489` - @cmiskell @bmckitrick @hariharpratap
- [ ] @cmiskell @hariharpratap can we get the break glass procedure defined before Grafana goes to prod?
- [ ] Create an issue for Team communication (the only remaining item without one)
- [ ] @hariharpratap before you head off, a few things I need from you:
  - Does this status look right to you? Particularly the Done items and whether the Not started sequencing still reflects your plan
  - Is Late May still realistic if `instrumentor!7489` merges in the first week back (May 19)?
  - If `instrumentor!7489` isn't merged before May 2, can @cdaminato-gl put together a short handover note so you can pick it up cleanly on May 19?

---

_Apr 22, 2026 · EA Ecosystems_
