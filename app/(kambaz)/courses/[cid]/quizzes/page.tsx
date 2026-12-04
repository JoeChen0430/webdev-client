"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import "@/app/labs/lab2/tailwind/utilities.css";
import { FaPlus, FaSearch } from "react-icons/fa";
import QuizRow from "./QuizRow";
import * as client from "./client";
import { emptyQuiz, type Attempt, type Quiz } from "./client";
import { SORT_LABELS, sortQuizzes, type SortKey } from "./format";
import { FacultyOnly, useIsFaculty } from "@/app/(kambaz)/account/Roles";
import { useAccountContext } from "@/app/(kambaz)/account/AccountContext";

export default function Quizzes() {
  const { cid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const router = useRouter();
  const isFaculty = useIsFaculty();
  const { currentUser, sessionPending } = useAccountContext();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<Record<string, Attempt | null>>({});
  const [search, setSearch] = useState("");
  // null = the order the server sent, which is how the screen first loads.
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Quiz | null>(null);

  // The loader returns data instead of writing state, matching the Dashboard
  // and Modules screens: React 19 flags a setState that runs synchronously
  // inside an effect, so every update has to happen after an await.
  const load = useCallback(async () => {
    // Every quiz route requires a session; asking before it resolves just
    // earns a 401 and an error banner the user cannot act on.
    if (sessionPending) return null;
    if (!currentUser) {
      return {
        quizzes: [] as Quiz[],
        attempts: {} as Record<string, Attempt | null>,
        error: "Sign in to see this course's quizzes.",
      };
    }
    try {
      const list = await client.findQuizzesForCourse(courseId);
      // The list says nothing about how a student did, so each published quiz
      // needs its own lookup. One request per quiz is fine for a course-sized
      // list; it would need a batch route if a course ever had hundreds.
      let attempts: Record<string, Attempt | null> = {};
      if (!isFaculty) {
        const entries = await Promise.all(
          list.map(
            async (quiz) =>
              [quiz._id, await client.findMyLatestAttempt(quiz._id)] as const,
          ),
        );
        attempts = Object.fromEntries(entries);
      }
      return { quizzes: list, attempts, error: "" };
    } catch {
      return {
        quizzes: [] as Quiz[],
        attempts: {} as Record<string, Attempt | null>,
        error: "Could not load quizzes. Is the server running?",
      };
    }
  }, [courseId, isFaculty, currentUser, sessionPending]);

  useEffect(() => {
    const run = async () => {
      const data = await load();
      if (!data) return;
      setQuizzes(data.quizzes);
      setAttempts(data.attempts);
      setError(data.error);
      setPending(false);
    };
    void run();
  }, [load]);

  const addQuiz = async () => {
    try {
      const created = await client.createQuiz(courseId, emptyQuiz());
      // Straight into the editor, which is the only place a blank quiz is
      // useful — matching how + Assignment behaves.
      router.push(`/courses/${courseId}/quizzes/${created._id}/edit`);
    } catch {
      setError("Could not create the quiz.");
    }
  };

  const togglePublish = async (quiz: Quiz) => {
    try {
      const updated = await client.setPublished(quiz._id, !quiz.published);
      setQuizzes(quizzes.map((q) => (q._id === quiz._id ? updated : q)));
    } catch {
      setError("Could not change the published state.");
    }
  };

  const removeQuiz = async (quiz: Quiz) => {
    try {
      await client.deleteQuiz(quiz._id);
      setQuizzes(quizzes.filter((q) => q._id !== quiz._id));
    } catch {
      setError("Could not delete the quiz.");
    }
  };

  const needle = search.trim().toLowerCase();
  const matching = needle
    ? quizzes.filter((q) => q.title.toLowerCase().includes(needle))
    : quizzes;
  // Filter first, then sort: sorting the rows that were about to be thrown away
  // is work nobody sees.
  const visible = sortQuizzes(matching, sortKey);

  return (
    <div id="wd-quizzes">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="relative">
          <FaSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" />
          <input
            placeholder="Search for Quiz"
            id="wd-search-quiz"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded border py-1.5 pr-3 pl-9 text-sm"
          />
        </div>
        <FacultyOnly>
          <button
            type="button"
            id="wd-add-quiz"
            onClick={addQuiz}
            className="inline-flex items-center gap-1 rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
          >
            <FaPlus /> Quiz
          </button>
        </FacultyOnly>
      </div>

      <h3
        id="wd-quizzes-title"
        className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded bg-neutral-200 p-3 text-lg"
      >
        Assignment Quizzes
        {sortKey && (
          <span id="wd-quiz-sort" className="text-sm font-normal text-neutral-700">
            Sorted by {SORT_LABELS[sortKey]}{" "}
            <button
              type="button"
              onClick={() => setSortKey(null)}
              className="cursor-pointer border-0 bg-transparent p-0 text-sm text-blue-700 underline"
            >
              Clear
            </button>
          </span>
        )}
      </h3>

      {error && (
        <p id="wd-quizzes-error" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {pending ? (
        <p className="text-sm text-neutral-600">Loading quizzes…</p>
      ) : visible.length === 0 ? (
        <p id="wd-no-quizzes" className="text-sm text-neutral-600">
          {quizzes.length === 0
            ? isFaculty
              ? "No quizzes yet. Use + Quiz to add one."
              : "There are no quizzes available for this course yet."
            : `No quiz matches “${search.trim()}”.`}
        </p>
      ) : (
        <ul id="wd-quiz-list" className="m-0 list-none p-0">
          {visible.map((quiz) => (
            <QuizRow
              key={quiz._id}
              cid={courseId}
              quiz={quiz}
              isFaculty={isFaculty}
              latestAttempt={attempts[quiz._id]}
              sortKey={sortKey}
              onSort={setSortKey}
              onTogglePublish={() => togglePublish(quiz)}
              onDelete={() => setConfirming(quiz)}
            />
          ))}
        </ul>
      )}

      {confirming && (
        <div
          id="wd-delete-quiz-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-lg">
            <h3 className="m-0 mb-2 text-lg font-semibold">Delete quiz</h3>
            <p className="mb-4 text-sm">
              Remove {confirming.title}? Any attempts students have made will go
              with it.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                id="wd-delete-quiz-no"
                className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
                onClick={() => setConfirming(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                id="wd-delete-quiz-yes"
                className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
                onClick={() => {
                  const quiz = confirming;
                  setConfirming(null);
                  void removeQuiz(quiz);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
