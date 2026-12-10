import { useState } from "react";
import toast from "react-hot-toast";
import { createTask } from "../../../../../hooks/useTask";
import { RequiredStar } from "../../../RequiredStar/RequiredStar";

// Allows letters, numbers & special characters — but NOT only numbers
const ONLY_NUMBERS_REGEX = /^[0-9\s]+$/;

const AddTaskPopUp = ({ handleAdd, cancelBtnCallBack }) => {

    const [taskname, setTaskname] = useState("");

    const handleTaskAdd = async (event) => {
        event.preventDefault();

        const trimmedName = taskname.trim();

        if (!trimmedName) {
            return toast.error("Please Enter Task Name");
        }

        if (ONLY_NUMBERS_REGEX.test(trimmedName)) {
            return toast.error("Task Name cannot contain only numbers");
        }

        const taskData = {
            name: trimmedName,
        };

        toast.loading("Creating Task....");
        const data = await createTask(taskData);
        toast.dismiss();
        if (data?.success) {
            toast.success(data.message);
            handleAdd();
        } else {
            toast.error(data?.error || "Failed to create task");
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
                <div className="modal-dialog modal-md">
                    <div className="modal-content taskbar p-3" style={{ width: '160%', height: '330px', padding: '3rem', marginLeft: '-8rem' }}>
                        <div className="modal-header pt-0">
                            <h5 className="card-title fw-bold" id="exampleModalLongTitle">
                                Create New Task
                            </h5>
                            <button
                                onClick={cancelBtnCallBack}
                                type="button"
                                className="close px-3"
                                style={{ marginLeft: "auto" }}
                            >
                                <span aria-hidden="true">&times;</span>
                            </button>
                        </div>

                        <div className="modal-body">
                            <form onSubmit={handleTaskAdd}>
                                <div className="row">
                                    <div className="col-12">
                                        <div className="mb-3">
                                            <label
                                                htmlFor="taskname"
                                                className="form-label label_text"
                                            >
                                                Task Name <RequiredStar />
                                            </label>

                                            <textarea
                                                maxLength={200}
                                                value={taskname}
                                                onChange={(e) => setTaskname(e.target.value)}
                                                className="form-control rounded-0"
                                                id="taskname"
                                                placeholder="Enter a Task Name...."
                                                required
                                            ></textarea>
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-12 pt-3 mt-2">
                                            <button
                                                type="submit"
                                                className="w-80 btn addbtn rounded-0 add_button   m-2 px-4"
                                            >
                                                Add
                                            </button>
                                            <button
                                                type="button"
                                                onClick={cancelBtnCallBack}
                                                className="w-80  btn addbtn rounded-0 Cancel_button m-2 px-4"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AddTaskPopUp;