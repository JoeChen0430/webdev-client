"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import "@/app/labs/lab2/tailwind/utilities.css";
import DetailsTab from "./DetailsTab";
import QuestionsTab from "./QuestionsTab";
import * as client from "../../client";
import type { Quiz } from "../../client";
import { useIsFaculty } from "@/app/(kambaz)/account/Roles";
import { useAccountContext } from "@/app/(kambaz)/account/AccountContext";

type Tab = "details" | "questions";

export default function QuizEditor() {
  const { cid, qid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const quizId = typeof qid === "string" ? qid : "";
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFaculty = useIsFaculty();
  const { sessionPending } = useAccountContext();

  // `?tab=questions` lets another screen link straight at the Questions editor
  // — Edit Quiz on the preview does. Only the opening tab comes from the URL;
  // the tab buttons take over from there, so the address bar does not have to
  // be kept in step with every click.
  const [tab, setTab] = useState<Tab>(
    searchParams.get("tab") === "questions" ? "questions" : "details",
  );
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [pending, setPending] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Returns data rather than writing state: React 19 rejects a setState that
  // runs synchronously inside an effect.
  const load = useCallback(async () => {
    if (sessionPending || !isFaculty) return null;
    try {
      const loaded = await client.findQuizById(quizId);
      return { quiz: loaded, error: "" };
    } catch {
      return { quiz: null, error: "Could not load this quiz." };
    }
  }, [quizId, isFaculty, sessionPending]);

  useEffect(() => {
    const run = async () => {
      const data = await load();
      if (!data) return;
      setQuiz(data.quiz);
      setError(data.error);
      setPending(false);
    };
    void run();
  }, [load]);

  const patch = (updates: Partial<Quiz>) =>
    setQuiz((current) => (current ? { ...current, ...updates } : current));

  // Questions are written straight to the server, so after one changes the
  // quiz has to be re-read for the new points total. Only the server-owned
  // fields are copied back — re-reading the whole quiz would throw away
  // details edits the user has typed but not saved yet.
  const refreshQuestions = useCallback(async () => {
    try {
      const fresh = await client.findQuizById(quizId);
      setQuiz((current) =>
        current
          ? { ...current, questions: fresh.questions, points: fresh.points }
          : fresh,
      );
    } catch {
      setError("Could not refresh the questions.");
    }
  }, [quizId]);

  const save = async (publish?: boolean) => {
    if (!quiz) return;
    setSaving(true);
    try {
      // `questions` and `points` are left out on purpose: questions have their
      // own routes, and the server computes points (contract §3 rule 9).
      const { questions, points, ...details } = quiz;
      void questions;
      void points;
      await client.updateQuiz(quizId, details);
      if (publish !== undefined) await client.setPublished(quizId, publish);
      // Save lands on the quiz's own screen, where the author can read back the
      // settings they just wrote; Save & Publish lands on the list, where the
      // quiz has just appeared for students. Cancel (a plain link below) also
      // goes to the list. These three destinations are specified.
      router.push(
        publish === undefined
          ? `/courses/${courseId}/quizzes/${quizId}`
          : `/courses/${courseId}/quizzes`,
      );
    } catch {
      setError("Could not save the quiz.");
      setSaving(false);
    }
  };

  if (sessionPending) {
    return <p className="text-sm text-neutral-600">Loading quiz…</p>;
  }

  // The editor has its own URL, so hiding the Edit link is not enough.
  if (!isFaculty) {
    return (
      <div id="wd-quiz-editor-denied" className="max-w-3xl">
        <p className="mb-3 text-sm text-neutral-700">
          Only faculty can edit quizzes.
        </p>
        <Link
          href={`/courses/${courseId}/quizzes`}
          className="text-blue-600 hover:underline"
        >
          Back to Quizzes
        </Link>
      </div>
    );
  }

  if (pending) {
    return <p className="text-sm text-neutral-600">Loading quiz…</p>;
  }

  if (!quiz) {
    return (
      <div className="max-w-3xl">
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

  return (
    <div id="wd-quiz-editor" className="max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xl font-semibold">{quiz.title}</h2>
        <span className="text-sm text-neutral-600">
          Points {quiz.points} · {quiz.published ? "Published" : "Not Published"}
        </span>
      </div>

      <div className="mb-4 flex gap-2 border-b border-neutral-300">
        {(["details", "questions"] as Tab[]).map((name) => (
          <button
            key={name}
            type="button"
            id={`wd-quiz-tab-${name}`}
            onClick={() => setTab(name)}
            className={
              tab === name
                ? "-mb-px border-b-2 border-red-600 px-3 py-2 text-sm font-semibold"
                : "px-3 py-2 text-sm text-neutral-600"
            }
          >
            {name === "details" ? "Details" : `Questions (${quiz.questions.length})`}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {tab === "details" ? (
        <DetailsTab quiz={quiz} patch={patch} />
      ) : (
        <QuestionsTab
          quizId={quizId}
          questions={quiz.questions}
          onChanged={refreshQuestions}
        />
      )}

      <hr className="my-4" />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          id="wd-save-quiz"
          disabled={saving}
          onClick={() => save()}
          className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          id="wd-save-and-publish-quiz"
          disabled={saving}
          onClick={() => save(true)}
          className="rounded bg-green-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Save &amp; Publish
        </button>
        <Link
          id="wd-cancel-quiz"
          href={`/courses/${courseId}/quizzes`}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm no-underline"
        >
          Cancel
        </Link>
      </div>
      {tab === "questions" && (
        <p className="mt-2 text-xs text-neutral-500">
          Questions save as you add or update them; Save above stores the
          settings on the Details tab.
        </p>
      )}
    </div>
  );
}
