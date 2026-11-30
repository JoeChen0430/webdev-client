import axios from "axios";

// Every call here needs the session: the server decides what you may see and do
// from the role in your cookie, never from anything this file sends
// (docs/api-contract.md §0, §3). There is deliberately no plain-axios instance.
const axiosWithCredentials = axios.create({ withCredentials: true });

const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;
const COURSES_API = `${HTTP_SERVER}/api/courses`;
const QUIZZES_API = `${HTTP_SERVER}/api/quizzes`;
const ATTEMPTS_API = `${HTTP_SERVER}/api/attempts`;

// ---------- types (contract §1) ----------

export type QuizType =
  | "GRADED_QUIZ"
  | "PRACTICE_QUIZ"
  | "GRADED_SURVEY"
  | "UNGRADED_SURVEY";

export type AssignmentGroup = "QUIZZES" | "EXAMS" | "ASSIGNMENTS" | "PROJECT";

export type QuestionType = "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FILL_IN_BLANK";

// `correct` is absent for students until they submit — the server strips it
// (contract §3 rule 3). Treat "missing" as "not told", never as "false".
export type Choice = { _id: string; text: string; correct?: boolean };

export type Question = {
  _id: string;
  type: QuestionType;
  title: string;
  points: number;
  question: string;
  choices?: Choice[];
  trueFalseAnswer?: boolean;
  possibleAnswers?: string[];
};

export type Quiz = {
  _id: string;
  course: string;
  title: string;
  description: string;
  quizType: QuizType;
  assignmentGroup: AssignmentGroup;
  shuffleAnswers: boolean;
  timeLimit: number;
  multipleAttempts: boolean;
  howManyAttempts: number;
  showCorrectAnswers: string;
  // Students never receive this field at all.
  accessCode?: string;
  oneQuestionAtATime: boolean;
  webcamRequired: boolean;
  lockQuestionsAfterAnswering: boolean;
  dueDate: string | null;
  availableDate: string | null;
  untilDate: string | null;
  published: boolean;
  questions: Question[];
  // Summed by the server on every response; never stored, never sent up.
  points: number;
};

export type AnswerValue = string | boolean | null;

export type AttemptAnswer = {
  question: string;
  answer: AnswerValue;
  correct?: boolean;
  pointsEarned?: number;
};

export type Attempt = {
  _id: string;
  quiz: string;
  user: string;
  course: string;
  attemptNumber: number;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number;
  answers: AttemptAnswer[];
  // The server attaches the questions in the shape this viewer is allowed to
  // see: stripped while in progress, full once submitted (contract §5).
  questions: Question[];
};

// What POST /attempts answers with — enough to start answering, nothing more.
export type StartedAttempt = {
  _id: string;
  attemptNumber: number;
  startedAt: string;
  questions: Question[];
};

// ---------- defaults for a new quiz ----------
// Only the fields the editor shows. The server fills in the rest and ignores
// anything it does not recognise, so this stays a convenience, not a contract.
export const emptyQuiz = (): Partial<Quiz> => ({
  title: "Unnamed Quiz",
  description: "",
  quizType: "GRADED_QUIZ",
  assignmentGroup: "QUIZZES",
  shuffleAnswers: true,
  timeLimit: 20,
  multipleAttempts: false,
  howManyAttempts: 1,
  showCorrectAnswers: "Immediately",
  accessCode: "",
  oneQuestionAtATime: true,
  webcamRequired: false,
  lockQuestionsAfterAnswering: false,
  dueDate: null,
  availableDate: null,
  untilDate: null,
  published: false,
  questions: [],
});

export const emptyQuestion = (type: QuestionType): Partial<Question> => {
  const base = { type, title: "New Question", points: 1, question: "" };
  switch (type) {
    case "MULTIPLE_CHOICE":
      return {
        ...base,
        choices: [
          { _id: "", text: "", correct: true },
          { _id: "", text: "", correct: false },
        ],
      };
    case "TRUE_FALSE":
      return { ...base, trueFalseAnswer: true };
    case "FILL_IN_BLANK":
      return { ...base, possibleAnswers: [""] };
  }
};

// ---------- quizzes (contract §2) ----------

export const findQuizzesForCourse = async (courseId: string) => {
  const { data } = await axiosWithCredentials.get<Quiz[]>(
    `${COURSES_API}/${courseId}/quizzes`,
  );
  return data;
};

export const createQuiz = async (courseId: string, quiz: Partial<Quiz>) => {
  const { data } = await axiosWithCredentials.post<Quiz>(
    `${COURSES_API}/${courseId}/quizzes`,
    quiz,
  );
  return data;
};

export const findQuizById = async (quizId: string) => {
  const { data } = await axiosWithCredentials.get<Quiz>(
    `${QUIZZES_API}/${quizId}`,
  );
  return data;
};

export const updateQuiz = async (quizId: string, updates: Partial<Quiz>) => {
  const { data } = await axiosWithCredentials.put<Quiz>(
    `${QUIZZES_API}/${quizId}`,
    updates,
  );
  return data;
};

export const deleteQuiz = async (quizId: string) => {
  const { data } = await axiosWithCredentials.delete(
    `${QUIZZES_API}/${quizId}`,
  );
  return data;
};

export const setPublished = async (quizId: string, published: boolean) => {
  const { data } = await axiosWithCredentials.put<Quiz>(
    `${QUIZZES_API}/${quizId}/publish`,
    { published },
  );
  return data;
};

// ---------- questions (contract §2) ----------

export const findQuestions = async (quizId: string) => {
  const { data } = await axiosWithCredentials.get<Question[]>(
    `${QUIZZES_API}/${quizId}/questions`,
  );
  return data;
};

export const addQuestion = async (
  quizId: string,
  question: Partial<Question>,
) => {
  const { data } = await axiosWithCredentials.post<Question>(
    `${QUIZZES_API}/${quizId}/questions`,
    question,
  );
  return data;
};

export const updateQuestion = async (
  quizId: string,
  questionId: string,
  updates: Partial<Question>,
) => {
  const { data } = await axiosWithCredentials.put<Question>(
    `${QUIZZES_API}/${quizId}/questions/${questionId}`,
    updates,
  );
  return data;
};

export const deleteQuestion = async (quizId: string, questionId: string) => {
  const { data } = await axiosWithCredentials.delete(
    `${QUIZZES_API}/${quizId}/questions/${questionId}`,
  );
  return data;
};

// ---------- attempts (contract §2) ----------

export const startAttempt = async (quizId: string, accessCode?: string) => {
  const { data } = await axiosWithCredentials.post<StartedAttempt>(
    `${QUIZZES_API}/${quizId}/attempts`,
    { accessCode },
  );
  return data;
};

// Only { question, answer } travels up. Anything else the body carried would
// be ignored anyway — the server grades (contract §3 rule 4).
export const submitAttempt = async (
  attemptId: string,
  answers: { question: string; answer: AnswerValue }[],
) => {
  const { data } = await axiosWithCredentials.put<Attempt>(
    `${ATTEMPTS_API}/${attemptId}`,
    { answers },
  );
  return data;
};

export const findMyAttempts = async (quizId: string) => {
  const { data } = await axiosWithCredentials.get<Attempt[]>(
    `${QUIZZES_API}/${quizId}/attempts`,
  );
  return data;
};

// 404 is the normal "you have not taken this yet" answer, so callers that only
// want to know *whether* there is one should use this instead of catching.
export const findMyLatestAttempt = async (quizId: string) => {
  try {
    const { data } = await axiosWithCredentials.get<Attempt>(
      `${QUIZZES_API}/${quizId}/attempts/latest`,
    );
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};
