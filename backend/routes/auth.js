const express = require('express')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const router = express.Router()

const genToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE })

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, adminCode } = req.body
  if (!name || !email || !password)
    return res.status(400).json({ message: 'All fields are required' })
  if (password.length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters' })

  try {
    const exists = await User.findOne({ email })
    if (exists) return res.status(400).json({ message: 'Email already registered' })

    // if admin secret code matches, create as admin
    const isAdmin = adminCode === 'ADMIN2026'

    const user = await User.create({ name, email, password, isAdmin })
    res.status(201).json({
      token: genToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin },
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password)
    return res.status(400).json({ message: 'Enter email and password' })

  try {
    const user = await User.findOne({ email })
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' })

    res.json({
      token: genToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin },
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
