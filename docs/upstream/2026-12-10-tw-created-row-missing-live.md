# People list: a record created through the API raises the filtered count live, but its row never appears

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-RT-002 (`tests/twenty/live/realtime.spec.ts`) · **Observation:** [twenty-known-issues.md](../observations/twenty-known-issues.md) (TW-RT-002-F1)

## Summary

User B has the People list filtered by a name prefix, with one matching seed row. User A creates a matching person through `POST /rest/people` (HTTP 201). B's live stream is working: an update to the seed row reaches B's list in 128 to 400 ms. B's view count then reads "All People · 2" while one row is shown. The new row is still absent 15 seconds later, with no navigation.

## Steps to reproduce

1. As user B, open the People list with a name-prefix filter that matches one seed row.
2. Confirm B's live stream by updating the seed row from another browser context.
3. As user A, create a matching person with `POST /rest/people`.
4. Wait 15 seconds and read B's count and rows.

## Expected

The created record appears in B's filtered list, as the client's create-event handling intends. The count and the visible rows agree.

## Observed

The count reads 2 and one row is shown. The new row does not appear.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness. Two users.
- P1 harness pin `v0.3.0`. The observation probe used harness `v0.2.11`.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-RT-002`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe of 17 of 17 creates, repeated in the build runs.

## Upstream check

The observation cites the client hook `useTriggerOptimisticEffectFromSseCreateEvents.ts`. It was not located upstream in this pass: not checked.

## Duplicate check (2026-12-10)

- `created record not shown in filtered list realtime`: 0 results.
- `realtime list count does not match rows`: 0 results.

Not re-run on upstream HEAD.
