import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: String,
    qtyChange: Number,
    byUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);
