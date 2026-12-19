# Verification record

A clean install was tested with Node 24.24.0, MongoDB 7.0.14 and Chromium on Linux. Windows installation and the user's local database require a separate run. The test database was disposable and the screenshots use fictional applications.

| Check | Result |
| --- | --- |
| Original suite before dependency changes | 9 passed, 0 skipped |
| Updated suite with MongoDB enabled | 10 passed, 0 skipped |
| Vite production build and Express static serving | Passed on 127.0.0.1 port 3000 |
| Dependency audit | Driver upgraded from 6.22.0 to 7.10.1. Zero reported vulnerabilities after upgrade |
| Browser editing | Created a record, rejected an early follow-up, moved to Interview, refreshed, cancelled deletion and confirmed deletion |
| Browser discovery | Searched by location, filtered Applied records, sorted by company |
| Reminders | Today and overdue counted, cleared date stayed cleared after reload, Rejected removed from queue |
| Responsive checks | Locations visible and no page overflow at 360, 768, 1024 and 1440 pixels |

## Release checks

The portable launcher started the actual MongoDB process, built the React UI and served the Express app. After stopping both processes and starting them again with the same data directory, all seven sample records and the changed stage persisted. Chromium also ran the standalone HTML with networking disabled, including search, creation, stage editing, reload and deletion.

The Windows archives were downloaded and their SHA-256 digests checked. The Windows-specific command file, executable launch, browser opening and Visual C++ installer require a Windows host and were not executed on Linux. The workflow in .github/workflows/test.yml is included for subsequent CI runs.

## Reproduce the browser checks

Use an empty local development database. Add two applications with different locations, one follow-up today and one tomorrow. Edit the first to Interview and refresh. Expect one interview and one due item. Search for the second location and filter by Applied. Choose Due now to return to the first record. Use Clear follow-up, save and refresh. Expect zero due items. Delete one record, cancel, then confirm and reload to verify persistence.

## Interactive Code0 review still pending

Open the project in VS Code with frigga.code0 installed. Sign in if prompted. Use a Git checkout so that the extension can see committed files. For each activity, record the actual recommendation or observation, describe your independent check, and record what changed or why you kept the code.

1. Ask Code0 to trace the follow-up date from Editor.jsx through schema.js to the Express write. Try a date before the application date and confirm that saving fails.
2. Ask which code excludes rejected jobs from Due now. Change a due application to Rejected and check the count after reload.
3. Ask it to review the local origin check and identify a missing negative test. Compare its feedback with tests/security.test.js and run npm run verify.

Replace this pending section with actual results only after the session. Never paste database credentials into chat or screenshots.
