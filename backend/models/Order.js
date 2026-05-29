const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      name:     String,
      price:    Number,
      quantity: Number,
      image:    String,
    }
  ],
  totalAmount: { type: Number, required: true },
  status:      { type: String, default: 'Pending', enum: ['Pending', 'Processing', 'Shipped', 'Delivered'] },
  address:     { type: String, default: '' },
}, { timestamps: true })

module.exports = mongoose.model('Order', orderSchema)
