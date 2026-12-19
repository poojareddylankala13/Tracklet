import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  BriefcaseBusiness,
  Send,
  MessagesSquare,
  Trophy,
  Clock3,
  Pencil,
  ArrowDownWideNarrow,
  MapPin,
  CalendarClock,
} from "lucide-react";
import Editor from "./Editor";
import { request } from "./api";
import { stages } from "../schema";
import "./style.css";

function localDay() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
const format = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const metrics = [
  ["All applications", BriefcaseBusiness],
  ["Applied", Send],
  ["Interview", MessagesSquare],
  ["Offer", Trophy],
];
function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null);
  const [query, search] = useState("");
  const [stage, filter] = useState("");
  const [due, toggle] = useState(false);
  const [sort, order] = useState("Newest first");
  const [today, setDay] = useState(localDay);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setRows(await request());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => setDay(localDay()), 60000);
    return () => clearInterval(timer);
  }, []);
  function reset() {
    search("");
    filter("");
    toggle(false);
  }
  async function save(data) {
    const id = edit._id;
    const result = await request(
      data ? (id ? "PUT" : "POST") : "DELETE",
      id,
      data || undefined,
    );
    setRows((previous) => [
      ...(result ? [result] : []),
      ...previous.filter((a) => a._id !== id),
    ]);
    setEdit(null);
    if (data) reset();
  }
  const isDue = (a) =>
    a.stage !== "Rejected" && a.followUp && a.followUp <= today;
  const visible = rows.filter(
    (a) =>
      (!due || isDue(a)) &&
      (!stage || a.stage === stage) &&
      [a.role, a.company, a.location]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  visible.sort((a, b) => {
    if (sort === "Company") return a.company.localeCompare(b.company);
    if (sort === "Follow-up")
      return (a.followUp || "z").localeCompare(b.followUp || "z");
    return (
      (sort === "Newest first" ? -1 : 1) *
      (a.applied.localeCompare(b.applied) || a._id.localeCompare(b._id))
    );
  });
  return (
    <>
      {location.protocol === "file:" && (
        <div className="demo">
          Offline demo · Sample data and edits stay in this browser
        </div>
      )}
      <header>
        <div className="wrap line">
          <strong className="brand">
            <i>
              <Layers size={22} />
            </i>
            Tracklet
          </strong>
          <button
            className={"due " + (due ? "on" : "")}
            aria-pressed={due}
            onClick={() => {
              toggle(!due);
              filter("");
              search("");
            }}
          >
            <Clock3 />
            Due now <b>{rows.filter(isDue).length}</b>
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="line hero">
          <div>
            <h1>Applications</h1>
            <p>Track your job search and stay on top of follow-ups.</p>
          </div>
          <button
            className="primary"
            disabled={loading || !!error}
            onClick={() => setEdit({ applied: localDay(), stage: "Applied" })}
          >
            <Plus /> Add application
          </button>
        </div>
        {loading ? (
          <p>Loading applications…</p>
        ) : error ? (
          <div role="alert">
            {error} <button onClick={load}>Retry</button>
          </div>
        ) : (
          <>
            <section className="metrics">
              {metrics.map(([label, Icon], i) => (
                <button
                  key={label}
                  aria-pressed={stage === (i ? label : "") && !due && !query}
                  onClick={() => {
                    reset();
                    filter(i ? label : "");
                  }}
                >
                  <i className={"tone" + i}>
                    <Icon size={21} />
                  </i>
                  <span>
                    {i === 2 ? "Interviews" : i === 3 ? "Offers" : label}
                    <strong>
                      {i
                        ? rows.filter((x) => x.stage === label).length
                        : rows.length}
                    </strong>
                  </span>
                </button>
              ))}
            </section>
            <section className="panel">
              <div className="toolbar">
                <div className="search">
                  <Search />
                  <input
                    aria-label="Search applications"
                    type="search"
                    placeholder="Search company, role or location"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Filter by stage"
                  value={stage}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">All stages</option>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <div className="sort">
                  <ArrowDownWideNarrow />
                  <select
                    aria-label="Sort by"
                    value={sort}
                    onChange={(e) => order(e.target.value)}
                  >
                    {[
                      "Newest first",
                      "Oldest first",
                      "Follow-up",
                      "Company",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              {due && (
                <button className="due on" onClick={() => toggle(false)}>
                  Due now ×
                </button>
              )}
              <div className="grid labels">
                <span>Company & role</span>
                <span>Location</span>
                <span>Stage</span>
                <span>Applied on</span>
                <span>Follow-up</span>
                <span />
              </div>
              {visible.map((a) => (
                <article key={a._id} className="grid">
                  <div className="company">
                    <i className={"mark m" + (a.company.charCodeAt(0) % 6)}>
                      {a.company[0].toUpperCase()}
                    </i>
                    <div>
                      <strong>{a.company}</strong>
                      <small>{a.role}</small>
                    </div>
                  </div>
                  <span className="place">
                    <MapPin />
                    {a.location || "—"}
                  </span>
                  <span className={"badge " + a.stage}>{a.stage}</span>
                  <span className="applied">{format(a.applied)}</span>
                  <span className={isDue(a) ? "urgent" : ""}>
                    {a.followUp ? (
                      <>
                        <CalendarClock />
                        {a.followUp === today ? "Today" : format(a.followUp)}
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                  <button
                    className="edit"
                    aria-label={"Edit " + a.company + " " + a.role}
                    onClick={() => setEdit(a)}
                  >
                    <Pencil />
                  </button>
                </article>
              ))}
              {!visible.length && (
                <div className="empty">
                  {rows.length ? (
                    <>
                      <h2>No matching applications</h2>
                      <button onClick={reset}>Clear filters</button>
                    </>
                  ) : (
                    <>
                      <BriefcaseBusiness size={36} />
                      <h2>Your first application goes here</h2>
                      <p>
                        Choose Add application to save a role and schedule a
                        follow-up.
                      </p>
                    </>
                  )}
                </div>
              )}
              <div className="count" aria-live="polite">
                Showing {visible.length} of {rows.length} applications
              </div>
            </section>
          </>
        )}
      </main>
      {edit && <Editor item={edit} save={save} close={() => setEdit(null)} />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
