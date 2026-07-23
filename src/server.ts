import "dotenv/config";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import path from "node:path";
import { cwd } from "node:process";

// Create a Server
const PORT = Number(process.env.PORT ?? 5000);
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/public", express.static(path.join(cwd(), "public")));

// Cors Policy
app.use(
  cors({
    origin: (origin, callback) => {
      const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((origin) => origin.trim());

      // Allow all origins in development mode
      if (process.env.NODE_ENV === "development") {
        callback(null, true);
      } else {
        // Allow only specified origins in production mode
        if (origin && ALLOWED_ORIGINS.includes(origin)) {
          callback(null, origin);
        } else if (origin === undefined) {
          callback(null, origin);
        } else {
          // Reject all other origins in production mode
          callback(
            new Error(
              "🔐 CORS: Nice try, but nope. You are not in our guest list. 🥺"
            )
          );
        }
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: false,
  })
);

// Routes
app.get("/health", (_: Request, res: Response) => {
  return res.json({ message: "Server is running" });
});

// Favicon (Static File)
app.get("/favicon.ico", (_: Request, res: Response) => {
  return res.sendFile(path.join(cwd(), "public/favicon.ico"));
});

// Not Found
app.use((req: Request, _: Response, next: NextFunction) => {
  return next(`404::[${req.method}]: NOT ALLOWED > ${req.url}`);
});

// Start Server with Retry Logic
const maxRetries = 5;
let retries = 0;

(async function startServer(port: number) {
  app
    .listen(port, async () => {
      // Connect to DB
      //   await dbConnect();

      // Database Seeding
      //   if (config.IS_PROD) await seed_all();

      console.log(`Server is running > http://localhost:${PORT}`);
    })
    .on("error", (error: any) => {
      if (error.code === "EADDRINUSE" && retries < maxRetries) {
        retries++;
        console.log(
          `Port ${port} is in use. Retrying (${retries}/${maxRetries})...`
        );

        // Retry after 1 second
        setTimeout(() => startServer(port + 1), 1000);
      } else {
        console.error("Error starting the server:", error);
      }
    });
})(PORT);
