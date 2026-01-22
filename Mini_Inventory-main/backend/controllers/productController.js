import Product from "../models/Product.js";
import Transaction from "../models/Transaction.js";

// public list for users (with filters)
export const listProducts = async (req, res) => {
  try {
    const { category, q } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.name = { $regex: q, $options: "i" };
    const products = await Product.find(filter).sort({ name: 1 });
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getProduct = async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Not found" });
    res.json(p);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createProduct = async (req, res) => {
  try {
    const { name, category, stock = 0, price = 0 } = req.body;
    const p = await Product.create({ name, category, stock, price });
    await Transaction.create({ action: "Added", product: p._id, name: p.name, qtyChange: stock, byUser: req.user?._id });
    res.status(201).json(p);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

export const updateProduct = async (req, res) => {
  try {
    const id = req.params.id;
    const old = await Product.findById(id);
    if (!old) return res.status(404).json({ message: "Not found" });
    const updated = await Product.findByIdAndUpdate(id, req.body, { new: true });
    // record qty change if stock changed
    if (typeof req.body.stock !== "undefined") {
      const diff = updated.stock - old.stock;
      if (diff !== 0) {
        await Transaction.create({ action: "Updated", product: updated._id, name: updated.name, qtyChange: diff, byUser: req.user?._id });
      }
    }
    res.json(updated);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

export const deleteProduct = async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (p) {
      await Transaction.create({ action: "Deleted", product: p._id, name: p.name, qtyChange: -p.stock, byUser: req.user?._id });
    }
    res.json({ message: "Deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const lowStock = async (req, res) => {
  try {
    const threshold = Number(req.query.threshold) || 10;
    const products = await Product.find({ stock: { $lt: threshold } }).sort({ stock: 1 });
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
