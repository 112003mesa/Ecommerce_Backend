import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import axios from "axios";
import Stripe from "stripe";

const currency = "inr"; // لو المشروع موجه لمصر يفضل تخليها EGP
const deliveryCharge = 10;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ======================== Place Order (Cash on Delivery) ========================
const placeOrder = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const { userId } = req;

    const orderData = {
      userId,
      items,
      amount,
      address,
      paymentMethod: "COD",
      payment: false,
      date: new Date(),
    };

    const newOrder = new orderModel(orderData);
    await newOrder.save();

    // ✅ تفريغ الكارت بعد الطلب
    await userModel.findByIdAndUpdate(userId, { cartData: {} });

    res.json({ success: true, message: "Order Placed" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Place Order (Stripe) ========================
const placeOrderStripe = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const { userId } = req;
    const { origin } = req.headers;

    const orderData = {
      userId,
      items,
      amount,
      address,
      paymentMethod: "Stripe",
      payment: false,
      date: new Date(),
    };

    const newOrder = new orderModel(orderData);
    await newOrder.save();

    // ✅ تجهيز عناصر الدفع
    const line_items = items.map((item) => ({
      price_data: {
        currency,
        product_data: {
          name: item.name,
        },
        unit_amount: item.price * 100,
      },
      quantity: item.quantity,
    }));

    // ✅ إضافة رسوم التوصيل
    line_items.push({
      price_data: {
        currency,
        product_data: { name: "Delivery Charges" },
        unit_amount: deliveryCharge * 100,
      },
      quantity: 1,
    });

    // ✅ إنشاء جلسة Stripe Checkout
    const session = await stripe.checkout.sessions.create({
      success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
      cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
      line_items,
      mode: "payment",
    });

    res.json({ success: true, session_url: session.url });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Verify Stripe Payment ========================
const verifyStripe = async (req, res) => {
  const { orderId, success } = req.body;
  const { userId } = req;

  try {
    if (success === "true") {
      await orderModel.findByIdAndUpdate(orderId, { payment: true });
      await userModel.findByIdAndUpdate(userId, { cartData: {} });
      res.json({ success: true });
    } else {
      await orderModel.findByIdAndDelete(orderId);
      res.json({ success: false });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Paymob Integration ========================

// 1️⃣ إنشاء Auth Token
const createAuthToken = async (req, res) => {
  try {
    const response = await axios.post(`${process.env.PAYMOB_BASE_URL}/auth/tokens`, {
      api_key: process.env.PAYMOB_API_KEY,
    });

    console.log("✅ Auth Token Response:", response.data);

    res.json({ token: response.data.token });
  } catch (error) {
    console.error("Auth Error:", error.response?.data || error.message);
    res.status(500).json({ message: "Auth Error", error });
  }
};

// 2️⃣ إنشاء Order
const createOrder = async (req, res) => {
  try {
    const { amount, authToken } = req.body;

    const orderResponse = await axios.post(`${process.env.PAYMOB_BASE_URL}/ecommerce/orders`, {
      auth_token: authToken,
      delivery_needed: "false",
      amount_cents: amount * 100,
      currency: "EGP",
      items: [],
    });

    console.log("✅ Order Response:", orderResponse.data);

    res.json({ orderId: orderResponse.data.id });
  } catch (error) {
    console.error("Order Error:", error.orderResponse?.data || error.message);
    res.status(500).json({ message: "Order Error", error });
  }
};

// 3️⃣ إنشاء Payment Key
const createPaymentKey = async (req, res) => {
  try {
    const { authToken, orderId, amount, orderData } = req.body;

    const paymentKeyResponse = await axios.post(`${process.env.PAYMOB_BASE_URL}/acceptance/payment_keys`, {
      auth_token: authToken,
      amount_cents: amount * 100,
      expiration: 3600,
      order_id: orderId,
      billing_data: {
        apartment: "NA",
        email: orderData.address.email,
        floor: "NA",
        first_name: orderData.address.firstName,
        street: orderData.address.street,
        building: "NA",
        phone_number: orderData.address.phone,
        shipping_method: "NA",
        postal_code: orderData.address.zipcode,
        notes: orderData.address.notes,
        city: orderData.address.city,
        country: orderData.address.country,
        last_name: orderData.address.lastName,
        state: orderData.address.state,
      },
      currency: "EGP",
      integration_id: process.env.PAYMOB_CARD_INTEGRATION_ID,
    });

    console.log("✅ Payment Key Response:", paymentKeyResponse.data);

    res.json({ paymentToken: paymentKeyResponse.data.token });
  } catch (error) {
    console.error("Payment Key Error:", error.paymentKeyResponse?.data || error.message);
    res.status(500).json({ message: "Payment Key Error", error });
  }
};

// ======================== Get All Orders (Admin) ========================
const allOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({});
    res.json({ success: true, orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Get Orders for Specific User ========================
const userOrders = async (req, res) => {
  try {
    const { userId } = req;
    const orders = await orderModel.find({ userId });
    res.json({ success: true, orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Update Order Status (Admin) ========================
const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    await orderModel.findByIdAndUpdate(orderId, { status });
    res.json({ success: true, message: "Status Updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ======================== Exports ========================
export {
  placeOrder,
  placeOrderStripe,
  verifyStripe,
  allOrders,
  userOrders,
  updateStatus,
  createAuthToken,
  createOrder,
  createPaymentKey,
};