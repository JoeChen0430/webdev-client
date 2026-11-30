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
