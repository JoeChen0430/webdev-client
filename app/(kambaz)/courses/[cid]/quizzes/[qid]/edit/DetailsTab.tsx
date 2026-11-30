"use client";

import RichText from "../../RichText";
import type { AssignmentGroup, Quiz, QuizType } from "../../client";
import {
  ASSIGNMENT_GROUP_LABELS,
  QUIZ_TYPE_LABELS,
  fromDateInput,
  toDateInput,
} from "../../format";

const LABEL = "mb-1 block text-sm font-medium";
const FIELD =
  "w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const ROW = "mb-4";

const SHOW_CORRECT_ANSWERS = ["Immediately", "After Due Date", "Never"];

function Check({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="mb-2">
      <label className="flex items-start gap-2 text-sm">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          {label}
          {hint && (
            <span className="block text-xs text-neutral-500">{hint}</span>
          )}
        </span>
      </label>
    </div>
  );
}

export default function DetailsTab({
  quiz,
  patch,
}: {
  quiz: Quiz;
  patch: (updates: Partial<Quiz>) => void;
}) {
  return (
    <div id="wd-quiz-details-editor" className="max-w-3xl">
      <div className={ROW}>
        <label htmlFor="wd-quiz-title" className={LABEL}>
          Quiz Name
        </label>
        <input
          id="wd-quiz-title"
          className={FIELD}
          value={quiz.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </div>

      <div className={ROW}>
        <label htmlFor="wd-quiz-description" className={LABEL}>
          Quiz Instructions
        </label>
        <RichText
          id="wd-quiz-description"
          value={quiz.description ?? ""}
          onChange={(description) => patch({ description })}
          placeholder="Describe the quiz for your students…"
        />
      </div>

      <div className={`${ROW} grid gap-4 sm:grid-cols-2`}>
        <div>
          <label htmlFor="wd-quiz-type" className={LABEL}>
            Quiz Type
          </label>
          <select
            id="wd-quiz-type"
            className={FIELD}
            value={quiz.quizType}
            onChange={(e) => patch({ quizType: e.target.value as QuizType })}
          >
            {Object.entries(QUIZ_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wd-quiz-group" className={LABEL}>
            Assignment Group
          </label>
          <select
            id="wd-quiz-group"
            className={FIELD}
            value={quiz.assignmentGroup}
            onChange={(e) =>
              patch({ assignmentGroup: e.target.value as AssignmentGroup })
            }
          >
            {Object.entries(ASSIGNMENT_GROUP_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className={`${ROW} rounded border border-neutral-300 p-3`}>
        <legend className="px-1 text-sm font-medium">Options</legend>

        <Check
          id="wd-shuffle-answers"
          label="Shuffle Answers"
          checked={quiz.shuffleAnswers}
          onChange={(shuffleAnswers) => patch({ shuffleAnswers })}
          hint="Choices appear in a different order for each student. Grading matches on the choice id, so shuffling cannot change a score."
        />

        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="wd-time-limit">Time Limit</label>
          <input
            id="wd-time-limit"
            type="number"
            min={0}
            className="w-24 rounded border border-neutral-300 px-2 py-1 text-sm"
            value={quiz.timeLimit}
            onChange={(e) => patch({ timeLimit: Number(e.target.value) || 0 })}
          />
          <span className="text-neutral-600">Minutes (0 = no limit)</span>
        </div>

        <Check
          id="wd-multiple-attempts"
          label="Allow Multiple Attempts"
          checked={quiz.multipleAttempts}
          onChange={(multipleAttempts) => patch({ multipleAttempts })}
        />
        {quiz.multipleAttempts && (
          <div className="mb-2 ml-6 flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor="wd-how-many-attempts">How Many Attempts</label>
            <input
              id="wd-how-many-attempts"
              type="number"
              min={1}
              className="w-24 rounded border border-neutral-300 px-2 py-1 text-sm"
              value={quiz.howManyAttempts}
              onChange={(e) =>
                patch({ howManyAttempts: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </div>
        )}

        <Check
          id="wd-one-question-at-a-time"
          label="Show One Question at a Time"
          checked={quiz.oneQuestionAtATime}
          onChange={(oneQuestionAtATime) => patch({ oneQuestionAtATime })}
        />
        <Check
          id="wd-lock-questions"
          label="Lock Questions After Answering"
          checked={quiz.lockQuestionsAfterAnswering}
          onChange={(lockQuestionsAfterAnswering) =>
            patch({ lockQuestionsAfterAnswering })
          }
          hint="Only applies with one question at a time."
        />
        <Check
          id="wd-webcam-required"
          label="Webcam Required"
          checked={quiz.webcamRequired}
          onChange={(webcamRequired) => patch({ webcamRequired })}
          hint="Recorded as a setting only — this project does not implement webcam proctoring."
        />

        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="wd-show-correct-answers" className={LABEL}>
              Show Correct Answers
            </label>
            <select
              id="wd-show-correct-answers"
              className={FIELD}
              value={quiz.showCorrectAnswers || "Immediately"}
              onChange={(e) => patch({ showCorrectAnswers: e.target.value })}
            >
              {SHOW_CORRECT_ANSWERS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wd-access-code" className={LABEL}>
              Access Code
            </label>
            <input
              id="wd-access-code"
              className={FIELD}
              value={quiz.accessCode ?? ""}
              placeholder="Leave empty for no code"
              onChange={(e) => patch({ accessCode: e.target.value })}
            />
          </div>
        </div>
      </fieldset>

      <div className={`${ROW} grid gap-4 sm:grid-cols-3`}>
        <div>
          <label htmlFor="wd-due-date" className={LABEL}>
            Due
          </label>
          <input
            id="wd-due-date"
            type="date"
            className={FIELD}
            value={toDateInput(quiz.dueDate)}
            onChange={(e) => patch({ dueDate: fromDateInput(e.target.value) })}
          />
        </div>
        <div>
          <label htmlFor="wd-available-date" className={LABEL}>
            Available from
          </label>
          <input
            id="wd-available-date"
            type="date"
            className={FIELD}
            value={toDateInput(quiz.availableDate)}
            onChange={(e) =>
              patch({ availableDate: fromDateInput(e.target.value) })
            }
          />
        </div>
        <div>
          <label htmlFor="wd-until-date" className={LABEL}>
            Until
          </label>
          <input
            id="wd-until-date"
            type="date"
            className={FIELD}
            value={toDateInput(quiz.untilDate)}
            onChange={(e) => patch({ untilDate: fromDateInput(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
}
