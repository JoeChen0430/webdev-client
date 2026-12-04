"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaRocket, FaBan, FaCheck, FaCheckCircle } from "react-icons/fa";
import { IoEllipsisVertical } from "react-icons/io5";
import type { Quiz, Attempt } from "./client";
import { availabilityOf, formatDate, SORT_LABELS, type SortKey } from "./format";

export default function QuizRow({
  cid,
  quiz,
  isFaculty,
  latestAttempt,
  sortKey,
  onSort,
  onTogglePublish,
  onDelete,
}: {
  cid: string;
  quiz: Quiz;
  isFaculty: boolean;
  latestAttempt?: Attempt | null;
  sortKey: SortKey | null;
  onSort: (key: SortKey) => void;
  onTogglePublish: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const availability = availabilityOf(quiz);

  // A context menu that only closes on its own items is a trap on touch
  // screens, so a click anywhere else dismisses it too.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  return (
    <li className="wd-quiz-list-item mb-3 flex items-start gap-3 border border-neutral-300 border-l-[3px] border-l-green-600 bg-white p-3">
      <FaRocket className="mt-1 shrink-0 text-xl text-green-700" />
      <div className="min-w-0 flex-1">
        <Link
          href={`/courses/${cid}/quizzes/${quiz._id}`}
          className="wd-quiz-link font-semibold text-neutral-900 no-underline"
        >
          {quiz.title}
        </Link>
        <div className="mt-1 text-sm text-neutral-600">
          <span className={availability.state === "open" ? "font-semibold" : ""}>
            {availability.label}
          </span>
          {quiz.dueDate && <> | Due {formatDate(quiz.dueDate)}</>}
          {" | "}
          {quiz.points} pts | {quiz.questions.length} Question
          {quiz.questions.length === 1 ? "" : "s"}
          {/* Students see what they scored last time; faculty see attempts
              only inside a quiz, so this stays out of their row. */}
          {!isFaculty && latestAttempt?.submittedAt && (
            <> | Score: {latestAttempt.score}</>
          )}
        </div>
      </div>

      {isFaculty && (
        <div className="relative flex shrink-0 items-center gap-2" ref={menuRef}>
          <button
            type="button"
            title={quiz.published ? "Published — click to unpublish" : "Unpublished — click to publish"}
            aria-label={quiz.published ? "Unpublish quiz" : "Publish quiz"}
            onClick={onTogglePublish}
            className="cursor-pointer border-0 bg-transparent p-0"
          >
            {quiz.published ? (
              <FaCheckCircle className="text-xl text-green-600" />
            ) : (
              <FaBan className="text-xl text-neutral-400" />
            )}
          </button>
          <button
            type="button"
            aria-label="Quiz menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="cursor-pointer border-0 bg-transparent p-0"
          >
            <IoEllipsisVertical className="text-xl" />
          </button>
          {menuOpen && (
            <div className="absolute top-7 right-0 z-10 w-48 rounded border border-neutral-300 bg-white py-1 shadow-lg">
              <Link
                href={`/courses/${cid}/quizzes/${quiz._id}/edit`}
                className="block px-3 py-1.5 text-sm text-neutral-900 no-underline hover:bg-neutral-100"
              >
                Edit
              </Link>
              <button
                type="button"
                className="block w-full border-0 bg-transparent px-3 py-1.5 text-left text-sm hover:bg-neutral-100"
                onClick={() => {
                  setMenuOpen(false);
                  onTogglePublish();
                }}
              >
                {quiz.published ? "Unpublish" : "Publish"}
              </button>
              <button
                type="button"
                className="block w-full border-0 bg-transparent px-3 py-1.5 text-left text-sm text-red-600 hover:bg-neutral-100"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
              >
                Delete
              </button>
              {/* Sort reorders the whole list, not this row, so it reports up
                  to the Quizzes screen that owns the order. The requirements
                  put it in this menu, which is why a list-wide control lives
                  on a row. */}
              <div className="mt-1 border-t border-neutral-200 pt-1">
                <p className="m-0 px-3 py-1 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
                  Sort by
                </p>
                {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="flex w-full items-center justify-between border-0 bg-transparent px-3 py-1.5 text-left text-sm hover:bg-neutral-100"
                    onClick={() => {
                      setMenuOpen(false);
                      onSort(key);
                    }}
                  >
                    {SORT_LABELS[key]}
                    {sortKey === key && (
                      <FaCheck className="text-xs text-green-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
