import userModel from '../models/userModel.js';

const addToCart = async (req, res) => {
    try {
        const {itemId, size } = req.body;
        const {userId} = req;

        if (!userId || !itemId || !size) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        let cartData = userData.cartData || {};

        if (!cartData[itemId]) {
            cartData[itemId] = {};
        }

        if (cartData[itemId][size]) {
            cartData[itemId][size] += 1;
        } else {
            cartData[itemId][size] = 1;
        }

        await userModel.findByIdAndUpdate(userId, { cartData });

        res.json({ success: true, message: "Product added to cart successfully.", cartData });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const removeFromCart = async (req, res) => {
    try {
      const { itemId, size } = req.body;
      const { userId } = req;
  
      if (!userId || !itemId) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
      }
  
      const userData = await userModel.findById(userId);
      if (!userData) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
  
      let cartData = userData.cartData || {};
  
      if (size && cartData[itemId] && cartData[itemId][size]) {
        delete cartData[itemId][size];
  
        if (Object.keys(cartData[itemId]).length === 0) {
          delete cartData[itemId];
        }
      } 
      else if (cartData[itemId]) {
        delete cartData[itemId];
      } 
      else {
        return res.status(404).json({ success: false, message: "Item not found in cart" });
      }
  
      await userModel.findByIdAndUpdate(userId, { cartData });
  
      res.json({ success: true, message: "Item removed from cart", cartData });
  
    } catch (error) {
      console.log(error);
      res.status(500).json({ success: false, message: error.message });
    }
  };
  

const updateCart = async (req, res) => {
    try {
        const { itemId, size, quantity } = req.body;
        const {userId} = req;

        if (!userId || !itemId || !size || quantity == null) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        let cartData = userData.cartData || {};

        if (!cartData[itemId]) {
            cartData[itemId] = {};
        }

        if (quantity <= 0) {
            delete cartData[itemId][size];
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId];
            }
        } else {
            cartData[itemId][size] = quantity;
        }

        await userModel.findByIdAndUpdate(userId, { cartData });

        res.json({ success: true, message: "Cart updated", cartData });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const getUserCart = async (req, res) => {
    try {
        const { userId } = req;

        if (!userId) {
            return res.status(400).json({ success: false, message: "Missing userId" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.json({ success: true, cartData: userData.cartData || {} });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export { addToCart, updateCart, getUserCart, removeFromCart };
