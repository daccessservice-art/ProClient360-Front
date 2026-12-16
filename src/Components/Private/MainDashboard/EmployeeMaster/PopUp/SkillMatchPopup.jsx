// ✅ NEW: "Find best employee" — type skills, or paste a ticket / service / task description,
// and see which employees fit best (based on HR skill ratings).
// Same API the future AI auto-suggestion will use: POST /api/employee/skills/match
import { useState } from "react";
import toast from "react-hot-toast";
import { matchEmployeesBySkills } from "../../../../../hooks/useEmployees";
import { skillLevel } from "./SetSkillsPopup";

const SkillMatchPopup = ({ handleClose }) => {
  const [mode, setMode] = useState("skills"); // "skills" | "text"
  const [skillsInput, setSkillsInput] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSearch = async (event) => {
    event.preventDefault();
    const payload = { limit: 10 };

    if (mode === "skills") {
      const skills = skillsInput.split(",").map((s) => s.trim()).filter(Boolean);
      if (skills.length === 0) return toast.error("Enter at least one skill");
      payload.skills = skills;
    } else {
      if (!text.trim()) return toast.error("Paste the ticket / task description");
      payload.text = text;
    }

    setLoading(true);
    const data = await matchEmployeesBySkills(payload);
    setLoading(false);

    if (data?.success) {
      setResult(data);
    } else {
      setResult(null);
      toast.error(data?.error || "Could not find employees");
    }
  };

  return (
    <div
      className="modal fade show"
      style={{ display: "flex", alignItems: "center", backgroundColor: "#00000090" }}
    >
      <div className="modal-dialog modal-lg" style={{ minWidth: "55%" }}>
        <div className="modal-content p-3">
          <div className="modal-header pt-0">
            <h5 className="card-title fw-bold">Find Best Employee by Skills</h5>
            <button onClick={handleClose} type="button" className="close px-3" style={{ marginLeft: "auto" }}>
              <span aria-hidden="true">&times;</span>
            </button>
          </div>

          <div className="modal-body">
            <div className="modal_body_height">
              <div className="btn-group mb-3" role="group">
                <button
                  type="button"
                  className={`btn btn-sm rounded-0 ${mode === "skills" ? "btn-dark" : "btn-outline-dark"}`}
                  onClick={() => { setMode("skills"); setResult(null); }}
                >
                  By skills
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-0 ${mode === "text" ? "btn-dark" : "btn-outline-dark"}`}
                  onClick={() => { setMode("text"); setResult(null); }}
                >
                  From ticket / task text
                </button>
              </div>

              <form onSubmit={handleSearch}>
                {mode === "skills" ? (
                  <input
                    type="text"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    className="form-control rounded-0"
                    placeholder="eg. CCTV, Networking, Biometric (comma separated)"
                  />
                ) : (
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="form-control rounded-0"
                    placeholder="Paste the ticket / service / task description here..."
                  />
                )}
                <button type="submit" disabled={loading} className="btn btn-dark btn-sm rounded-0 mt-2 px-4">
                  {loading ? "Searching..." : "Find"}
                </button>
              </form>

              {result && (
                <div className="mt-3">
                  {Array.isArray(result.detectedSkills) && (
                    <div className="small mb-2">
                      Skills found in text:{" "}
                      {result.detectedSkills.length ? (
                        result.detectedSkills.map((s) => (
                          <span key={s} className="badge bg-info text-dark me-1">{s}</span>
                        ))
                      ) : (
                        <span className="text-muted">none — add these skills to employees first, or search by skills.</span>
                      )}
                    </div>
                  )}

                  {result.suggestions?.length ? (
                    <div className="table-responsive">
                      <table className="table table-striped table-class">
                        <thead>
                          <tr className="th_border">
                            <th>#</th>
                            <th className="align_left_td">Employee</th>
                            <th>Match</th>
                            <th className="align_left_td">Why</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.suggestions.map((s, i) => (
                            <tr key={s.employeeId}>
                              <td>{i + 1}</td>
                              <td className="align_left_td">
                                <b>{s.name}</b>
                                <div className="small text-muted">
                                  {[s.department, s.designation].filter(Boolean).join(" · ")}
                                </div>
                              </td>
                              <td>
                                <b>{s.score}%</b>
                                <div className="small text-muted">{s.coverage}% skills</div>
                              </td>
                              <td className="align_left_td">
                                {s.matchedSkills.map((m) => (
                                  <span key={m.name} className={`badge ${skillLevel(m.rating).className} me-1 mb-1`}>
                                    {m.name} {m.rating}/10
                                  </span>
                                ))}
                                {s.missingSkills.length > 0 && (
                                  <div className="small text-danger">Missing: {s.missingSkills.join(", ")}</div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-muted text-center border rounded py-3">No matching employee found</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillMatchPopup;