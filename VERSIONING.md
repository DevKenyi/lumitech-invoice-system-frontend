# LumiLedger versioning and upgrades

The current frontend release is **V1.0.0**. Release numbers follow `MAJOR.MINOR.PATCH`; the leading `V` is used when displaying the version to people.

## When the version changes

- **MAJOR** (`V2.0.0`): use for a release that breaks an existing workflow or compatibility contract, such as a required API change, permission change, or data migration.
- **MINOR** (`V1.1.0`): use for new capabilities that remain compatible with existing workflows and stored data.
- **PATCH** (`V1.0.1`): use for compatible bug, security, accessibility, performance, or visual fixes.

The current version appears in the app sidebar, and each production release must have a matching entry at the top of the in-app **What's new** feed. The sidebar reads from `package.json`; keep `package-lock.json` aligned. Each release also needs a completed build and verification of the affected user workflows. For Android releases, keep `versionName` aligned with the displayed release and increase `versionCode` for every store upload.

## Upgrade conditions

- Apply security fixes as soon as they are released.
- Schedule minor and patch releases for the next normal deployment; they should not require users to change their data or workflow.
- Before a major release, verify API and permission compatibility, document any user action or data migration, and provide a recovery path. Do not make a major upgrade available until the migration and rollback steps have been reviewed.
- If a release needs a database migration, back up the data first and verify the migration in a staging environment.

Web releases take effect when the frontend deployment is published. Mobile releases also need a new store build and a higher Android `versionCode`.

## V1.0.0 scope

V1.0.0 establishes LumiLedger's first numbered release. It includes the refreshed frontend visual system, clearer dashboard charts, updated landing and authentication pages, and more consistent navigation, forms, and tables. These changes do not require a database migration.
