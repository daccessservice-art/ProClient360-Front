import toast from "react-hot-toast";
import { updateTask } from "../../../../../hooks/useTask";
import { useState } from "react";
import { RequiredStar } from "../../../RequiredStar/RequiredStar";

// Allows letters, numbers & special characters — but NOT only numbers
const ONLY_NUMBERS_REGEX = /^[0-9\s]+$/;

const UpdateTaskPopUp = ({ handleUpdate, selectedTask }) => {

  const [task, setTask] = useState(selectedTask);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setTask((prevTask) => ({ ...prevTask, [name]: value }));
  };

  const handleTaskUpdate = async (e) => {
    e.preventDefault();

    const trimmedName = (task?.name || "").trim();

    if (!trimmedName) {
      toast.error("Task Name is required");
      return;
    }

    if (ONLY_NUMBERS_REGEX.test(trimmedName)) {
      toast.error("Task Name cannot contain only numbers");
      return;
    }

    try {
      toast.loading("Updating Task...");
      const data = await updateTask(task._id, { name: trimmedName });
      toast.dismiss();
      if (data?.success) {
        toast.success(data.message);
        handleUpdate();
      } else {
        toast.error(data?.error || "Failed to update task");
      }
    } catch (error) {
      toast.dismiss();
      toast.error("Failed to update task");
    }
  };

  return (
    <>
      <div
        className="modal fade show"
        style={{
          display: "flex",
          alignItems: "center",
          backgroundColor: "#00000090",
        }}
      >
        <div className="modal-dialog modal-lg">
          <div className="modal-content taskbar p-3" style={{ width: '121%', height: '330px', padding: '3rem' }}>
            <form onSubmit={handleTaskUpdate}>
              <div className="modal-header pt-0">
                <h5 className="card-title fw-bold" id="exampleModalLongTitle">
                  Update Task
                </h5>
                <button
                  onClick={() => handleUpdate()}
                  type="button"
                  className="close px-3"
                  style={{ marginLeft: "auto" }}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>
              <div className="modal-body">
                <div className="row ">
                  <div className="col-12">
                    <div className="mb-3">
                      <label htmlFor="name" className="form-label label_text">
                        Task Name <RequiredStar />
                      </label>
                      <textarea
                        name="name"
                        maxLength={200}
                        placeholder="Update Task Name...."
                        value={task?.name || ""}
                        onChange={handleChange}
                        className="form-control rounded-0"
                        id="name"
                        required
                      ></textarea>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-12 pt-3 mt-2">
                      <button
                        type="submit"
                        className="w-80 btn addbtn rounded-0 add_button m-2 px-4"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdate()}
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
    </>
  );
};

export default UpdateTaskPopUp;