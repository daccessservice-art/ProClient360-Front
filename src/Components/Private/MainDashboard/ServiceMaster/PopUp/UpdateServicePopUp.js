import { useState, useEffect, useCallback } from "react";
import { getEmployees } from "../../../../../hooks/useEmployees";
import useUpdateService from "../../../../../hooks/service/useUpdateService";
import { toInputDateTime, inputToISO } from "../../../../../utils/dateTime";
import toast from "react-hot-toast";
import { RequiredStar } from "../../../RequiredStar/RequiredStar";
import Select from "react-select";

const PAGE_SIZE = 10;

const UpdateServicePopup = ({ handleUpdate, selectedService, closePopUp }) => {
  const [service, setService] = useState(selectedService || {});

  // Employee dropdown state
  const [empOptions, setEmpOptions] = useState([]);
  const [empPage, setEmpPage] = useState(1);
  const [empHasMore, setEmpHasMore] = useState(true);
  const [empLoading, setEmpLoading] = useState(false);
  const [empSearch, setEmpSearch] = useState("");

  const [selectedEmployee, setSelectedEmployee] = useState(
    selectedService?.allotTo?.[0] || null
  );

  const { loading: updateLoading } = useUpdateService();

  const loadEmployees = useCallback(async (page, search) => {
    if (empLoading || !empHasMore) return;
    setEmpLoading(true);
    const data = await getEmployees(page, PAGE_SIZE, search);

    if (data.error) {
      setEmpLoading(false);
      return;
    }

    const newOpts = (data.employees || []).map((e) => ({
      value: e._id,
      label: e.name,
      employee: e,
    }));
    setEmpOptions((prev) => (page === 1 ? newOpts : [...prev, ...newOpts]));
    setEmpHasMore(newOpts.length === PAGE_SIZE);
    setEmpLoading(false);
    setEmpPage(page + 1);
  }, [empLoading, empHasMore]);

  useEffect(() => {
    setEmpPage(1);
    setEmpHasMore(true);
    setEmpOptions([]);
    loadEmployees(1, empSearch);
    // eslint-disable-next-line
  }, [empSearch]);

  useEffect(() => {
    setService(selectedService || {});
    setSelectedEmployee(selectedService?.allotTo?.[0] || null);
  }, [selectedService]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setService((prev) => ({ ...prev, [name]: value }));
  };

  // datetime-local -> ISO (keeps the TIME, not only the date)
  const handleAllotmentChange = (event) => {
    const value = event.target.value;
    setService((prev) => ({
      ...prev,
      allotmentDate: value ? inputToISO(value) : "",
    }));
  };

  const handleSelectChange = (selectedOption) => {
    if (selectedOption) {
      const newEmployee = selectedOption.employee;
      setSelectedEmployee(newEmployee);
      setService((prev) => ({ ...prev, allotTo: [newEmployee] }));
    } else {
      setSelectedEmployee(null);
      setService((prev) => ({ ...prev, allotTo: [] }));
    }
  };

  // Parent (handleUpdateSubmit) does the API call + toast + close.
  // Calling updateService here too caused a double update.
  const handleServiceUpdate = (event) => {
    event.preventDefault();
    if (!service.allotmentDate) return toast.error("Please select Allotment Date & Time");
    if (!selectedEmployee) return toast.error("Please select an employee");
    handleUpdate(service._id, service);
  };

  return (
    <form onSubmit={handleServiceUpdate}>
      <div
        className="modal fade show"
        style={{ display: "flex", alignItems: "center", backgroundColor: "#00000090" }}
      >
        <div className="modal-dialog modal-lg">
          <div className="modal-content p-3">
            <div className="modal-header pt-0">
              <h5 className="card-title fw-bold">Update Service</h5>
              <button
                onClick={closePopUp}
                type="button"
                className="close px-3"
                style={{ marginLeft: "auto" }}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="row modal_body_height">
                <div className="col-12 col-lg-6 mt-2">
                  <div className="mb-3">
                    <label htmlFor="serviceType" className="form-label label_text">
                      Service Type <RequiredStar />
                    </label>
                    <select
                      className="form-select rounded-0"
                      id="serviceType"
                      name="serviceType"
                      value={service.serviceType || ""}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Service Type</option>
                      <option value="AMC">AMC</option>
                      <option value="One Time">One Time</option>
                      <option value="Warranty">Warranty</option>
                    </select>
                  </div>
                </div>

                <div className="col-12 col-lg-6 mt-2">
                  <div className="mb-3">
                    <label htmlFor="priority" className="form-label label_text">
                      Priority <RequiredStar />
                    </label>
                    <select
                      className="form-select rounded-0"
                      id="priority"
                      name="priority"
                      value={service.priority || ""}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Priority</option>
                      <option value="High">High</option>
                      <option value="Medium">Mid</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="col-12 col-lg-6 mt-2">
                  <div className="mb-3">
                    <label htmlFor="allotmentDate" className="form-label label_text">
                      Allotment Date & Time <RequiredStar />
                    </label>
                    <input
                      onChange={handleAllotmentChange}
                      value={toInputDateTime(service?.allotmentDate)}
                      type="datetime-local"
                      className="form-control rounded-0"
                      id="allotmentDate"
                      name="allotmentDate"
                      required
                    />
                  </div>
                </div>

                <div className="col-12 col-lg-6 mt-2">
                  <div className="mb-3">
                    <label htmlFor="employeeSelect" className="form-label label_text">
                      Allocated to <RequiredStar />
                    </label>
                    <Select
                      options={empOptions}
                      value={
                        empOptions.find(
                          (o) => selectedEmployee && selectedEmployee._id === o.value
                        ) ||
                        (selectedEmployee
                          ? { value: selectedEmployee._id, label: selectedEmployee.name, employee: selectedEmployee }
                          : null)
                      }
                      onChange={handleSelectChange}
                      onInputChange={(val) => setEmpSearch(val)}
                      onMenuScrollToBottom={() => loadEmployees(empPage, empSearch)}
                      isLoading={empLoading}
                      placeholder="Search and select employee..."
                      noOptionsMessage={() => (empLoading ? "Loading..." : "No employees")}
                      isClearable
                    />
                  </div>
                  {selectedEmployee && (
                    <div>
                      <span>{selectedEmployee.name}</span>
                      <button
                        className="btn btn-outline-danger btn-sm ms-2"
                        onClick={() => handleSelectChange(null)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div className="col-12 col-lg-6 mt-2">
                  <div className="mb-3">
                    <label htmlFor="workMode" className="form-label label_text">
                      Workmode <RequiredStar />
                    </label>
                    <select
                      className="form-select rounded-0"
                      id="workMode"
                      name="workMode"
                      value={service.workMode || ""}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Workmode</option>
                      <option value="Onsite">Onsite</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                </div>

                <div className="row">
                  <div className="col-12 pt-3 mt-2">
                    <button
                      type="submit"
                      disabled={updateLoading}
                      className="w-80 btn addbtn rounded-0 add_button m-2 px-4"
                    >
                      {updateLoading ? "Submitting..." : "Update"}
                    </button>
                    <button
                      type="button"
                      onClick={closePopUp}
                      className="w-80 btn addbtn rounded-0 Cancel_button m-2 px-4"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default UpdateServicePopup;