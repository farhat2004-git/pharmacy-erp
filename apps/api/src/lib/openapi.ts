export const openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: "Pharmacy ERP API",
    version: "1.0.0",
    description:
      "REST API for the Pharmacy ERP system: medicines, inventory, sales (FEFO), purchases, refills, notifications, reports.",
  },
  servers: [{ url: "/api" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/auth/login": {
      post: {
        summary: "Login",
        security: [],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { email: { type: "string" }, password: { type: "string" } },
                required: ["email", "password"],
              },
            },
          },
        },
        responses: { "200": { description: "OK" } },
      },
    },
    "/medicines": {
      get: { summary: "List medicines", responses: { "200": { description: "OK" } } },
      post: { summary: "Create medicine", responses: { "201": { description: "Created" } } },
    },
    "/inventory/low-stock": {
      get: { summary: "Low stock medicines", responses: { "200": { description: "OK" } } },
    },
    "/inventory/expiry": {
      get: { summary: "Expiry buckets (expired/critical/warning/safe)", responses: { "200": { description: "OK" } } },
    },
    "/sales": {
      post: {
        summary: "Create a sale (FEFO batch allocation, generates refill records)",
        responses: { "201": { description: "Created" } },
      },
    },
    "/purchases": {
      post: { summary: "Create a purchase (creates batches, increases stock)", responses: { "201": { description: "Created" } } },
    },
    "/refills/upcoming": {
      get: { summary: "Upcoming refills within 14 days", responses: { "200": { description: "OK" } } },
    },
    "/reports/sales": { get: { summary: "Sales report", responses: { "200": { description: "OK" } } } },
    "/dashboard/summary": { get: { summary: "Dashboard KPIs", responses: { "200": { description: "OK" } } } },
  },
};
