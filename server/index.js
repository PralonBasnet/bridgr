require("dotenv").config();
const express = require("express");
const cors = require("cors");
const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

// Allow the React app on another port to call this server.
app.use(cors());

// Read JSON sent by the client into req.body.
app.use(express.json());

// Connect the route files to their URLs.
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5000;

// Start the server.
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
