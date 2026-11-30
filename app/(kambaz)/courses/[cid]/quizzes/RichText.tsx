"use client";

import { useEffect, useRef } from "react";
import {
  FaBold,
  FaItalic,
  FaUnderline,
  FaListUl,
  FaListOl,
} from "react-icons/fa";

// A small WYSIWYG box for quiz descriptions and question text.
//
// Written by hand rather than pulled from npm: react-quill still calls
// findDOMNode, which React 19 removed, and a full editor like TipTap is a lot
// of dependency for two fields.
//
// document.execCommand is deprecated but is the only thing every browser still
// implements for this, and there is no replacement standard. For a form that
// produces a paragraph of bold/italic text it is the honest trade.
const COMMANDS = [
  { cmd: "bold", icon: FaBold, label: "Bold" },
  { cmd: "italic", icon: FaItalic, label: "Italic" },
  { cmd: "underline", icon: FaUnderline, label: "Underline" },
  { cmd: "insertUnorderedList", icon: FaListUl, label: "Bulleted list" },
  { cmd: "insertOrderedList", icon: FaListOl, label: "Numbered list" },
] as const;

export default function RichText({
  id,
  value,
  onChange,
  placeholder = "",
  minHeight = "8rem",
}: {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // The box is deliberately UNCONTROLLED between keystrokes. Assigning
  // innerHTML on every render would drop the caret back to the start of the
  // text after each character, so the DOM is only overwritten when the incoming
  // value genuinely differs from what is on screen — a load, or a reset.
  useEffect(() => {
    const el = ref.current;
    if (el && value !== el.innerHTML) el.innerHTML = value ?? "";
  }, [value]);

  const run = (cmd: string) => {
    ref.current?.focus();
    document.execCommand(cmd);
    if (ref.current) onChange(ref.current.innerHTML);
  };

  return (
    <div className="rounded border border-neutral-300 bg-white">
      <div className="flex flex-wrap gap-1 border-b border-neutral-200 p-1">
        {COMMANDS.map(({ cmd, icon: Icon, label }) => (
          <button
            key={cmd}
            type="button"
            title={label}
            aria-label={label}
            // Keep the selection: a button that takes focus on mousedown would
            // collapse it, and the command would then apply to nothing.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(cmd)}
            className="rounded px-2 py-1 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            <Icon />
          </button>
        ))}
      </div>
      <div
        id={id}
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        onBlur={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="wd-richtext px-3 py-2 text-sm outline-none"
        style={{ minHeight }}
      />
      {/* The placeholder has to come from CSS: a contenteditable div with
          children would no longer be empty, and typing could not start. */}
      <style>{`
        .wd-richtext:empty::before {
          content: attr(data-placeholder);
          color: #a3a3a3;
        }
        .wd-richtext ul { list-style: disc; padding-left: 1.5rem; }
        .wd-richtext ol { list-style: decimal; padding-left: 1.5rem; }
      `}</style>
    </div>
  );
}
