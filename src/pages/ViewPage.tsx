import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { AppShell } from "../components/AppShell";
import TestSummary from "../components/TestSummary";
import { api } from "../api";
import { readLocalTests, upsertLocalTest } from "../store";
import { cx } from "../utils";
import type { Question } from "../types";

const emptyQuestion = (): Question => ({
  id: crypto.randomUUID(),
  question: "",
  option1: "",
  option2: "",
  option3: "",
  option4: "",
  correct_option: "option1",
  explanation: "",
  difficulty: "easy",
});

function normalizeQuestionItem(item: unknown): Question {
  if (typeof item === "string") {
    return { ...emptyQuestion(), id: item };
  }

  if (typeof item !== "object" || item === null) {
    return emptyQuestion();
  }

  const raw = item as Record<string, unknown>;

  return {
    id: typeof raw.id === "string" ? raw.id : crypto.randomUUID(),
    question: typeof raw.question === "string" ? raw.question : "",
    option1: typeof raw.option1 === "string" ? raw.option1 : "",
    option2: typeof raw.option2 === "string" ? raw.option2 : "",
    option3: typeof raw.option3 === "string" ? raw.option3 : "",
    option4: typeof raw.option4 === "string" ? raw.option4 : "",
    correct_option:
      raw.correct_option === "option1" ||
      raw.correct_option === "option2" ||
      raw.correct_option === "option3" ||
      raw.correct_option === "option4"
        ? raw.correct_option
        : "option1",
    explanation: typeof raw.explanation === "string" ? raw.explanation : "",
    difficulty:
      raw.difficulty === "easy" ||
      raw.difficulty === "medium" ||
      raw.difficulty === "difficult"
        ? raw.difficulty
        : "easy",
    topic: typeof raw.topic === "string" ? raw.topic : undefined,
    sub_topic: typeof raw.sub_topic === "string" ? raw.sub_topic : undefined,
  };
}

function getQuestionIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) =>
      typeof item === "string"
        ? item
        : typeof item === "object" && item !== null && "id" in item
          ? String((item as Record<string, unknown>).id)
          : "",
    )
    .filter(Boolean);
}

function normalizeQuestions(value: unknown): Question[] {
  if (!Array.isArray(value)) return [emptyQuestion()];

  const questions = value.map(normalizeQuestionItem);

  return questions.length ? questions : [emptyQuestion()];
}

export default function ViewPage() {
  const { id = "" } = useParams();

  const test = readLocalTests().find((x) => x.id === id);

  const [questions, setQuestions] = useState<Question[]>(
    test?.questions?.length
      ? normalizeQuestions(test.questions)
      : [emptyQuestion()],
  );

  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);

  const q = questions[active];

  useEffect(() => {
    let activeFetch = true;

    const loadQuestions = async () => {
      setLoading(true);

      const localTest = readLocalTests().find((x) => x.id === id);

      if (!localTest) {
        try {
          const remoteTest = await api.test(id);

          if (!activeFetch) return;

          const ids = getQuestionIds(remoteTest.questions);

          if (!ids.length) {
            setQuestions(normalizeQuestions(remoteTest.questions ?? []));
            setLoading(false);
            return;
          }

          const fetched = await api.fetchQuestions(ids);

          if (!activeFetch) return;

          setQuestions(normalizeQuestions(fetched));

          upsertLocalTest({
            ...remoteTest,
            questions: fetched,
          });
        } catch {
          if (!activeFetch) return;

          setQuestions([emptyQuestion()]);
        } finally {
          if (activeFetch) setLoading(false);
        }

        return;
      }

      const localQuestions = localTest.questions ?? [];

      const ids = getQuestionIds(localQuestions);

      if (ids.length && ids.length === localQuestions.length) {
        try {
          const fetched = await api.fetchQuestions(ids);

          if (!activeFetch) return;

          if (fetched.length) {
            setQuestions(normalizeQuestions(fetched));

            upsertLocalTest({
              ...localTest,
              questions: fetched,
            });
          } else {
            setQuestions(normalizeQuestions(localQuestions));
          }
        } finally {
          if (activeFetch) setLoading(false);
        }

        return;
      }

      setQuestions(normalizeQuestions(localQuestions));

      if (activeFetch) {
        setLoading(false);
      }
    };

    loadQuestions();

    return () => {
      activeFetch = false;
    };
  }, [id]);

  if (!test) {
    return <Navigate to="/dashboard" replace />;
  }

  if (loading) {
    return (
      <AppShell questionMode>
        <div className="content form-page">
          <div className="page-loading">
            <div className="spinner" />
            <p>Loading questions...</p>
          </div>
        </div>
      </AppShell>
    );
  }
  return (
    <AppShell questionMode>
      <div className="question-layout">
        <aside className="question-list">
          <strong>Total Questions · {questions.length}</strong>

          {questions.map((item, i) => (
            <div
              key={item.id}
              className={cx(
                "question-item",
                i === active && "active",
                item.question.trim().length > 0 && "complete",
              )}
            >
              <button onClick={() => setActive(i)}>
                <Check />
                Question {i + 1}
                <ChevronRight />
              </button>
            </div>
          ))}
        </aside>

        <div className="question-content">
          <div className="breadcrumbs">
            Test Management <span>/</span> View Test
          </div>

          <TestSummary test={test} />

          <div className="question-heading">
            <h3>
              Question{" "}
              <span>
                {active + 1}/{questions.length}
              </span>
            </h3>
          </div>

          <section className="editor-card view-editor">
            <div className="toolbar">Question</div>

            <div className="view-content">
              {q.question || "No question available."}
            </div>
          </section>

          <h3>Options</h3>

          <div className="options view-options">
            {(["option1", "option2", "option3", "option4"] as const).map(
              (key, i) => (
                <label key={key}>
                  <input
                    type="radio"
                    checked={q.correct_option === key}
                    readOnly
                    disabled
                  />

                  <span>{String.fromCharCode(65 + i)}</span>

                  <div className="readonly-input">{q[key] || "-"}</div>
                </label>
              ),
            )}
          </div>

          <div className="solution">
            <strong>Add Solution</strong>

            <div className="readonly-textarea">{q.explanation || "-"}</div>
          </div>

          <h3>Question Settings</h3>

          <div className="settings-grid view-settings">
            <label>
              Level of Difficulty
              <div className="readonly-select">{q.difficulty || "-"}</div>
            </label>

            <label>
              Topic
              <div className="readonly-select">{q.topic || "-"}</div>
            </label>

            <label>
              Sub Topic
              <div className="readonly-select">{q.sub_topic || "-"}</div>
            </label>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
