import express from 'express'
import {
  placeOrder,
  placeOrderStripe,
  allOrders,
  userOrders,
  updateStatus,
  verifyStripe,
  createAuthToken,
  createOrder,
  createPaymentKey
} from '../controllers/orderController.js'
import adminAuth from '../middleware/adminAuth.js'
import authUser from '../middleware/auth.js'

const orderRouter = express.Router()

// ======================== User Routes ========================
orderRouter.post('/place', authUser, placeOrder)
orderRouter.post('/stripe', authUser, placeOrderStripe)
orderRouter.post('/verifyStripe', authUser, verifyStripe)

// ✅ Paymob Routes
orderRouter.post('/paymob/auth', authUser, createAuthToken)
orderRouter.post('/paymob/order', authUser, createOrder)
orderRouter.post('/paymob/paymentKey', authUser, createPaymentKey)

// ======================== Admin Routes ========================
orderRouter.post('/list', adminAuth, allOrders)
orderRouter.post('/userorders', authUser, userOrders)
orderRouter.post('/status', adminAuth, updateStatus)

export default orderRouter
