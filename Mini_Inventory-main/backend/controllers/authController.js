import User from "../models/User.js";
import jwt from "jsonwebtoken";

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

export const signup = async (req, res) => {
  try {
    console.log('Signup request received:', req.body);
    
    // Validate required fields
    const { name, email, password, role } = req.body;
    
    // Validate all required fields
    const validationErrors = [];
    if (!name) validationErrors.push('Name is required');
    if (!email) validationErrors.push('Email is required');
    if (!password) validationErrors.push('Password is required');
    
    if (validationErrors.length > 0) {
      console.log('Signup validation failed:', validationErrors);
      return res.status(400).json({ 
        message: validationErrors.join(', '),
        error: 'ValidationError'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log('Signup failed: Invalid email format -', email);
      return res.status(400).json({ 
        message: 'Please enter a valid email address',
        error: 'ValidationError'
      });
    }

    // Validate password length
    if (password.length < 6) {
      console.log('Signup failed: Password too short');
      return res.status(400).json({ 
        message: 'Password must be at least 6 characters long',
        error: 'ValidationError'
      });
    }
    
    // Check if email already exists
    const exists = await User.findOne({ email });
    if (exists) {
      console.log('Signup failed: Email already in use -', email);
      return res.status(400).json({ 
        message: 'Email already in use',
        error: 'DuplicateEmail'
      });
    }

    // Validate role
    if (role && !['user', 'admin'].includes(role)) {
      console.log('Signup failed: Invalid role -', role);
      return res.status(400).json({ 
        message: 'Invalid role specified',
        error: 'ValidationError'
      });
    }

    // Create user
    const user = await User.create({ name, email, password, role: role || 'user' });
    const token = signToken(user);

    console.log('User created successfully:', { id: user._id, name: user.name, email: user.email, role: user.role });
    
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      message: 'Signup successful!'
    });
  } catch (err) {
    console.error('Signup error:', err);
    
    // Handle mongoose validation errors
    if (err.name === 'ValidationError') {
      return res.status(400).json({ 
        message: Object.values(err.errors).map(e => e.message).join(', '),
        error: 'ValidationError'
      });
    }
    
    // Handle other errors
    res.status(500).json({ 
      message: 'An error occurred during signup. Please try again.',
      error: process.env.NODE_ENV === 'development' ? err.name : 'ServerError',
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const ok = await user.comparePassword(password);
    if (!ok) return res.status(400).json({ message: "Invalid credentials" });

    const token = signToken(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
