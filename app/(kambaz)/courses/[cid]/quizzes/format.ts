import type { Quiz } from "./client";

// Dates arrive as ISO strings (or null when the field was never set).
// `<input type="date">` wants YYYY-MM-DD and nothing else.

export const toDateInput = (iso: string | null | undefined) =>
  iso ? new Date(iso).toISOString().slice(0, 10) : "";

export const fromDateInput = (value: string) =>
  value ? new Date(`${value}T00:00:00`).toISOString() : null;

export const formatDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

export type AvailabilityState = "future" | "open" | "closed";

/**
 * The same window the server enforces when a student presses Take
 * (contract §3 rule 7). Mirrored here only to label the screen — a student
 * who ignores the label still cannot start outside it.
 *
 * A missing date means that end is unbounded, which is why each check is
 * guarded rather than compared against a default.
 */
export function availabilityOf(
  quiz: Pick<Quiz, "availableDate" | "untilDate">,
  now: Date = new Date(),
): { state: AvailabilityState; label: string } {
  if (quiz.untilDate && now > new Date(quiz.untilDate)) {
    return { state: "closed", label: "Closed" };
  }
  if (quiz.availableDate && now < new Date(quiz.availableDate)) {
    return {
      state: "future",
      label: `Not available until ${formatDate(quiz.availableDate)}`,
    };
  }
  return {
    state: "open",
    label: quiz.untilDate
      ? `Available until ${formatDate(quiz.untilDate)}`
      : "Available",
  };
}

export type SortKey = "name" | "dueDate" | "availableDate";

export const SORT_LABELS: Record<SortKey, string> = {
  name: "Name",
  dueDate: "Due Date",
  availableDate: "Available Date",
};

const timeOf = (iso: string | null | undefined) =>
  iso ? new Date(iso).getTime() : Infinity;

/**
 * Order the quiz list by one of the three keys the project requirements name.
 *
 * This is presentation, so it stays in the browser: all three keys already ride
 * along on every row, and an order the student dislikes costs nobody a grade
 * (the split is set out in `docs/design.md`).
 *
 * A quiz with no date sorts **last** on either date key. Treating a missing
 * date as the epoch would float the quizzes nobody has scheduled yet to the
 * top, which is the opposite of what sorting by date is for.
 */
export function sortQuizzes<
  T extends Pick<Quiz, "title" | "dueDate" | "availableDate">,
>(quizzes: T[], key: SortKey | null): T[] {
  if (!key) return quizzes;
  // `sort` mutates, and the array it is handed is React state.
  const copy = [...quizzes];
  if (key === "name") {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  return copy.sort((a, b) => {
    const left = timeOf(a[key]);
    const right = timeOf(b[key]);
    // Both undated compares as equal; subtracting two Infinities is NaN, which
    // a comparator must never return.
    return left === right ? 0 : left - right;
  });
}

/**
 * Why a submitted attempt came back without the correct answers.
 *
 * Whether they come back at all is the **server's** decision (contract §5), and
 * the result screen reads that decision off the response rather than off this
 * setting. It has to: an "Immediately" quiz still withholds the answers while
 * the student has attempts left, which no amount of looking at the quiz can
 * tell you. All this function does is turn the setting into the sentence that
 * explains the absence.
 */
export function withheldAnswersReason(showCorrectAnswers?: string): string {
  switch (showCorrectAnswers) {
    case "Never":
      return "This quiz does not reveal the correct answers.";
    case "After Due Date":
      return "Correct answers appear after the due date.";
    default:
      // "Immediately", and they still did not arrive — so the attempts are not
      // used up yet. Handing over the answer key now would turn the next
      // attempt into free marks.
      return "Correct answers appear once you have used all your attempts.";
  }
}

export const QUIZ_TYPE_LABELS: Record<string, string> = {
  GRADED_QUIZ: "Graded Quiz",
  PRACTICE_QUIZ: "Practice Quiz",
  GRADED_SURVEY: "Graded Survey",
  UNGRADED_SURVEY: "Ungraded Survey",
};

export const ASSIGNMENT_GROUP_LABELS: Record<string, string> = {
  QUIZZES: "Quizzes",
  EXAMS: "Exams",
  ASSIGNMENTS: "Assignments",
  PROJECT: "Project",
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  MULTIPLE_CHOICE: "Multiple Choice",
  TRUE_FALSE: "True/False",
  FILL_IN_BLANK: "Fill in the Blank",
};
