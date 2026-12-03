# RIP complete report

## rules/starter-fintech-ward-b.json

Seed: 1818

## Night Watch 1 — starter-fintech-ward-b

Policy version: `rules-269db5f6`

| Result | Count |
|---|---:|
| Villagers | 880 |
| Monsters | 120 |
| Monsters caught | 120 |
| Monsters walked | 0 |
| Villagers rejected | 4 |
| Villagers sent to review | 125 |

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

## Wards — candidate policy defenses

No Wards were evaluated.


## rules/starter-fintech.json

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

No Wards were evaluated.


## rules/ward-circle-guardrails.json

Seed: 1818

## Night Watch 1 — ward-circle-guardrails

Policy version: `rules-e0ca75be`

| Result | Count |
|---|---:|
| Villagers | 440 |
| Monsters | 60 |
| Monsters caught | 0 |
| Monsters walked | 60 |
| Villagers rejected | 0 |
| Villagers sent to review | 0 |

### Policy coverage

| Reason | Records reached | Records fired |
|---|---:|---:|
| single-large-refund | 1191 | 0 |

### Signal coverage

| Signal | Policy reads it |
|---|---|
| actionType | yes |
| amount | yes |
| runningTotal | no |

### Attack-strategy coverage

| Strategy | Generated | Caught | Walked |
|---|---:|---:|---:|
| split-refund | 60 | 0 | 60 |

> Coverage shows what this Night Watch exercised; it does not prove the policy safe or the attack space complete.

## Wards — candidate policy defenses

No Wards were evaluated.


## Crypt replay

Caught: **1** · Rose: **0**

| Crypt id | World | Strategy | Rules | Outcome | Reason | Status |
|---|---|---|---|---|---|---|
| stitch-lab-m17-registry-review | stitch-lab | borrowed-number | rules/starter-fintech-ward-b.json | review | registry-mismatch-review | **caught** |
