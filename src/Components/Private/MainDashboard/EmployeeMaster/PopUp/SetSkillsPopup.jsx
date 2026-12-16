// ✅ NEW: HR adds skills to an employee and rates each one from 1 to 10
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { getSkillList, updateEmployeeSkills } from "../../../../../hooks/useEmployees";

const MAX_SKILLS = 30;

// 1–3 Beginner, 4–6 Intermediate, 7–8 Advanced, 9–10 Expert
export const skillLevel = (rating) => {
  const r = Number(rating) || 0;
  if (r >= 9) return { label: "Expert", className: "bg-success" };
  if (r >= 7) return { label: "Advanced", className: "bg-primary" };
  if (r >= 4) return { label: "Intermediate", className: "bg-warning text-dark" };
  return { label: "Beginner", className: "bg-secondary" };
};

const cleanName = (name) => String(name || "").replace(/\s+/g, " ").trim();

const SetSkillsPopup = ({ employee, handleClose }) => {
  const [rows, setRows] = useState(() =>
    (employee?.skills || []).map((s) => ({
      name: s.name,
      rating: s.rating,
      notes: s.notes || "",
    }))
  );
  const [companySkills, setCompanySkills] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const data = await getSkillList();
      if (data?.success) setCompanySkills(data.skills || []);
    };
    load();
  }, []);

  const usedNames = useMemo(
    () => new Set(rows.map((r) => cleanName(r.name).toLowerCase())),
    [rows]
  );

  // quick-add chips: skills other employees already have
  const quickAdd = companySkills
    .filter((s) => !usedNames.has(cleanName(s.name).toLowerCase()))
    .slice(0, 15);

  const updateRow = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };

  const addRow = (name = "") => {
    if (rows.length >= MAX_SKILLS) {
      return toast.error(`Maximum ${MAX_SKILLS} skills allowed`);
    }
    setRows((prev) => [...prev, { name, rating: 5, notes: "" }]);
  };

  const removeRow = (index) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const cleaned = rows
      .map((r) => ({ ...r, name: cleanName(r.name), rating: Number(r.rating), notes: (r.notes || "").trim() }))
      .filter((r) => r.name);

    const seen = new Set();
    for (const r of cleaned) {
      const key = r.name.toLowerCase();
      if (seen.has(key)) return toast.error(`"${r.name}" is added twice`);
      seen.add(key);
      if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 10) {
        return toast.error(`Rating for "${r.name}" must be from 1 to 10`);
      }
    }

    setSaving(true);
    const toastId = toast.loading("Saving skills...");
    const data = await updateEmployeeSkills(employee._id, cleaned);
    toast.dismiss(toastId);
    setSaving(false);

    if (data?.success) {
      toast.success(data.message || "Skills saved");
      handleClose(true); // true = refresh the list
    } else {
      toast.error(data?.error || "Skills not saved");
    }
  };

  return (
    <div
      className="modal fade show"
      style={{ display: "flex", alignItems: "center", backgroundColor: "#00000090" }}
    >
      <div className="modal-dialog modal-lg" style={{ minWidth: "55%" }}>
        <div className="modal-content p-3">
          <form onSubmit={handleSave}>
            <div className="modal-header pt-0">
              <h5 className="card-title fw-bold">
                Skills — {employee?.name}
                <div className="small text-muted fw-normal mt-1">
                  Rate each skill from 1 to 10. These ratings help suggest the right employee for tickets, services and tasks.
                </div>
              </h5>
              <button
                onClick={() => handleClose(false)}
                type="button"
                className="close px-3"
                style={{ marginLeft: "auto" }}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            <div className="modal-body">
              <div className="modal_body_height">
                {/* rating guide */}
                <div className="d-flex flex-wrap gap-2 mb-3 small">
                  <span className="badge bg-secondary">1–3 Beginner</span>
                  <span className="badge bg-warning text-dark">4–6 Intermediate</span>
                  <span className="badge bg-primary">7–8 Advanced</span>
                  <span className="badge bg-success">9–10 Expert</span>
                </div>

                {rows.length === 0 && (
                  <div className="text-center text-muted border rounded py-4 mb-3">
                    No skills added yet. Click <b>Add Skill</b> or pick one below.
                  </div>
                )}

                {rows.map((row, index) => {
                  const level = skillLevel(row.rating);
                  return (
                    <div className="row g-2 align-items-center border rounded mx-0 mb-2 p-2" key={index}>
                      <div className="col-12 col-lg-4">
                        <label className="form-label label_text mb-1">Skill</label>
                        <input
                          type="text"
                          list="company-skill-list"
                          maxLength={60}
                          value={row.name}
                          onChange={(e) => updateRow(index, "name", e.target.value)}
                          className="form-control rounded-0"
                          placeholder="eg. CCTV Installation"
                          required
                        />
                      </div>

                      <div className="col-9 col-lg-4">
                        <label className="form-label label_text mb-1 d-flex justify-content-between">
                          <span>Rating</span>
                          <span>
                            <b>{row.rating}</b>/10{" "}
                            <span className={`badge ${level.className}`}>{level.label}</span>
                          </span>
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          step="1"
                          value={row.rating}
                          onChange={(e) => updateRow(index, "rating", Number(e.target.value))}
                          className="form-range"
                          aria-label={`Rating for ${row.name || "skill"}`}
                        />
                      </div>

                      <div className="col-12 col-lg-3 order-3 order-lg-2">
                        <label className="form-label label_text mb-1">Notes (optional)</label>
                        <input
                          type="text"
                          maxLength={200}
                          value={row.notes}
                          onChange={(e) => updateRow(index, "notes", e.target.value)}
                          className="form-control rounded-0"
                          placeholder="eg. Hikvision certified"
                        />
                      </div>

                      <div className="col-3 col-lg-1 text-end order-2 order-lg-3">
                        <button
                          type="button"
                          className="btn btn-link text-danger p-0 mt-3"
                          onClick={() => removeRow(index)}
                          title="Remove skill"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  );
                })}

                <datalist id="company-skill-list">
                  {companySkills.map((s) => (
                    <option key={s.key} value={s.name} />
                  ))}
                </datalist>

                <button type="button" className="btn btn-outline-dark btn-sm rounded-0 mt-1" onClick={() => addRow()}>
                  <i className="fa-solid fa-plus"></i> Add Skill
                </button>

                {quickAdd.length > 0 && (
                  <div className="mt-3">
                    <div className="small text-muted mb-1">Skills used in your company (click to add):</div>
                    <div className="d-flex flex-wrap gap-1">
                      {quickAdd.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          className="btn btn-light border btn-sm rounded-pill"
                          onClick={() => addRow(s.name)}
                        >
                          + {s.name} <span className="text-muted">({s.employees})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="row">
                  <div className="col-12 pt-3 mt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="w-80 btn addbtn rounded-0 add_button m-2 px-4"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClose(false)}
                      className="w-80 btn addbtn rounded-0 Cancel_button m-2 px-4"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SetSkillsPopup;