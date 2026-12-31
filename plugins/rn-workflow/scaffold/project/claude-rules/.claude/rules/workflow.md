# Team workflow

Standing decisions. They apply to every task, alongside `CLAUDE.md`.

- **Spec Q&A holds real doubts only** — the questions actually asked (one at a time, with options) and the decisions their answers settle. The original request goes in the Summary; your own implementation choices go in `build.md` as notes.
- **Always ask "Approved by".** Never fill it from git authorship or the current git user. Offer the team's git names plus "Pending — record at Gate A".
- **Shipped rides with the PR, without asking.** In the same turn a feature's PR is opened, set its status to **Shipped** — spec header, both module indexes, a Changelog row linking the PR — as that PR's last commit, and push it. Never a separate status-only PR.
- **Offer the PR review as soon as a PR is open** — `/review-pr`, five separate reviewers. Fix only the findings the developer confirms, then commit and push to the same PR after their yes.
- **A file you reverted that changes again on disk is the developer's own edit.** Don't revert it again; ask once whether to keep it. A revert request mid-feature reverts completely, helper constants included.
- **A library-setup fix needs the library's docs.** For a line in `MainActivity`, a Podfile entry or a Babel plugin, link the official docs for the installed version and confirm the API exists there — before the first edit.
- **Removing a component removes its docs.** Grep `docs/`, `src/` and `__tests__/` for its names; never leave a comment citing a deleted decision.
- **Mutation-check every "it does not …" test:** remove the code path, confirm the test goes red, restore it.
- **An ambiguous request ("revert X") → ask which version** before changing anything.
- **Consolidate, don't scatter.** One screen's flow is one hook and one page's data is one file. Before adding a hook, util or component file, find the existing file for the same job and extend it; the plan's file list says why each new file can't live in an existing one.
