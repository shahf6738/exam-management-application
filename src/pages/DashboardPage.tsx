import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  FileQuestion,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api } from "../api";
import { AppShell } from "../components/AppShell";
import { Status } from "../components/Status";
import { readLocalTests, writeLocalTests, setEditingMode } from "../store";
import type { TestItem } from "../types";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .tests()
      .then(setTests)
      .catch(() => setTests(readLocalTests()))
      .finally(() => setLoading(false));
  }, []);

  const filtered = tests.filter((t) =>
    `${t.name} ${t.subjectName || t.subject} ${t.status}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const remove = async (id: string) => {
    if (!confirm("Delete this test?")) return;
    try {
      await api.deleteTest(id);
    } catch {
      /* local fallback */
    }
    const next = tests.filter((t) => t.id !== id);
    setTests(next);
    writeLocalTests(next);
  };

  return (
    <AppShell>
      <div className="content dashboard">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Test management</span>
            <h1>All tests</h1>
            <p>Create, manage and publish assessments.</p>
          </div>
          <button
            className="primary"
            onClick={() => {
              setEditingMode(false);
              navigate("/tests/new");
            }}
          >
            <Plus />
            Create New Test
          </button>
        </div>
        <div className="stats">
          <div>
            <span>Total tests</span>
            <strong>{tests.length}</strong>
            <FileQuestion />
          </div>
          <div>
            <span>Live tests</span>
            <strong>{tests.filter((t) => t.status === "live").length}</strong>
            <BarChart3 />
          </div>
          <div>
            <span>Draft tests</span>
            <strong>{tests.filter((t) => t.status === "draft").length}</strong>
            <Edit3 />
          </div>
        </div>
        <section className="table-card">
          <div className="table-tools">
            <div className="search">
              <Search />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tests"
              />
            </div>
          </div>
          {loading ? (
            <div className="empty">Loading tests...</div>
          ) : filtered.length === 0 ? (
            <div className="empty">
              <FileQuestion />
              <h3>No tests found</h3>
              <p>Create your first test to get started.</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Test name</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((test) => (
                    <tr key={test.id}>
                      <td>
                        <strong>{test.name}</strong>
                        <span>
                          {test.total_questions} questions · {test.total_time}{" "}
                          min
                        </span>
                      </td>
                      <td>{test.subjectName || test.subject}</td>
                      <td>
                        <Status value={test.status} />
                      </td>
                      <td>
                        {test.created_at
                          ? new Date(test.created_at).toLocaleDateString()
                          : "Today"}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            aria-label="View"
                            onClick={() => navigate(`/tests/${test.id}/view`)}
                          >
                            <Eye />
                          </button>
                          <button
                            aria-label="Edit"
                            onClick={() => {
                              setEditingMode(true);
                              navigate(`/tests/${test.id}/edit`);
                            }}
                          >
                            <Edit3 />
                          </button>
                          <button
                            aria-label="Delete"
                            className="danger-icon"
                            onClick={() => remove(test.id)}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
