export const getErrorMessage = (err) => {
  if (err.code === "ERR_NETWORK") {
    return "Can't reach the server. Check your internet and try again.";
  }
  return err.response?.data?.message || err.message || "Something went wrong";
};