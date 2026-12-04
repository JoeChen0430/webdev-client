"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import "@/app/labs/lab2/tailwind/utilities.css";
import { FaCheck, FaTimes } from "react-icons/fa";
import * as client from "../../client";
import type { AnswerValue, Attempt, Question, Quiz } from "../../client";
import { withheldAnswersReason } from "../../format";
import { useIsFaculty } from "@/app/(kambaz)/account/Roles";
import { useAccountContext } from "@/app/(kambaz)/account/AccountContext";

type Phase = "loading" | "code" | "taking" | "done" | "error";

// Fisher–Yates. Called once per attempt, never during render, so the order a
// student sees stays put while they answer.
function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const twoDigits = (n: number) => String(n).padStart(2, "0");

export default function TakeQuiz() {
  const { cid, qid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const quizId = typeof qid === "string" ? qid : "";
  const searchParams = useSearchParams();
  const reviewId = searchParams.get("attempt");
  const isFaculty = useIsFaculty();
  const { currentUser, sessionPending } = useAccountContext();

  const [phase, setPhase] = useState<Phase>("loading");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attemptId, setAttemptId] = useState("");
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [locked, setLocked] = useState<Set<string>>(new Set());
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Attempt | null>(null);
  const [accessCode, setAccessCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  // Guards the auto-submit so a tick that lands mid-submit cannot fire it twice.
  const submittedRef = useRef(false);

  const begin = useCallback(
    async (code?: string) => {
      try {
        const started = await client.startAttempt(quizId, code);
        setAttemptId(started._id);
        setStartedAt(started.startedAt);
        setQuestions(started.questions);
        setAnswers({});
        setLocked(new Set());
        setIndex(0);
        setCodeError("");
        setPhase("taking");
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          const message = err.response.data?.message ?? "";
          // The server hides accessCode from students, so the only way to know
          // a quiz needs one is to be refused for it (contract §3 rules 6, 7).
          if (/access code/i.test(message)) {
            setCodeError(code ? "That access code is not right." : "");
            setPhase("code");
            return;
          }
          setError(message || "You cannot take this quiz right now.");
          setPhase("error");
          return;
        }
        setError("Could not start the quiz.");
        setPhase("error");
      }
    },
    [quizId],
  );

  // Load the quiz, then either show a finished attempt or start a new one.
  // `run` reports a failure by returning it rather than setting state, so the
  // only setState left in the effect happens after an await (React 19 rejects
  // a synchronous one).
  useEffect(() => {
    if (sessionPending) return;
    let cancelled = false;
    const run = async (): Promise<string | null> => {
      if (!currentUser) return "Sign in to take this quiz.";
      try {
        const loaded = await client.findQuizById(quizId);
        if (cancelled) return null;
        setQuiz(loaded);
        if (reviewId) {
          const mine = await client.findMyAttempts(quizId);
          if (cancelled) return null;
          const found = mine.find((a) => a._id === reviewId);
          if (!found) return "That attempt is not available.";
          setResult(found);
          setQuestions(found.questions);
          setPhase("done");
          return null;
        }
        await begin();
        return null;
      } catch (err) {
        if (cancelled) return null;
        return axios.isAxiosError(err) && err.response?.status === 404
          ? "This quiz is not available."
          : "Could not load this quiz.";
      }
    };
    const start = async () => {
      const failure = await run();
      if (cancelled || !failure) return;
      setError(failure);
      setPhase("error");
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [quizId, reviewId, begin, currentUser, sessionPending]);

  // Shuffle once, and only if the quiz asks for it. Keyed to the question list
  // rather than to the answers, so picking an option does not reorder the
  // choices under the student's cursor; a new attempt brings a new list and so
  // reshuffles naturally. Grading matches on the choice _id, so the display
  // order cannot affect the score either way.
  const ordered = useMemo(() => {
    if (!quiz?.shuffleAnswers) return questions;
    return questions.map((question) =>
      question.choices
        ? { ...question, choices: shuffled(question.choices) }
        : question,
    );
  }, [questions, quiz?.shuffleAnswers]);

  // `submitting` is set by the caller, not in here: this also runs from the
  // countdown effect, where a synchronous setState is not allowed.
  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    try {
      const payload = questions.map((question) => ({
        question: question._id,
        answer: answers[question._id] ?? null,
      }));
      const graded = await client.submitAttempt(attemptId, payload);
      setResult(graded);
      setQuestions(graded.questions);
      setPhase("done");
    } catch {
      setError("Could not submit the quiz.");
      setPhase("error");
      setSubmitting(false);
      submittedRef.current = false;
    }
  }, [attemptId, answers, questions]);

  // Countdown. The clock is a courtesy for the student; the server recorded
  // startedAt and is the only clock that actually counts.
  //
  // Everything happens inside the timer callback, never in the effect body:
  // reading Date.now() while rendering is impure, and a setState run
  // synchronously in an effect cascades renders. A timer firing is exactly the
  // "external system changed" case effects are meant for.
  useEffect(() => {
    if (phase !== "taking" || !startedAt || !quiz?.timeLimit) return;
    const deadline = new Date(startedAt).getTime() + quiz.timeLimit * 60 * 1000;
    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      setRemaining(left);
      if (left === 0) void submit();
    };
    // setTimeout(…, 0) rather than calling tick() here, so the first reading is
    // still a callback and the clock does not sit blank for a second.
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [phase, startedAt, quiz?.timeLimit, submit]);

  const setAnswer = (questionId: string, value: AnswerValue) => {
    if (locked.has(questionId)) return;
    setAnswers((current) => ({ ...current, [questionId]: value }));
  };

  // "Lock questions after answering" only makes sense one question at a time:
  // the question locks when you leave it, not the instant you pick something.
  const leaveQuestion = (questionId: string) => {
    if (
      quiz?.lockQuestionsAfterAnswering &&
      quiz?.oneQuestionAtATime &&
      answers[questionId] !== undefined
    ) {
      setLocked((current) => new Set(current).add(questionId));
    }
  };

  if (phase === "loading" || sessionPending) {
    return <p className="text-sm text-neutral-600">Loading quiz…</p>;
  }

  if (phase === "error") {
    return (
      <div className="max-w-3xl">
        <p className="mb-3 text-sm text-red-600">{error}</p>
        <Link
          href={`/courses/${courseId}/quizzes/${quizId}`}
          className="text-blue-600 hover:underline"
        >
          Back to the quiz
        </Link>
      </div>
    );
  }

  if (phase === "code") {
    return (
      <div id="wd-quiz-access-code" className="max-w-sm">
        <h2 className="mb-2 text-xl font-semibold">{quiz?.title}</h2>
        <p className="mb-3 text-sm text-neutral-600">
          This quiz needs an access code from your instructor.
        </p>
        <input
          id="wd-access-code-input"
          className="mb-2 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          value={accessCode}
          placeholder="Access code"
          onChange={(e) => setAccessCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void begin(accessCode);
          }}
        />
        {codeError && <p className="mb-2 text-sm text-red-600">{codeError}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void begin(accessCode)}
            className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
          >
            Start
          </button>
          <Link
            href={`/courses/${courseId}/quizzes/${quizId}`}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
          >
            Cancel
          </Link>
        </div>
      </div>
    );
  }

  // ---------- results ----------
  if (phase === "done" && result) {
    const byQuestion = new Map(result.answers.map((a) => [a.question, a]));
    // Whether the correct answers come back at all is the server's decision
    // (contract §5), so this reads the decision off the response instead of
    // re-deriving it from the settings. It has to: an "Immediately" quiz still
    // withholds the answers while the student has attempts left, and a faculty
    // preview follows the same rule so that it shows what a student will see.
    // The tick or cross is shown either way, as Canvas does — what can be
    // withheld is the right answer, never the mark.
    const showAnswers = questions.some(hasCorrectAnswer);
    const answersWithheld = questions.length > 0 && !showAnswers;
    return (
      <div id="wd-quiz-result" className="max-w-3xl">
        <h2 className="mb-1 text-2xl font-semibold">{quiz?.title}</h2>
        <p className="mb-4 text-sm text-neutral-600">
          Attempt {result.attemptNumber}
          {isFaculty && " · preview (not recorded)"}
        </p>
        <div className="mb-4 rounded border border-neutral-300 bg-neutral-50 p-4">
          <p className="m-0 text-lg font-semibold">
            Score: {result.score} out of {result.maxScore}
          </p>
          {answersWithheld && (
            <p className="m-0 mt-1 text-sm text-neutral-600">
              {withheldAnswersReason(quiz?.showCorrectAnswers)}
            </p>
          )}
        </div>

        <ol className="m-0 list-none p-0">
          {questions.map((question, i) => {
            const given = byQuestion.get(question._id);
            const correct = !!given?.correct;
            return (
              <li
                key={question._id}
                className={`mb-3 rounded border-l-[3px] bg-white p-3 ${
                  correct
                    ? "border border-neutral-300 border-l-green-600"
                    : "border border-neutral-300 border-l-red-600"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {i + 1}. {question.title}
                  </span>
                  <span className="flex items-center gap-1 text-sm">
                    {correct ? (
                      <FaCheck className="text-green-600" />
                    ) : (
                      <FaTimes className="text-red-600" />
                    )}
                    {given?.pointsEarned ?? 0} / {question.points} pts
                  </span>
                </div>
                <div
                  className="mb-2 text-sm"
                  dangerouslySetInnerHTML={{ __html: question.question }}
                />
                <ResultAnswer
                  question={question}
                  answer={given?.answer ?? null}
                  showCorrect={showAnswers}
                />
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex gap-2">
          <Link
            href={`/courses/${courseId}/quizzes/${quizId}`}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
          >
            Back to the quiz
          </Link>
          <Link
            href={`/courses/${courseId}/quizzes`}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
          >
            All Quizzes
          </Link>
          {/* Seeing what the quiz scores is what sends a faculty member back to
              fix a question, so the way there is on the result screen too. */}
          {isFaculty && (
            <Link
              id="wd-edit-quiz-from-result"
              href={`/courses/${courseId}/quizzes/${quizId}/edit?tab=questions`}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
            >
              Edit Quiz
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------- taking ----------
  const oneAtATime = !!quiz?.oneQuestionAtATime;
  const visible = oneAtATime ? ordered.slice(index, index + 1) : ordered;
  const answeredCount = ordered.filter(
    (q) => answers[q._id] !== undefined,
  ).length;

  return (
    <div id="wd-quiz-take" className="max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xl font-semibold">{quiz?.title}</h2>
        {remaining !== null && (
          <span
            id="wd-quiz-timer"
            className={`rounded px-2 py-1 text-sm font-semibold ${
              remaining < 60_000
                ? "bg-red-100 text-red-700"
                : "bg-neutral-100 text-neutral-700"
            }`}
          >
            Time remaining {Math.floor(remaining / 60000)}:
            {twoDigits(Math.floor((remaining % 60000) / 1000))}
          </span>
        )}
      </div>

      {/* A preview is read-only on purpose: the way out of it is to leave for
          the editor, not to change a question with an answer half typed. */}
      {isFaculty && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-blue-300 bg-blue-50 p-2 text-sm">
          <span>
            Preview mode — this run is not saved and does not use an attempt.
          </span>
          <Link
            id="wd-edit-quiz-from-preview"
            href={`/courses/${courseId}/quizzes/${quizId}/edit?tab=questions`}
            className="rounded border border-neutral-300 bg-white px-3 py-1 text-sm no-underline"
          >
            Edit Quiz
          </Link>
        </div>
      )}

      <p className="mb-3 text-sm text-neutral-600">
        {answeredCount} of {ordered.length} answered
        {oneAtATime && ` · Question ${index + 1} of ${ordered.length}`}
      </p>

      {visible.map((question) => {
        const isLocked = locked.has(question._id);
        return (
          <div
            key={question._id}
            className="mb-4 rounded border border-neutral-300 bg-white p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold">{question.title}</span>
              <span className="text-sm text-neutral-600">
                {question.points} pts
              </span>
            </div>
            <div
              className="mb-3 text-sm"
              dangerouslySetInnerHTML={{ __html: question.question }}
            />
            {isLocked && (
              <p className="mb-2 text-xs text-neutral-500">
                This question is locked — the quiz does not allow changing an
                answer once you move on.
              </p>
            )}
            <AnswerInput
              question={question}
              value={answers[question._id] ?? null}
              disabled={isLocked}
              onChange={(value) => setAnswer(question._id, value)}
            />
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-2">
        {oneAtATime && (
          <>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={index >= ordered.length - 1}
              onClick={() => {
                leaveQuestion(ordered[index]._id);
                setIndex(index + 1);
              }}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </>
        )}
        <button
          type="button"
          id="wd-submit-quiz"
          disabled={submitting}
          onClick={() => {
            setSubmitting(true);
            void submit();
          }}
          className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit Quiz"}
        </button>
        {answeredCount < ordered.length && (
          <span className="text-sm text-neutral-600">
            {ordered.length - answeredCount} unanswered — these count as wrong.
          </span>
        )}
      </div>
    </div>
  );
}

function AnswerInput({
  question,
  value,
  disabled,
  onChange,
}: {
  question: Question;
  value: AnswerValue;
  disabled: boolean;
  onChange: (value: AnswerValue) => void;
}) {
  if (question.type === "MULTIPLE_CHOICE") {
    return (
      <div>
        {(question.choices ?? []).map((choice) => (
          <label
            key={choice._id}
            className="mb-1 flex items-center gap-2 text-sm"
          >
            <input
              type="radio"
              name={`q-${question._id}`}
              disabled={disabled}
              // Compared by choice _id, exactly as the server grades it, so a
              // shuffled order cannot change which answer is which.
              checked={value === choice._id}
              onChange={() => onChange(choice._id)}
            />
            {choice.text}
          </label>
        ))}
      </div>
    );
  }

  if (question.type === "TRUE_FALSE") {
    return (
      <div>
        {[true, false].map((option) => (
          <label key={String(option)} className="mr-4 text-sm">
            <input
              type="radio"
              name={`q-${question._id}`}
              className="mr-1"
              disabled={disabled}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option ? "True" : "False"}
          </label>
        ))}
      </div>
    );
  }

  return (
    <input
      className="w-full max-w-sm rounded border border-neutral-300 px-3 py-2 text-sm"
      placeholder="Your answer"
      disabled={disabled}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/**
 * Did this question arrive with its answer, or with the answer stripped out?
 *
 * The server's two shapes differ by **absence** (contract §5): the stripped
 * projection is a whitelist that simply never names these fields, so their
 * presence is the signal. The test is `!== undefined` rather than a truthiness
 * one, because a revealed `correct: false` or `trueFalseAnswer: false` is a
 * perfectly good answer field.
 */
function hasCorrectAnswer(question: Question): boolean {
  switch (question.type) {
    case "MULTIPLE_CHOICE":
      return (question.choices ?? []).some((c) => c.correct !== undefined);
    case "TRUE_FALSE":
      return question.trueFalseAnswer !== undefined;
    case "FILL_IN_BLANK":
      return question.possibleAnswers !== undefined;
    default:
      return false;
  }
}

function ResultAnswer({
  question,
  answer,
  showCorrect,
}: {
  question: Question;
  answer: AnswerValue;
  showCorrect: boolean;
}) {
  const yourAnswer = (() => {
    if (answer === null || answer === undefined) return "No answer";
    if (question.type === "MULTIPLE_CHOICE") {
      return (
        question.choices?.find((c) => c._id === answer)?.text ?? String(answer)
      );
    }
    if (question.type === "TRUE_FALSE") return answer ? "True" : "False";
    return String(answer);
  })();

  const correctAnswer = (() => {
    if (question.type === "MULTIPLE_CHOICE") {
      return question.choices?.find((c) => c.correct)?.text;
    }
    if (question.type === "TRUE_FALSE") {
      return question.trueFalseAnswer === undefined
        ? undefined
        : question.trueFalseAnswer
          ? "True"
          : "False";
    }
    return question.possibleAnswers?.join(" / ");
  })();

  return (
    <dl className="m-0 text-sm">
      <div className="flex gap-2">
        <dt className="font-semibold">Your answer:</dt>
        <dd className="m-0">{yourAnswer}</dd>
      </div>
      {showCorrect && correctAnswer !== undefined && (
        <div className="flex gap-2">
          <dt className="font-semibold">Correct answer:</dt>
          <dd className="m-0">{correctAnswer}</dd>
        </div>
      )}
    </dl>
  );
}
