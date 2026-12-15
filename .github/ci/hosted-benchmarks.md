# LQ-993 hosted benchmark

Full manual dispatches on the public library. One successful run per revision, with no job retries in either run. Raw runner time sums all job durations. Elapsed time spans workflow creation through completion. GitHub reported zero billable milliseconds for both. These runs measure full CI. They do not measure scoped pull requests, post-merge runs or billing savings.

| Revision | Runner time | Elapsed | Jobs |
|---|---:|---:|---:|
| [a9f19913](https://github.com/juanchavezcornejo/liquidify/actions/runs/49470884618) | 21m 16s | 12m 45s | 8 |
| [b7b47d1d](https://github.com/juanchavezcornejo/liquidify/actions/runs/49473743272) | 16m 05s | 7m 33s | 13 |

The corrected candidate used 24.4% less runner time and finished 40.8% sooner. The [cancelled initial attempt](https://github.com/juanchavezcornejo/liquidify/actions/runs/49470818305) used an additional 19m 08s of raw runner time. It exposed missing Chromium in the API job. The corrected run passed all 13 jobs.

## a9f19913

| Job | Duration |
|---|---:|
| checker unit tests | 0m 30s |
| build tokens | 0m 32s |
| supply-chain audit (advisory) | 0m 21s |
| commit message lint | 0m 11s |
| AI integration and packed consumers | 4m 17s |
| structural gates (pre-commit stage) | 0m 42s |
| verification gates (pre-push stage) | 12m 07s |
| publishable artifact (pack + exports resolve) | 2m 36s |

## b7b47d1d

| Job | Duration |
|---|---:|
| plan | 0m 13s |
| commit message lint | 0m 16s |
| checker unit tests | 0m 31s |
| build | 1m 07s |
| supply-chain audit (advisory) | 0m 17s |
| consumers | 2m 13s |
| structural | 0m 28s |
| theme | 2m 03s |
| publishable-artifact | 1m 01s |
| api | 1m 23s |
| mcp | 0m 29s |
| verify | 5m 57s |
| Liquidify CI | 0m 07s |
