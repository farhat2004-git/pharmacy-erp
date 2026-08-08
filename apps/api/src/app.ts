import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { ok } from "@pharmacy-erp/shared";

import { authRouter } from "./routes/auth.routes.js";
import { medicineRouter } from "./routes/medicine.routes.js";
import { inventoryRouter } from "./routes/inventory.routes.js";
import { supplierRouter } from "./routes/supplier.routes.js";
import { customerRouter } from "./routes/customer.routes.js";
import { purchaseRouter } from "./routes/purchase.routes.js";
import { saleRouter } from "./routes/sale.routes.js";
import { refillRouter } from "./routes/refill.routes.js";
import { notificationRouter } from "./routes/notification.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { reportRouter } from "./routes/report.routes.js";
import { auditRouter } from "./routes/audit.routes.js";
import { userRouter } from "./routes/user.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { openApiSpec } from "./lib/openapi.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  const allowedOrigins = [process.env.APP_URL, "http://localhost:5173", "http://localhost:55173"].filter(Boolean) as string[];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(cookieParser());
  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500 });
  app.use("/api", limiter);

  app.get("/health", (_req, res) => res.json(ok({ status: "healthy" })));

  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use("/api/auth", authRouter);
  app.use("/api/medicines", medicineRouter);
  app.use("/api/inventory", inventoryRouter);
  app.use("/api/suppliers", supplierRouter);
  app.use("/api/customers", customerRouter);
  app.use("/api/purchases", purchaseRouter);
  app.use("/api/sales", saleRouter);
  app.use("/api/refills", refillRouter);
  app.use("/api/notifications", notificationRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/reports", reportRouter);
  app.use("/api/audit-logs", auditRouter);
  app.use("/api/users", userRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
