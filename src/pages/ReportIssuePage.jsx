import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  QrCode,
  Send,
  Sparkles,
  Upload,
  X
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { LocationHierarchySelector } from "../components/location/LocationHierarchySelector.jsx";
import { AiSourceBadge, PriorityBadge } from "../components/ui/Badges.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { classifyComplaintWithAI } from "../services/aiService.js";
import {
  analyzeFacilitySignals,
  createComplaint
} from "../services/complaintService.js";
import {
  fetchCampusLocations,
  resolveQrLocationParams
} from "../services/locationService.js";
import { validateImageFile } from "../services/storageService.js";

export function ReportIssuePage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [locations, setLocations] = useState([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const [wing, setWing] = useState("");
  const [locationType, setLocationType] = useState("");
  const [locationId, setLocationId] = useState("");
  const [locationName, setLocationName] = useState("");
  const [qrBanner, setQrBanner] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  const [aiPreview, setAiPreview] = useState(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);

  const [duplicates, setDuplicates] = useState([]);
  const [historicalContext, setHistoricalContext] = useState(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingLocations(true);
      const list = await fetchCampusLocations();
      if (!active) return;
      setLocations(list);
      setLoadingLocations(false);

      const qrResolved = resolveQrLocationParams({
        searchParams,
        locations: list
      });
      if (qrResolved.valid) {
        setWing(qrResolved.wing);
        setLocationType(qrResolved.locationType);
        setLocationId(qrResolved.locationId);
        setLocationName(qrResolved.locationName);
        setQrBanner({
          type: "success",
          text: `Location pre-filled via Campus QR link: ${qrResolved.locationName || `${qrResolved.wing} · ${qrResolved.locationType}`}`
        });
      } else if (!qrResolved.empty && qrResolved.error) {
        setQrBanner({
          type: "error",
          text: qrResolved.error
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  // Debounced privacy-safe duplicate & historical signal detection while drafting
  useEffect(() => {
    if (!wing || !locationType || !locationId || description.trim().length < 12) {
      setDuplicates([]);
      setHistoricalContext(null);
      return () => {};
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingDuplicates(true);
      try {
        const res = await analyzeFacilitySignals({
          wing,
          locationId,
          locationType,
          title,
          description,
          category: aiPreview?.category
        });
        if (!cancelled) {
          setDuplicates(res.duplicates || []);
          setHistoricalContext(res.historicalContext || null);
        }
      } catch {
        if (!cancelled) {
          setDuplicates([]);
          setHistoricalContext(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingDuplicates(false);
        }
      }
    }, 550);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [wing, locationType, locationId, title, description, aiPreview?.category]);

  const selectedLocationObj = useMemo(() => {
    return (
      locations.find((l) => l.locationId === locationId) || {
        locationId,
        wing,
        locationType,
        locationName
      }
    );
  }, [locations, locationId, wing, locationType, locationName]);

  const handleSelectWing = (nextWing) => {
    setWing(nextWing);
    setLocationType("");
    setLocationId("");
    setLocationName("");
    setDuplicateAcknowledged(false);
    setError("");
  };

  const handleSelectLocationType = (nextType) => {
    setLocationType(nextType);
    const matching = locations.filter(
      (l) =>
        l.isActive !== false &&
        l.wing === wing &&
        l.locationType === nextType
    );
    if (matching.length === 1) {
      setLocationId(matching[0].locationId);
      setLocationName(matching[0].locationName);
    } else {
      setLocationId("");
      setLocationName("");
    }
    setDuplicateAcknowledged(false);
    setError("");
  };

  const handleSelectLocation = (loc) => {
    setLocationId(loc.locationId);
    setLocationName(loc.locationName);
    setDuplicateAcknowledged(false);
    setError("");
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      setError(check.error);
      e.target.value = "";
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const removeImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl("");
  };

  const validateForm = () => {
    if (!wing || !locationType || !locationId || !locationName) {
      return "Please complete all three steps of the NMIET campus location hierarchy.";
    }
    if (title.trim().length < 3 || title.trim().length > 180) {
      return "Issue title must be between 3 and 180 characters.";
    }
    if (description.trim().length < 10 || description.trim().length > 4000) {
      return "Please provide a detailed description (at least 10 characters).";
    }
    return null;
  };

  const handleRunAiPreview = async () => {
    const validationErr = validateForm();
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError("");
    setAnalyzingAi(true);
    try {
      const signalSnapshot = await analyzeFacilitySignals({
        wing,
        locationId,
        locationType,
        title,
        description
      });
      setDuplicates(signalSnapshot.duplicates || []);
      setHistoricalContext(signalSnapshot.historicalContext || null);

      const result = await classifyComplaintWithAI({
        title: title.trim(),
        description: description.trim(),
        wing,
        locationType,
        locationName,
        historicalContext: signalSnapshot.historicalContext
      });
      setAiPreview(result);

      if (result.category) {
        const refinedSignals = await analyzeFacilitySignals({
          wing,
          locationId,
          locationType,
          title,
          description,
          category: result.category
        });
        setDuplicates(refinedSignals.duplicates || []);
        setHistoricalContext(refinedSignals.historicalContext || null);
      }
    } catch (err) {
      setError(err?.message || "Unable to analyze complaint right now.");
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErr = validateForm();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      let currentHistory = historicalContext;
      if (!currentHistory) {
        const sig = await analyzeFacilitySignals({
          wing,
          locationId,
          locationType,
          title,
          description
        });
        currentHistory = sig.historicalContext || null;
      }

      const analysis =
        aiPreview ||
        (await classifyComplaintWithAI({
          title: title.trim(),
          description: description.trim(),
          wing,
          locationType,
          locationName,
          historicalContext: currentHistory
        }));

      const { complaintId } = await createComplaint({
        user,
        profile,
        location: selectedLocationObj,
        title,
        description,
        imageFile,
        aiAnalysis: analysis
      });

      navigate(`/complaints/${complaintId}?submitted=1`, { replace: true });
    } catch (err) {
      setError(
        err?.message || "Failed to submit complaint. Please verify your network and try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout
      title="Report a Campus Issue"
      subtitle="NMIET Authoritative Location Selection & AI Triage Submission"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {qrBanner ? (
          <div
            className={`rounded-lg border p-4 flex items-start gap-3 text-sm ${
              qrBanner.type === "success"
                ? "bg-teal-50 border-teal-200 text-teal-900"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <QrCode className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {qrBanner.type === "success"
                  ? "QR Location Applied"
                  : "Invalid QR Location"}
              </p>
              <p className="text-xs mt-0.5">{qrBanner.text}</p>
            </div>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Authoritative NMIET Location Hierarchy */}
          <div className="cf-card p-6">
            <div className="border-b border-slate-200 pb-3 mb-5">
              <h2 className="text-base font-semibold text-navy-900">
                Campus Location Hierarchy
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Your selected location is authoritative and will never be altered
                or guessed by AI.
              </p>
            </div>

            {loadingLocations ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading verified NMIET locations...
              </div>
            ) : (
              <LocationHierarchySelector
                locations={locations}
                wing={wing}
                locationType={locationType}
                locationId={locationId}
                onSelectWing={handleSelectWing}
                onSelectLocationType={handleSelectLocationType}
                onSelectLocation={handleSelectLocation}
                disabled={submitting}
              />
            )}
          </div>

          {/* Issue Description & Optional Evidence */}
          <div className="cf-card p-6 space-y-5">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-navy-900">
                4. Describe the Maintenance Issue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Provide clear details so CampusFix AI and maintenance staff can
                prioritise accurately.
              </p>
            </div>

            <div>
              <label htmlFor="issue-title" className="cf-label">
                Issue Title <span className="text-red-600">*</span>
              </label>
              <input
                id="issue-title"
                type="text"
                maxLength={180}
                required
                disabled={submitting}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setAiPreview(null);
                }}
                placeholder="e.g. Workstation monitors not turning on in Computer Lab"
                className="cf-input"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="issue-desc" className="cf-label mb-0">
                  Detailed Description <span className="text-red-600">*</span>
                </label>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {description.length} / 4000
                </span>
              </div>
              <textarea
                id="issue-desc"
                rows={4}
                maxLength={4000}
                required
                disabled={submitting}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setAiPreview(null);
                }}
                placeholder="Describe symptoms, affected equipment (e.g. desktop PC, Wi-Fi connectivity, lighting, projector, water leakage), and any safety concern..."
                className="cf-input resize-y"
              />
            </div>

            {/* Duplicate Warning Banner (Non-blocking) */}
            {(checkingDuplicates || duplicates.length > 0) && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-amber-900">
                        {checkingDuplicates
                          ? "Checking for similar unresolved campus complaints..."
                          : `Potential Duplicate Notice: ${duplicates.length} similar unresolved ${
                              duplicates.length === 1 ? "issue" : "issues"
                            } already logged in ${wing} · ${locationType}`}
                      </p>
                      {!checkingDuplicates && duplicates.length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-amber-800">
                          {duplicates.map((dup) => (
                            <li key={dup.id} className="flex flex-wrap items-center gap-1.5">
                              {dup.ticketCode ? (
                                <span className="font-mono text-[11px] font-semibold bg-amber-100 text-amber-950 px-1.5 py-0.5 rounded border border-amber-300">
                                  Ref: {dup.ticketCode}
                                </span>
                              ) : null}
                              <span className="font-medium">{dup.category}</span>
                              <span>· Status: {dup.status}</span>
                              {dup.matchedKeywords?.length ? (
                                <span className="text-amber-700">
                                  (Matched terms: {dup.matchedKeywords.join(", ")})
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </div>
                {!checkingDuplicates && duplicates.length > 0 ? (
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] text-amber-800">
                      Submitting is still allowed if this is a distinct fault or
                      escalated recurrence.
                    </p>
                    {!duplicateAcknowledged ? (
                      <button
                        type="button"
                        onClick={() => setDuplicateAcknowledged(true)}
                        className="text-xs font-semibold text-amber-900 underline hover:no-underline"
                      >
                        Acknowledge
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Acknowledged
                      </span>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* Optional Photo Upload */}
            <div>
              <label className="cf-label">
                Supporting Photograph (Optional, JPG/PNG/WEBP, max 5 MB)
              </label>
              {!imagePreviewUrl ? (
                <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 cursor-pointer hover:border-brand-600 hover:bg-blue-50/30 transition">
                  <Upload className="h-5 w-5 text-slate-400 mb-2" />
                  <span className="text-xs font-medium text-slate-700">
                    Click to attach complaint photograph
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    Helps maintenance teams prepare tools and parts
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={submitting}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="relative inline-block rounded-lg border border-slate-200 overflow-hidden bg-white p-2">
                  <img
                    src={imagePreviewUrl}
                    alt="Complaint attachment preview"
                    className="h-36 w-auto rounded object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-3 right-3 h-6 w-6 rounded-full bg-navy-900/80 text-white flex items-center justify-center hover:bg-navy-900"
                    aria-label="Remove attached photograph"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {imageFile?.name}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* AI Preview Card */}
          <div className="cf-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-navy-900">
                  AI Classification & Priority Assessment
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preview the Gemini AI routing assessment now, or run it
                  automatically upon submission.
                </p>
              </div>
              <button
                type="button"
                disabled={analyzingAi || submitting}
                onClick={handleRunAiPreview}
                className="cf-btn-secondary shrink-0"
              >
                {analyzingAi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analysing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-brand-600" />
                    Preview AI Classification
                  </>
                )}
              </button>
            </div>

            {aiPreview ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <AiSourceBadge source={aiPreview.source} />
                  <span className="text-xs font-mono text-slate-500">
                    Confidence: {Math.round((aiPreview.confidence || 0) * 100)}%
                  </span>
                </div>
                <div className="grid sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500 font-medium">Category</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {aiPreview.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Priority</p>
                    <div className="mt-0.5">
                      <PriorityBadge priority={aiPreview.priority} />
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Severity</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {aiPreview.severity}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">
                      Recommended Department
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {aiPreview.department}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 text-xs space-y-1.5">
                  <p className="text-slate-700">
                    <span className="font-semibold">Summary:</span>{" "}
                    {aiPreview.summary}
                  </p>
                  {aiPreview.reason ? (
                    <div className="rounded bg-white border border-slate-200 p-2.5 text-slate-700">
                      <span className="font-semibold text-navy-900">
                        Why AI selected this category &amp; priority:
                      </span>{" "}
                      {aiPreview.reason}
                    </div>
                  ) : null}
                  <p className="text-slate-700">
                    <span className="font-semibold">Recommended Action:</span>{" "}
                    {aiPreview.recommended_action}
                  </p>
                  {historicalContext && historicalContext.openAtLocationCount > 0 ? (
                    <p className="text-[11px] text-amber-800">
                      Facility context used: {historicalContext.openAtLocationCount}{" "}
                      open issue(s) already tracked at this location.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => navigate("/student")}
              className="cf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingLocations}
              className="cf-btn-primary px-6 py-2.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting & Classifying...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Complaint
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </PortalLayout>
  );
}
