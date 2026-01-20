require("dotenv").config(); 
const mongoose = require("mongoose");
const express = require('express');
const http = require('http');
const routes = require("./routes/index");
const cors = require("cors");

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("db connected...");
    const app = configureApp();
    createServer(app);
  } catch (err) {
    console.error("Failed to connect to MongoDB or start server:", err);
    process.exit(1);
  }
}

const createServer = (app) => {
  const server = http.createServer(app);
  const PORT = process.env.PORT;
  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

const configureApp = () => {
  const app = express();
  app.use(cors());          // Middleware to allow CORS
  app.use(express.json());  // Middleware to parse JSON requests
  app.use("/api", routes);  // Middleware to configure routes
  return app;
}

startServer();