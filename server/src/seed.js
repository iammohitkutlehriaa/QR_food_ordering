import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import QrCode from "qrcode";
import connectDB from "./config/db.js";
import User from "./models/user.js";
import Restaurant from "./models/restaurant.js";
import Category from "./models/category.js";
import MenuItem from "./models/menuItem.js";
import Table from "./models/table.js";
import Order from "./models/order.js";
import uploadToCloudinary from "./utils/uploadToCloudinary.js";

const PASSWORD = process.env.SEED_PASSWORD || "Demo@1234";
const CLIENT_URL = process.env.CLIENT_URL;

// item format: ["Dish name", price, isVeg, "description"]
const RESTAURANTS = [
  {
    name: "Tandoor House",
    admin: { name: "Tandoor Admin", email: "admin.tandoor@example.com" },
    kitchen: { name: "Tandoor Chef", email: "chef.tandoor@example.com" },
    tables: 8,
    menu: [
      {
        category: "Starters",
        description: "Smoky bites to begin with",
        items: [
          ["Paneer Tikka", 220, true, "Char-grilled cottage cheese with mint chutney"],
          ["Hara Bhara Kebab", 190, true, "Spinach and green pea patties"],
          ["Chicken 65", 250, false, "Crispy spicy fried chicken"],
          ["Fish Amritsari", 290, false, "Gram flour battered fish fry"],
        ],
      },
      {
        category: "Tandoor Specials",
        description: "Straight from the clay oven",
        items: [
          ["Tandoori Chicken", 380, false, "Half chicken marinated in yogurt and spices"],
          ["Malai Soya Chaap", 240, true, "Creamy marinated soya chaap"],
          ["Mutton Seekh Kebab", 360, false, "Minced mutton skewers"],
          ["Tandoori Aloo", 200, true, "Stuffed potatoes from the clay oven"],
        ],
      },
      {
        category: "Main Course",
        description: "Rich gravies and dals",
        items: [
          ["Butter Chicken", 340, false, "Tomato-butter gravy with tandoori chicken"],
          ["Dal Makhani", 260, true, "Slow-cooked black lentils with cream"],
          ["Palak Paneer", 280, true, "Cottage cheese in spinach gravy"],
          ["Kadhai Chicken", 330, false, "Chicken tossed with peppers and spices"],
        ],
      },
      {
        category: "Breads",
        description: "Freshly baked in the tandoor",
        items: [
          ["Butter Naan", 55, true, "Soft leavened bread with butter"],
          ["Garlic Naan", 65, true, "Naan topped with garlic and coriander"],
          ["Tandoori Roti", 30, true, "Whole wheat bread from the tandoor"],
          ["Laccha Paratha", 60, true, "Flaky layered paratha"],
        ],
      },
      {
        category: "Rice & Biryani",
        description: "Fragrant basmati dishes",
        items: [
          ["Chicken Biryani", 320, false, "Dum-cooked basmati with spiced chicken"],
          ["Veg Biryani", 240, true, "Fragrant rice with vegetables"],
          ["Jeera Rice", 140, true, "Basmati rice tempered with cumin"],
          ["Paneer Pulao", 230, true, "Mildly spiced rice with paneer"],
        ],
      },
      {
        category: "Desserts & Drinks",
        description: "Sweet endings and cool sips",
        items: [
          ["Gulab Jamun", 90, true, "Warm milk dumplings in sugar syrup"],
          ["Rasmalai", 120, true, "Soft cheese patties in saffron milk"],
          ["Sweet Lassi", 90, true, "Chilled sweet yogurt drink"],
          ["Masala Chai", 40, true, "Spiced milk tea"],
        ],
      },
    ],
  },
  {
    name: "Lumen Cafe",
    admin: { name: "Lumen Admin", email: "admin.lumen@example.com" },
    kitchen: { name: "Lumen Chef", email: "chef.lumen@example.com" },
    tables: 10,
    menu: [
      {
        category: "Starters",
        description: "Small plates to share",
        items: [
          ["Truffle Arancini", 320, true, "Crispy risotto balls with parmesan and truffle aioli"],
          ["Crispy Calamari", 380, false, "Lightly battered, lemon aioli"],
          ["Tomato Bruschetta", 240, true, "Toasted ciabatta, tomato, basil, olive oil"],
          ["Peri Peri Wings", 360, false, "Spicy glazed chicken wings"],
        ],
      },
      {
        category: "Pizza",
        description: "Stone-baked, thin crust",
        items: [
          ["Margherita Pizza", 360, true, "Tomato, mozzarella and fresh basil"],
          ["Pepperoni Pizza", 440, false, "Pepperoni and mozzarella"],
          ["Farmhouse Pizza", 420, true, "Mushroom, peppers, olives and onion"],
          ["BBQ Chicken Pizza", 450, false, "Smoky BBQ chicken with red onion"],
        ],
      },
      {
        category: "Pasta",
        description: "Made fresh to order",
        items: [
          ["Penne Alfredo", 340, true, "Creamy white sauce and parmesan"],
          ["Penne Arrabbiata", 320, true, "Spicy tomato and garlic sauce"],
          ["Chicken Pesto Pasta", 390, false, "Basil pesto with grilled chicken"],
          ["Baked Lasagna", 420, false, "Layered pasta, ragu and bechamel"],
        ],
      },
      {
        category: "Burgers & Sandwiches",
        description: "Hearty and handheld",
        items: [
          ["Classic Veg Burger", 220, true, "Crispy patty, lettuce and house sauce"],
          ["Crispy Chicken Burger", 260, false, "Fried chicken fillet with slaw"],
          ["Grilled Cheese Sandwich", 200, true, "Three-cheese melt on sourdough"],
          ["Club Sandwich", 280, false, "Triple-decker with chicken and egg"],
        ],
      },
      {
        category: "Mains",
        description: "Plated dishes from the kitchen",
        items: [
          ["Pan-Seared Salmon", 650, false, "Atlantic salmon, lemon butter, asparagus"],
          ["Herb Roast Chicken", 520, false, "Roast chicken with garlic mash"],
          ["Mushroom Risotto", 420, true, "Creamy arborio rice with wild mushrooms"],
          ["Grilled Paneer Steak", 400, true, "Paneer steak with sauteed vegetables"],
        ],
      },
      {
        category: "Coffee & Desserts",
        description: "Brews and sweet things",
        items: [
          ["Cappuccino", 160, true, "Espresso with steamed milk foam"],
          ["Cold Coffee", 180, true, "Iced coffee blended with ice cream"],
          ["Tiramisu", 280, true, "Coffee-soaked sponge with mascarpone"],
          ["Chocolate Brownie", 200, true, "Warm brownie with chocolate sauce"],
        ],
      },
    ],
  },
];

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const restaurantSlug = (name) => name.toLowerCase().trim().replace(/\s+/g, "-");

const IMAGE_DIR = path.join(process.cwd(), "seed-images");



const URL_FILE = path.join(process.cwd(), "seed-image-urls.json");

const loadUrlMap = () => {
  try {
    return JSON.parse(fs.readFileSync(URL_FILE, "utf8"));
  } catch {
    return {};
  }
};

const downloadImage = async (url) => {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error(`not an image (${type})`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > 10 * 1024 * 1024) throw new Error("image is over 10 MB");
  return buffer;
};

const uploadDishImage = async (dishName) => {
  const slug = slugify(dishName);

  // 1) seed-images/ folder mein file ho to wahi
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const file = path.join(IMAGE_DIR, `${slug}.${ext}`);
    if (fs.existsSync(file)) {
      const result = await uploadToCloudinary(fs.readFileSync(file), "menu-items");
      return result.secure_url;
    }
  }

  // 2) seed-image-urls.json mein link ho to link se
  const url = loadUrlMap()[slug];
  if (url) {
    try {
      const buffer = await downloadImage(url);
      const result = await uploadToCloudinary(buffer, "menu-items");
      return result.secure_url;
    } catch (err) {
      console.warn(`image failed for ${dishName}: ${err.message}`);
    }
  }
  return "";
};

const resetRestaurant = async (def) => {
  const restaurant = await Restaurant.findOne({ slug: restaurantSlug(def.name) });
  if (restaurant) {
    await Promise.all([
      Order.deleteMany({ restaurantId: restaurant._id }),
      MenuItem.deleteMany({ restaurantId: restaurant._id }),
      Category.deleteMany({ restaurantId: restaurant._id }),
      Table.deleteMany({ restaurantId: restaurant._id }),
    ]);
    await Restaurant.deleteOne({ _id: restaurant._id });
  }
  await User.deleteMany({
    email: { $in: [def.admin.email, def.kitchen.email] },
  });
  console.log(`reset: ${def.name}`);
};

const seedRestaurant = async (def) => {
  const slug = restaurantSlug(def.name);
  const exists = await Restaurant.findOne({ slug });
  const usersExist = await User.findOne({
    email: { $in: [def.admin.email, def.kitchen.email] },
  });
  if (exists || usersExist) {
    console.log(`skip: ${def.name} already exists (use --reset to rebuild)`);
    return;
  }

  const admin = await User.create({ ...def.admin, password: PASSWORD, role: "admin" });
  const restaurant = await Restaurant.create({
    name: def.name,
    slug,
    logo: "",
    settings: {},
    owner: admin._id,
  });
  await User.create({
    ...def.kitchen,
    password: PASSWORD,
    role: "kitchen",
    restaurantId: restaurant._id,
  });

  for (let n = 1; n <= def.tables; n++) {
    const qrToken = uuidv4();
    const buffer = await QrCode.toBuffer(`${CLIENT_URL}/menu?token=${qrToken}`);
    const result = await uploadToCloudinary(buffer, "qr-codes");
    await Table.create({
      tableNumber: n,
      restaurantId: restaurant._id,
      qrToken,
      qrCode: result.secure_url,
    });
  }

  let dishCount = 0;
  for (const [ci, block] of def.menu.entries()) {
    const category = await Category.create({
      restaurantId: restaurant._id,
      name: block.category,
      description: block.description,
      image: "",
      sortOrder: ci,
    });
    for (const [ii, [name, price, isVeg, description]] of block.items.entries()) {
      await MenuItem.create({
        restaurantId: restaurant._id,
        categoryId: category._id,
        name,
        description,
        price,
        isVeg,
        image: await uploadDishImage(name),
        tags: [],
        sortOrder: ii,
        isAvailable: true,
      });
      dishCount++;
    }
  }
  console.log(
    `seeded: ${def.name} (${def.tables} tables, ${def.menu.length} categories, ${dishCount} dishes)`,
  );
};

const listImages = () => {
  for (const def of RESTAURANTS) {
    console.log(`\n${def.name}`);
    for (const block of def.menu) {
      for (const [name] of block.items) {
        console.log(`  ${slugify(name)}`);
      }
    }
  }
};

const writeUrlTemplate = () => {
  if (fs.existsSync(URL_FILE)) {
    console.log("seed-image-urls.json already exists, not overwriting");
    return;
  }
  const template = {};
  for (const def of RESTAURANTS) {
    for (const block of def.menu) {
      for (const [name] of block.items) {
        template[slugify(name)] = "";
      }
    }
  }
  fs.writeFileSync(URL_FILE, JSON.stringify(template, null, 2));
  console.log(
    "Created seed-image-urls.json. Paste image links into it, then run: node src/seed.js --images",
  );
};

const attachImages = async (def) => {
  const restaurant = await Restaurant.findOne({ slug: restaurantSlug(def.name) });
  if (!restaurant) {
    console.log(`not found: ${def.name}`);
    return;
  }
  let updated = 0;
  for (const block of def.menu) {
    for (const [name] of block.items) {
      const item = await MenuItem.findOne({ restaurantId: restaurant._id, name });
      if (!item || item.image) continue;
      const url = await uploadDishImage(name);
      if (url) {
        item.image = url;
        await item.save();
        updated++;
      }
    }
  }
  console.log(`images: ${def.name} +${updated}`);
};

const run = async () => {
  if (process.argv.includes("--list-images")) {
    listImages();
    return;
  }
  if (process.argv.includes("--url-template")) {
    writeUrlTemplate();
    return;
  }

  if (process.argv.includes("--images")) {
    if (fs.existsSync(URL_FILE)) {
      try {
        JSON.parse(fs.readFileSync(URL_FILE, "utf8"));
      } catch (e) {
        throw new Error(`seed-image-urls.json is not valid JSON: ${e.message}`);
      }
    }
    await connectDB();
    for (const def of RESTAURANTS) await attachImages(def);
    await mongoose.disconnect();
    return;
  }

  if (!CLIENT_URL) {
    throw new Error("Set CLIENT_URL first, QR codes need it");
  }
  if (CLIENT_URL.includes("localhost")) {
    console.warn(
      "Warning: CLIENT_URL is localhost, so QR codes will not open on a phone. You can regenerate them from the admin panel later.",
    );
  }
  await connectDB();

  const reset = process.argv.includes("--reset");
  for (const def of RESTAURANTS) {
    if (reset) await resetRestaurant(def);
    await seedRestaurant(def);
  }

  console.log(`\nLogins (password: ${PASSWORD})`);
  for (const def of RESTAURANTS) {
    console.log(`${def.name}  admin: ${def.admin.email}  kitchen: ${def.kitchen.email}`);
  }
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});