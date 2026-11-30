"use client";

import { useState } from "react";
import { FaPencilAlt, FaPlus, FaTrash } from "react-icons/fa";
import QuestionEditor from "./QuestionEditor";
import * as client from "../../client";
import { emptyQuestion, type Question, type QuestionType } from "../../client";
import { QUESTION_TYPE_LABELS } from "../../format";

const NEW = "new";

// Strips the HTML the rich-text editor produced, for the one-line preview in
// the list. Only ever used for display.
const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export default function QuestionsTab({
  quizId,
  questions,
  onChanged,
}: {
  quizId: string;
  questions: Question[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Question | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Question | null>(null);

  const startNew = (type: QuestionType) => {
    setError("");
    setEditingId(NEW);
    setDraft({ _id: NEW, ...emptyQuestion(type) } as Question);
  };

  const startEdit = (question: Question) => {
    setError("");
    setEditingId(question._id);
    // Edit a copy: Cancel then has something to fall back to, and the list
    // behind the editor does not flicker as you type.
    setDraft({ ...question });
  };

  const cancel = () => {
    setEditingId(null);
    setDraft(null);
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      setError("Give the question a title.");
      return;
    }
    if (
      draft.type === "MULTIPLE_CHOICE" &&
      (draft.choices ?? []).some((choice) => !choice.text.trim())
    ) {
      setError("Every answer needs text.");
      return;
    }
    if (
      draft.type === "FILL_IN_BLANK" &&
      !(draft.possibleAnswers ?? []).some((answer) => answer.trim())
    ) {
      setError("Give at least one correct answer.");
      return;
    }
    setSaving(true);
    try {
      if (editingId === NEW) {
        const { _id, ...question } = draft;
        void _id;
        await client.addQuestion(quizId, question);
      } else {
        await client.updateQuestion(quizId, draft._id, draft);
      }
      await onChanged();
      cancel();
      setError("");
    } catch {
      setError("Could not save the question.");
    }
    setSaving(false);
  };

  const remove = async (question: Question) => {
    try {
      await client.deleteQuestion(quizId, question._id);
      await onChanged();
    } catch {
      setError("Could not delete the question.");
    }
  };

  const total = questions.reduce((sum, q) => sum + (q.points || 0), 0);

  return (
    <div id="wd-quiz-questions-editor" className="max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm text-neutral-600">
          {questions.length} Question{questions.length === 1 ? "" : "s"} ·{" "}
          {total} pts total
        </p>
        {!editingId && (
          <div className="flex flex-wrap gap-2">
            {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => startNew(type)}
                  className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
                >
                  <FaPlus /> {QUESTION_TYPE_LABELS[type]}
                </button>
              ),
            )}
          </div>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {editingId === NEW && draft && (
        <div className="mb-4">
          <QuestionEditor
            question={draft}
            patch={(updates) => setDraft({ ...draft, ...updates })}
            onSave={save}
            onCancel={cancel}
            saving={saving}
          />
        </div>
      )}

      {questions.length === 0 && !editingId && (
        <p className="text-sm text-neutral-600">
          No questions yet. Add one with the buttons above — the quiz is worth 0
          points until you do.
        </p>
      )}

      <ul className="m-0 list-none p-0">
        {questions.map((question, index) =>
          editingId === question._id && draft ? (
            <li key={question._id} className="mb-4">
              <QuestionEditor
                question={draft}
                patch={(updates) => setDraft({ ...draft, ...updates })}
                onSave={save}
                onCancel={cancel}
                saving={saving}
              />
            </li>
          ) : (
            <li
              key={question._id}
              className="mb-3 flex items-start gap-3 rounded border border-neutral-300 bg-white p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="m-0 font-semibold">
                  {index + 1}. {question.title}
                </p>
                <p className="m-0 mt-1 truncate text-sm text-neutral-600">
                  {QUESTION_TYPE_LABELS[question.type]} · {question.points} pts
                  {question.question && <> · {plainText(question.question)}</>}
                </p>
              </div>
              {!editingId && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Edit ${question.title}`}
                    onClick={() => startEdit(question)}
                    className="border-0 bg-transparent p-1 text-blue-600"
                  >
                    <FaPencilAlt />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${question.title}`}
                    onClick={() => setConfirming(question)}
                    className="border-0 bg-transparent p-1 text-red-600"
                  >
                    <FaTrash />
                  </button>
                </div>
              )}
            </li>
          ),
        )}
      </ul>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-lg">
            <h3 className="m-0 mb-2 text-lg font-semibold">Delete question</h3>
            <p className="mb-4 text-sm">Remove “{confirming.title}”?</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
                onClick={() => setConfirming(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
                onClick={() => {
                  const question = confirming;
                  setConfirming(null);
                  void remove(question);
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
