import Transaction from "../models/Transaction.js";

export const getTransactions = async (req, res) => {
  try {
    const t = await Transaction.find().sort({ date: -1 }).populate("byUser", "name email");
    res.json(t);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
