const mongoose = require('mongoose')

const productSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  price:       { type: Number, required: true },
  category:    { type: String, default: 'General' },
  image:       { type: String, default: '' },
  stock:       { type: Number, default: 10 },
  rating:      { type: Number, default: 4 },
}, { timestamps: true })

module.exports = mongoose.model('Product', productSchema)
