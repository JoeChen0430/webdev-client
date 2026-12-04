# Kambaz Quizzes — user guide

How to use the Quizzes module, for the two people who use it: the **faculty
member** who writes a quiz and the **student** who takes it.

## Getting an account

Open the app and choose **Sign up**. Pick the role you need:

- **Faculty** — create courses, write quizzes, see everyone's quizzes
- **Student** — enrol in courses and take the quizzes published in them

The role is set when you sign up and shapes everything you see afterwards. If
you need both views while trying the app out, make two accounts and sign in
with one at a time.

---

# For faculty

## Creating a quiz

1. Open your course and choose **Quizzes** in the course menu.
2. Press **+ Quiz**. A blank quiz opens straight into the editor.
3. Fill in the **Details** tab, then switch to **Questions**.
4. Press **Save**, or **Save & Publish** when it is ready for students.

**Save** takes you to the quiz's own screen so you can read the settings back.
**Save & Publish** takes you to the quiz list, where the quiz has just become
visible to students. **Cancel** discards the Details tab and returns to the
list.

A new quiz starts **unpublished** and is worth 0 points until you add
questions.

## The Details tab

| Setting | What it does |
|---|---|
| Quiz Name | The title students see in the list |
| Quiz Instructions | Shown above the quiz; use the toolbar for bold, italic and lists |
| Quiz Type | Graded Quiz, Practice Quiz, Graded Survey, Ungraded Survey |
| Assignment Group | Which group it is filed under |
| Shuffle Answers | Each student sees the choices in a different order |
| Time Limit | Minutes. **0 means no limit** |
| Allow Multiple Attempts | Off means one attempt only |
| How Many Attempts | Appears once multiple attempts are allowed |
| Show One Question at a Time | Students page through instead of scrolling |
| Lock Questions After Answering | With one question at a time, an answer cannot be changed after moving on |
| Webcam Required | Recorded as a setting only — **this app does not do proctoring** |
| Show Correct Answers | Immediately, After Due Date, or Never. With multiple attempts, the answers wait until the student can no longer take the quiz again. Note that a red cross on a true/false question gives the answer away regardless |
| Access Code | Students must type this to start. Leave empty for none |
| Due / Available from / Until | Students can only start between **Available from** and **Until** |

## The Questions tab

Pick a type to add a question — **Multiple Choice**, **True/False** or
**Fill in the Blank**. Each one takes a title, a points value and the question
text.

- **Multiple Choice** — write the answers and select the radio button next to
  the correct one. There must be at least two, and exactly one is correct.
- **True/False** — choose which is right.
- **Fill in the Blank** — list every spelling you will accept. Any one of them
  counts as correct, and capitalisation and surrounding spaces are ignored, so
  `Four`, `four` and `  four  ` all match.

Questions **save as soon as you add or update them**. The **Save** button at
the bottom of the editor saves the Details tab. The quiz's point total is the
sum of its questions and updates itself.

## Sorting the list

The **⋮** menu on any quiz has a **Sort by** section: **Name**, **Due Date** or
**Available Date**. It reorders the whole list, not that one quiz. A quiz with
no date set sorts to the bottom when you sort by either date. The heading shows
which order is in force, with a **Clear** link back to the original one.

## Publishing

A quiz is invisible to students until it is published. Publish it from:

- **Save & Publish** in the editor, or
- the green tick / grey circle on the quiz list, or
- the **⋮** menu on the quiz list.

> An unpublished quiz does not merely hide its contents — to a student it does
> not exist at all. That is deliberate.

## Previewing

**Preview** on the quiz details screen runs the quiz exactly as a student
would see it, including shuffled answers and the countdown. Preview runs are
**not recorded** and do not use up anybody's attempts, and the access code and
date window do not apply to you.

The result screen follows your **Show Correct Answers** setting as well, so a
preview is the quickest way to check what a student will actually be shown.

You cannot change a question while previewing it — a preview is the quiz as a
student meets it. **Edit Quiz**, on the preview itself and again on its result
screen, takes you to the Questions editor when a question needs fixing.

## Deleting

The **⋮** menu on the quiz list deletes a quiz. **Any attempts students have
already made are deleted with it**, and there is no undo.

---

# For students

## Finding a quiz

Enrol in the course from the Dashboard, open it, and choose **Quizzes**. You
will only see quizzes your instructor has published. Each line shows whether
the quiz is open, when it is due, how many points it is worth, how many
questions it has, and your last score.

## Taking a quiz

Open the quiz and press **Take the Quiz**.

- If the quiz needs an **access code**, you will be asked for it. Your
  instructor has it.
- If there is a **time limit**, a countdown appears at the top. **When it
  reaches zero the quiz submits itself**, with whatever you have answered.
- If the quiz shows **one question at a time**, use Previous and Next. If it
  also **locks questions**, you cannot change an answer after moving past it —
  so be sure before you press Next.
- The counter tells you how many questions you have answered. **Anything left
  blank is marked wrong**, so it is always worth guessing.

Press **Submit Quiz** when you are done.

### If you close the tab by accident

Reopening the quiz puts you back into the same attempt, with the original
start time — it does not cost you another attempt and the clock does not
restart.

## Your result

After submitting you see your score and every question marked with a tick or a
cross, with the points you earned for each.

Your score and the tick or cross on each question are **always** shown. What
depends on your instructor's setting is whether the **correct answer** is
spelled out: immediately, only after the due date, or never. If it is hidden,
the screen tells you why.

On a quiz that allows **several attempts**, the correct answers are held back
while you can still take it again — otherwise the first attempt would just be a
way of looking up the answers for the second. They appear once you have used
every attempt, or once the quiz closes and no attempt is possible anyway.

**View Last Attempt** on the quiz details screen brings this back later.

## Attempts

Most quizzes allow one attempt. The details screen shows how many you have
used out of how many are allowed, and the Take button is replaced once they
run out. If more than one is allowed, your attempts are all kept — the list
shows the most recent score.

---

## Things that commonly confuse people

**"I can't see the quiz my instructor mentioned."**
It is probably not published yet, or you are outside its availability window.
Ask your instructor.

**"The Take button is greyed out."**
Either the quiz has not opened yet, it has closed, or you have used all your
attempts. The screen says which.

**"My answer was right but marked wrong."**
For fill-in-the-blank, only the spellings your instructor listed count.
Capitalisation and spaces are not the problem — those are ignored.

**"The timer ran out while I was still working."**
The quiz submits automatically at zero. The time limit is counted from when
you started, on the server, so refreshing the page does not extend it.
