import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { api } from "../api";
import { AppShell } from "../components/AppShell";
import MultiSelect from "../components/MultiSelect";
import {
  demoSubjects,
  demoSubTopics,
  demoTopics,
  readLocalTests,
  upsertLocalTest,
} from "../store";
import { nameOf } from "../utils";
import type { Entity, Question, TestItem } from "../types";

const testSchema = z.object({
  name: z.string().min(2, "Enter a test name"),
  subject: z.string().min(1, "Choose a subject"),
  type: z.string(),
  topics: z.array(z.string()).min(1, "Choose at least one topic"),
  sub_topics: z.array(z.string()),
  difficulty: z.enum(["easy", "medium", "difficult"]),
  total_time: z.coerce.number().min(1),
  wrong_marks: z.coerce.number(),
  unattempt_marks: z.coerce.number(),
  correct_marks: z.coerce.number().min(1),
  total_questions: z.coerce.number().min(1),
  total_marks: z.coerce.number().min(1),
});

type TestValues = z.infer<typeof testSchema>;

function findMatchingId(value: string, options: Entity[]) {
  const normalized = value.trim().toLowerCase();
  return (
    options.find(
      (item) =>
        item.id.toLowerCase() === normalized ||
        item.name.toLowerCase() === normalized,
    )?.id || value
  );
}

function mapValueListToIds(values: string[] | undefined, options: Entity[]) {
  if (!values) return [];
  return values.map((value) => findMatchingId(value, options));
}

function showApiError(error: unknown) {
  alert(error instanceof Error ? error.message : "Request failed");
}

export default function TestFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [loading, setLoading] = useState(editing);
  const [subjects, setSubjects] = useState<Entity[]>(demoSubjects);
  const [subjectsLoaded, setSubjectsLoaded] = useState(false);
  const [topics, setTopics] = useState<Entity[]>([]);
  const [subTopics, setSubTopics] = useState<Entity[]>([]);
  const existing = id ? readLocalTests().find((t) => t.id === id) : undefined;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TestValues>({
    resolver: zodResolver(testSchema),
    defaultValues: existing || {
      name: "",
      subject: "",
      type: "chapterwise",
      topics: [],
      sub_topics: [],
      difficulty: "easy",
      total_time: 60,
      wrong_marks: -1,
      unattempt_marks: 0,
      correct_marks: 5,
      total_questions: 50,
      total_marks: 250,
    },
  });

  const subject = watch("subject");
  const selectedTopics = watch("topics");
  const selectedSubs = watch("sub_topics");
  const type = watch("type");

  useEffect(() => {
    let active = true;
    const fetchSubjects = async () => {
      try {
        const fetchedSubjects = await api.subjects();
        if (!active) return;
        setSubjects(fetchedSubjects);
      } catch (error) {
        if (!active) return;
        showApiError(error);
        setSubjects(demoSubjects);
      } finally {
        if (!active) return;
        setSubjectsLoaded(true);
      }
    };

    fetchSubjects();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading || !subjectsLoaded) return;
    if (!subject) {
      setTopics([]);
      return;
    }
    api
      .topics(subject)
      .then(setTopics)
      .catch((error) => {
        showApiError(error);
        setTopics(demoTopics[subject] || []);
      });
  }, [subject, loading, subjectsLoaded]);

  useEffect(() => {
    if (loading) return;
    if (!selectedTopics.length) {
      setSubTopics([]);
      return;
    }
    api
      .subTopics(selectedTopics)
      .then(setSubTopics)
      .catch((error) => {
        showApiError(error);
        setSubTopics(selectedTopics.flatMap((x) => demoSubTopics[x] || []));
      });
  }, [selectedTopics.join(","), loading]);

  useEffect(() => {
    if (!editing || !id || !subjectsLoaded) return;

    let active = true;
    const loadTest = async () => {
      try {
        const data = await api.test(id);
        const normalizedSubject = findMatchingId(data.subject, subjects);
        const topicOptions = await api
          .topics(normalizedSubject)
          .catch((error) => {
            showApiError(error);
            return demoTopics[normalizedSubject] || [];
          });
        const normalizedTopics = mapValueListToIds(
          data.topics || [],
          topicOptions,
        );
        const subTopicOptions =
          normalizedTopics.length > 0
            ? await api.subTopics(normalizedTopics).catch((error) => {
                showApiError(error);
                return normalizedTopics.flatMap((x) => demoSubTopics[x] || []);
              })
            : [];
        const normalizedSubTopics = mapValueListToIds(
          data.sub_topics || [],
          subTopicOptions,
        );

        if (!active) return;
        setTopics(topicOptions);
        setSubTopics(subTopicOptions);
        const persistedTest: TestItem = {
          ...data,
          subjectName: nameOf(data.subject, subjects),
          topics: normalizedTopics,
          sub_topics: normalizedSubTopics,
          questions: existing?.questions ?? data.questions ?? [],
        };
        upsertLocalTest(persistedTest);
        // Ensure the form values are explicitly set after we have option lists
        reset({
          ...data,
          subject: normalizedSubject,
          topics: normalizedTopics,
          sub_topics: normalizedSubTopics,
        });
        // Extra guards: directly set values so MultiSelect receives correct ids
        try {
          setValue("subject", normalizedSubject);
          setValue("topics", normalizedTopics, { shouldValidate: false });
          setValue("sub_topics", normalizedSubTopics, {
            shouldValidate: false,
          });
        } catch (e) {
          /* ignore setValue failures during unmounted state */
        }
      } catch (error) {
        if (!active) return;
        showApiError(error);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTest();
    return () => {
      active = false;
    };
  }, [editing, id, reset, subjects, subjectsLoaded]);

  async function save(values: TestValues, next = true) {
    const test: TestItem = {
      ...values,
      id: id || crypto.randomUUID(),
      subjectName: nameOf(values.subject, subjects),
      status: existing?.status || "draft",
      created_at: existing?.created_at || new Date().toISOString(),
      questions: existing?.questions || [],
    };

    if (editing && id && existing?.questions?.length) {
      test.questions = existing.questions;
    }

    upsertLocalTest(test);
    navigate(next ? `/tests/${test.id}/questions` : "/dashboard");
  }

  return (
    <AppShell>
      <div className="content form-page">
        <div className="breadcrumbs">
          Test Creation <span>/</span> {editing ? "Edit Test" : "Create Test"}{" "}
          <span>/</span> Chapter Wise
        </div>

        {loading ? (
          <div className="page-loading">
            <div className="spinner" />
            <p>Loading test details…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit((v) => save(v, true))}>
            <div className="segmented">
              {[
                ["chapterwise", "Chapterwise"],
                ["pyq", "PYQ"],
                ["mock", "Mock Test"],
              ].map(([v, l]) => (
                <button
                  type="button"
                  key={v}
                  className={type === v ? "active" : ""}
                  onClick={() => setValue("type", v)}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="form-grid">
              <label>
                Subject
                <select {...register("subject")}>
                  <option value="">Choose from Drop-down</option>
                  {subjects.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                {errors.subject && <em>{errors.subject.message}</em>}
              </label>
              <label>
                Name of Test
                <input placeholder="Enter name of Test" {...register("name")} />
                {errors.name && <em>{errors.name.message}</em>}
              </label>
              <label>
                Topic
                <MultiSelect
                  items={topics}
                  value={selectedTopics}
                  onChange={(v) =>
                    setValue("topics", v, { shouldValidate: true })
                  }
                  placeholder="Choose a subject first"
                />
                {errors.topics && <em>{errors.topics.message}</em>}
              </label>
              <label>
                Sub Topic
                <MultiSelect
                  items={subTopics}
                  value={selectedSubs}
                  onChange={(v) => setValue("sub_topics", v)}
                  placeholder="Choose topics first"
                />
              </label>
              <label>
                Duration (Minutes)
                <input type="number" {...register("total_time")} />
                {errors.total_time && <em>Enter a valid duration</em>}
              </label>
              <fieldset>
                <legend>Test Difficulty Level</legend>
                <div className="radio-row">
                  {["easy", "medium", "difficult"].map((x) => (
                    <label key={x}>
                      <input
                        type="radio"
                        value={x}
                        {...register("difficulty")}
                      />
                      <span>{x}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <h3 className="scheme-title">Marking Scheme:</h3>
            <div className="marks-grid">
              <label>
                Wrong Answer
                <input type="number" {...register("wrong_marks")} />
              </label>
              <label>
                Unattempted
                <input type="number" {...register("unattempt_marks")} />
              </label>
              <label>
                Correct Answer
                <input type="number" {...register("correct_marks")} />
              </label>
              <label>
                No of Questions
                <input type="number" {...register("total_questions")} />
              </label>
              <label>
                Total Marks
                <input type="number" {...register("total_marks")} />
              </label>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="secondary"
                onClick={handleSubmit((v) => save(v, false))}
              >
                Cancel
              </button>
              <button className="primary" disabled={isSubmitting}>
                Next
                <ChevronRight />
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
