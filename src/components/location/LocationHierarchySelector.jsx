import { Building2, Check, Monitor, BookOpen, DoorOpen, Layers } from "lucide-react";
import {
  LOCATION_TYPES_BY_WING,
  WINGS,
  WING_METADATA
} from "../../constants/campus.js";

const TYPE_ICONS = {
  "Computer Laboratories": Monitor,
  Library: BookOpen,
  Classrooms: DoorOpen,
  "Other Areas": Layers
};

export function LocationHierarchySelector({
  locations = [],
  wing,
  locationType,
  locationId,
  onSelectWing,
  onSelectLocationType,
  onSelectLocation,
  disabled = false
}) {
  const availableTypes = wing ? LOCATION_TYPES_BY_WING[wing] || [] : [];
  const configuredLocations = locations.filter(
    (loc) =>
      loc.isActive !== false &&
      loc.wing === wing &&
      loc.locationType === locationType
  );

  return (
    <div className="space-y-6">
      {/* Step 1: Wing */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span id="wing-group-label" className="cf-label mb-0">
            1. Select NMIET Wing <span className="text-red-600" aria-hidden="true">*</span>
          </span>
          <span className="text-xs text-slate-500">Authoritative campus zone</span>
        </div>
        <div
          role="group"
          aria-labelledby="wing-group-label"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {WINGS.map((w) => {
            const meta = WING_METADATA[w];
            const selected = wing === w;
            return (
              <button
                key={w}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onSelectWing(w)}
                className={`text-left p-4 rounded-lg border transition relative ${
                  selected
                    ? "border-navy-900 bg-navy-900/[0.03] ring-2 ring-navy-900/15"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Building2 className="h-4 w-4 text-navy-800" aria-hidden="true" />
                    {w}
                  </span>
                  {selected ? (
                    <span className="h-5 w-5 rounded-full bg-navy-900 text-white flex items-center justify-center">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">{meta?.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Location Type */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span id="loc-type-group-label" className="cf-label mb-0">
            2. Select Location Type <span className="text-red-600" aria-hidden="true">*</span>
          </span>
          {wing === "C Wing" ? (
            <span className="text-xs text-teal-700 font-medium">
              Includes C Wing Library
            </span>
          ) : null}
        </div>
        {!wing ? (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            Select a campus wing above to view its verified facility types.
          </div>
        ) : (
          <div
            role="group"
            aria-labelledby="loc-type-group-label"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {availableTypes.map((type) => {
              const Icon = TYPE_ICONS[type] || Layers;
              const selected = locationType === type;
              return (
                <button
                  key={type}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => onSelectLocationType(type)}
                  className={`flex items-center justify-between p-3.5 rounded-lg border text-left transition ${
                    selected
                      ? "border-brand-600 bg-blue-50/60 ring-2 ring-brand-600/15"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`h-8 w-8 rounded-md flex items-center justify-center ${
                        selected
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-medium text-slate-900">
                      {type}
                    </span>
                  </div>
                  {selected ? (
                    <Check className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: Configured Location */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="configured-location" className="cf-label mb-0">
            3. Select Configured Location <span className="text-red-600">*</span>
          </label>
          <span className="text-xs text-slate-500">
            {configuredLocations.length} verified{" "}
            {configuredLocations.length === 1 ? "entry" : "entries"}
          </span>
        </div>
        {!wing || !locationType ? (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            Select both wing and location type to choose a configured campus location.
          </div>
        ) : (
          <select
            id="configured-location"
            value={locationId}
            disabled={disabled}
            onChange={(e) => {
              const chosen = configuredLocations.find(
                (l) => l.locationId === e.target.value
              );
              if (chosen) onSelectLocation(chosen);
            }}
            className="cf-input"
          >
            <option value="">Select configured location...</option>
            {configuredLocations.map((loc) => (
              <option key={loc.locationId} value={loc.locationId}>
                {loc.locationName}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
