# Kambaz Quizzes — design notes

How the Quizzes module is put together, and why it is put together that way.
The route-by-route specification lives in [`api-contract.md`](api-contract.md);
this document explains the decisions behind it.

## The shape of the system

```
browser                    Express                    MongoDB
  │                           │                          │
  │  axiosWithCredentials     │                          │
  ├──────────────────────────▶│  session cookie says     │
  │     JSON over HTTP        │  who you are             │
  │                           ├─────────────────────────▶│  quizzes
  │◀──────────────────────────┤     Mongoose             │  attempts
  │  the shape your role      │                          │  users, courses…
  │  is allowed to see        │                          │
```

Two repositories, developed in parallel against one shared file. Each keeps a
byte-identical copy of `docs/api-contract.md`; either side wanting to change a
route shape or a field name changes that file first and tells the other. The
contract is an interface, not an implementation guide, which is what let the
client and server be written at the same time without either waiting.

## The governing idea

**A quiz is an exam, and the browser is the student's own machine.** Anything
the browser decides, the student can change. So the split is not "UI versus
data access" — it is:

> Every rule a student has a motive to break belongs on the server.
> Everything else is presentation.

That single line decides the rest of the design. Grading, attempt limits,
access codes, availability windows and the visibility of correct answers are
all server concerns. Shuffling, the countdown clock, one-question-at-a-time
paging and which buttons appear are all client concerns, because getting them
wrong costs nobody a grade.

The client still implements the same rules — a disabled "Take the Quiz"
button, a hidden "+ Quiz" — but only so the screen does not invite a click it
knows will fail. None of it is relied upon.

## Data model

### Questions are embedded in the quiz

A question has no meaning outside its quiz; the editor saves them as a batch;
the quiz's point total is their sum; and deleting a quiz should not leave
orphans. One document means one atomic save and no join.

### Attempts are their own collection

The opposite reasoning: attempts belong to a *student*, they accumulate, and
they are queried by `(quiz, user)`. Embedding them in the quiz would make
every quiz read carry every student's answers — including, for a careless
projection, the answers of students who have not finished yet.

### Every `_id` is a uuid string

Carried over from Assignment 6, where enrollments match users to courses by
string id. Mixing ObjectIds in now would mean two kinds of identity in one
database.

### `points` is never stored

The quiz's total is summed from its questions on every response. A stored
total is a second source of truth that drifts the moment a question's points
change, and a client that could send one could set it to anything.

## The three projections

The same quiz has to be three different documents depending on who is asking
and when:

| Who | What they get |
|---|---|
| Faculty | the whole thing, every answer field |
| Student, before submitting | `choices[].correct`, `trueFalseAnswer`, `possibleAnswers` and `accessCode` removed |
| Student, after submitting | their own `correct` / `pointsEarned`, and the whole question only if `Show Correct Answers` allows it |

The stripping is done with a **whitelist** — the projection names the fields
that may leave, rather than the fields that may not. A blacklist would need
updating every time a question type gains a field, and forgetting once leaks
every answer on the quiz.

An unpublished quiz answers a student with **404, not 403**: a 403 confirms
that a quiz with that id exists, which is information a student should not
have.

### `Show Correct Answers` is a projection, not a screen

The setting decides what *leaves the server*, not what the browser chooses to
draw. Enforcing it client-side would be theatre: the answers would still be
sitting in the response, one DevTools tab away, on a screen whose whole purpose
is to not show them.

The test is re-run on every response rather than stored, so `After Due Date`
opens by itself the moment the date passes — nothing has to sweep the database
looking for quizzes that have come due.

Two things fall out of taking it seriously:

- **A student's own result is never withheld.** `correct`, `pointsEarned` and
  `score` always come back. The setting hides *what the right answer was*, not
  *how you did* — a quiz that refused to tell you your score would be a
  different feature, and a worse one.
- **The answers are held back while the student can still take the quiz
  again.** Otherwise turning on multiple attempts quietly breaks the setting:
  submitting attempt 1 becomes the way to fetch the answer key for attempt 2.

The second one is worth stating carefully, because the obvious version of it is
wrong. The condition is not *"the attempts are used up"* — it is **"no further
attempt is possible"**, and running out of attempts is only one way to get
there. A quiz whose `untilDate` has passed is shut: the student cannot start
another attempt whatever their count says, so the leftover attempts are
unspendable and withholding the answers protects nothing. Gating on the count
alone would leave a student who took 1 of 3 attempts before the quiz closed
locked out of the answers permanently, for no reason at all.

Phrased as the question it actually asks — *can this student still sit the
quiz?* — the cases fall out of one test instead of being enumerated. That
matters, because the enumeration is easy to get wrong, and a third case hides
inside it: an attempt that is **still in progress**.

Counting a student's attempts naively includes the open one, so on the third of
three attempts the count already equals the limit, the test concludes they are
finished, and the answers to attempts 1 and 2 are handed to a student with
attempt 3 open in another tab — precisely the cheat the rule exists to stop.
An attempt in progress has to count as *can still answer*, and it does: submitting
checks neither the limit nor the closing date, so it genuinely can still be answered.

The price is that a student who starts an attempt and abandons it never sees
the answers, even after the quiz closes. That is the right way round. The
alternative releases them into a session that is still open.

The client does not re-derive any of this. It reads whether the answer fields
are *present in the response* and draws accordingly, so there is exactly one
copy of the rule and the screen cannot disagree with the server.

## Grading

```mermaid
sequenceDiagram
    participant S as Student
    participant E as Express
    participant D as MongoDB

    S->>E: POST /quizzes/:id/attempts  { accessCode? }
    E->>E: access code? within dates? attempts left?
    E->>D: create attempt (startedAt)
    E-->>S: questions with the answers stripped

    Note over S: answers in the browser;<br/>the countdown is only a courtesy

    S->>E: PUT /attempts/:id  { answers: [{question, answer}] }
    E->>D: read the quiz's stored questions
    E->>E: grade — ignore anything else the body carried
    E->>D: save score, per-answer correct / pointsEarned
    E-->>S: the full attempt, with feedback
```

Two rules do the heavy lifting:

**Only `{ question, answer }` is read from the submission.** A body carrying
`score`, `correct` or `pointsEarned` is not rejected, it is simply ignored —
there is no code path that reads them.

**Multiple-choice answers are matched by choice `_id`, never by position.**
Shuffle Answers reorders the choices the student sees, so "the second one" is
a different answer for every student. The id is the only stable handle, which
is why every choice gets a uuid when it is created.

Fill-in-the-blank comparison trims surrounding space and lowercases both
sides. Points are all-or-nothing; an unanswered question is wrong.

## Roles

A role is read from `req.session`, never from a request body. At sign-up a
person may claim **Faculty** or **Student** and nothing else — anything else,
including `ADMIN`, falls back to Student.

On the client, [`account/Roles.tsx`](../app/(kambaz)/account/Roles.tsx) is the
single gate: a `useIsFaculty()` hook and a `<FacultyOnly>` wrapper that the
Dashboard, Modules, Assignments and Quizzes screens all hang off. Routes with
their own URL — the assignment editor, the quiz editor — check again on
entry, because hiding the link that points at a page does not protect the
page.

While the session is still resolving, `<FacultyOnly>` renders nothing. That is
the safe direction: a student never sees authoring controls flash before the
answer arrives.

## Client structure

State is local to each screen with `useState`; there is no store. The data
belongs to the server, and a Redux or Zustand copy of it would be a cache
that has to be invalidated on every mutation. Earlier assignments in this
repository used Zustand for exactly this data and the stores were removed when
Express took over.

Loaders **return** data rather than writing state, so every `setState` happens
after an `await`. React 19's compiler rejects a `setState` that runs
synchronously inside an effect, and reading `Date.now()` during render is
flagged as impure — the quiz countdown therefore lives entirely inside its
timer callback.

## Known limitations

- **Marking an answer wrong leaks part of the answer, and `Show Correct
  Answers` cannot stop it.** A true/false question has two options, so a red
  cross *is* the correct answer. The same holds weakly for multiple choice —
  each cross removes one candidate — and not at all for fill-in-the-blank.

  This is not a bug that went unfixed; it is a conflict between two things the
  specification asks for. Showing each question's tick or cross and its points
  is required, and withholding the correct answer is required, and on a
  two-option question those are the same piece of information. Closing it would
  mean hiding the per-question marks, which hides from students which questions
  they got wrong — a worse product in exchange for a setting that was never
  going to hold. So `Show Correct Answers` is honest about a narrower promise:
  it stops the answer being *spelled out*, not deduced.
- **Webcam Required** is stored and displayed but does nothing; proctoring is
  out of scope for the project.
- **The student quiz list makes one request per quiz** to show the last score.
  Fine for a course-sized list, wrong for hundreds — that would need a batch
  route.
- **Copy a quiz to another course** is not implemented; the specification
  marks it optional.
- The rich-text editor uses `document.execCommand`, which is deprecated. No
  standard replacement exists, and the alternative was a dependency that does
  not support React 19.
