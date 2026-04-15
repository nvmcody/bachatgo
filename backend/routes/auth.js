const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcrypt");
const auth = require("../middleware/auth");

// SIGNUP
router.post("/signup", async (req, res) => {
  const { name, email, password, occupationType, monthlyIncome, annualIncome, budgetPreference, savingsGoalRate } = req.body;

  console.log("SIGNUP DATA:", req.body); // 🔥 DEBUG

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  const hashed = await bcrypt.hash(password, 10);

  const user = new User({
    name,
    email,
    password: hashed,
    occupationType,
    monthlyIncome,
    annualIncome,
    budgetPreference,
    savingsGoalRate,
  });

  await user.save();

  res.json({ message: "User created" });
});

// LOGIN
const jwt = require("jsonwebtoken");

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  console.log("LOGIN DATA:", req.body); // 👈 DEBUG

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "User not found" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Wrong password" });

  const token = jwt.sign(
    { id: user._id },
    "secret123",
    { expiresIn: "1d" }
  );

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      occupationType: user.occupationType,
      monthlyIncome: user.monthlyIncome,
      annualIncome: user.annualIncome,
      budgetPreference: user.budgetPreference,
      savingsGoalRate: user.savingsGoalRate,
    }
  });
});

router.get("/me", auth, async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(user);
});

router.put("/me", auth, async (req, res) => {
  const updates = {
    name: req.body.name,
    occupationType: req.body.occupationType,
    monthlyIncome: req.body.monthlyIncome,
    annualIncome: req.body.annualIncome,
    budgetPreference: req.body.budgetPreference,
    savingsGoalRate: req.body.savingsGoalRate,
  };

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
  }).select("-password");

  res.json(user);
});

module.exports = router;
