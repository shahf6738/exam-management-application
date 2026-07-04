import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { AppShell } from "../components/AppShell";
import TestSummary from "../components/TestSummary";
import { api } from "../api";
import { readLocalTests, upsertLocalTest, writeLocalTests } from "../store";
import type { Question, TestItem } from "../types";

function showApiError(error: unknown) {
  alert(error instanceof Error ? error.message : "Request failed");
}

export default function PreviewPage() {
  const { id = "" } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [duration, setDuration] = useState("custom");
  const [publishing, setPublishing] = useState(false);
  const test = readLocalTests().find((x) => x.id === id);

  if (!test) return <Navigate to="/dashboard" replace />;
  const testItem = test;

  async function publish() {
    setPublishing(true);
    const publishedTest: TestItem = {
      ...testItem,
      status: "live",
    };
    const questionObjects = Array.isArray(publishedTest.questions)
      ? publishedTest.questions.filter(
          (item): item is Question => typeof item !== "string",
        )
      : [];

    const questionIds = Array.isArray(publishedTest.questions)
      ? publishedTest.questions.map((item) =>
          typeof item === "string" ? item : item.id,
        )
      : [];

    let finalQuestionIds = questionIds;
    let savedTest = publishedTest;
    let testId = id;

    try {
      console.log("publishedTest", publishedTest);
      if (editing) {
        savedTest = await api.updateTest(id, {
          ...publishedTest,
          questions: questionIds,
        });
      } else {
        const { id: _, ...payloadWithoutId } = publishedTest;
        const created = await api.createTest({
          ...payloadWithoutId,
          questions: questionIds,
        });
        const remaining = readLocalTests().filter((item) => item.id !== id);
        writeLocalTests([created, ...remaining]);
        savedTest = created;
        testId = created.id;
      }

      if (questionObjects.length > 0) {
        const createdQuestions = await api.bulkQuestions(
          testId,
          questionObjects,
          savedTest.subject,
        );
        if (!createdQuestions.length) {
          console.warn(
            "bulkQuestions returned no questions for test:",
            testId,
            "request IDs:",
            questionIds,
          );
        } else {
          finalQuestionIds = createdQuestions.map((question) => question.id);
          savedTest = {
            ...savedTest,
            questions: finalQuestionIds,
          };
        }
      }
    } catch (error) {
      showApiError(error);
      setPublishing(false);
      return;
    }

    upsertLocalTest(savedTest);
    setTimeout(() => navigate("/dashboard"), 600);
  }

  return (
    <AppShell questionMode>
      <div className="content preview">
        <div className="breadcrumbs">Test creation</div>
        <div className="success-line">
          <h2>Test created</h2>
          <span>
            <Check />
            All {testItem.questions?.length || testItem.total_questions}{" "}
            Questions done
          </span>
        </div>
        <TestSummary test={testItem} />
        <div className="segmented publish-tabs">
          <button
            className={mode === "now" ? "active" : ""}
            onClick={() => setMode("now")}
          >
            Publish Now
          </button>
          <button
            className={mode === "schedule" ? "active" : ""}
            onClick={() => setMode("schedule")}
          >
            Schedule Publish
          </button>
        </div>
        {mode === "schedule" && (
          <div className="date-grid">
            <label>
              Select Date
              <input type="date" />
            </label>
            <label>
              Select Time
              <input type="time" />
            </label>
          </div>
        )}
        <section className="live-until">
          <h3>Live Until</h3>
          <p>
            Choose how long this test should remain available on the platform.
          </p>
          <div className="duration-grid">
            {[
              ["always", "Always Available"],
              ["three", "3 Weeks"],
              ["one", "1 Week"],
              ["month", "1 Month"],
              ["two", "2 Weeks"],
              ["custom", "Custom Duration"],
            ].map(([v, l]) => (
              <label key={v}>
                <input
                  type="radio"
                  checked={duration === v}
                  onChange={() => setDuration(v)}
                />
                <span>{l}</span>
              </label>
            ))}
          </div>
          {duration === "custom" && (
            <div className="date-grid">
              <label>
                End Date
                <input type="date" />
              </label>
              <label>
                End Time
                <input type="time" />
              </label>
            </div>
          )}
        </section>
        <div className="form-actions">
          <button
            className="secondary"
            onClick={() => navigate(`/tests/${id}/questions`)}
          >
            Cancel
          </button>
          <button className="primary" onClick={publish} disabled={publishing}>
            {publishing ? "Publishing..." : "Confirm"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
