const { mongoose } = require("mongoose");
const wishList = require("../models/wishList.js");

const addedWishList = async (req, res) => {
  try {
    const isProductAvailableInWishList = await wishList.findOne({
      userId: req.user.id,
      productId: req.params.id,
    });

    if (isProductAvailableInWishList) {
      return res.status(200).json({
        success: false,
        message: "This product is already available in your wishlist",
      });
    }

    await wishList.create({
      userId: req.user.id,
      productId: req.params.id,
    });

    return res.status(200).json({
      success: true,
      message: "Product successfully added into the wishlist!",
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const getWishList = async (req, res) => {
  try {
    const wishListProducts = await wishList.aggregate([
      {
        $match: { userId: new mongoose.Types.ObjectId(req.user.id) },
      },
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "productDetails",
        },
      },
      { $unwind: "$productDetails" },
      {
        $addFields: {
          productName: "$productDetails.productName",
          price: "$productDetails.price",
          discountedPrice: "$productDetails.discountedPrice",
          image: "$productDetails.image",
        },
      },
      {
        $project: {
          productDetails: 0,
        },
      },
    ]);

    if (wishListProducts.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: "Wishlist is empty!",
      });
    }

    return res.status(200).json({
      success: true,
      data: wishListProducts,
      message: "wishlist fetched Successfully!",
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const getProductFromTheWishList = async (req, res) => {
  try {
    const isProductAvailableInWishList = await wishList.findOne({
      _id: req.params.id,
    });
    
    if (!isProductAvailableInWishList) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Product is not available in the wishList!",
        });
    }

    return res
      .status(200)
      .json({
        success: true,
        data: isProductAvailableInWishList,
        message: "Product available in the wishList!",
      });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteWishListProduct = async (req, res) => {
  console.log(req.params.id);
  try {
    const product = await wishList.findOne({
      userId: req.user.id,
      productId: new mongoose.Types.ObjectId(req.params.id),
    });

    if (!product) {
      return res.status(400).json({
        success: false,
        message: "This product is not available in your wishlist",
      });
    }

    await wishList.deleteOne({
      userId: req.user.id,
      productId: new mongoose.Types.ObjectId(req.params.id),
    });

    return res.status(200).json({
      success: true,
      message: "Product successfully deleted from the wishlist!",
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  addedWishList,
  getWishList,
  getProductFromTheWishList,
  deleteWishListProduct,
};
