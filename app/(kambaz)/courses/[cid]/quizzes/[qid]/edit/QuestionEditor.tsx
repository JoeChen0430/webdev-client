"use client";

import { FaTrash } from "react-icons/fa";
import RichText from "../../RichText";
import type { Choice, Question, QuestionType } from "../../client";
import { QUESTION_TYPE_LABELS } from "../../format";

const FIELD =
  "w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const LABEL = "mb-1 block text-sm font-medium";

export default function QuestionEditor({
  question,
  patch,
  onSave,
  onCancel,
  saving,
}: {
  question: Question;
  patch: (updates: Partial<Question>) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const choices = question.choices ?? [];
  const possibleAnswers = question.possibleAnswers ?? [];

  const setChoice = (index: number, updates: Partial<Choice>) =>
    patch({
      choices: choices.map((choice, i) =>
        i === index ? { ...choice, ...updates } : choice,
      ),
    });

  // Exactly one choice is correct, so marking one unmarks the rest. The server
  // grades by finding the choice whose `correct` is true, and two of them would
  // make which-one-counts depend on array order.
  const markCorrect = (index: number) =>
    patch({
      choices: choices.map((choice, i) => ({ ...choice, correct: i === index })),
    });

  const addChoice = () =>
    patch({ choices: [...choices, { _id: "", text: "", correct: false }] });

  const removeChoice = (index: number) => {
    const remaining = choices.filter((_, i) => i !== index);
    // Never leave a multiple-choice question with no correct answer: if the
    // one just removed was it, the first survivor takes over.
    if (remaining.length && !remaining.some((choice) => choice.correct)) {
      remaining[0] = { ...remaining[0], correct: true };
    }
    patch({ choices: remaining });
  };

  // Changing the type swaps in that type's own fields and drops the others, so
  // a question cannot carry a stale trueFalseAnswer into a fill-in-the-blank.
  const changeType = (type: QuestionType) => {
    const base = { type, choices: undefined, trueFalseAnswer: undefined, possibleAnswers: undefined };
    if (type === "MULTIPLE_CHOICE") {
      return patch({
        ...base,
        choices: [
          { _id: "", text: "", correct: true },
          { _id: "", text: "", correct: false },
        ],
      });
    }
    if (type === "TRUE_FALSE") return patch({ ...base, trueFalseAnswer: true });
    return patch({ ...base, possibleAnswers: [""] });
  };

  return (
    <div className="rounded border border-neutral-300 bg-white p-4">
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="wd-question-title" className={LABEL}>
            Question Title
          </label>
          <input
            id="wd-question-title"
            className={FIELD}
            value={question.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="wd-question-type" className={LABEL}>
            Question Type
          </label>
          <select
            id="wd-question-type"
            className={FIELD}
            value={question.type}
            onChange={(e) => changeType(e.target.value as QuestionType)}
          >
            {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wd-question-points" className={LABEL}>
            Points
          </label>
          <input
            id="wd-question-points"
            type="number"
            min={0}
            className={FIELD}
            value={question.points}
            onChange={(e) => patch({ points: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="mb-4">
        <label htmlFor="wd-question-text" className={LABEL}>
          Question
        </label>
        <RichText
          id="wd-question-text"
          value={question.question ?? ""}
          onChange={(value) => patch({ question: value })}
          placeholder="Ask the question…"
          minHeight="6rem"
        />
      </div>

      {question.type === "MULTIPLE_CHOICE" && (
        <div className="mb-4">
          <p className={LABEL}>Answers</p>
          <p className="mb-2 text-xs text-neutral-500">
            Select the radio button next to the correct answer.
          </p>
          {choices.map((choice, index) => (
            <div key={index} className="mb-2 flex items-center gap-2">
              <input
                type="radio"
                name="wd-correct-choice"
                aria-label={`Answer ${index + 1} is correct`}
                checked={!!choice.correct}
                onChange={() => markCorrect(index)}
              />
              <input
                className={FIELD}
                value={choice.text}
                placeholder={`Answer ${index + 1}`}
                onChange={(e) => setChoice(index, { text: e.target.value })}
              />
              <button
                type="button"
                aria-label={`Remove answer ${index + 1}`}
                disabled={choices.length <= 2}
                onClick={() => removeChoice(index)}
                className="shrink-0 border-0 bg-transparent p-1 text-red-600 disabled:text-neutral-300"
                title={
                  choices.length <= 2
                    ? "A multiple-choice question needs at least two answers"
                    : "Remove this answer"
                }
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addChoice}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
          >
            + Add Another Answer
          </button>
        </div>
      )}

      {question.type === "TRUE_FALSE" && (
        <div className="mb-4">
          <p className={LABEL}>Correct Answer</p>
          {[true, false].map((value) => (
            <label key={String(value)} className="mr-4 text-sm">
              <input
                type="radio"
                name="wd-true-false"
                className="mr-1"
                checked={question.trueFalseAnswer === value}
                onChange={() => patch({ trueFalseAnswer: value })}
              />
              {value ? "True" : "False"}
            </label>
          ))}
        </div>
      )}

      {question.type === "FILL_IN_BLANK" && (
        <div className="mb-4">
          <p className={LABEL}>Possible Correct Answers</p>
          <p className="mb-2 text-xs text-neutral-500">
            Any one of these counts as correct. Capitalisation and surrounding
            spaces are ignored.
          </p>
          {possibleAnswers.map((answer, index) => (
            <div key={index} className="mb-2 flex items-center gap-2">
              <input
                className={FIELD}
                value={answer}
                placeholder={`Possible answer ${index + 1}`}
                onChange={(e) =>
                  patch({
                    possibleAnswers: possibleAnswers.map((a, i) =>
                      i === index ? e.target.value : a,
                    ),
                  })
                }
              />
              <button
                type="button"
                aria-label={`Remove possible answer ${index + 1}`}
                disabled={possibleAnswers.length <= 1}
                onClick={() =>
                  patch({
                    possibleAnswers: possibleAnswers.filter(
                      (_, i) => i !== index,
                    ),
                  })
                }
                className="shrink-0 border-0 bg-transparent p-1 text-red-600 disabled:text-neutral-300"
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => patch({ possibleAnswers: [...possibleAnswers, ""] })}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
          >
            + Add Another Answer
          </button>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          id="wd-save-question"
          disabled={saving}
          onClick={onSave}
          className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Update Question"}
        </button>
        <button
          type="button"
          id="wd-cancel-question"
          onClick={onCancel}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
