import axios from 'axios';
import toast from 'react-hot-toast';

const baseUrl= process.env.REACT_APP_API_URL;
const url=baseUrl+"/api/employee";

const authHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem('token')}`
  }
});

const getEmployees = async (page, limit, search= null) => {
  try {
    const response = await axios.get(`${url}?q=${search}&page=${page}&limit=${limit}`,{
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });

    const data = response.data;

    return data;
  }
  catch (error) {
    console.error( error?.response?.data);
    return error?.response?.data;
  }
};

const getEmployee = async (id) => {
  try {
    // emp by department id
    const response = await axios.get(`${url}/${id}`,{
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = response.data;
    return data;

  } catch (error) {
    console.error(error.response.data);
    return error.response.data;
   }
};


const createEmployee = async (employeeData) => {
  try {
    const response = await axios.post(`${url}`, employeeData,{
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error(error.response.data);
    return error.response.data;
  }
};

const updateEmployee = async (updatedEmployeeData) => {
  try {
    const response = await axios.put(`${url}/${updatedEmployeeData._id}`, updatedEmployeeData,{
      headers: {
         Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = response.data;

    if (data.error) {
      console.error(data.error);
      return toast.error(data.error);
    }
    toast.success("Employee Updated sucessfully...");
    return data;
  } catch (error) {
    console.error(error);
    toast.error(error.response.data.error);
   }
};

const deleteEmployee = async (employeeId) => {
  try {
    const response = await axios.delete(`${url}/${employeeId}`,{
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error(error);
    return error.response.data;
  }
};

const getEmployeeDashboard = async () => {
  try {
    const response = await axios.get(`${url}/dashboard`,{
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = response.data;

    if (data.error) {
      console.error(data.error);
      return toast.error(data.error);
    }

    return data;
  }
  catch (error) {
    console.error(error);
    toast.error(error.response.data.error);  }
};

// ================= ✅ NEW: EMPLOYEE SKILLS =================

// HR saves full skill list of one employee: [{ name, rating (1-10), notes }]
const updateEmployeeSkills = async (employeeId, skills) => {
  try {
    const response = await axios.put(`${url}/${employeeId}/skills`, { skills }, authHeader());
    return response.data;
  } catch (error) {
    console.error(error);
    return error?.response?.data || { success: false, error: 'Skills not saved' };
  }
};

// all skills already used in the company (for suggestions)
const getSkillList = async () => {
  try {
    const response = await axios.get(`${url}/skills/list`, authHeader());
    return response.data;
  } catch (error) {
    console.error(error);
    return error?.response?.data || { success: false, error: 'Could not load skills' };
  }
};

// best employees for skills or for ticket / service / task text
// matchEmployeesBySkills({ skills: ['CCTV'] })  or  matchEmployeesBySkills({ text: 'camera issue' })
const matchEmployeesBySkills = async (payload) => {
  try {
    const response = await axios.post(`${url}/skills/match`, payload, authHeader());
    return response.data;
  } catch (error) {
    console.error(error);
    return error?.response?.data || { success: false, error: 'Could not match employees' };
  }
};


export {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeDashboard,
  updateEmployeeSkills,
  getSkillList,
  matchEmployeesBySkills,
};