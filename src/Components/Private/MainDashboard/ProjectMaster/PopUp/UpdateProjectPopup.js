import { useState, useEffect, useCallback, useContext } from "react";
import Select from "react-select";
import { getCustomers } from "../../../../../hooks/useCustomer";
import { updateProject } from "../../../../../hooks/useProjects";
import { formatDateforupdate } from "../../../../../utils/formatDate";
import toast from "react-hot-toast";
import { RequiredStar } from "../../../RequiredStar/RequiredStar";
import { getAddress } from "../../../../../hooks/usePincode";
import { UserContext } from "../../../../../context/UserContext";

const PAGE_SIZE = 15;

// ─── Single source of truth for categories ──────────────────────────
const PROJECT_CATEGORIES = [
    "Surveillance System",
    "CCTV System",
    "TA System",
    "Hajeri",
    "SmartFace",
    "ZKBioSecurity",
    "Access Control System",
    "Turnkey Project",
    "Alleviz",
    "CafeLive",
    "WorksJoy",
    "WorksJoy Blu",
    "Fire Alarm System",
    "Fire Hydrant System",
    "IDS",
    "AI Face Machines",
    "Entrance Automation",
    "Guard Tour System",
    "Home Automation",
    "IP PA and Communication System",
    "CRM",
    "KMS",
    "VMS",
    "PMS",
    "Boom Barrier System",
    "Tripod System",
    "Flap Barrier System",
    "EPBX System",
    "CMS",
    "Lift Eliviter System",
    "AV6",
    "Walky Talky System",
    "Device Management System",
    "VisionIQ",
    "CineMind",
    "Extracto",
    "Virtual Agent",
    "LAN Cabling Activity",
];

// Check if a category is a predefined one or custom
const isPredefinedCategory = (cat) => PROJECT_CATEGORIES.includes(cat);
// ────────────────────────────────────────────────────────────────────

const UpdateProjectPopup = ({ handleUpdate, selectedProject }) => {
    const { user } = useContext(UserContext);

    const designationName = user?.designation || "";
    const isProjectCoordinator =
        designationName.trim().toLowerCase() === "project coordinator";

    const [loading, setLoading] = useState(false);
    const [retention, setRetention] = useState(0);

    const [custOptions, setCustOptions] = useState([]);

    // ✅ NEW: Adhoc project → customer name typed manually (optional)
    const [isAdhoc, setIsAdhoc] = useState(Boolean(selectedProject?.isAdhoc));
    const [adhocCustomerName, setAdhocCustomerName] = useState(
        selectedProject?.adhocCustomerName || ""
    );

    const [selectedCustomer, setSelectedCustomer] = useState(
        selectedProject?.custId && !selectedProject?.isAdhoc // ✅ CHANGED
            ? {
                  value: selectedProject.custId._id,
                  label: selectedProject.custId.custName,
              }
            : null
    );
    const [custPage, setCustPage] = useState(1);
    const [custHasMore, setCustHasMore] = useState(true);
    const [custLoading, setCustLoading] = useState(false);
    const [custSearch, setCustSearch] = useState("");

    // ─── Category states ─────────────────────────────────────────────
    const [isCustomCategory, setIsCustomCategory] = useState(() => {
        // If the existing category is NOT in the predefined list, it's custom
        if (selectedProject?.category) {
            return !isPredefinedCategory(selectedProject.category);
        }
        return false;
    });
    const [customCategory, setCustomCategory] = useState(() => {
        if (
            selectedProject?.category &&
            !isPredefinedCategory(selectedProject.category)
        ) {
            return selectedProject.category;
        }
        return "";
    });
    // ─────────────────────────────────────────────────────────────────

    const [projects, setProjects] = useState({
        ...selectedProject,
        purchaseOrderDate: selectedProject?.purchaseOrderDate,
        startDate: selectedProject?.startDate,
        endDate: selectedProject?.endDate,
        // ✅ NEW
        actualCompletionDate: selectedProject?.actualCompletionDate || "",
        completionCertificate: selectedProject?.completionCertificate || "",
        warrantyCertificate: selectedProject?.warrantyCertificate || "",
        warrantyStartDate: selectedProject?.warrantyStartDate || "",
        warrantyMonths: selectedProject?.warrantyMonths || "",
        retentionDays: selectedProject?.retentionDays || 0,
        // If category is predefined, store it; if custom, store empty (we use customCategory)
        category: isPredefinedCategory(selectedProject?.category)
            ? selectedProject.category
            : "",
    });

    const [address, setAddress] = useState({
        add: selectedProject?.Address?.add || "",
        city: selectedProject?.Address?.city || "",
        state: selectedProject?.Address?.state || "",
        country: selectedProject?.Address?.country || "",
        pincode: selectedProject?.Address?.pincode || "",
    });

    // ─── Get final category value ───────────────────────────────────
    const getFinalCategory = () => {
        if (isCustomCategory) {
            return customCategory.trim();
        }
        return projects.category;
    };

    useEffect(() => {
        const fetchData = async () => {
            const data = await getAddress(address.pincode);
            if (data && data !== "Error") {
                setAddress((prev) => ({
                    ...prev,
                    state: data.state || "",
                    city: data.city || "",
                    country: data.country || "",
                }));
            }
        };
        if (address.pincode && String(address.pincode).length === 6)
            fetchData();
    }, [address.pincode]);

    const loadCustomers = useCallback(
        async (page, search) => {
            if (custLoading || !custHasMore) return;
            setCustLoading(true);
            const data = await getCustomers(page, PAGE_SIZE, search);
            if (data.error) {
                toast.error(data.error || "Failed to load customers");
                setCustLoading(false);
                return;
            }
            const newOpts = (data.customers || []).map((c) => ({
                value: c._id,
                label: c.custName,
            }));
            setCustOptions((prev) =>
                page === 1 ? newOpts : [...prev, ...newOpts]
            );
            setCustHasMore(newOpts.length === PAGE_SIZE);
            setCustLoading(false);
            setCustPage(page + 1);
        },
        [custLoading, custHasMore]
    );

    useEffect(() => {
        setCustPage(1);
        setCustHasMore(true);
        setCustOptions([]);
        loadCustomers(1, custSearch);
    }, [custSearch]);

    useEffect(() => {
        const retentionValue =
            100 -
            (Number(projects.advancePay || 0) +
                Number(projects.payAgainstDelivery || 0) +
                Number(projects.payAfterCompletion || 0));
        if (retentionValue >= 0) {
            setRetention(retentionValue);
            setProjects((prev) => ({ ...prev, retention: retentionValue }));
        } else {
            toast.error("The total percentage cannot exceed 100%.");
            setRetention(0);
            setProjects((prev) => ({ ...prev, retention: 0 }));
        }
    }, [
        projects.advancePay,
        projects.payAgainstDelivery,
        projects.payAfterCompletion,
    ]);

    const coordinatorAllowedFields = [
        "projectStatus",
        "completeLevel",
        "startDate",
        "endDate",
        "actualCompletionDate", // ✅ NEW
        "completionCertificate",
        "warrantyCertificate",
        "warrantyStartDate",
        "warrantyMonths",
    ];

    // ─── Category Change Handler ────────────────────────────────────
    const handleCategoryChange = (e) => {
        if (isProjectCoordinator) return;
        const value = e.target.value;
        if (value === "__other__") {
            setIsCustomCategory(true);
            setProjects((prev) => ({ ...prev, category: "" }));
            setCustomCategory("");
        } else {
            setIsCustomCategory(false);
            setProjects((prev) => ({ ...prev, category: value }));
            setCustomCategory("");
        }
    };
    // ────────────────────────────────────────────────────────────────

    const handleChange = (event) => {
        const { name, value } = event.target;

        if (
            isProjectCoordinator &&
            !coordinatorAllowedFields.includes(name)
        )
            return;

        if (name === "purchaseOrderValue") {
            // ✅ keep decimals (paise) — max 12 digits + 2 decimals
            const v = String(value);
            if (!/^\d{0,12}(\.\d{0,2})?$/.test(v)) return;
            setProjects((prev) => ({ ...prev, purchaseOrderValue: v }));
            return;
        }

        if (name === "completeLevel") {
            const numericValue = value.replace(/\D/g, "");
            if (numericValue.length > 10) return;
            setProjects((prev) => ({ ...prev, completeLevel: numericValue }));
            return;
        }

        if (name === "purchaseOrderNo") {
            if (value.length > 200) return;
            setProjects((prev) => ({ ...prev, [name]: value }));
            return;
        }

        if (name === "custId") {
            setSelectedCustomer({
                value: value,
                label: event.target.options[event.target.selectedIndex].text,
            });
            setProjects((prev) => ({ ...prev, custId: { _id: value } }));
            return;
        }

        if (name === "projectStatus") {
            setProjects((prev) => ({
                ...prev,
                projectStatus: value,
                completeLevel:
                    value === "Completed" ? "100" : prev.completeLevel,
            }));
            return;
        }

        if (
            name === "completionCertificate" ||
            name === "warrantyCertificate"
        ) {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setProjects((prev) => ({
                        ...prev,
                        [name]: reader.result,
                    }));
                };
                reader.readAsDataURL(file);
            }
            return;
        }

        setProjects((prev) => ({ ...prev, [name]: value }));
    };

    const handleAddressChange = (e) => {
        if (isProjectCoordinator) return;
        const { name, value } = e.target;
        if (["city", "state", "country"].includes(name)) {
            setAddress({
                ...address,
                [name]: value.replace(/[^a-zA-Z\s]/g, ""),
            });
        } else if (name === "pincode") {
            const numericValue = value.replace(/\D/g, "");
            if (numericValue.length > 6) return;
            setAddress({ ...address, [name]: numericValue });
        } else {
            setAddress({ ...address, [name]: value });
        }
    };

    const handleProjectUpdate = async (event) => {
        event.preventDefault();
        setLoading(true);

        const finalCategory = getFinalCategory();

        const updatedProject = {
            ...projects,
            category: finalCategory, // ─── USE FINAL CATEGORY
            custId: isAdhoc ? null : selectedCustomer?.value, // ✅ CHANGED
            isAdhoc, // ✅ NEW
            adhocCustomerName: isAdhoc ? adhocCustomerName.trim() : "", // ✅ NEW
            retention: retention,
            Address: { ...address },
            warrantyMonths: projects.warrantyMonths
                ? parseInt(projects.warrantyMonths)
                : 0,
            retentionDays: projects.retentionDays || 0,
        };

        if (isProjectCoordinator) {
            if (
                !updatedProject.projectStatus ||
                !updatedProject.startDate ||
                !updatedProject.endDate
            ) {
                setLoading(false);
                return toast.error("Please fill all required fields");
            }
        } else {
            if (
                !updatedProject.name ||
                (!isAdhoc && !selectedCustomer) || // ✅ CHANGED
                !updatedProject.purchaseOrderDate ||
                !updatedProject.purchaseOrderNo ||
                !updatedProject.purchaseOrderValue ||
                !finalCategory ||
                !updatedProject.startDate ||
                !updatedProject.endDate ||
                updatedProject.advancePay === "" ||
                updatedProject.advancePay === null ||
                updatedProject.advancePay === undefined ||
                updatedProject.payAgainstDelivery === "" ||
                updatedProject.payAgainstDelivery === null ||
                updatedProject.payAgainstDelivery === undefined ||
                updatedProject.payAfterCompletion === "" ||
                updatedProject.payAfterCompletion === null ||
                updatedProject.payAfterCompletion === undefined
            ) {
                setLoading(false);
                return toast.error("Please fill all required fields");
            }
        }

        // ─── Custom category validation ──────────────────────────────
         
        if (!isProjectCoordinator) {
            const fail = (msg) => {
                setLoading(false);
                toast.error(msg);
            };
            const pin = String(address.pincode || "");

            if (!/[A-Za-z]/.test(updatedProject.name))
                return fail("Product name cannot be only numbers or symbols");
            if (!pin) return fail("Pincode is mandatory");
            if (!/^[1-9]\d{5}$/.test(pin))
                return fail("Please enter a valid 6-digit pincode");

            if (pin !== String(selectedProject?.Address?.pincode || "")) {
                const result = await getAddress(pin).catch(() => null);
                if (!result || result === "Error" || !result.state)
                    return fail("Invalid pincode, no address found");
            }
        }

        if (isCustomCategory && (!finalCategory || finalCategory.length < 2)) {
            setLoading(false);
            return toast.error(
                "Custom category must be at least 2 characters"
            );
        }
        if (finalCategory && finalCategory.length > 200) {
            setLoading(false);
            return toast.error("Category cannot exceed 200 characters");
        }
        // ────────────────────────────────────────────────────────────

        if (updatedProject.projectStatus === "Completed") {
            if (!updatedProject.completionCertificate) {
                setLoading(false);
                return toast.error(
                    "Completion Certificate is required for completed projects"
                );
            }
            if (!updatedProject.warrantyStartDate) {
                setLoading(false);
                return toast.error(
                    "Warranty Start Date is required for completed projects"
                );
            }
            if (
                !updatedProject.warrantyMonths ||
                updatedProject.warrantyMonths == 0
            ) {
                setLoading(false);
                return toast.error(
                    "Warranty Duration is required and must be greater than 0"
                );
            }
        }

        if (!isProjectCoordinator) {
            if (
                Number(updatedProject.advancePay) +
                    Number(updatedProject.payAgainstDelivery) +
                    Number(updatedProject.payAfterCompletion) >
                100
            ) {
                setLoading(false);
                return toast.error(
                    "Sum of Advance Payment, Pay Against Delivery, and Pay After Completion cannot exceed 100%"
                );
            }

            if (Number(updatedProject.retention) > 10) {
                setLoading(false);
                return toast.error(
                    "Retention cannot be more than 10%."
                );
            }
        }

        if (updatedProject.startDate > updatedProject.endDate) {
            setLoading(false);
            return toast.error(
                "Start Date cannot be greater than End Date"
            );
        }

        // ✅ NEW: actual completion date validation
        if (
            updatedProject.actualCompletionDate &&
            new Date(updatedProject.actualCompletionDate) <
                new Date(updatedProject.startDate)
        ) {
            setLoading(false);
            return toast.error(
                "Actual Completion Date cannot be before Start Date"
            );
        }

        try {
            toast.loading("Updating Project...");
            const data = await updateProject(updatedProject);
            toast.dismiss();
            if (data.success) {
                toast.success(data.message);
                handleUpdate();
            } else {
                toast.error(data.error);
            }
        } catch (error) {
            toast.dismiss();
            toast.error(error?.message || "Failed to update project");
        } finally {
            setLoading(false);
        }
    };

    const viewFile = (fileType) => {
        const fileUrl = projects[fileType];
        if (!fileUrl) {
            toast.error("No file available");
            return;
        }
        if (fileUrl.startsWith("data:")) {
            const newWindow = window.open();
            newWindow.document.write(
                `<html><head><title>File Preview</title></head><body style="margin:0;overflow:hidden"><iframe src="${fileUrl}" style="border:0;top:0;left:0;bottom:0;right:0;width:100%;height:100%;" allowfullscreen></iframe></body></html>`
            );
        } else {
            window.open(fileUrl, "_blank");
        }
    };

    const formattedPurchaseOrderDate = formatDateforupdate(
        projects?.purchaseOrderDate
    );
    const formattedStartDate = formatDateforupdate(projects?.startDate);
    const formattedEndDate = formatDateforupdate(projects?.endDate);
    // ✅ NEW
    const formattedActualCompletionDate = projects?.actualCompletionDate
        ? formatDateforupdate(projects.actualCompletionDate)
        : "";
    const formattedWarrantyStartDate = formatDateforupdate(
        projects?.warrantyStartDate
    );

    const lockedStyle = {
        backgroundColor: "#e9ecef",
        cursor: "not-allowed",
        opacity: 0.75,
        pointerEvents: "none",
        userSelect: "none",
    };

    return (
        <form onSubmit={handleProjectUpdate}>
            <div
                className="modal fade show"
                style={{
                    display: "flex",
                    alignItems: "center",
                    backgroundColor: "#00000090",
                }}
            >
                <div className="modal-dialog modal-lg">
                    <div className="modal-content p-3">
                        <div className="modal-header pt-0">
                            <h5 className="card-title fw-bold">
                                Update Project
                                {isProjectCoordinator && (
                                    <span
                                        className="badge bg-warning text-dark ms-2"
                                        style={{ fontSize: "11px" }}
                                    >
                                        Limited Edit Access
                                    </span>
                                )}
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
                            <div className="row modal_body_height">
                                {/* Customer Name */}
                                <div className="col-12">
                                    {/* ✅ NEW: Adhoc Project checkbox */}
                                    <div className="form-check mb-2">
                                        <input
                                            type="checkbox"
                                            className="form-check-input"
                                            id="isAdhocUpdate"
                                            checked={isAdhoc}
                                            onChange={(e) =>
                                                setIsAdhoc(e.target.checked)
                                            }
                                            disabled={isProjectCoordinator}
                                        />
                                        <label
                                            htmlFor="isAdhocUpdate"
                                            className="form-check-label"
                                        >
                                            Adhoc Project
                                        </label>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Customer Name{" "}
                                            {!isAdhoc && <RequiredStar />}
                                        </label>
                                        {isProjectCoordinator ? (
                                            <input
                                                type="text"
                                                className="form-control rounded-0"
                                                value={
                                                    isAdhoc
                                                        ? adhocCustomerName
                                                        : selectedCustomer?.label ||
                                                          ""
                                                }
                                                readOnly
                                                style={lockedStyle}
                                            />
                                        ) : isAdhoc ? (
                                            // ✅ NEW: manual customer name
                                            <input
                                                type="text"
                                                className="form-control rounded-0"
                                                maxLength={200}
                                                placeholder="Type customer name (optional)..."
                                                value={adhocCustomerName}
                                                onChange={(e) =>
                                                    setAdhocCustomerName(
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        ) : (
                                            <Select
                                                options={custOptions}
                                                value={selectedCustomer}
                                                onChange={(opt) => {
                                                    setSelectedCustomer(opt);
                                                    setProjects((prev) => ({
                                                        ...prev,
                                                        custId: {
                                                            _id: opt?.value,
                                                            custName:
                                                                opt?.label,
                                                        },
                                                    }));
                                                }}
                                                onInputChange={(val) =>
                                                    setCustSearch(val)
                                                }
                                                onMenuScrollToBottom={() =>
                                                    loadCustomers(
                                                        custPage,
                                                        custSearch
                                                    )
                                                }
                                                isLoading={custLoading}
                                                placeholder="Search and select customer..."
                                                noOptionsMessage={() =>
                                                    custLoading
                                                        ? "Loading..."
                                                        : "No customers"
                                                }
                                                closeMenuOnSelect={true}
                                            />
                                        )}
                                    </div>
                                </div>

                                {/* Project Name */}
                                <div className="col-12 mb-3">
                                    <label className="form-label label_text">
                                        Project Name <RequiredStar />
                                    </label>
                                    <textarea
                                        className="form-control rounded-0"
                                        name="name"
                                        onChange={handleChange}
                                        maxLength={1000}
                                        placeholder="Update Project Name...."
                                        value={projects.name}
                                        readOnly={isProjectCoordinator}
                                        style={
                                            isProjectCoordinator
                                                ? lockedStyle
                                                : {}
                                        }
                                    />
                                </div>

                                {/* Project Status */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <label className="form-label label_text">
                                        Project Status <RequiredStar />
                                    </label>
                                    <select
                                        className="form-select rounded-0"
                                        name="projectStatus"
                                        onChange={handleChange}
                                        value={projects?.projectStatus}
                                    >
                                        <option value="Upcoming">
                                            Upcoming
                                        </option>
                                        <option value="Inprocess">
                                            Inprocess
                                        </option>
                                        <option value="Completed">
                                            Completed
                                        </option>
                                    </select>
                                </div>

                                {/* Completion Level */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Completion level <RequiredStar />
                                        </label>
                                        <input
                                            onChange={handleChange}
                                            value={projects?.completeLevel}
                                            name="completeLevel"
                                            type="text"
                                            placeholder="Update Completion level...."
                                            inputMode="numeric"
                                            maxLength="3"
                                            className="form-control rounded-0"
                                            required
                                            disabled={
                                                projects?.projectStatus ===
                                                "Completed"
                                            }
                                        />
                                    </div>
                                </div>

                                {/* Purchase Order Date */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Purchase Order Date{" "}
                                            <RequiredStar />
                                        </label>
                                        <input
                                            onChange={handleChange}
                                            value={formattedPurchaseOrderDate}
                                            name="purchaseOrderDate"
                                            type="date"
                                            className="form-control rounded-0"
                                            readOnly={isProjectCoordinator}
                                            style={
                                                isProjectCoordinator
                                                    ? lockedStyle
                                                    : {}
                                            }
                                        />
                                    </div>
                                </div>

                                {/* Purchase Order Number */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Purchase Order Number{" "}
                                            <RequiredStar />
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control rounded-0"
                                            name="purchaseOrderNo"
                                            placeholder="Purchase Order Number...."
                                            maxLength={200}
                                            value={projects?.purchaseOrderNo}
                                            onChange={handleChange}
                                            readOnly={isProjectCoordinator}
                                            style={
                                                isProjectCoordinator
                                                    ? lockedStyle
                                                    : {}
                                            }
                                        />
                                    </div>
                                </div>

                                {/* Purchase Order Value */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Purchase Order Value (Rs/USD){" "}
                                            <RequiredStar />
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            maxLength="15"
                                            className="form-control rounded-0"
                                            name="purchaseOrderValue"
                                            placeholder="Update Order Value...."
                                            onChange={handleChange}
                                            value={projects?.purchaseOrderValue}
                                            readOnly={isProjectCoordinator}
                                            style={
                                                isProjectCoordinator
                                                    ? lockedStyle
                                                    : {}
                                            }
                                        />
                                    </div>
                                </div>

                                {/* ─── CATEGORY WITH "OTHER" OPTION ─── */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Category of Project{" "}
                                            <RequiredStar />
                                        </label>
                                        {!isCustomCategory ? (
                                            <select
                                                className="form-select rounded-0"
                                                name="category"
                                                onChange={handleCategoryChange}
                                                value={projects.category}
                                                disabled={isProjectCoordinator}
                                                style={
                                                    isProjectCoordinator
                                                        ? lockedStyle
                                                        : {}
                                                }
                                            >
                                                <option value="">
                                                    -- Select Category Name --
                                                </option>
                                                {PROJECT_CATEGORIES.map(
                                                    (cat) => (
                                                        <option
                                                            key={cat}
                                                            value={cat}
                                                        >
                                                            {cat}
                                                        </option>
                                                    )
                                                )}
                                                <option value="__other__">
                                                    ── Other (Enter Manually) ──
                                                </option>
                                            </select>
                                        ) : (
                                            <div className="d-flex gap-2">
                                                <input
                                                    type="text"
                                                    className="form-control rounded-0"
                                                    placeholder="Type custom category name..."
                                                    value={customCategory}
                                                    onChange={(e) =>
                                                        setCustomCategory(
                                                            e.target.value
                                                        )
                                                    }
                                                    maxLength={200}
                                                    autoFocus
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-secondary btn-sm"
                                                    style={{
                                                        minWidth: "80px",
                                                        whiteSpace: "nowrap",
                                                    }}
                                                    onClick={() => {
                                                        setIsCustomCategory(
                                                            false
                                                        );
                                                        setCustomCategory("");
                                                        setProjects(
                                                            (prev) => ({
                                                                ...prev,
                                                                category: "",
                                                            })
                                                        );
                                                    }}
                                                    title="Back to list"
                                                    disabled={
                                                        isProjectCoordinator
                                                    }
                                                >
                                                    <i className="fa-solid fa-list me-1"></i>
                                                    List
                                                </button>
                                            </div>
                                        )}
                                        {isCustomCategory && (
                                            <small className="text-muted">
                                                Custom:{" "}
                                                <strong>
                                                    {customCategory ||
                                                        "(empty)"}
                                                </strong>
                                            </small>
                                        )}
                                    </div>
                                </div>
                                {/* ──────────────────────────────────── */}

                                {/* Project Start Date */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Project Start Date{" "}
                                            <RequiredStar />
                                        </label>
                                        <input
                                            onChange={handleChange}
                                            name="startDate"
                                            value={formattedStartDate}
                                            type="date"
                                            className="form-control rounded-0"
                                        />
                                    </div>
                                </div>

                                {/* Project End Date */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Project End Date{" "}
                                            <RequiredStar />
                                        </label>
                                        <input
                                            onChange={handleChange}
                                            value={formattedEndDate}
                                            type="date"
                                            name="endDate"
                                            className="form-control rounded-0"
                                        />
                                    </div>
                                </div>

                                {/* ✅ NEW: Actual Completion Date */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Actual Completion Date
                                        </label>
                                        <input
                                            onChange={handleChange}
                                            value={formattedActualCompletionDate}
                                            type="date"
                                            name="actualCompletionDate"
                                            className="form-control rounded-0"
                                        />
                                    </div>
                                </div>

                                {/* Project Completion Details */}
                                {projects?.projectStatus === "Completed" && (
                                    <div className="col-12 mt-4">
                                        <div className="row border bg-light mx-auto p-3">
                                            <div className="col-12 mb-3">
                                                <span className="SecondaryInfo fw-bold">
                                                    Project Completion Details
                                                </span>
                                            </div>
                                            <div className="col-12 col-lg-6 mt-2">
                                                <div className="mb-3">
                                                    <label className="form-label label_text">
                                                        Completion / Warranty
                                                        Certificate{" "}
                                                        <RequiredStar />
                                                    </label>
                                                    <input
                                                        type="file"
                                                        className="form-control rounded-0"
                                                        name="completionCertificate"
                                                        onChange={handleChange}
                                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                    />
                                                    {projects.completionCertificate && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary btn-sm mt-2"
                                                            onClick={() =>
                                                                viewFile(
                                                                    "completionCertificate"
                                                                )
                                                            }
                                                        >
                                                            View Current File
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="col-12 col-lg-6 mt-2">
                                                <div className="mb-3">
                                                    <label className="form-label label_text">
                                                        HandOver Document
                                                    </label>
                                                    <input
                                                        type="file"
                                                        className="form-control rounded-0"
                                                        name="warrantyCertificate"
                                                        onChange={handleChange}
                                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                    />
                                                    {projects.warrantyCertificate && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary btn-sm mt-2"
                                                            onClick={() =>
                                                                viewFile(
                                                                    "warrantyCertificate"
                                                                )
                                                            }
                                                        >
                                                            View Current File
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="col-12 col-lg-6 mt-2">
                                                <div className="mb-3">
                                                    <label className="form-label label_text">
                                                        Warranty Start Date{" "}
                                                        <RequiredStar />
                                                    </label>
                                                    <input
                                                        onChange={handleChange}
                                                        value={
                                                            formattedWarrantyStartDate
                                                        }
                                                        type="date"
                                                        name="warrantyStartDate"
                                                        className="form-control rounded-0"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div className="col-12 col-lg-6 mt-2">
                                                <div className="mb-3">
                                                    <label className="form-label label_text">
                                                        Warranty Duration{" "}
                                                        <RequiredStar />
                                                    </label>
                                                    <select
                                                        className="form-select rounded-0"
                                                        name="warrantyMonths"
                                                        onChange={handleChange}
                                                        value={
                                                            projects?.warrantyMonths ||
                                                            ""
                                                        }
                                                    >
                                                        <option value="">
                                                            Select Duration
                                                        </option>
                                                        {Array.from(
                                                            {
                                                                length: 40,
                                                            },
                                                            (_, i) =>
                                                                (i + 1) * 3
                                                        ).map((month) => (
                                                            <option
                                                                key={month}
                                                                value={month}
                                                            >
                                                                {month} Months
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Payment Terms */}
                                <div className="col-12 mt-2">
                                    <div className="row border bg-gray mx-auto">
                                        <div className="col-10 mb-3">
                                            <span className="SecondaryInfo">
                                                Payment terms:
                                            </span>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <label className="form-label label_text">
                                                    Advance Payment{" "}
                                                    <RequiredStar />
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={3}
                                                    className="form-control rounded-0"
                                                    name="advancePay"
                                                    onChange={handleChange}
                                                    value={projects?.advancePay}
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <label className="form-label label_text">
                                                    Pay Against Delivery{" "}
                                                    <RequiredStar />
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={3}
                                                    className="form-control rounded-0"
                                                    name="payAgainstDelivery"
                                                    onChange={handleChange}
                                                    value={
                                                        projects?.payAgainstDelivery
                                                    }
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <label className="form-label label_text">
                                                    Pay After Completion{" "}
                                                    <RequiredStar />
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={3}
                                                    className="form-control rounded-0"
                                                    name="payAfterCompletion"
                                                    onChange={handleChange}
                                                    value={
                                                        projects?.payAfterCompletion
                                                    }
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <label className="form-label label_text">
                                                    Retention (%){" "}
                                                    <RequiredStar />
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control rounded-0"
                                                    name="retention"
                                                    value={retention}
                                                    readOnly
                                                    style={{
                                                        backgroundColor:
                                                            "#f8f9fa",
                                                    }}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <label className="form-label label_text">
                                                    Retention Days
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className="form-control rounded-0"
                                                    name="retentionDays"
                                                    onChange={handleChange}
                                                    value={
                                                        projects?.retentionDays ||
                                                        0
                                                    }
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Address */}
                                <div className="col-12 mt-2">
                                    <div className="row border mt-4 bg-gray mx-auto">
                                        <div className="col-12 mb-3">
                                            <span className="AddressInfo">
                                                Address <RequiredStar />
                                            </span>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength="6"
                                                    className="form-control rounded-0"
                                                    placeholder="Pincode"
                                                    name="pincode"
                                                    onChange={
                                                        handleAddressChange
                                                    }
                                                    value={address.pincode}
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <input
                                                    type="text"
                                                    className="form-control rounded-0"
                                                    placeholder="State"
                                                    name="state"
                                                    onChange={
                                                        handleAddressChange
                                                    }
                                                    value={address.state}
                                                    maxLength={50}
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <input
                                                    type="text"
                                                    className="form-control rounded-0"
                                                    placeholder="City"
                                                    name="city"
                                                    maxLength={50}
                                                    onChange={
                                                        handleAddressChange
                                                    }
                                                    value={address.city}
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 col-lg-6 mt-2">
                                            <div className="mb-3">
                                                <input
                                                    type="text"
                                                    className="form-control rounded-0"
                                                    placeholder="Country"
                                                    name="country"
                                                    maxLength={50}
                                                    onChange={
                                                        handleAddressChange
                                                    }
                                                    value={address.country}
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-12 mt-2">
                                            <div className="mb-3">
                                                <textarea
                                                    className="textarea_edit col-12"
                                                    name="add"
                                                    maxLength={500}
                                                    placeholder="House NO., Building Name, Road Name, Area, Colony"
                                                    onChange={
                                                        handleAddressChange
                                                    }
                                                    value={address.add}
                                                    rows="2"
                                                    readOnly={
                                                        isProjectCoordinator
                                                    }
                                                    style={
                                                        isProjectCoordinator
                                                            ? lockedStyle
                                                            : {}
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* PO Copy */}
                                <div className="col-12 col-lg-6 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Purchase Order Copy{" "}
                                            <RequiredStar />
                                        </label>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-outline-dark"
                                        onClick={() => viewFile("POCopy")}
                                    >
                                        View
                                    </button>
                                </div>

                                {/* Remark */}
                                <div className="col-12 mt-2">
                                    <div className="mb-3">
                                        <label className="form-label label_text">
                                            Remark
                                        </label>
                                        <textarea
                                            className="textarea_edit col-12"
                                            name="remark"
                                            onChange={handleChange}
                                            maxLength={1000}
                                            placeholder="Enter a Remark..."
                                            value={projects?.remark || ""}
                                            rows="2"
                                            readOnly={isProjectCoordinator}
                                            style={
                                                isProjectCoordinator
                                                    ? lockedStyle
                                                    : {}
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="col-12 pt-3 mt-2">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-80 btn addbtn rounded-0 add_button m-2 px-4"
                                        >
                                            {!loading
                                                ? "Update"
                                                : "Submitting..."}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleUpdate}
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

export default UpdateProjectPopup;