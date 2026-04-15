const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
  userId: String,
  amount: Number,
  category: String,
  type: String, // income or expense
  source: {
    type: String,
    default: "manual",
  },
  description: {
    type: String,
    default: "",
  },
  merchant: {
    type: String,
    default: "",
  },
  rawText: {
    type: String,
    default: "",
  },
  notes: {
    type: String,
    default: "",
  },
  date: Date
});

module.exports = mongoose.model("Transaction", transactionSchema);
