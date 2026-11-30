export const DEMO = {
  token: import.meta.env.VITE_DEMO_TOKEN || "",
  password: import.meta.env.VITE_DEMO_PASSWORD || "",
  admin: "admin.lumen@example.com",
  kitchen: "chef.lumen@example.com",
};

export const DEMO_ENABLED = import.meta.env.VITE_DEMO_ENABLED === "true";