import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Transaction from "../models/Transaction.js";

// place order (user)
export const placeOrder = async (req, res) => {
  try {
    const user = req.user;
    const { items } = req.body; // [{ productId, quantity }]
    if (!items || !items.length) return res.status(400).json({ message: "No items" });

    // fetch products and compute total, check stock
    const productIds = items.map(i => i.productId);
    const products = await Product.find({ _id: { $in: productIds } });

    const productMap = new Map(products.map(p => [p._id.toString(), p]));
    let total = 0;
    const orderItems = [];

    // check stock
    for (const it of items) {
      const p = productMap.get(it.productId);
      if (!p) return res.status(404).json({ message: `Product ${it.productId} not found` });
      if (p.quantity < it.quantity) return res.status(400).json({ message: `Insufficient stock for ${p.name}` });
      total += p.price * it.quantity;
      orderItems.push({ product: p._id, name: p.name, price: p.price, quantity: it.quantity });
    }

    // deduct stock
    const bulkOps = [];
    for (const it of items) {
      const p = productMap.get(it.productId);
      p.quantity -= it.quantity;
      bulkOps.push({ updateOne: { filter: { _id: p._id }, update: { $inc: { quantity: -it.quantity } } } });
      await Transaction.create({ action: "Order", product: p._id, name: p.name, qtyChange: -it.quantity, byUser: user._id });
    }
    if (bulkOps.length) {
      await Product.bulkWrite(bulkOps);
    }

    const order = await Order.create({ user: user._id, items: orderItems, totalPrice: total });
    res.status(201).json(order);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ date: -1 }).populate("items.product", "name");
    res.json(orders);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ date: -1 }).populate("user", "name email").populate("items.product", "name");
    res.json(orders);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
