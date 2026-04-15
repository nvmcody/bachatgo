const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  period: {
    type: String,
    enum: ["weekly", "monthly", "quarterly", "yearly", "custom"],
    default: "monthly",
  },
  startDate: {
    type: Date,
    default: Date.now,
  },
  endDate: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model("Budget", budgetSchema);
