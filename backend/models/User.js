const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  occupationType: {
    type: String,
    default: "unspecified",
  },
  monthlyIncome: {
    type: Number,
    default: 0,
  },
  annualIncome: {
    type: Number,
    default: 0,
  },
  budgetPreference: {
    type: String,
    default: "monthly",
  },
  savingsGoalRate: {
    type: Number,
    default: 20,
  },
});

module.exports = mongoose.model("User", userSchema);
