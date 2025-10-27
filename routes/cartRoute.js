const {
  deleteCartProduct,
  addToCart,
  getCartProducts,
  incrementQuantity,
  decrementQuantity,
} = require("../controllers/cartController");

const authorization = require("../middlewares/authorization.js");

const router = require("express").Router();


router.post("/addIntoTheCart/:id", authorization, addToCart);
router.get("/getAllProductsAvailableInCart", authorization, getCartProducts);
router.delete("/deleteProductFromTheCart/:id", authorization, deleteCartProduct);
router.put("/incrementQuantity/:id", authorization, incrementQuantity);
router.put("/decrementQuantity/:id", authorization, decrementQuantity);

module.exports = router;
