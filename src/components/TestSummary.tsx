import { useEffect, useState } from "react";
import { BookOpen, Clock3, FileQuestion, Trophy } from "lucide-react";
import { api } from "../api";
import type { Entity, TestItem } from "../types";

export default function TestSummary({ test }: { test: TestItem }) {
  const [topicMap, setTopicMap] = useState<Record<string, string>>({});
  const [subTopicMap, setSubTopicMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    async function loadNames() {
      try {
        // Fetch topics for the selected subject
        const topics = await api.topics(test.subject);

        if (!active) return;

        const topicLookup: Record<string, string> = {};
        topics.forEach((topic: Entity) => {
          topicLookup[topic.id] = topic.name;
        });

        setTopicMap(topicLookup);

        // Fetch sub-topics for the selected topics
        if (test.topics.length) {
          const subTopics = await api.subTopics(test.topics);

          if (!active) return;

          const subTopicLookup: Record<string, string> = {};
          subTopics.forEach((subTopic: Entity) => {
            subTopicLookup[subTopic.id] = subTopic.name;
          });

          setSubTopicMap(subTopicLookup);
        } else {
          setSubTopicMap({});
        }
      } catch (error) {
        console.warn("Failed to load topic/sub-topic names", error);
      }
    }

    loadNames();

    return () => {
      active = false;
    };
  }, [test.subject, test.topics]);

  return (
    <section className="test-summary">
      <span className="type-pill">Chapter Wise</span>

      <div className="summary-title">
        <BookOpen />
        <h2>{test.name}</h2>
        <span className="difficulty">{test.difficulty}</span>
      </div>

      <div className="summary-details">
        <div>
          <span>Subject</span>
          <strong>{test.subjectName || test.subject}</strong>
        </div>

        <div>
          <span>Topics</span>

          <div className="chips">
            {test.topics.map((id) => (
              <i key={id}>{topicMap[id] || id}</i>
            ))}
          </div>
        </div>

        <div>
          <span className="sub_topic_label">Sub Topic</span>

          <div className="chips">
            {test.sub_topics.map((id) => (
              <i key={id}>{subTopicMap[id] || id}</i>
            ))}
          </div>
        </div>

        <div className="summary-metrics">
          <span>
            <Clock3 />
            {test.total_time} Min
          </span>

          <span>
            <FileQuestion />
            {test.total_questions} Q’s
          </span>

          <span>
            <Trophy />
            {test.total_marks} Marks
          </span>
        </div>
      </div>
    </section>
  );
}
