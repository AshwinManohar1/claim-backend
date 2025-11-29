import express, { Request, Response } from "express";
import dotenv from "dotenv";
import adjudicationRouter from "./routes/adjudication";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({
    success: true,
    message: "Service is healthy",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api", adjudicationRouter);

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: any) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: err.message,
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

