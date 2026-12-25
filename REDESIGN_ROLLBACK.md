# LumiLedger 2027 redesign rollback

The original frontend baseline is preserved on `main` at `3ab8fe4`. The redesign work is isolated on `feature/lumiledger-2027-redesign`, starting at checkpoint `7f928076a6db000aa64b8cf3dcc1a26003bbfb88`.

The authenticated app visual layer lives in `src/lumiledger-2027.css`; the public landing and login layer lives in `src/lumiledger-public-2027.css`. Both are enabled by imports in `src/main.jsx`. To compare the old and new styling locally, remove or restore either import while staying on the redesign branch. The class hooks only scope the new styles; no API or business behavior depends on them.

To restore the original frontend checkout, use `git switch main`. To undo only the redesign after it has been merged, revert the redesign commit with `git revert <redesign-commit>`. Both operations affect frontend source history only; neither changes backend services or application data.
