const express = require('express')
const Order = require('../models/Order')
const { protect } = require('../middleware/authMiddleware')
const router = express.Router()

router.use(protect)

// POST /api/orders - place order
router.post('/', async (req, res) => {
  const { items, totalAmount, address } = req.body
  if (!items || items.length === 0)
    return res.status(400).json({ message: 'No items in order' })
  if (!address || address.trim() === '')
    return res.status(400).json({ message: 'Delivery address is required' })

  try {
    const order = await Order.create({ user: req.user._id, items, totalAmount, address })
    res.status(201).json(order)
  } catch (err) {
    res.status(500).json({ message: 'Failed to place order' })
  }
})

// GET /api/orders - my orders
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 })
    res.json(orders)
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
})

// ── ADMIN ROUTES ──────────────────────────────────────────

// GET /api/orders/admin/all  - all orders
router.get('/admin/all', async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Admin only' })
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 })
    res.json(orders)
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
})

// GET /api/orders/admin/stats  - stats for dashboard
router.get('/admin/stats', async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Admin only' })
  try {
    const orders = await Order.find()

    const total     = orders.length
    const pending   = orders.filter(o => o.status === 'Pending').length
    const processing = orders.filter(o => o.status === 'Processing').length
    const shipped   = orders.filter(o => o.status === 'Shipped').length
    const delivered = orders.filter(o => o.status === 'Delivered').length
    const revenue   = orders.reduce((sum, o) => sum + o.totalAmount, 0)

    res.json({ total, pending, processing, shipped, delivered, revenue })
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch stats' })
  }
})

// GET /api/orders/admin/sales?basis=daily|monthly|yearly
router.get('/admin/sales', async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Admin only' })

  const { basis = 'monthly' } = req.query

  try {
    let groupId = {}
    if (basis === 'daily') {
      groupId = {
        year:  { $year: '$createdAt' },
        month: { $month: '$createdAt' },
        day:   { $dayOfMonth: '$createdAt' },
      }
    } else if (basis === 'yearly') {
      groupId = { year: { $year: '$createdAt' } }
    } else {
      // monthly (default)
      groupId = {
        year:  { $year: '$createdAt' },
        month: { $month: '$createdAt' },
      }
    }

    const salesData = await Order.aggregate([
      { $group: { _id: groupId, sales: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ])

    // format labels for frontend
    const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const formatted = salesData.map(item => {
      let label = ''
      if (basis === 'daily')   label = `${item._id.day} ${MONTHS[item._id.month - 1]}`
      else if (basis === 'yearly') label = `${item._id.year}`
      else label = `${MONTHS[item._id.month - 1]} ${item._id.year}`

      return { label, sales: item.sales, orders: item.orders }
    })

    res.json(formatted)
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch sales data' })
  }
})

// PUT /api/orders/admin/:id/status  - update order status
router.put('/admin/:id/status', async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Admin only' })
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    )
    if (!order) return res.status(404).json({ message: 'Order not found' })
    res.json(order)
  } catch (err) {
    res.status(500).json({ message: 'Failed to update status' })
  }
})

module.exports = router
