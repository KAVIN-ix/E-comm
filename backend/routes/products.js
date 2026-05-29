const express = require('express')
const Product = require('../models/Product')
const { protect } = require('../middleware/authMiddleware')
const router = express.Router()

// GET /api/products  - public
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query
    let query = {}
    if (category && category !== 'All') query.category = category
    if (search) query.name = { $regex: search, $options: 'i' }
    const products = await Product.find(query)
    res.json(products)
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch products' })
  }
})

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json(product)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/products  - admin: add new product
router.post('/', protect, async (req, res) => {
  if (!req.user.isAdmin)
    return res.status(403).json({ message: 'Admin access only' })

  const { name, description, price, category, image, stock, rating } = req.body
  if (!name || !price)
    return res.status(400).json({ message: 'Name and price are required' })

  try {
    const product = await Product.create({ name, description, price, category, image, stock, rating })
    res.status(201).json(product)
  } catch (err) {
    res.status(500).json({ message: 'Failed to create product' })
  }
})

// PUT /api/products/:id  - admin: edit product
router.put('/:id', protect, async (req, res) => {
  if (!req.user.isAdmin)
    return res.status(403).json({ message: 'Admin access only' })

  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json(product)
  } catch (err) {
    res.status(500).json({ message: 'Failed to update product' })
  }
})

// DELETE /api/products/:id  - admin: delete product
router.delete('/:id', protect, async (req, res) => {
  if (!req.user.isAdmin)
    return res.status(403).json({ message: 'Admin access only' })

  try {
    const product = await Product.findByIdAndDelete(req.params.id)
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json({ message: 'Product deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product' })
  }
})

module.exports = router
