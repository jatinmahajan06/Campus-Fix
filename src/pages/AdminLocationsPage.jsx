import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  QrCode
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { WingBadge } from "../components/ui/Badges.jsx";
import { LOCATION_TYPES_BY_WING, WINGS } from "../constants/campus.js";
import {
  createLocation,
  fetchCampusLocations,
  seedDefaultLocations,
  toggleLocationActive
} from "../services/locationService.js";

export function AdminLocationsPage() {
  const [locations, setLocations] = useState([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [newWing, setNewWing] = useState("A Wing");
  const [newType, setNewType] = useState("Computer Laboratories");
  const [newName, setNewName] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [locationErr, setLocationErr] = useState("");

  const [selectedQrLocId, setSelectedQrLocId] = useState("");
  const [copiedQr, setCopiedQr] = useState(false);

  const loadLocations = async () => {
    setLoadingLocations(true);
    try {
      const list = await fetchCampusLocations();
      setLocations(list);
      if (list.length > 0 && !selectedQrLocId) {
        setSelectedQrLocId(list[0].locationId);
      }
    } catch (err) {
      setLocationErr(err?.message || "Unable to load campus locations.");
    } finally {
      setLoadingLocations(false);
    }
  };

  useEffect(() => {
    loadLocations();
  }, []);

  const handleWingChangeForNewLoc = (nextWing) => {
    setNewWing(nextWing);
    const allowed = LOCATION_TYPES_BY_WING[nextWing] || [];
    if (!allowed.includes(newType)) {
      setNewType(allowed[0] || "Computer Laboratories");
    }
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    setLocationMsg("");
    setLocationErr("");
    setLocationBusy(true);
    try {
      const created = await createLocation({
        wing: newWing,
        locationType: newType,
        locationName: newName
      });
      setNewName("");
      setLocationMsg(`Added verified location "${created.locationName}".`);
      await loadLocations();
    } catch (err) {
      setLocationErr(err?.message || "Failed to add campus location.");
    } finally {
      setLocationBusy(false);
    }
  };

  const handleSeedDefaults = async () => {
    setLocationMsg("");
    setLocationErr("");
    setLocationBusy(true);
    try {
      const count = await seedDefaultLocations();
      setLocationMsg(
        `Synchronized ${count} verified baseline NMIET locations to Firestore.`
      );
      await loadLocations();
    } catch (err) {
      setLocationErr(
        err?.message || "Failed to synchronize baseline locations."
      );
    } finally {
      setLocationBusy(false);
    }
  };

  const handleToggleActive = async (loc) => {
    setLocationMsg("");
    setLocationErr("");
    setLocationBusy(true);
    try {
      await toggleLocationActive({
        locationId: loc.locationId,
        isActive: loc.isActive === false
      });
      await loadLocations();
    } catch (err) {
      setLocationErr(err?.message || "Failed to update location status.");
    } finally {
      setLocationBusy(false);
    }
  };

  const selectedQrLoc = locations.find((l) => l.locationId === selectedQrLocId);
  const qrUrl = selectedQrLoc
    ? `${window.location.origin}/student/report?locationId=${encodeURIComponent(
        selectedQrLoc.locationId
      )}&wing=${encodeURIComponent(
        selectedQrLoc.wing
      )}&type=${encodeURIComponent(selectedQrLoc.locationType)}`
    : "";

  const handleCopyQrUrl = async () => {
    if (!qrUrl) return;
    await navigator.clipboard.writeText(qrUrl);
    setCopiedQr(true);
    setTimeout(() => setCopiedQr(false), 2000);
  };

  return (
    <PortalLayout
      title="Campus Locations & QR Reporting"
      subtitle="Manage verified NMIET locations across A, B & C Wings and generate location QR posters"
      actions={
        <button
          type="button"
          disabled={locationBusy}
          onClick={handleSeedDefaults}
          className="cf-btn-secondary text-xs"
        >
          <Database className="h-3.5 w-3.5" />
          Sync Baseline Locations
        </button>
      }
    >
      <div className="space-y-6 max-w-5xl">
        {/* Directory Card */}
        <div className="cf-card p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <MapPin className="h-5 w-5 text-navy-900" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                NMIET Campus Location Directory
              </h2>
              <p className="text-xs text-slate-500">
                Library locations are restricted exclusively to C Wing.
              </p>
            </div>
          </div>

          {locationMsg ? (
            <div role="status" className="rounded-[3px] bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locationMsg}</span>
            </div>
          ) : null}

          {locationErr ? (
            <div role="alert" className="rounded-[3px] bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locationErr}</span>
            </div>
          ) : null}

          <form
            onSubmit={handleAddLocation}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-[4px] p-4 items-end"
          >
            <div className="sm:col-span-3">
              <label htmlFor="loc-wing" className="cf-label">Wing</label>
              <select
                id="loc-wing"
                value={newWing}
                onChange={(e) => handleWingChangeForNewLoc(e.target.value)}
                className="cf-input"
              >
                {WINGS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="loc-type" className="cf-label">Location Type</label>
              <select
                id="loc-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="cf-input"
              >
                {(LOCATION_TYPES_BY_WING[newWing] || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="loc-name" className="cf-label">Location Name</label>
              <input
                id="loc-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Verified label..."
                className="cf-input"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={locationBusy}
                className="cf-btn-primary w-full"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </form>

          {loadingLocations ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading NMIET location catalog...
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-[4px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="px-4 py-2.5">Wing</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Configured Name</th>
                    <th className="px-4 py-2.5">Location ID</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {locations.map((loc) => (
                    <tr key={loc.locationId}>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <WingBadge wing={loc.wing} />
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {loc.locationType}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {loc.locationName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                        {loc.locationId}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            loc.isActive !== false
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {loc.isActive !== false ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={locationBusy}
                          onClick={() => handleToggleActive(loc)}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          {loc.isActive !== false ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* QR Code Generator Card */}
        <div className="cf-card p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <QrCode className="h-5 w-5 text-teal-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Location-Specific QR Reporting Codes
              </h2>
              <p className="text-xs text-slate-500">
                Scanning opens CampusFix with Wing and Location pre-selected.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <div>
                <label className="cf-label" htmlFor="qr-location-select">
                  Select Verified Campus Location
                </label>
                <select
                  id="qr-location-select"
                  value={selectedQrLocId}
                  onChange={(e) => {
                    setSelectedQrLocId(e.target.value);
                    setCopiedQr(false);
                  }}
                  className="cf-input"
                >
                  {locations
                    .filter((l) => l.isActive !== false)
                    .map((loc) => (
                      <option key={loc.locationId} value={loc.locationId}>
                        {loc.wing} — {loc.locationName}
                      </option>
                    ))}
                </select>
              </div>

              {selectedQrLoc ? (
                <div className="space-y-3">
                  <div className="rounded-[3px] bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Encoded Reporting URL
                    </p>
                    <p className="font-mono text-xs text-slate-700 break-all">
                      {qrUrl}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopyQrUrl}
                      className="cf-btn-secondary text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedQr ? "Copied Link" : "Copy Reporting URL"}
                    </button>
                    <Link
                      to={`/student/report?locationId=${encodeURIComponent(
                        selectedQrLoc.locationId
                      )}&wing=${encodeURIComponent(
                        selectedQrLoc.wing
                      )}&type=${encodeURIComponent(
                        selectedQrLoc.locationType
                      )}`}
                      className="cf-btn-primary text-xs"
                    >
                      Test Pre-filled Route
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-[4px] border border-slate-200 bg-slate-50 p-6 text-center">
              {selectedQrLoc ? (
                <>
                  <div className="bg-white p-4 rounded-[4px] border border-slate-200 shadow-subtle">
                    <QRCodeSVG value={qrUrl} size={164} level="M" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-navy-900">
                    NMIET CampusFix QR
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {selectedQrLoc.locationName}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Select an active location to preview its QR code.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
