# December 2026 maintenance update

This is an independently implemented maintenance update for Didi Tunnel, based
on its existing v3.2.10 code. Hashem Panel v3.7.0 is a reference for reported
behavior only, not a source merge. Its public repository no longer includes
the Go panel source and its newer release is under a different license.

Changes in this patch:

- Alert state is tracked separately from the last state visible to recipients.
  A recovery that settles during the alert cooldown is reported after that
  cooldown, while a recovery that is undone before the cooldown ends is not
  delivered.
- An automatic update on the dev channel stops if there is no usable dev
  release or release discovery fails. It will not fall through to the stable
  latest-download URL. Explicit version choices remain unchanged.
- Performance settings, automatic pool settings, alert settings, and carrier
  swap status are published through a unique private temporary file and an
  atomic rename. This avoids partial settings reads and temp-file collisions.

There is no new tunnel engine, licensed-feature change, or change to the
installer or release tags in this patch. Existing deployments are unaffected
until a new release is intentionally published and installed.
