export type Difficulty = "easy" | "medium" | "difficult";
export type Entity = { id: string; name: string };

export type TestItem = {
  id: string;
  name: string;
  type: string;
  subject: string;
  subjectName?: string;
  topics: string[];
  sub_topics: string[];
  difficulty: Difficulty;
  correct_marks: number;
  wrong_marks: number;
  unattempt_marks: number;
  total_time: number;
  total_marks: number;
  total_questions: number;
  status: "draft" | "live";
  created_at?: string;
  questions?: Question[] | string[];
};

export type Question = {
  id: string;
  question: string;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  correct_option: "option1" | "option2" | "option3" | "option4";
  explanation?: string;
  difficulty?: Difficulty;
  topic?: string;
  sub_topic?: string;
  media_url?: string;
};
