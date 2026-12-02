import axios from "axios";
import toast from "react-hot-toast";

const baseUrl = process.env.REACT_APP_API_URL;
const url = baseUrl + "/api/account";

// Get all accounts with filters
const getAccounts = async (page, limit, filters = {}, searchTerm = "") => {
    try {
        const params = {
            page,
            limit,
            ...(filters.invoiceStatus && { invoiceStatus: filters.invoiceStatus }),
            ...(filters.followUpDue && { followUpDue: filters.followUpDue }),
            // ✅ Follow-Up page: server removes Paid accounts so each page = 20 rows
            ...(filters.excludePaid && { excludePaid: 'true' }),
            ...(searchTerm && { search: searchTerm }),
        };
        
        const response = await axios.get(url, {
            params,
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Get account by project ID
const getAccountByProject = async (projectId) => {
    try {
        const response = await axios.get(`${url}/project/${projectId}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Update account actions
const updateAccountActions = async (accountId, updateData) => {
    try {
        const response = await axios.put(
            `${url}/${accountId}`,
            updateData,
            {
                headers: { 
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    'Content-Type': 'application/json'
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
                timeout: 120000,
            }
        );
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Convert to invoice
const convertToInvoice = async (accountId, invoiceData) => {
    try {
        const response = await axios.post(
            `${url}/${accountId}/convert-to-invoice`,
            invoiceData,
            {
                headers: { 
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    'Content-Type': 'application/json'
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
                timeout: 120000,
            }
        );
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Add follow-up
const addFollowUp = async (accountId, followUpData) => {
    try {
        const response = await axios.post(
            `${url}/${accountId}/follow-up`,
            followUpData,
            {
                headers: { 
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Get follow-up alerts
const getFollowUpAlerts = async () => {
    try {
        const response = await axios.get(`${url}/alerts`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Get account statistics
const getAccountStats = async () => {
    try {
        const response = await axios.get(`${url}/stats`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// Sync account with project
const syncWithProject = async (projectId) => {
    try {
        const response = await axios.put(
            `${url}/sync/${projectId}`,
            {},
            {
                headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
            }
        );
        return response.data;
    } catch (error) {
        console.error(error);
        return error.response?.data;
    }
};

// ✅ NEW — Download Follow-Up accounts as Excel (respects current filter + search)
const exportFollowUpAccounts = async (filters = {}, searchTerm = "") => {
    try {
        const params = {
            ...(filters.followUpDue && { followUpDue: filters.followUpDue }),
            ...(searchTerm && { search: searchTerm }),
        };

        const response = await axios.get(`${url}/export/follow-up`, {
            params,
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
            responseType: "blob",
            timeout: 120000,
        });

        const disposition = response.headers["content-disposition"] || "";
        const match = disposition.match(/filename="?([^";]+)"?/i);
        const fileName = match
            ? match[1]
            : `Account_FollowUp_${new Date().toISOString().slice(0, 10)}.xlsx`;

        const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = blobUrl;
        link.setAttribute("download", fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);

        return { success: true, fileName };
    } catch (error) {
        console.error(error);
        // error body comes back as a Blob because of responseType: 'blob'
        let message = "Failed to export Excel";
        const data = error.response?.data;
        if (data instanceof Blob) {
            try {
                const parsed = JSON.parse(await data.text());
                message = parsed.error || parsed.message || message;
            } catch { /* not JSON */ }
        }
        return { success: false, error: message };
    }
};

export {
    exportFollowUpAccounts,
    getAccounts,
    getAccountByProject,
    updateAccountActions,
    convertToInvoice,
    addFollowUp,
    getFollowUpAlerts,
    getAccountStats,
    syncWithProject
};