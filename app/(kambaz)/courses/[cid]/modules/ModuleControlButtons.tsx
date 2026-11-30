"use client";

import { FaPencilAlt, FaTrash } from "react-icons/fa";
import { BsPlus } from "react-icons/bs";
import { IoEllipsisVertical } from "react-icons/io5";
import GreenCheckmark from "./GreenCheckmark";
import { FacultyOnly } from "@/app/(kambaz)/account/Roles";

export default function ModuleControlButtons({
  moduleId,
  deleteModule,
  editModule,
}: {
  moduleId: string;
  deleteModule: (moduleId: string) => void;
  editModule: (moduleId: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {/* The published checkmark stays visible to everyone; only the authoring
          affordances are gated. Students read the module list, they just
          cannot change it. */}
      <FacultyOnly>
        <FaPencilAlt
          className="cursor-pointer text-blue-600"
          onClick={() => editModule(moduleId)}
          title="Rename module"
        />
        <FaTrash
          className="cursor-pointer text-red-600"
          onClick={() => deleteModule(moduleId)}
          title="Delete module"
        />
      </FacultyOnly>
      <GreenCheckmark />
      <FacultyOnly>
        <BsPlus className="text-3xl" />
        <IoEllipsisVertical className="text-xl" />
      </FacultyOnly>
    </div>
  );
}
