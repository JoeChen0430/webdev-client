import Link from "next/link";
import "@/app/labs/lab2/tailwind/utilities.css";

// This route used to redirect straight to Sign in. The final project asks for
// a landing page instead, so `/` now introduces the work and links into it.

const SECTION = "Section — 5610";
const STUDENT = "Yi-Jhao Chen";
const COURSE = "CS 5610 Web Development";

const REPOS = [
  {
    label: "Client repository",
    href: "https://github.com/JoeChen0430/webdev-client",
    detail: "Next.js 16 App Router, React 19, Tailwind",
  },
  {
    label: "Server repository",
    href: "https://github.com/JoeChen0430/webdev-server",
    detail: "Express 5, Mongoose, MongoDB Atlas",
  },
];

const FEATURES = [
  {
    title: "Quizzes",
    body: "Faculty author multiple-choice, true/false and fill-in-the-blank questions. Students take the quiz and are graded on submit.",
  },
  {
    title: "Grading on the server",
    body: "Scores are computed from the stored questions. The browser only sends which answer was chosen, so a student cannot award themselves points.",
  },
  {
    title: "Roles",
    body: "Faculty create courses and quizzes; students enrol and take them. The role comes from the session, never from the request.",
  },
];

export default function Landing() {
  return (
    <div id="wd-landing" className="max-w-3xl">
      <header className="mb-8">
        <p className="m-0 text-sm tracking-wide text-neutral-500 uppercase">
          {COURSE} · {SECTION}
        </p>
        <h1 className="mt-1 mb-2 text-4xl font-semibold">Kambaz</h1>
        <p className="m-0 text-lg text-neutral-700">
          A learning-management app with a full Quizzes module, built by{" "}
          {STUDENT}.
        </p>
      </header>

      <section className="mb-8">
        <Link
          id="wd-landing-enter"
          href="/dashboard"
          className="inline-block rounded bg-red-600 px-4 py-2 font-medium text-white no-underline"
        >
          Enter Kambaz
        </Link>
        <Link
          id="wd-landing-labs"
          href="/labs"
          className="ml-2 inline-block rounded border border-neutral-300 bg-white px-4 py-2 no-underline"
        >
          Labs
        </Link>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-xl font-semibold">What it does</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded border border-neutral-200 bg-white p-4"
            >
              <h3 className="m-0 mb-1 text-base font-semibold">
                {feature.title}
              </h3>
              <p className="m-0 text-sm text-neutral-600">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-xl font-semibold">Source</h2>
        <ul className="m-0 list-none p-0">
          {REPOS.map((repo) => (
            <li key={repo.href} className="mb-2">
              <a
                href={repo.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-blue-600 hover:underline"
              >
                {repo.label}
              </a>
              <span className="text-sm text-neutral-600"> — {repo.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-neutral-200 pt-4 text-sm text-neutral-500">
        {STUDENT} · {COURSE} · {SECTION}
      </footer>
    </div>
  );
}
