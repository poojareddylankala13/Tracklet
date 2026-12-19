import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { stages, validate, limits } from "../schema.js";
export default function Editor({ item, close, save }) {
  const dialog = useRef();
  const reminder = useRef();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, confirm] = useState(false);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = confirming
        ? null
        : validate(Object.fromEntries(new FormData(event.currentTarget)));
      await save(data);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="line">
          <h2 id="title">
            {confirming
              ? "Delete application?"
              : item._id
                ? "Edit application"
                : "Add application"}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {confirming && (
          <p>
            Remove {item.role} at {item.company}? This cannot be undone.
          </p>
        )}
        <fieldset hidden={confirming} disabled={confirming || busy}>
          {["company", "role", "location"].map((key) => (
            <label key={key}>
              {key === "location"
                ? "Location (optional)"
                : key === "role"
                  ? "Job title"
                  : "Company"}
              <input
                name={key}
                required={key !== "location"}
                maxLength={limits[key]}
                defaultValue={item[key]}
              />
            </label>
          ))}
          <label>
            Stage
            <select name="stage" defaultValue={item.stage}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="dates">
            {["applied", "followUp"].map((key) => (
              <label key={key}>
                {key === "applied" ? "Applied on" : "Follow-up (optional)"}
                <input
                  type="date"
                  ref={key === "followUp" ? reminder : undefined}
                  required={key === "applied"}
                  name={key}
                  defaultValue={item[key]}
                />
              </label>
            ))}
          </div>
          {item.followUp && (
            <button
              type="button"
              className="clear"
              onClick={() => {
                reminder.current.value = "";
                reminder.current.focus();
                setError("");
              }}
            >
              Clear follow-up
            </button>
          )}
          <label>
            Notes (optional)
            <textarea
              name="notes"
              rows="3"
              maxLength={limits.notes}
              defaultValue={item.notes}
            />
          </label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer>
          {item._id && !confirming && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                confirm(true);
                setError("");
              }}
            >
              Delete
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirming) {
                confirm(false);
                setError("");
              } else close();
            }}
          >
            Cancel
          </button>
          <button disabled={busy} className={confirming ? "red" : "primary"}>
            {busy
              ? "Saving…"
              : confirming
                ? "Confirm delete"
                : item._id
                  ? "Save changes"
                  : "Add application"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
