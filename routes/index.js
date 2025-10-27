const router = require("express").Router();
const userData = require("./auth.js")
const products = require("./products.js")
const categories = require("./categories.js")
const cartRoute = require("./cartRoute.js")
const wishListRoute = require("./wishList.js")
const buyProducts = require("./buyProducts.js");



router.use("/auth", userData)
router.use("/products", products)
router.use("/categories", categories)
router.use("/cart", cartRoute);
router.use("/wishList", wishListRoute);
router.use("/buyAllCartProducts", buyProducts);


module.exports = router