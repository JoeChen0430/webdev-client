"use client";

import Link from "next/link";
import Image from "next/image";

export default function CourseCard({
  _id,
  name,
  description,
  image,
  onEdit,
  onDelete,
  enrolled,
  locked,
  onToggleEnrollment,
}: {
  _id: string;
  name: string;
  description: string;
  image: string;
  // Optional like onToggleEnrollment below: the Dashboard withholds these from
  // students, so the buttons simply do not render. The server rejects the
  // calls either way (docs/api-contract.md §3.1).
  onEdit?: () => void;
  onDelete?: () => void;
  enrolled?: boolean;
  locked?: boolean;
  onToggleEnrollment?: () => void;
}) {
  return (
    <div className="wd-dashboard-course w-[300px] max-w-full overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
      <Link
        href={`/courses/${_id}/home`}
        className="wd-dashboard-course-link block text-neutral-900 no-underline"
        // 4.10.7: a course you are not enrolled in keeps you on the Dashboard
        onClick={(event) => {
          if (locked) event.preventDefault();
        }}
      >
        <Image
          src={image}
          width={300}
          height={160}
          alt={name}
          className="h-40 w-full object-cover"
        />
        <div className="p-4">
          <h5 className="wd-dashboard-course-title m-0 mb-2 truncate text-lg font-semibold whitespace-nowrap">
            {name}
          </h5>
          <p className="wd-dashboard-course-description m-0 mb-3 h-[100px] overflow-hidden text-sm text-neutral-600">
            {description}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center justify-center rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
            >
              Go
            </button>
            {onEdit && (
              <button
                type="button"
                id="wd-edit-course-click"
                className="rounded bg-yellow-400 px-3 py-1.5 text-sm font-medium"
                onClick={(event) => {
                  event.preventDefault();
                  onEdit();
                }}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                id="wd-delete-course-click"
                className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
                onClick={(event) => {
                  event.preventDefault();
                  onDelete();
                }}
              >
                Delete
              </button>
            )}
            {/* 4.10.7: enroll / unenroll toggle */}
            {onToggleEnrollment && (
              <button
                type="button"
                id={enrolled ? "wd-unenroll-click" : "wd-enroll-click"}
                className={
                  enrolled
                    ? "rounded bg-red-700 px-3 py-1.5 text-sm font-medium text-white"
                    : "rounded bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
                }
                onClick={(event) => {
                  event.preventDefault();
                  onToggleEnrollment();
                }}
              >
                {enrolled ? "Unenroll" : "Enroll"}
              </button>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
