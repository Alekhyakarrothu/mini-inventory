import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: String,
  stock: { type: Number, default: 0 },
  price: { type: Number, default: 0 },
});

export default mongoose.model("Product", productSchema);
