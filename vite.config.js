import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dotenv from "dotenv";
import classifyHandler from "./api/classify.js";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

function attachClassifyMiddleware(middlewares) {
  middlewares.use("/api/classify", async (req, res, next) => {
    if (req.url !== "/" && req.url !== "") return next();

    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", async () => {
      const rawBody = Buffer.concat(chunks).toString("utf8");
      req.body = rawBody;

      const expressLikeRes = {
        statusCode: 200,
        status(code) {
          this.statusCode = code;
          res.statusCode = code;
          return this;
        },
        json(payload) {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(payload));
          return this;
        },
        end(data) {
          res.end(data);
          return this;
        }
      };

      try {
        await classifyHandler(req, expressLikeRes);
      } catch (error) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error: error?.message || "Internal local API error"
          })
        );
      }
    });
  });
}

function localApiMiddleware() {
  return {
    name: "campusfix-local-api",
    configureServer(server) {
      attachClassifyMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachClassifyMiddleware(server.middlewares);
    }
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddleware()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          firebase: [
            "firebase/app",
            "firebase/auth",
            "firebase/firestore",
            "firebase/storage"
          ],
          charts: ["recharts"]
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
