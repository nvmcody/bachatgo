require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(express.json({ limit: "20mb" }));
app.use(cors());

const authRoutes = require("./routes/auth");
const transactionRoutes = require("./routes/transactions");
const budgetRoutes = require("./routes/budgets");

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);

app.use((err, req, res, next) => {
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({
      message: "The uploaded statement payload is too large. Try a smaller image or fewer PDF pages.",
    });
  }

  if (err) {
    console.error("Server error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }

  next();
});

mongoose.connect("mongodb://127.0.0.1:27017/bachatgo")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
