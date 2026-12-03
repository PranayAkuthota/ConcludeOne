import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, Wand2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";

const EMPTY_FORM = {
  title: "",
  customerId: "",
  meetingTranscript: "",
  crmNotes: "",
  emails: "",
};

const SAMPLE_FORM = {
  title: "Q3 Renewal Risk: Northwind",
  customerId: "CUST-1042",
  meetingTranscript:
    "Customer said the price increase is hard to justify and they are comparing a competitor's tier. They asked for a 15% discount to renew for two years.",
  crmNotes: "ARR $150k. Renewal in 45 days. Champion changed roles last month. Usage down 22% month over month.",
  emails: "Procurement asked for the discount policy in writing and requested a call with finance next week.",
};

export function NewCaseModal({ open, onClose }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const hasSource = [form.meetingTranscript, form.crmNotes, form.emails].some((value) => value.trim());

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleClose = () => {
    if (submitting) return;
    setError("");
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!hasSource) {
      setError("Add at least one source: a meeting transcript, CRM notes, or emails.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await apiFetch("/api/cases", {
        method: "POST",
        body: {
          title: form.title.trim() || "New Analysis Case",
          customerId: form.customerId.trim() || "UNKNOWN",
          inputs: {
            meetingTranscript: form.meetingTranscript,
            crmNotes: form.crmNotes,
            emails: form.emails,
          },
        },
      });
      if (!res.ok) throw new Error(`Request failed with ${res.status}`);
      const created = await res.json();
      setForm(EMPTY_FORM);
      onClose();
      navigate(`/cases/${created._id}`);
    } catch (err) {
      console.error(err);
      setError("Couldn't start the analysis. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const footer = (
    <>
      <button type="button" onClick={handleClose} disabled={submitting} className="btn btn-secondary">
        Cancel
      </button>
      <button type="submit" form="new-case-form" disabled={submitting} className="btn btn-primary">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {submitting ? "Orchestrating agents…" : "Analyze case"}
      </button>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="New analysis case"
      description="Paste the raw context. Agents read the transcript, CRM record and playbooks together."
      size="lg"
      footer={footer}
    >
      <form id="new-case-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setForm(SAMPLE_FORM)}
            className="btn btn-ghost -mt-2 h-8 px-2 text-xs"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Load sample data
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nc-title" className="mb-1.5 block text-sm font-medium">
              Case title
            </label>
            <input
              id="nc-title"
              required
              type="text"
              value={form.title}
              onChange={update("title")}
              placeholder="e.g. Q3 renewal risk"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="nc-customer" className="mb-1.5 block text-sm font-medium">
              Customer ID
            </label>
            <input
              id="nc-customer"
              required
              type="text"
              value={form.customerId}
              onChange={update("customerId")}
              placeholder="e.g. CUST-123"
              className="input font-mono"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="nc-transcript" className="text-sm font-medium">
              Meeting transcript
            </label>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {form.meetingTranscript.length.toLocaleString()} chars
            </span>
          </div>
          <textarea
            id="nc-transcript"
            value={form.meetingTranscript}
            onChange={update("meetingTranscript")}
            placeholder="Paste the latest meeting transcript…"
            className="input min-h-[104px] resize-y"
          />
        </div>

        <div>
          <label htmlFor="nc-crm" className="mb-1.5 block text-sm font-medium">
            CRM notes
          </label>
          <p className="mb-1.5 text-xs text-muted-foreground">Account health, opportunity value, stage.</p>
          <textarea
            id="nc-crm"
            value={form.crmNotes}
            onChange={update("crmNotes")}
            placeholder="Paste Salesforce or HubSpot notes…"
            className="input min-h-[84px] resize-y"
          />
        </div>

        <div>
          <label htmlFor="nc-emails" className="mb-1.5 block text-sm font-medium">
            Recent email threads
          </label>
          <textarea
            id="nc-emails"
            value={form.emails}
            onChange={update("emails")}
            placeholder="Paste relevant customer emails…"
            className="input min-h-[84px] resize-y"
          />
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-red-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
