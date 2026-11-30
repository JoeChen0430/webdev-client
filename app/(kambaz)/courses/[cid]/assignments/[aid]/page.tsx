"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import "@/app/labs/lab2/tailwind/utilities.css";
import * as client from "../../../client";
import { emptyAssignment, type Assignment } from "../../../client";
import { useAccountContext } from "@/app/(kambaz)/account/AccountContext";
import { useIsFaculty } from "@/app/(kambaz)/account/Roles";

const LABEL = "mb-1 block text-sm font-medium";
const FIELD =
  "w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const ROW = "mb-4";

export default function AssignmentEditor() {
  const { cid, aid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const assignmentId = typeof aid === "string" ? aid : "";
  const router = useRouter();
  const isFaculty = useIsFaculty();
  const { sessionPending } = useAccountContext();

  // "new" opens a blank draft with no request; any other id is fetched from
  // Express (5.4.7) instead of looked up in the Chapter 4 store.
  const isNew = assignmentId === "new";
  const [assignment, setAssignment] = useState<Assignment | null>(
    isNew ? emptyAssignment(courseId) : null,
  );

  useEffect(() => {
    if (isNew) return;
    const load = async () => {
      try {
        setAssignment(await client.findAssignmentById(assignmentId));
      } catch {
        // Unknown id, or the server is down: fall back to a blank draft so the
        // editor still renders instead of hanging on "Loading".
        setAssignment(emptyAssignment(courseId));
      }
    };
    void load();
  }, [isNew, assignmentId, courseId]);

  const save = async () => {
    if (!assignment) return;
    try {
      if (isNew) {
        const { _id, ...draft } = assignment;
        void _id;
        await client.createAssignmentForCourse(courseId, draft);
      } else {
        await client.updateAssignment(assignment);
      }
    } catch {
      /* server down — still navigate back rather than trapping the user */
    }
    router.push(`/courses/${courseId}/assignments`);
  };

  // Hiding the "+ Assignment" link is not enough — the editor has its own URL.
  // Wait for the session before deciding, or a reload shows this notice to
  // faculty for a frame. The server rejects the save either way (contract §3.1).
  if (sessionPending) {
    return <p className="text-sm text-neutral-600">Loading assignment…</p>;
  }
  if (!isFaculty) {
    return (
      <div id="wd-assignment-editor-denied" className="max-w-3xl">
        <p className="mb-3 text-sm text-neutral-700">
          Only faculty can edit assignments.
        </p>
        <Link
          href={`/courses/${courseId}/assignments`}
          className="text-blue-600 hover:underline"
        >
          Back to Assignments
        </Link>
      </div>
    );
  }

  if (!assignment) {
    return <p className="text-sm text-neutral-600">Loading assignment…</p>;
  }

  return (
    <div id="wd-assignments-editor" className="max-w-3xl">
      <div className={ROW}>
        <label htmlFor="wd-name" className={LABEL}>
          Assignment Name
        </label>
        <input
          id="wd-name"
          value={assignment.title}
          onChange={(e) =>
            setAssignment({ ...assignment, title: e.target.value })
          }
          className={FIELD}
        />
      </div>

      <p id="wd-ai-assignment-id" className="mb-4 text-sm text-neutral-600">
        Assignment id: {assignmentId}
      </p>

      <div className={ROW}>
        <label htmlFor="wd-description" className={LABEL}>
          Description
        </label>
        <textarea
          id="wd-description"
          rows={8}
          className={FIELD}
          value={assignment.description}
          onChange={(e) =>
            setAssignment({ ...assignment, description: e.target.value })
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="wd-points" className={LABEL}>
            Points
          </label>
          <input
            id="wd-points"
            type="number"
            value={assignment.points}
            onChange={(e) =>
              setAssignment({
                ...assignment,
                points: parseInt(e.target.value) || 0,
              })
            }
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="wd-group" className={LABEL}>
            Assignment Group
          </label>
          <select id="wd-group" defaultValue="ASSIGNMENTS" className={FIELD}>
            <option value="ASSIGNMENTS">ASSIGNMENTS</option>
            <option value="QUIZZES">QUIZZES</option>
            <option value="EXAMS">EXAMS</option>
            <option value="PROJECT">PROJECT</option>
          </select>
        </div>
        <div>
          <label htmlFor="wd-display-grade-as" className={LABEL}>
            Display Grade as
          </label>
          <select
            id="wd-display-grade-as"
            defaultValue="PERCENTAGE"
            className={FIELD}
          >
            <option value="PERCENTAGE">Percentage</option>
            <option value="POINTS">Points</option>
            <option value="LETTER">Letter Grade</option>
            <option value="COMPLETE">Complete/Incomplete</option>
          </select>
        </div>
        <div>
          <label htmlFor="wd-submission-type" className={LABEL}>
            Submission Type
          </label>
          <select id="wd-submission-type" defaultValue="ONLINE" className={FIELD}>
            <option value="ONLINE">Online</option>
            <option value="ON_PAPER">On Paper</option>
            <option value="NO_SUBMISSION">No Submission</option>
          </select>
        </div>
      </div>

      <fieldset className="mt-4 rounded border border-neutral-300 p-3">
        <legend className="px-1 text-sm font-medium">
          Online Entry Options
        </legend>
        <div className="flex flex-col gap-2 text-sm">
          <div>
            <input type="checkbox" id="wd-text-entry" className="me-2" />
            <label htmlFor="wd-text-entry">Text Entry</label>
          </div>
          <div>
            <input
              type="checkbox"
              id="wd-website-url"
              defaultChecked
              className="me-2"
            />
            <label htmlFor="wd-website-url">Website URL</label>
          </div>
          <div>
            <input type="checkbox" id="wd-media-recordings" className="me-2" />
            <label htmlFor="wd-media-recordings">Media Recordings</label>
          </div>
          <div>
            <input type="checkbox" id="wd-student-annotation" className="me-2" />
            <label htmlFor="wd-student-annotation">Student Annotation</label>
          </div>
          <div>
            <input type="checkbox" id="wd-file-upload" className="me-2" />
            <label htmlFor="wd-file-upload">File Uploads</label>
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-4 rounded border border-neutral-300 p-3">
        <legend className="px-1 text-sm font-medium">Assign</legend>
        <div className={ROW}>
          <label htmlFor="wd-assign-to" className={LABEL}>
            Assign to
          </label>
          <input id="wd-assign-to" defaultValue="Everyone" className={FIELD} />
        </div>
        <div className={ROW}>
          <label htmlFor="wd-due-date" className={LABEL}>
            Due
          </label>
          <input
            type="date"
            id="wd-due-date"
            value={assignment.due}
            onChange={(e) =>
              setAssignment({ ...assignment, due: e.target.value })
            }
            className={FIELD}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="wd-available-from" className={LABEL}>
              Available from
            </label>
            <input
              type="date"
              id="wd-available-from"
              value={assignment.available}
              onChange={(e) =>
                setAssignment({ ...assignment, available: e.target.value })
              }
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="wd-available-until" className={LABEL}>
              Until
            </label>
            <input
              type="date"
              id="wd-available-until"
              value={assignment.until}
              onChange={(e) =>
                setAssignment({ ...assignment, until: e.target.value })
              }
              className={FIELD}
            />
          </div>
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="wd-ai-editor-notes" className={LABEL}>
          Sample notes
        </label>
        <textarea id="wd-ai-editor-notes" rows={3} className={FIELD} />
      </div>

      <hr className="my-4" />
      <div className="flex justify-end gap-2">
        {/* Cancel navigates back without writing to the server */}
        <Link
          href={`/courses/${courseId}/assignments`}
          id="wd-cancel"
          className="rounded border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-900 no-underline"
        >
          Cancel
        </Link>
        <button
          type="button"
          onClick={save}
          id="wd-save"
          className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white"
        >
          Save
        </button>
      </div>
    </div>
  );
}
