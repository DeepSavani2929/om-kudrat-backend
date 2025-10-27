const { getWishList, addedWishList, deleteWishListProduct } = require("../controllers/wishList")
const authorization = require("../middlewares/authorization")

const router = require("express").Router()

router.post("/addProductIntoWishList/:id", authorization, addedWishList)
router.get("/getWishList",authorization, getWishList)
router.get('/getProductFromTheWishList/:id', getProductFromTheWishList);
router.delete('/deleteProductFromTheWishList/:id',authorization, deleteWishListProduct)

module.exports = router