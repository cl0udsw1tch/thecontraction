# Outside repositories

Repositories we study or train models from, kept as local clones. `manifest.json` is
tracked and pins each one to a commit; the clones beside it are git-excluded and rebuilt
from the manifest.

```
subrepos/
├── manifest.json       Each repository: key, URL, pinned commit, description, license
└── <key>/              Its clone (git-excluded)
```

## Commands

From `backend/`:

```sh
.venv/bin/bayes-broker-repos list          # each repository and the state of its clone
.venv/bin/bayes-broker-repos sync          # clone what's missing, check out pinned commits
.venv/bin/bayes-broker-repos add URL [--key KEY] [--description TEXT] [--license SPDX]
.venv/bin/bayes-broker-repos pin KEY       # re-pin to the commit the clone is at now
```

A clone's state is `missing`, `pinned`, `moved` (at another commit) or `dirty` (local
changes, which `sync` leaves alone). `add` pins the repository's current head, and adopts
an existing clone at `subrepos/<key>` if its origin is the same URL.

## Rules

- Never run a repository's code before reading it. Clones don't fetch submodules, and git
  never installs a cloned repository's hooks.
- Record the license (`null` when there is none). Without one, a repository is all rights
  reserved: read it and reimplement the ideas, but don't copy its code into ours.
- Models trained from a repository record its key and the commit they ran at (see
  `bayes-broker-models register --source-repo`).
