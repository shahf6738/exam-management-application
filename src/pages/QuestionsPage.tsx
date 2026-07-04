import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Check, ChevronRight, Plus, Trash2 } from "lucide-react";
import { AppShell } from "../components/AppShell";
import TestSummary from "../components/TestSummary";
import { api } from "../api";
import { readLocalTests, upsertLocalTest } from "../store";
import { cx } from "../utils";
import type { Question, TestItem } from "../types";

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
        ? (raw.correct_option as "option1" | "option2" | "option3" | "option4")
        : "option1",
    explanation: typeof raw.explanation === "string" ? raw.explanation : "",
    difficulty:
      raw.difficulty === "easy" ||
      raw.difficulty === "medium" ||
      raw.difficulty === "difficult"
        ? (raw.difficulty as "easy" | "medium" | "difficult")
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

export default function QuestionsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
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

    const loadQuestionsForEdit = async () => {
      setLoading(true);

      const localTest = readLocalTests().find((x) => x.id === id);

      // If there's no local snapshot, we're likely opening an existing test
      // from the server — fetch it and then fetch questions via fetchBulk.
      if (!localTest) {
        try {
          const remoteTest = await api.test(id);
          if (!activeFetch) return;
          const ids = getQuestionIds(remoteTest.questions);
          if (!ids.length) {
            setQuestions(normalizeQuestions(remoteTest.questions ?? []));
            return;
          }
          const fetched = await api.fetchQuestions(ids);
          if (!activeFetch) return;
          setQuestions(normalizeQuestions(fetched));
          upsertLocalTest({ ...remoteTest, questions: fetched });
          return;
        } catch (err) {
          if (!activeFetch) return;
          console.warn("Failed to load remote test/questions", err);
          setQuestions([emptyQuestion()]);
          return;
        }
      }

      // We have a local snapshot. Decide whether it contains full questions
      // or just IDs. If it's full objects, use them. If it's IDs, call
      // fetchBulk to get full question objects.
      const localQuestions = localTest.questions ?? [];
      const ids = getQuestionIds(localQuestions);

      // If localQuestions length equals ids length and ids non-empty,
      // treat as list of IDs (server-sourced) and fetch full objects.
      if (ids.length && ids.length === localQuestions.length) {
        try {
          const fetched = await api.fetchQuestions(ids);
          if (!activeFetch) return;
          if (!fetched.length) {
            console.warn("fetchQuestions returned 0 items for ids:", ids);
            setQuestions(normalizeQuestions(localQuestions));
          } else {
            setQuestions(normalizeQuestions(fetched));
            upsertLocalTest({ ...localTest, questions: fetched });
          }
        } catch (err) {
          if (!activeFetch) return;
          console.warn("fetchQuestions failed", err);
          setQuestions(normalizeQuestions(localQuestions));
        } finally {
          if (activeFetch) setLoading(false);
        }
        return;
      }

      // Otherwise assume localQuestions are full objects or empty (create flow)
      setQuestions(normalizeQuestions(localQuestions));
      if (activeFetch) setLoading(false);
    };

    loadQuestionsForEdit();
    return () => {
      activeFetch = false;
    };
  }, [id]);

  if (!test) return <Navigate to="/dashboard" replace />;

  const testItem = test;

  if (loading) {
    return (
      <AppShell questionMode>
        <div className="content form-page">
          <div className="page-loading">
            <div className="spinner" />
            <p>Loading questions…</p>
          </div>
        </div>
      </AppShell>
    );
  }

  const update = (key: keyof Question, value: string) =>
    setQuestions((all) =>
      all.map((item, i) => (i === active ? { ...item, [key]: value } : item)),
    );

  const add = () => {
    setQuestions((all) => [...all, emptyQuestion()]);
    setActive(questions.length);
  };

  const remove = (index: number) => {
    if (questions.length === 1) return;
    setQuestions((all) => all.filter((_, i) => i !== index));
    setActive(Math.max(0, active - (index <= active ? 1 : 0)));
  };

  const complete = (item: Question) =>
    item.question.trim().length > 0 &&
    [item.option1, item.option2, item.option3, item.option4].every(Boolean);

  async function save() {
    if (!questions.some(complete)) {
      alert("Add at least one complete question.");
      return;
    }

    const valid = questions.filter(complete);
    upsertLocalTest({
      ...testItem,
      questions: valid,
      total_questions: valid.length,
      total_marks: valid.length * testItem.correct_marks,
    });
    navigate(`/tests/${id}/preview`);
  }

  return (
    <AppShell questionMode>
      <div className="question-layout">
        <aside className="question-list">
          <strong>Total Questions · {questions.length}</strong>
          {questions.map((item, i) => (
            <div
              className={cx(
                "question-item",
                i === active && "active",
                complete(item) && "complete",
              )}
              key={item.id}
            >
              <button onClick={() => setActive(i)}>
                <Check />
                Question {i + 1}
                <ChevronRight />
              </button>
              <button className="tiny-delete" onClick={() => remove(i)}>
                <Trash2 />
              </button>
            </div>
          ))}
          <button className="add-question" onClick={add}>
            <Plus />
            Add question
          </button>
        </aside>
        <div className="question-content">
          <div className="breadcrumbs">
            Test Creation <span>/</span> Create Test <span>/</span> Questions
          </div>
          <TestSummary test={testItem} />
          <div className="question-heading">
            <h3>
              Question{" "}
              <span>
                {active + 1}/{questions.length}
              </span>
            </h3>
            <button className="secondary" onClick={add}>
              <Plus />
              MCQ
            </button>
          </div>
          <section className="editor-card">
            <div className="toolbar">
              𝐼&nbsp; <b>B</b>&nbsp; <u>U</u>&nbsp; ☷ &nbsp;≡ &nbsp;🔗
            </div>
            <textarea
              value={q.question}
              onChange={(e) => update("question", e.target.value)}
              placeholder="Type your question here"
            />
          </section>
          <h3>Type the options below</h3>
          <div className="options">
            {(["option1", "option2", "option3", "option4"] as const).map(
              (key, i) => (
                <label key={key}>
                  <input
                    type="radio"
                    checked={q.correct_option === key}
                    onChange={() => update("correct_option", key)}
                  />
                  <span>{String.fromCharCode(65 + i)}</span>
                  <input
                    value={q[key]}
                    onChange={(e) => update(key, e.target.value)}
                    placeholder="Type option here"
                  />
                </label>
              ),
            )}
          </div>
          <label className="solution">
            Add Solution
            <textarea
              value={q.explanation}
              onChange={(e) => update("explanation", e.target.value)}
              placeholder="Type explanation here"
            />
          </label>
          <h3>Question settings</h3>
          <div className="settings-grid">
            <label>
              Level of Difficulty
              <select
                value={q.difficulty}
                onChange={(e) => update("difficulty", e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="difficult">Difficult</option>
              </select>
            </label>
            <label>
              Topic
              <select
                value={q.topic || ""}
                onChange={(e) => update("topic", e.target.value)}
              >
                <option value="">Select from Drop-down</option>
                {testItem.topics.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Sub-topic
              <select
                value={q.sub_topic || ""}
                onChange={(e) => update("sub_topic", e.target.value)}
              >
                <option value="">Select from Drop-down</option>
                {testItem.sub_topics.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-actions between">
            <button
              className="danger-button"
              onClick={() => navigate("/dashboard")}
            >
              Exit Test Creation
            </button>
            <button className="primary" onClick={save}>
              Next
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
