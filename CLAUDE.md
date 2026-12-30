# Working rules for this repository

1. The owner's instructions are mandatory. If one conflicts with how something is built, ask before proceeding.
2. Nothing is published without the owner's approval. Development branches are never deployed: `scripts/deploy-guard.mjs` refuses a hosted build of any branch not listed in `deploy-allowlist.json`.
3. `node scripts/security-check.mjs` must pass before every commit and runs on every push. It is never switched off, softened or worked around, and a finding is never "allowed" without the owner's recorded approval.
4. No credentials, keys, tokens or passwords in this repository, ever. No source maps.
5. This is a public repository. Nothing confidential, internal or belonging to another product goes in it.
