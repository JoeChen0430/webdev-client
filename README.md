# Kambaz — client

The browser half of Kambaz, a learning-management app built for CS 5610
Web Development. The final project adds a complete **Quizzes** module: faculty
author quizzes, students take them, and the server grades them.

The Express/MongoDB half lives in
[webdev-server](https://github.com/JoeChen0430/webdev-server). The two are
developed against a shared contract, [`docs/api-contract.md`](docs/api-contract.md),
which both repositories keep an identical copy of.

- [Design notes](docs/design.md) — how it is put together, and why
- [User guide](docs/user-guide.md) — how to use the Quizzes module
- [API contract](docs/api-contract.md) — the routes and rules both halves agree on

## Deployed

Both halves deploy from their `project` branch.

| | URL |
|---|---|
| Client (Vercel) | https://webdev-client-git-project-joe-7abb.vercel.app |
| Server (Render) | https://webdev-server-2-tggg.onrender.com |

The server is on Render's free tier, which stops an idle service: the first
request after a quiet spell answers in about 20 seconds rather than failing.
Open the server URL once before using the app.

Assignments 5 and 6 have their own separate deployments, frozen for grading.
Each has its own Render service and database, so nothing here can disturb
them.

## Running it locally

You need the server running first — almost every screen reads from it.

```bash
# 1. the server, in its own checkout
cd ../webdev-server
npm install
npm run dev          # http://localhost:4000

# 2. this app
npm install
npm run dev          # http://localhost:3000
```

`.env.development` already points at the local server:

```
NEXT_PUBLIC_HTTP_SERVER=http://localhost:4000
```

For a deployed build, set `NEXT_PUBLIC_HTTP_SERVER` in the hosting
provider to the server's full origin — `https://…onrender.com`, with the
scheme and no trailing slash. It is read at **build** time and baked into the
JavaScript bundle, so changing it needs a redeploy, not just a restart.

### First run

Sign up two accounts at `/account/signup`, one **Faculty** and one **Student**.
The faculty account can create a course and add quizzes to it; the student
account enrols from the Dashboard and takes them.

## Layout

```
app/
  (kambaz)/                     the app itself
    page.tsx                    landing page
    account/                    sign in / up, profile, session, role gate
    dashboard/                  course list, enrol / unenrol
    courses/[cid]/
      modules/  assignments/    earlier assignments
      quizzes/                  the final project
        client.ts               typed API calls
        format.ts               dates, availability, labels
        page.tsx                quiz list
        [qid]/page.tsx          quiz details
        [qid]/edit/             editor — Details and Questions tabs
        [qid]/take/             taking a quiz, and the result
  labs/                         course lab exercises
docs/                           contract, design notes, user guide
```

## Scripts

| | |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm run lint` | ESLint, including the React Compiler rules |

## Notes

- **Permission checks in this app are cosmetic.** Hiding a button keeps the
  screen honest; it is not security. Every rule is enforced again on the
  server, which is the only copy that counts. See `docs/api-contract.md` §3.
- The rich-text box in the quiz editor is hand-written rather than a library:
  `react-quill` still calls `findDOMNode`, which React 19 removed.
