import axios from "axios";

const verify = async () => {
  try {
    const response = await axios.get("http://localhost:8000/auth/check", {
      withCredentials: true,
    });
    return response.data;
  } catch (error) {
    console.log(error);
    return false;
  }
};

export { verify };