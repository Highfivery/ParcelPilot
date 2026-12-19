# Release checklist

## Publish source

1. Review the changes, file list and author metadata. Keep player data, private hosting manifests, credentials and screenshots out of Git. Never merge private deployment history into public branches or push private tags.
2. Refresh asset hashes with `python3 version-assets.py` after JS or CSS edits. Review dist/index.html. Run `npm run check`, `git diff --check` and `git diff --cached --check`.
3. Run `npm run dev`. Use an isolated browser profile to test desktop and mobile widths, both themes, navigation, direct links, refresh, Back and Forward. Check the console and verify backup round trips with synthetic profiles.
4. Publish only the reviewed branch to the intended repository. A source push does not authorize a deployment.

## Host the static app

Serve only the contents of dist on a dedicated origin. Never upload a workspace archive, data folder or Git directory. Hosting configuration belongs in the deployment environment.

For an existing private Sites deployment, open its authenticated private source checkout separately. Verify its project ID, audience and current version. Copy only the reviewed static assets, retaining its original hosting manifest and private history. Use the official Sites workflow with a fresh credential passed over hidden stdin. Confirm the archive, source revision, owner-only audience and deployment status. Keep private identifiers and credentials out of the public repository.

A rollback changes application code. It does not restore browser data. Check storage compatibility before rolling back and keep a private backup.
