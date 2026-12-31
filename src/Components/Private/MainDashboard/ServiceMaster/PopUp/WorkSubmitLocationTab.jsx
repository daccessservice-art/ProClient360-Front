import { useState, useEffect, useCallback, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getTrackedEngineers, getWorkSubmissions } from "../../../../../hooks/useLocation";

const DEFAULT_CENTER = [18.5204, 73.8567]; // Pune

const STATUS_COLORS = {
  Completed: "#2e7d32",
  Inprogress: "#1565c0",
  Pending: "#ef6c00",
  Stuck: "#c62828",
};
const colorOf = (status) => STATUS_COLORS[status] || "#616161";

const todayIST = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      })
    : "—";

const numberIcon = (number, color) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;width:30px;height:30px;border-radius:50%;border:3px solid #fff;
      box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;
      font-weight:600;font-size:12px;">${number}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });

const hasLocation = (s) => s.location?.lat != null && s.location?.lng != null;
const mapsLink = (l) => `https://www.google.com/maps?q=${l.lat},${l.lng}`;
const addressText = (l) => l.address || `${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`;

const MapMover = ({ items, focus }) => {
  const map = useMap();

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    const points = items.filter(hasLocation).map((s) => [s.location.lat, s.location.lng]);
    if (points.length === 1) map.setView(points[0], 16);
    else if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
  }, [items, map]);

  useEffect(() => {
    if (focus) map.setView(focus, 17);
  }, [focus, map]);

  return null;
};

/**
 * Where the engineer was when he submitted the work form.
 * props:
 *  - focusService: { _id, label } → all submits of that service. Not given → day-wise list.
 */
const WorkSubmitLocationTab = ({ focusService = null }) => {
  const serviceId = focusService?._id || "";

  const [engineers, setEngineers] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState(todayIST());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [focus, setFocus] = useState(null);
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    if (!serviceId && !date) return;
    const current = ++requestNo.current;
    setLoading(true);
    setError("");
    const data = await getWorkSubmissions(
      serviceId ? { serviceId } : { date, ...(employeeId && { employeeId }) }
    );
    if (current !== requestNo.current) return; // a newer filter was selected
    setLoading(false);
    setFocus(null);
    setItems(data?.success ? data.submissions || [] : []);
    if (!data?.success) setError(data?.error || "Failed to load work submissions");
  }, [serviceId, employeeId, date]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (serviceId) return;
    getTrackedEngineers().then((data) => setEngineers(data?.engineers || []));
  }, [serviceId]);

  return (
    <>
      <div className="row g-2 align-items-center mb-2">
        {serviceId ? (
          <div className="col">
            <strong>{focusService.label || "Selected service"}</strong>
            <span className="small text-muted ms-2">All work submits of this service</span>
          </div>
        ) : (
          <>
            <div className="col-12 col-md-4">
              <select
                className="form-select"
                aria-label="Engineer"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
              >
                <option value="">All engineers</option>
                {engineers.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
              </select>
            </div>
            <div className="col-8 col-md-3">
              <input
                type="date"
                className="form-control"
                aria-label="Date"
                value={date}
                max={todayIST()}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </>
        )}
        <div className="col-auto">
          <button type="button" className="btn btn-outline-secondary" onClick={load} disabled={loading} title="Refresh">
            <i className="fa-solid fa-rotate"></i>
          </button>
        </div>
      </div>

      <div className="row">
        <div className="col-12 col-lg-4" style={{ maxHeight: "60vh", overflowY: "auto" }}>
          {loading && <div className="text-muted small py-3">Loading...</div>}
          {!loading && error && <div className="alert alert-danger py-2 small">{error}</div>}
          {!loading && !error && items.length === 0 && (
            <div className="text-muted small py-3">
              {serviceId ? "No work submitted for this service yet." : "No work submitted on this day."}
            </div>
          )}

          {!loading && items.map((s, i) => (
            <div
              key={s._id}
              className="border rounded p-2 mb-2 small"
              style={{ cursor: hasLocation(s) ? "pointer" : "default" }}
              onClick={() => hasLocation(s) && setFocus([s.location.lat, s.location.lng])}
            >
              <div className="d-flex justify-content-between">
                <strong>{i + 1}. {s.engineerName || "—"}</strong>
                <span className="fw-bold" style={{ color: colorOf(s.status) }}>{s.status}</span>
              </div>
              <div className="text-muted">Submitted: {formatDateTime(s.submittedAt)}</div>
              {!serviceId && <div>{[s.customerName, s.product].filter(Boolean).join(" · ") || "—"}</div>}
              {s.action && <div className="text-break">{s.action}</div>}
              {hasLocation(s) ? (
                <div className="mt-1 text-break">
                  <i className="fa-solid fa-location-dot text-danger me-1"></i>
                  {addressText(s.location)}
                  {s.location.source === "tracking" && (
                    <div className="text-muted">
                      From live tracking, {formatDateTime(s.location.capturedAt)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-1 text-muted">Location not available</div>
              )}
            </div>
          ))}
        </div>

        <div className="col-12 col-lg-8">
          <MapContainer center={DEFAULT_CENTER} zoom={11} style={{ height: "60vh", width: "100%", borderRadius: 6 }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapMover items={items} focus={focus} />
            {items.map((s, i) => hasLocation(s) && (
              <Marker
                key={s._id}
                position={[s.location.lat, s.location.lng]}
                icon={numberIcon(i + 1, colorOf(s.status))}
              >
                <Popup>
                  <strong>{s.engineerName}</strong> ({s.status})
                  <br />Submitted: {formatDateTime(s.submittedAt)}
                  <br />{addressText(s.location)}
                  {s.location.accuracy != null && <><br />GPS accuracy: {Math.round(s.location.accuracy)} m</>}
                  <br />
                  <a href={mapsLink(s.location)} target="_blank" rel="noreferrer">Open in Google Maps</a>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </>
  );
};

export default WorkSubmitLocationTab;