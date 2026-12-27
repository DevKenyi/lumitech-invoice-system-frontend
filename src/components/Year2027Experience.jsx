import { useCallback, useEffect, useState } from "react";
import { Star, X } from "lucide-react";
import api from "../services/api";

const EXPERIENCE_URL = "/api/user-experience/2027";

const RATING_LABELS = {
  1: "Needs work",
  2: "Could be better",
  3: "It’s okay",
  4: "Looks good",
  5: "Excellent",
};

export default function Year2027Experience() {
  const [view, setView] = useState(null);
  const [feedbackHandled, setFeedbackHandled] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    api.get(EXPERIENCE_URL)
      .then(({ data }) => {
        if (!active) return;
        const handled = Boolean(data.feedbackHandled);
        setFeedbackHandled(handled);
        if (!data.welcomeSeen) setView("welcome");
        else if (!handled) setView("feedback");
      })
      .catch(() => {
        // A temporary experience-status failure should never block the app.
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!view) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [view]);

  const closeExperience = useCallback(async () => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      if (view === "welcome") {
        await api.post(`${EXPERIENCE_URL}/welcome-seen`);
        if (!feedbackHandled) await api.post(`${EXPERIENCE_URL}/feedback-dismissed`);
        setFeedbackHandled(true);
      } else if (view === "feedback") {
        await api.post(`${EXPERIENCE_URL}/feedback-dismissed`);
        setFeedbackHandled(true);
      }
      setView(null);
    } catch {
      setError("We couldn’t save that just now. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [busy, feedbackHandled, view]);

  useEffect(() => {
    if (!view) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeExperience();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeExperience, view]);

  const continueToFeedback = async () => {
    setError("");
    setBusy(true);
    try {
      await api.post(`${EXPERIENCE_URL}/welcome-seen`);
      setView(feedbackHandled ? null : "feedback");
    } catch {
      setError("We couldn’t save your welcome just now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitFeedback = async (event) => {
    event.preventDefault();
    if (!rating || busy) return;
    setError("");
    setBusy(true);
    try {
      await api.post(`${EXPERIENCE_URL}/feedback`, {
        rating,
        comment: comment.trim(),
      });
      setFeedbackHandled(true);
      setView("thanks");
    } catch {
      setError("Your feedback wasn’t sent. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready || !view) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeExperience();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="year-2027-title"
        aria-describedby="year-2027-description"
        className="relative w-full max-w-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-950/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <button
          type="button"
          onClick={closeExperience}
          disabled={busy}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X size={18} strokeWidth={1.8} />
        </button>

        {view === "welcome" && (
          <div className="px-7 pb-7 pt-8 sm:px-9 sm:pb-9 sm:pt-10">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#465db5] dark:text-[#a9b7f0]">
              LumiLedger · 2027
            </p>
            <h2 id="year-2027-title" className="max-w-sm text-[28px] font-semibold leading-tight tracking-[-0.035em] text-slate-950 dark:text-white sm:text-[32px]">
              A clearer year starts here.
            </h2>
            <p id="year-2027-description" className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Welcome to the refreshed LumiLedger. We’ve made the workspace calmer and easier to scan, so you can spend more time running your business.
            </p>
            <div className="mt-5 rounded-xl border border-[#e1e6f4] bg-[#f6f7fb] px-4 py-3 dark:border-slate-700 dark:bg-slate-800/70">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Happy New Year!</p>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Wishing you a focused, successful 2027.</p>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            <div className="mt-7 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeExperience}
                disabled={busy}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={continueToFeedback}
                disabled={busy}
                className="rounded-lg bg-[#465db5] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3b509f] disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? "Saving…" : "Continue"}
              </button>
            </div>
          </div>
        )}

        {view === "feedback" && (
          <form onSubmit={submitFeedback} className="px-7 pb-7 pt-8 sm:px-9 sm:pb-9 sm:pt-10">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#465db5] dark:text-[#a9b7f0]">
              A quick question
            </p>
            <h2 id="year-2027-title" className="text-[25px] font-semibold leading-tight tracking-[-0.03em] text-slate-950 dark:text-white sm:text-[28px]">
              How does the new look feel?
            </h2>
            <p id="year-2027-description" className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Rate the refreshed LumiLedger. Your feedback helps us make the everyday experience clearer.
            </p>

            <div className="mt-6 flex items-center gap-2" role="group" aria-label="Rate the new LumiLedger look from 1 to 5 stars">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`${value} out of 5 stars`}
                  aria-pressed={rating === value}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#465db5] ${
                    rating >= value
                      ? "border-[#d5dcf2] bg-[#f2f4fb] text-[#465db5] dark:border-slate-600 dark:bg-slate-800 dark:text-[#a9b7f0]"
                      : "border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-600 dark:hover:text-slate-300"
                  }`}
                >
                  <Star size={21} strokeWidth={1.7} fill={rating >= value ? "currentColor" : "none"} />
                </button>
              ))}
              {rating > 0 && <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">{RATING_LABELS[rating]}</span>}
            </div>

            <label htmlFor="year-2027-feedback" className="mt-6 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Anything we can make clearer? <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="year-2027-feedback"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Share a thought…"
              className="mt-2 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#8798d2] focus:ring-2 focus:ring-[#465db5]/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />

            {error && <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeExperience}
                disabled={busy}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Not now
              </button>
              <button
                type="submit"
                disabled={!rating || busy}
                className="rounded-lg bg-[#465db5] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3b509f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send feedback"}
              </button>
            </div>
          </form>
        )}

        {view === "thanks" && (
          <div className="px-7 pb-7 pt-9 text-center sm:px-9 sm:pb-9 sm:pt-11">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#465db5] dark:text-[#a9b7f0]">Feedback received</p>
            <h2 id="year-2027-title" className="mt-4 text-[25px] font-semibold tracking-[-0.03em] text-slate-950 dark:text-white">Thank you for helping us improve.</h2>
            <p id="year-2027-description" className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">We appreciate you taking a moment to share how the new LumiLedger feels.</p>
            <button
              type="button"
              onClick={() => setView(null)}
              className="mt-7 rounded-lg bg-[#465db5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3b509f]"
            >
              Done
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
