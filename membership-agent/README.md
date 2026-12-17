# Proactive Membership Assistant

An illustrative prototype exploring how agentic AI could turn a credit card from a reactive payment instrument into a proactive membership experience.

> Concept prototype. All members, transactions, merchants and benefits are synthetic. Not affiliated with or endorsed by any card issuer.

- Product definition: [`docs/01-product-definition.md`](docs/01-product-definition.md)
- Brief and decision log: [`docs/brief.md`](docs/brief.md), [`docs/decisions.md`](docs/decisions.md)

## Status

| Layer | State |
|---|---|
| Synthetic data (3 members, 620 transactions) | Done |
| Tool layer: query, detection, eligibility, ranking | Done, 12 tests |
| Agent loop + approval gate | Next |
| Member UI | Next |
| Evaluation Lab, analytics | Later |

## Develop

```bash
npm install
npm test
npm run dev
```
