import mongoose from "mongoose";
import User from "../models/user.js";
import Restaurant from "../models/restaurant.js";
import Table from "../models/table.js";
import apiError from "../utils/apiError.js";
import apiResponse from "../utils/apiResponse.js";
import generatetoken from "../utils/generateToken.js";

const isText = (value) => typeof value === "string" && value.trim() !== "";
const cleanEmail = (email) => email.trim().toLowerCase();

const getOwnerRestaurantId = async (userId) => {
  const restaurant = await Restaurant.findOne({ owner: userId }).select("_id");
  if (!restaurant) {
    throw new apiError(404, "Create your restaurant first");
  }
  return restaurant._id;
};

// ---------- public auth ----------

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!isText(name) || !isText(email) || !isText(password)) {
      throw new apiError(400, "All fields are required!");
    }
    if (password.length < 6) {
      throw new apiError(400, "Password must be at least 6 characters");
    }
    const normalizedEmail = cleanEmail(email);
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new apiError(409, "User already existing with this email");
    }
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "admin",
    });

    generatetoken(res, user._id, user.role);
    return res.status(201).json(
      new apiResponse(
        201,
        { _id: user._id, name: user.name, email: user.email, role: user.role },
        "User registered successfully",
      ),
    );
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isText(email) || !isText(password)) {
      throw new apiError(400, "Email and password are required");
    }
    const user = await User.findOne({ email: cleanEmail(email) });
    if (!user) {
      throw new apiError(401, "Invalid email or password");
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new apiError(401, "Invalid email or password");
    }
    if (!user.isActive) {
      throw new apiError(403, "This account has been deactivated");
    }
    const token = generatetoken(res, user._id, user.role);
    return res.status(200).json(
      new apiResponse(
        200,
        {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token,
        },
        "Login successful",
      ),
    );
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res) => {
  res.cookie("token", "", { maxAge: 0 });
  return res.status(200).json(new apiResponse(200, {}, "Logged out successfully"));
};

const demoAccess = async (req, res, next) => {
  try {
    const { role } = req.body || {};
    const { DEMO_ADMIN_EMAIL, DEMO_KITCHEN_EMAIL, DEMO_RESTAURANT_SLUG } =
      process.env;
    if (!DEMO_ADMIN_EMAIL || !DEMO_KITCHEN_EMAIL || !DEMO_RESTAURANT_SLUG) {
      throw new apiError(404, "Demo is not enabled");
    }
    const restaurant = await Restaurant.findOne({ slug: DEMO_RESTAURANT_SLUG });
    if (!restaurant) {
      throw new apiError(404, "Demo is not available");
    }

    if (role === "customer") {
      const table = await Table.findOne({
        restaurantId: restaurant._id,
        isActive: true,
      }).sort({ tableNumber: 1 });
      if (!table) {
        throw new apiError(404, "Demo table is not available");
      }
      return res
        .status(200)
        .json(new apiResponse(200, { qrToken: table.qrToken }, "Demo table"));
    }

    if (role !== "admin" && role !== "kitchen") {
      throw new apiError(400, "Role must be customer, admin or kitchen");
    }
    const email = (role === "admin" ? DEMO_ADMIN_EMAIL : DEMO_KITCHEN_EMAIL)
      .trim()
      .toLowerCase();
    const user = await User.findOne({ email });
    if (!user || user.role !== role || !user.isActive) {
      throw new apiError(404, "Demo account is not available");
    }
    const linked =
      role === "admin"
        ? restaurant.owner.equals(user._id)
        : user.restaurantId && user.restaurantId.equals(restaurant._id);
    if (!linked) {
      throw new apiError(404, "Demo account is not available");
    }

    const token = generatetoken(res, user._id, user.role);
    return res.status(200).json(
      new apiResponse(
        200,
        {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token,
        },
        "Demo login successful",
      ),
    );
  } catch (err) {
    next(err);
  }
};

// ---------- kitchen staff (admin only) ----------

const createKitchenUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!isText(name) || !isText(email) || !isText(password)) {
      throw new apiError(400, "All fields are required!");
    }
    if (password.length < 6) {
      throw new apiError(400, "Password must be at least 6 characters");
    }
    const restaurantId = await getOwnerRestaurantId(req.user._id);
    const normalizedEmail = cleanEmail(email);
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new apiError(409, "User already existing with this email");
    }
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "kitchen",
      restaurantId,
    });
    return res.status(201).json(
      new apiResponse(
        201,
        {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          restaurantId: user.restaurantId,
        },
        "Kitchen user created successfully",
      ),
    );
  } catch (err) {
    next(err);
  }
};

const listKitchenUsers = async (req, res, next) => {
  try {
    const restaurantId = await getOwnerRestaurantId(req.user._id);
    const users = await User.find({ role: "kitchen", restaurantId })
      .select("name email isActive createdAt")
      .sort({ createdAt: -1 });
    return res
      .status(200)
      .json(new apiResponse(200, users, "Kitchen users fetched"));
  } catch (err) {
    next(err);
  }
};

const updateKitchenUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new apiError(400, "Invalid user id");
    }
    const restaurantId = await getOwnerRestaurantId(req.user._id);
    const { isActive } = req.body || {};
    if (typeof isActive !== "boolean") {
      throw new apiError(400, "isActive must be true or false");
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: "kitchen", restaurantId },
      { isActive },
      { new: true },
    ).select("name email isActive createdAt");
    if (!user) {
      throw new apiError(404, "Kitchen user not found");
    }
    return res
      .status(200)
      .json(new apiResponse(200, user, "Kitchen user updated"));
  } catch (err) {
    next(err);
  }
};

const deleteKitchenUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new apiError(400, "Invalid user id");
    }
    const restaurantId = await getOwnerRestaurantId(req.user._id);
    const user = await User.findOneAndDelete({
      _id: req.params.id,
      role: "kitchen",
      restaurantId,
    });
    if (!user) {
      throw new apiError(404, "Kitchen user not found");
    }
    return res
      .status(200)
      .json(new apiResponse(200, {}, "Kitchen user deleted"));
  } catch (err) {
    next(err);
  }
};

export {
  register,
  login,
  logout,
  demoAccess,
  createKitchenUser,
  listKitchenUsers,
  updateKitchenUser,
  deleteKitchenUser,
};