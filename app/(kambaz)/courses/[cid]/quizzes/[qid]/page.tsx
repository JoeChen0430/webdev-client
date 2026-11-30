"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import "@/app/labs/lab2/tailwind/utilities.css";
import * as client from "../client";
import type { Attempt, Quiz } from "../client";
import {
  ASSIGNMENT_GROUP_LABELS,
  QUIZ_TYPE_LABELS,
  availabilityOf,
  formatDate,
} from "../format";
import { useIsFaculty } from "@/app/(kambaz)/account/Roles";
import { useAccountContext } from "@/app/(kambaz)/account/AccountContext";

const yesNo = (value: boolean) => (value ? "Yes" : "No");

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-neutral-200">
      <td className="py-2 pr-6 text-right align-top font-semibold whitespace-nowrap">
        {label}
      </td>
      <td className="py-2 align-top">{value}</td>
    </tr>
  );
}

export default function QuizDetails() {
  const { cid, qid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const quizId = typeof qid === "string" ? qid : "";
  const isFaculty = useIsFaculty();
  const { currentUser, sessionPending } = useAccountContext();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");

  // Returns data rather than writing state: React 19 rejects a setState that
  // runs synchronously inside an effect.
  const load = useCallback(async () => {
    if (sessionPending) return null;
    if (!currentUser) {
      return { quiz: null, attempts: [] as Attempt[], error: "Sign in to see this quiz." };
    }
    try {
      const loaded = await client.findQuizById(quizId);
      const mine = await client.findMyAttempts(quizId);
      return { quiz: loaded, attempts: mine, error: "" };
    } catch (err) {
      // The server answers 404 for a quiz a student may not see, so an
      // unpublished quiz and a deleted one look the same on purpose
      // (contract §3 rule 2) — say the same thing for both.
      return {
        quiz: null,
        attempts: [] as Attempt[],
        error:
          axios.isAxiosError(err) && err.response?.status === 404
            ? "This quiz is not available."
            : "Could not load this quiz.",
      };
    }
  }, [quizId, currentUser, sessionPending]);

  useEffect(() => {
    const run = async () => {
      const data = await load();
      if (!data) return;
      setQuiz(data.quiz);
      setAttempts(data.attempts);
      setError(data.error);
      setPending(false);
    };
    void run();
  }, [load]);

  if (pending) {
    return <p className="text-sm text-neutral-600">Loading quiz…</p>;
  }

  if (error || !quiz) {
    return (
      <div id="wd-quiz-details" className="max-w-3xl">
        <p className="mb-3 text-sm text-red-600">{error || "Quiz not found."}</p>
        <Link
          href={`/courses/${courseId}/quizzes`}
          className="text-blue-600 hover:underline"
        >
          Back to Quizzes
        </Link>
      </div>
    );
  }

  const availability = availabilityOf(quiz);
  const submitted = attempts.filter((a) => a.submittedAt);
  const latest = submitted.at(-1) ?? null;
  const limit = quiz.multipleAttempts ? Math.max(1, quiz.howManyAttempts) : 1;
  const used = attempts.length;
  // The server owns this decision (contract §3 rules 5 and 7); the button is
  // only disabled so the screen does not invite a click it knows will fail.
  const canTake = availability.state === "open" && used < limit;

  // ---------- student ----------
  if (!isFaculty) {
    return (
      <div id="wd-quiz-details" className="max-w-3xl">
        <h2 className="mb-1 text-2xl font-semibold">{quiz.title}</h2>
        <p className="mb-4 text-sm text-neutral-600">
          {QUIZ_TYPE_LABELS[quiz.quizType] ?? quiz.quizType} | {quiz.points} pts
          | {quiz.questions.length} Question
          {quiz.questions.length === 1 ? "" : "s"}
          {quiz.timeLimit > 0 && <> | {quiz.timeLimit} Minutes</>}
        </p>

        {quiz.description && (
          <div
            className="mb-4 text-sm"
            // The description is authored with the rich-text editor, so it is
            // HTML by design. Only faculty can write it (contract §3 rule 1).
            dangerouslySetInnerHTML={{ __html: quiz.description }}
          />
        )}

        <table className="mb-4 w-full max-w-lg text-sm">
          <tbody>
            <DetailRow label="Availability" value={availability.label} />
            {quiz.dueDate && (
              <DetailRow label="Due" value={formatDate(quiz.dueDate)} />
            )}
            <DetailRow label="Attempts" value={`${used} of ${limit} used`} />
            {latest?.submittedAt && (
              <DetailRow
                label="Last score"
                value={`${latest.score} out of ${latest.maxScore}`}
              />
            )}
          </tbody>
        </table>

        <div className="flex flex-wrap gap-2">
          {canTake ? (
            <Link
              id="wd-take-quiz"
              href={`/courses/${courseId}/quizzes/${quiz._id}/take`}
              className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white no-underline"
            >
              {used > 0 ? "Take the Quiz Again" : "Take the Quiz"}
            </Link>
          ) : (
            <span className="rounded bg-neutral-200 px-3 py-1.5 text-sm text-neutral-600">
              {availability.state === "future"
                ? availability.label
                : availability.state === "closed"
                  ? "This quiz is closed"
                  : "No attempts left"}
            </span>
          )}
          {latest && (
            <Link
              id="wd-view-last-attempt"
              href={`/courses/${courseId}/quizzes/${quiz._id}/take?attempt=${latest._id}`}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
            >
              View Last Attempt
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------- faculty ----------
  return (
    <div id="wd-quiz-details" className="max-w-3xl">
      {!quiz.published && (
        <p
          id="wd-unpublished-warning"
          className="mb-3 rounded border border-yellow-400 bg-yellow-50 p-2 text-sm"
        >
          This quiz is unpublished. Students cannot see it at all — it answers
          them with a 404, not a warning.
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link
          id="wd-preview-quiz"
          href={`/courses/${courseId}/quizzes/${quiz._id}/take`}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
        >
          Preview
        </Link>
        <Link
          id="wd-edit-quiz"
          href={`/courses/${courseId}/quizzes/${quiz._id}/edit`}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
        >
          Edit
        </Link>
      </div>
      <hr className="mb-4" />

      <h2 className="mb-4 text-2xl font-semibold">{quiz.title}</h2>

      {quiz.description && (
        <div
          className="mb-4 text-sm"
          dangerouslySetInnerHTML={{ __html: quiz.description }}
        />
      )}

      <table className="w-full max-w-xl text-sm">
        <tbody>
          <DetailRow
            label="Quiz Type"
            value={QUIZ_TYPE_LABELS[quiz.quizType] ?? quiz.quizType}
          />
          <DetailRow label="Points" value={String(quiz.points)} />
          <DetailRow
            label="Assignment Group"
            value={
              ASSIGNMENT_GROUP_LABELS[quiz.assignmentGroup] ??
              quiz.assignmentGroup
            }
          />
          <DetailRow label="Shuffle Answers" value={yesNo(quiz.shuffleAnswers)} />
          <DetailRow
            label="Time Limit"
            value={quiz.timeLimit > 0 ? `${quiz.timeLimit} Minutes` : "No limit"}
          />
          <DetailRow
            label="Multiple Attempts"
            value={yesNo(quiz.multipleAttempts)}
          />
          {quiz.multipleAttempts && (
            <DetailRow
              label="How Many Attempts"
              value={String(quiz.howManyAttempts)}
            />
          )}
          <DetailRow
            label="Show Correct Answers"
            value={quiz.showCorrectAnswers || "—"}
          />
          <DetailRow label="Access Code" value={quiz.accessCode || "None"} />
          <DetailRow
            label="One Question at a Time"
            value={yesNo(quiz.oneQuestionAtATime)}
          />
          <DetailRow
            label="Webcam Required"
            value={yesNo(quiz.webcamRequired)}
          />
          <DetailRow
            label="Lock Questions After Answering"
            value={yesNo(quiz.lockQuestionsAfterAnswering)}
          />
          <DetailRow label="Due Date" value={formatDate(quiz.dueDate) || "—"} />
          <DetailRow
            label="Available Date"
            value={formatDate(quiz.availableDate) || "—"}
          />
          <DetailRow
            label="Until Date"
            value={formatDate(quiz.untilDate) || "—"}
          />
        </tbody>
      </table>

      <div className="mt-4">
        <Link
          href={`/courses/${courseId}/quizzes`}
          className="text-blue-600 hover:underline"
        >
          Back to Quizzes
        </Link>
      </div>
    </div>
  );
}
