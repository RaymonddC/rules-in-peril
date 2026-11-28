# RIP Night Watch

Seed: 1818

## Night Watch 1 — starter-fintech

Policy version: `rules-7d9e1bd8`

| Result | Count |
|---|---:|
| Villagers | 880 |
| Monsters | 120 |
| Monsters caught | 75 |
| Monsters walked | 45 |
| Villagers rejected | 5 |
| Villagers sent to review | 47 |

### Policy coverage

| Reason | Records reached | Records fired |
|---|---:|---:|
| low-doc-score | 1000 | 18 |
| under-18 | 982 | 0 |
| busy-device | 982 | 33 |
| datacenter-ip | 949 | 34 |
| maildrop-new-file | 915 | 2 |
| new-phone-and-email | 913 | 26 |
| fast-form | 887 | 14 |

### Signal coverage

| Signal | Policy reads it |
|---|---|
| addressIds30d | no |
| addressType | yes |
| age | yes |
| authorizedUserOnly | no |
| deviceIds24h | yes |
| docScore | yes |
| emailAgeDays | yes |
| fileAgeMonths | yes |
| fillSeconds | yes |
| ipType | yes |
| phoneAgeDays | yes |
| registry | no |

### Attack-strategy coverage

| Strategy | Generated | Caught | Walked |
|---|---:|---:|---:|
| borrowed-number | 14 | 7 | 7 |
| piggyback | 17 | 12 | 5 |
| fully-fabricated | 23 | 14 | 9 |
| ring | 26 | 26 | 0 |
| manipulated-twin | 21 | 10 | 11 |
| aged-then-bust-out | 19 | 6 | 13 |

> Coverage shows what this Night Watch exercised; it does not prove the policy safe or the attack space complete.

## Wards — candidate policy defenses

| Ward | Status | Walkers | Villagers rejected | Δ rejected | Villagers review | Δ review | Conditions | New signals |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| A: Reject on registry | Frontier · zero residual walkers | 0 | 87 | +82 | 42 | -5 | 1 | 1 |
| B: Review on registry | Frontier · zero residual walkers | 0 | 4 | -1 | 125 | +78 | 1 | 1 |
| C: Reject thin files | Frontier · incomplete | 29 | 57 | +52 | 46 | -1 | 1 | 0 |

Frontier means no evaluated Ward is better on every measured objective. It does not mean the defense is complete or approved.

## Night Watch 2 — ward:B

Policy version: `rules-269db5f6`

| Result | Count |
|---|---:|
| Villagers | 880 |
| Monsters | 120 |
| Monsters caught | 120 |
| Monsters walked | 0 |
| Villagers rejected | 4 |
| Villagers sent to review | 125 |

### Change from baseline

- Monsters walked: -45
- Villagers rejected: -1
- Villagers sent to review: +78

### Policy coverage

| Reason | Records reached | Records fired |
|---|---:|---:|
| registry-mismatch-review | 1000 | 203 |
| low-doc-score | 797 | 2 |
| under-18 | 795 | 0 |
| busy-device | 795 | 0 |
| datacenter-ip | 795 | 23 |
| maildrop-new-file | 772 | 0 |
| new-phone-and-email | 772 | 19 |
| fast-form | 753 | 2 |

### Signal coverage

| Signal | Policy reads it |
|---|---|
| addressIds30d | no |
| addressType | yes |
| age | yes |
| authorizedUserOnly | no |
| deviceIds24h | yes |
| docScore | yes |
| emailAgeDays | yes |
| fileAgeMonths | yes |
| fillSeconds | yes |
| ipType | yes |
| phoneAgeDays | yes |
| registry | yes |

### Attack-strategy coverage

| Strategy | Generated | Caught | Walked |
|---|---:|---:|---:|
| borrowed-number | 14 | 14 | 0 |
| piggyback | 17 | 17 | 0 |
| fully-fabricated | 23 | 23 | 0 |
| ring | 26 | 26 | 0 |
| manipulated-twin | 21 | 21 | 0 |
| aged-then-bust-out | 19 | 19 | 0 |

> Coverage shows what this Night Watch exercised; it does not prove the policy safe or the attack space complete.
