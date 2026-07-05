import type { Entity, TestItem } from "./types";

export const demoSubjects: Entity[] = [
  { id: "english", name: "English" },
  { id: "mathematics", name: "Mathematics" },
  { id: "science", name: "Science" },
];
export const demoTopics: Record<string, Entity[]> = {
  english: [
    { id: "grammar", name: "Grammar" },
    { id: "writing", name: "Writing" },
  ],
  mathematics: [
    { id: "algebra", name: "Algebra" },
    { id: "geometry", name: "Geometry" },
  ],
  science: [
    { id: "physics", name: "Physics" },
    { id: "chemistry", name: "Chemistry" },
  ],
};
export const demoSubTopics: Record<string, Entity[]> = {
  grammar: [
    { id: "application", name: "Application" },
    { id: "tenses", name: "Tenses" },
  ],
  writing: [{ id: "essay", name: "Essay Writing" }],
  algebra: [{ id: "linear", name: "Linear Equations" }],
  geometry: [{ id: "triangles", name: "Triangles" }],
  physics: [{ id: "motion", name: "Motion" }],
  chemistry: [{ id: "atoms", name: "Atoms" }],
};

const demoTests: TestItem[] = [
  {
    id: "demo-1",
    name: "Chapter 1 Assessment",
    type: "chapterwise",
    subject: "english",
    subjectName: "English",
    topics: ["grammar", "writing"],
    sub_topics: ["application"],
    difficulty: "easy",
    correct_marks: 5,
    wrong_marks: -1,
    unattempt_marks: 0,
    total_time: 60,
    total_marks: 250,
    total_questions: 50,
    status: "draft",
    created_at: new Date().toISOString(),
    questions: [],
  },
];

const storageKey = "preproute_tests";
export function readLocalTests(): TestItem[] {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "") as TestItem[];
  } catch {
    localStorage.setItem(storageKey, JSON.stringify(demoTests));
    return demoTests;
  }
}
export function writeLocalTests(tests: TestItem[]) {
  localStorage.setItem(storageKey, JSON.stringify(tests));
}
export function upsertLocalTest(test: TestItem) {
  const tests = readLocalTests();
  const index = tests.findIndex((x) => x.id === test.id);
  if (index >= 0) tests[index] = test;
  else tests.unshift(test);
  writeLocalTests(tests);
}

let isEditing = false;

export const setEditingMode = (value: boolean) => {
  isEditing = value;
};

export const getEditingMode = () => isEditing;
