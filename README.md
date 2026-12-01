<div align="center">

# Support Queue Planner

**A browser-based support operations toolkit for SLA deadlines, ticket capacity, QA scoring, and shift handovers.**

![License](https://img.shields.io/badge/License-Apache--2.0-34d399?style=for-the-badge)
![Runtime](https://img.shields.io/badge/Runtime-Browser-111827?style=for-the-badge)
![Data](https://img.shields.io/badge/Data-Synthetic-0f766e?style=for-the-badge)

</div>

---

## What it does

Support Queue Planner brings together four practical support-operations utilities:

- **SLA Deadline Calculator** — estimate response deadlines using elapsed-time inputs.
- **Ticket Queue Capacity Planner** — compare estimated handling capacity with incoming demand.
- **Support QA Scorecard** — calculate weighted quality results from a scorecard.
- **Shift Handover Summary** — turn ticket rows into a handover snapshot of status, urgent work, and unassigned ownership.

It is designed for support-team planning exercises and operational learning, not as a replacement for a live helpdesk or workforce-management platform.

## Run locally

No build step, package installation, account, or external service is required.

```bash
git clone https://github.com/shajeersheikh/support-queue-planner.git
cd support-queue-planner
```

Open `index.html` in a modern browser, select a tool, adjust the synthetic inputs, and choose **Run analysis**.

## Shift handover input

Paste one ticket per line using four comma-separated fields:

```text
Ticket ID, priority, status, owner
INC-101,urgent,open,Ana
INC-102,high,pending,unassigned
INC-103,normal,resolved,Bilal
```

The summary reports ticket totals by status, urgent and high-priority unresolved work, and unresolved tickets without an assigned owner. Use synthetic or anonymized data; this utility does not connect to a helpdesk.

## Example scenario

The included queue-capacity example uses:

| Input | Example |
| --- | ---: |
| Agents | 7 |
| Availability | 75% |
| Estimated demand | 225 tickets |
| Estimated capacity | 210 tickets |
| Remaining backlog | 15 tickets |

These values are illustrative and should be replaced with actual, validated operating assumptions before using the model for staffing decisions.

## How to use the outputs

1. Replace the sample inputs with a clearly defined scenario.
2. Check assumptions such as handling time, availability, working hours, and SLA policy.
3. Run the analysis.
4. Compare the result with the source queue and the team's actual operating rules.

## Scope and limitations

- Uses simplified calculations and synthetic sample data.
- Does not connect to Zendesk, Freshdesk, Jira, or another ticketing system.
- Does not ingest live tickets or employee performance records.
- SLA outcomes depend on the policy and calendar assumptions supplied by the user.
- Capacity estimates are planning aids, not staffing guarantees.

## Related work

Part of the [Operations Lab](https://github.com/shajeersheikh/operations-lab) collection of ERP, retail, and support-operation tools.

## Feedback

Open an issue with the scenario, synthetic inputs, expected output, and observed output.

## License

Released under the [Apache License 2.0](LICENSE).
