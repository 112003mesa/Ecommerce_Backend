import jwt from "jsonwebtoken";

const authUser = async (req, res, next) => {
  try {
    const { token } = req.headers;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not Authorized. Please Login Again",
      });
    }

    const token_decode = jwt.verify(token, process.env.JWT_SECRET);

    if (!token_decode?.id) {
      return res.status(403).json({
        success: false,
        message: "Invalid Token. Please Login Again",
      });
    }

    req.userId = token_decode.id;
    next();
  } catch (error) {
    console.error("Auth Error:", error);
    return res.status(403).json({
      success: false,
      message: "Authentication Failed: " + error.message,
    });
  }
};

export default authUser;
