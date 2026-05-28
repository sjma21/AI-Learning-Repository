// Load `.env` before any other imports that read process.env (e.g. openrouter.client).
import "dotenv/config";

import express from "express";
import path from "path";
import { fileURLToPath }
  from "url";

import chatRoutes from "./src/routes/chat.route.js";

const app = express();

const PORT =
  process.env.PORT || 3000;

const __filename =
  fileURLToPath(import.meta.url);

const __dirname =
  path.dirname(__filename);

app.use(express.json());

app.use(
  express.static(path.join(__dirname, "src/public"))
);

app.use("/api", chatRoutes);

app.listen(PORT, () => {

  console.log(
    `Server running on http://localhost:${PORT}`
  );
});