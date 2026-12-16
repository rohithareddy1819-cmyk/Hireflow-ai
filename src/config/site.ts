export const SITE_CONFIG = {
  name: "HireFlow AI",
  tagline: "Recruit Smarter. Hire Faster. Let AI Handle the Busywork.",
  description:
    "Multi-tenant AI recruitment automation platform powered by modular Gemini agents and Supabase Row Level Security.",
  routes: {
    home: "/",
    login: "/login",
    signup: "/signup",
    forgotPassword: "/forgot-password",
    privacy: "/privacy",
    terms: "/terms",
    dashboard: "/dashboard",
  },
} as const;

