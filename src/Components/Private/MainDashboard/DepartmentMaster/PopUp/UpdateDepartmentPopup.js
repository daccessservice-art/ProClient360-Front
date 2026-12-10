import { useState } from "react";
import toast from "react-hot-toast";
import { updateDepartment } from "../../../../../hooks/useDepartment";
import { RequiredStar } from "../../../RequiredStar/RequiredStar";

// Allows letters, numbers & special characters — but NOT only numbers
const ONLY_NUMBERS_REGEX = /^[0-9\s]+$/;

const UpdateDepartmentPopup = ({ handleUpdate, selectedDep }) => {

    const [department, setDepartment] = useState(selectedDep);

    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setDepartment((prevDepartment) => ({
            ...prevDepartment,
            [name]: value
        }));
    };

    const handleDepartmentUpdate = async (event) => {
        event.preventDefault();

        const trimmedName = (department?.name || "").trim();

        if (!trimmedName) {
            return toast.error("Please Enter Department Name");
        }
        if (ONLY_NUMBERS_REGEX.test(trimmedName)) {
            return toast.error("Department Name cannot contain only numbers");
        }

        try {
            toast.loading("Updating Department.....");
            const data = await updateDepartment({ _id: department._id, name: trimmedName });
            toast.dismiss();
            if (data?.success) {
                toast.success(data.message);
                handleUpdate();
            } else {
                toast.error(data?.error || "Failed to update department");
            }
        } catch (error) {
            toast.dismiss();
            toast.error("Failed to update department");
        }
    };

    return (
        <>
            <div className="modal fade show" style={{ display: "flex", alignItems: 'center', backgroundColor: "#00000090" }}>
                <div className="modal-dialog modal-lg">
                    <div className="modal-content department p-3" style={{ width: '121%', height: '330px', padding: '3rem' }}>
                        <form onSubmit={handleDepartmentUpdate}>
                            <div className="modal-header pt-0">
                                <h5 className="card-title fw-bold" id="exampleModalLongTitle">
                                    Update Department
                                </h5>
                                <button onClick={() => handleUpdate()} type="button" className="close px-3" style={{ marginLeft: "auto" }}>
                                    <span aria-hidden="true">&times;</span>
                                </button>
                            </div>
                            <div className="modal-body">
                                <div className="row ">
                                    <div className="col-12">
                                        <div className="mb-3">
                                            <label htmlFor="name" className="form-label label_text">
                                                Department Name <RequiredStar />
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control rounded-0"
                                                id="name"
                                                placeholder="Enter a Department Name...."
                                                maxLength={50}
                                                name="name"
                                                onChange={handleInputChange}
                                                value={department?.name || ""}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-12 pt-3 mt-2">
                                            <button
                                                type="submit"
                                                className="w-80 btn addbtn rounded-0 add_button   m-2 px-4"
                                            >
                                                Update
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleUpdate()}
                                                className="w-80  btn addbtn rounded-0 Cancel_button m-2 px-4"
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
}

export default UpdateDepartmentPopup;