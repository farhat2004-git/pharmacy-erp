import "dotenv/config";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(port, () => {
  console.log(`[api] Pharmacy ERP API listening on http://localhost:${port}`);
  console.log(`[api] Swagger docs at http://localhost:${port}/api/docs`);
});
