# Tracklet

Tracklet helps a job seeker answer two questions each morning. Which applications need a follow-up, and where does each one stand? It keeps dates, interview notes and decisions together in a single-user MERN dashboard.

![Tracklet displaying seven example applications](docs/dashboard.png)

## Features

- Add, edit and delete applications with a confirmation before removal.
- Track each role through Applied, Interview, Offer and Rejected stages.
- Search by role, employer or location and sort by application date or follow-up date.
- See overdue and upcoming follow-ups, clear completed reminders and keep interview notes.
- Use the responsive dashboard on desktop and mobile.

## Technology stack

| Layer | Implementation |
| --- | --- |
| Interface | React 19, Lucide icons, CSS and Vite 7 |
| API | Node.js 24 and Express 5 |
| Storage | MongoDB with the native Node.js driver |
| Verification | Node.js test runner, MongoDB integration tests and GitHub Actions |

## Quick start on Windows

Select **Code → Download ZIP** on GitHub. Extract the entire ZIP to a new writable folder and double-click **START-TRACKLET.cmd**. Keep its console open. The launcher opens [Tracklet](http://127.0.0.1:3000) when the frontend, ten tests and API checks pass. Press Ctrl+C to stop.

- Use x64 Windows with a compatible CPU and x64 Node already on PATH. Node 20.17.0 can bootstrap this version. The first run uses Windows curl and tar to download the official Node 24.24.0 and MongoDB Community 8.0.40 archives (about 340 MiB combined), plus npm dependencies. Allow a few gigabytes of free space for extraction. Complete the Microsoft Visual C++ runtime installer if it appears.
- The launcher checks SHA-256 digests, caches portable tools in `%LOCALAPPDATA%\Tracklet\tools` and keeps data in `%LOCALAPPDATA%\Tracklet\database`. No Windows MongoDB service or Atlas account is required. System Node stays unchanged.
- This mode uses a dedicated MongoDB process on 127.0.0.1 port 27137 and separate tracklet and tracklet_test databases. It ignores .env, leaves earlier databases untouched and starts with an empty list on first use. Close any earlier Tracklet instance before launching.
- For an immediate **offline preview**, open **DEMO.html** in Chrome or Edge. The same React interface displays fictional applications. Edits stay in browser storage when available and do not sync to MongoDB. Run `npm run demo` to regenerate this file after frontend changes.

## Try it

1. Choose **Add application**, enter a company and job title, and pick a follow-up date. Location and notes are optional.
2. Select **Due now** to see follow-ups scheduled for today or earlier. Rejected roles disappear from this queue. Use **Clear follow-up** or reschedule a date after contacting the employer.
3. Use the pencil to change the stage from Applied to Interview, Offer or Rejected. Refresh to confirm the update persisted. Delete requires a second confirmation.
4. Filter with the summary cards or stage menu. Search by company, title or location, and sort by application date, company or next follow-up.

<img src="docs/mobile.png" width="300" alt="Filtered list on a phone"> <img src="docs/editor.png" width="300" alt="Editing an application on a phone">

## Developer setup with an existing database

Clone the repository or open the extracted project folder.

```sh
git clone https://github.com/poojareddylankala13/Tracklet.git
cd Tracklet
```

Use Node.js 24, npm and MongoDB Community Server 7 or a MongoDB Atlas database. Start the local MongoDB service first. Alternatively, with Docker installed, start a local database with persistent storage.

```sh
docker run -d --name tracklet-db -p 127.0.0.1:27017:27017 -v tracklet-data:/data/db mongo:7
```

From the project root, run the following commands.

```sh
npm ci
npm run build
npm start
```

Open [Tracklet](http://127.0.0.1:3000). A fresh database starts empty. The screenshots use fictional entries. For Atlas or a different port, copy `.env.example` to `.env` before starting, set MONGODB_URI including the database name, and adjust PORT if needed. Keep credentials out of Git. Rebuild after changing the frontend and restart Node after server changes.

To run the production build and all ten tests in one step, use `npm run verify`. It defaults to a separate local tracklet_test database. For a remote database, configure TEST_MONGODB_URI separately in your private .env. See [verification and interactive Code0 checklist](docs/verification.md).

The developer setup uses the Node 24 line pinned in `.nvmrc`. Stop the portable launcher before starting the developer server on the same port.

## Design and API

Vite builds the React interface into dist. One Node process serves the static files and Express 5 JSON API on the same origin. The MongoDB Node driver stores documents in the applications collection. A compound index supports newest-first reads with an ID tie-breaker.

- client/App.jsx owns filters and dashboard state. Editor.jsx handles form submission, confirmation and failed saves. api.js handles HTTP responses.
- schema.js trims and allowlists fields, checks stage and length limits, and rejects impossible calendar dates or follow-ups before the application date. Calendar dates use YYYY-MM-DD strings to avoid timezone shifts.
- server/index.js connects to MongoDB. server/app.js accepts a collection so tests can run against isolated data. The API validates every write even if a caller skips the browser.

| Method | Path | Success |
| --- | --- | --- |
| GET | /api/applications | 200 with an array |
| POST | /api/applications | 201 with the saved record |
| PUT | /api/applications/:id | 200 with the updated record |
| DELETE | /api/applications/:id | 204 without a body |

POST and PUT accept a full application. Optional fields default to empty strings.

```json
{"company":"Orbit Labs","role":"Developer","stage":"Applied","applied":"2026-12-01","followUp":"2026-12-05","location":"Remote","notes":"Ask about the team."}
```

Errors have an error field. Only loopback hostnames and same-origin browser requests are accepted. Foreign hosts or origins return 403. Invalid inputs return 400, missing records 404, oversized bodies 413 and database failures 503.

## Testing

Run `npm test` for input and HTTP error tests. Set TEST_MONGODB_URI in the shell to include the database lifecycle test. It creates and drops a randomly named collection. Use a dedicated test database.

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/tracklet_test"
npm test
```

On Linux or macOS run `TEST_MONGODB_URI=mongodb://127.0.0.1:27017/tracklet_test npm test`. The simulated outage intentionally logs a database error. The GitHub Actions workflow builds and runs the suite with a MongoDB service.

## AI development experience

Codex assisted with implementation and testing. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) supplied the local code index used in four development checks. The extension's bundled indexer ran directly under Node because VS Code could not open its IPC socket in the build environment. These were static analysis activities. No signed-in Code0 chat or interactive editor session was used.

| Activity | Code0 finding | Independent check and outcome |
| --- | --- | --- |
| Trace validation | The import graph linked Editor.jsx and server/app.js to schema.js. | Reviewed submit and parse, then tested whitespace, invalid stages and date boundaries. The same rules run at both entry points. |
| Refactor API paths | The first index showed the client URL but zero registered routes when Express used a variable and concatenation. | Changed the four registrations to literal paths. A second index found all four. HTTP tests verified creation, listing, editing and deletion against MongoDB. |
| Check test coverage | The symbol catalog separated createApp from the database startup module. The graph showed tests importing createApp and schema.js. | Used an injected collection to simulate a database failure and a real test collection to verify writes. Checked that internal error details stayed out of responses. |
| Verify portable startup | The index connected scripts/portable.js to server/app.js and client/api.js to the offline demo module. | Ran the live API with MongoDB and restarted it to check persistence. Tested the separate HTML preview with networking disabled. |

See [the index comparison](docs/code0.txt) for the recorded evidence.

## Limitations

Designed for a single person on localhost. There is no authentication or synchronization between tabs. Keep the API private. Filtering loads all records into the browser, so large shared datasets would need server pagination. Follow-ups appear in the dashboard only. There are no email reminders.
