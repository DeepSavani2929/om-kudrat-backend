const { default: mongoose } = require("mongoose");
const products = require("../models/products");
const cart = require("../models/cart");

const createProduct = async (req, res) => {
  try {
    const { productName, price, discountedPrice, categoryId, languageId } =
      req.body;

    if (!productName || !price || !categoryId || !languageId) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Product image is required.",
      });
    }

    const cleanNumber = (value) => {
      if (!value) return 0;
      const num = parseFloat(String(value).replace(/[^\d.-]/g, ""));
      return isNaN(num) ? 0 : num;
    };

    const parsedOldPrice = cleanNumber(oldPrice);
    const parsedPrice = cleanNumber(price);

    const newProduct = await products.create({
      productName,
      image: req.file.filename,
      price: parsedOldPrice,
      discountedPrice: parsedPrice,
      categoryId,
      languageId,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully!",
      product: newProduct,
    });
  } catch (error) {
    console.error("Error creating product:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// const getAllProducts = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, search = "", sort } = req.query;

//     let searchFilter = {};
//     if (search) {
//       searchFilter.productName = { $regex: search, $options: "i" };
//     }

//     let sortOptions = { createdAt: 1 };
//     if (sort) {
//       const [key, order] = sort.split(":");
//       sortOptions = {};
//       sortOptions[key] = order === "asc" ? 1 : -1;
//     }

//     const pageNumber = parseInt(page, 10);
//     const limitNumber = parseInt(limit, 10);
//     const skip = (pageNumber - 1) * limitNumber;

//     const pipeline = [
//       { $match: searchFilter },
//       { $sort: sortOptions },
//       { $skip: skip },
//       { $limit: limitNumber },
//     ];

//     const allProducts = await products.aggregate(pipeline);

//     if (!allProducts) {
//       return res
//         .status(200)
//         .json({
//           success: false,
//           data: [],
//           message: "Products are not available",
//         });
//     }
//     const totalCount = await products.countDocuments(searchFilter);
//     const totalPages = Math.ceil(totalCount / limitNumber);

//     return res.status(200).json({
//       success: true,
//       data: allProducts,
//       page: pageNumber,
//       totalPages,
//       totalProducts: totalCount,
//     });
//   } catch (error) {
//     return res.status(400).json({ success: false, message: error.message });
//   }
// };

const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      sort = "discountedPrice:asc",
      minPrice,
      maxPrice,
      selectedProducts,
      selectedLanguages,
    } = req.query;

    const searchFilter = {};
    if (search) {
      searchFilter.productName = { $regex: search, $options: "i" };
    }

    if (minPrice || maxPrice) {
      searchFilter.discountedPrice = {};
      if (minPrice) searchFilter.discountedPrice.$gte = parseFloat(minPrice);
      if (maxPrice) searchFilter.discountedPrice.$lte = parseFloat(maxPrice);
    }

    if (selectedProducts) {
      const idsArray = selectedProducts
        .split(",")
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));
      if (idsArray.length) searchFilter._id = { $in: idsArray };
    }

    if (selectedLanguages) {
      const langArray = selectedLanguages
        .split(",")
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));
      if (langArray.length) searchFilter.languageId = { $in: langArray };
    }

    let sortOptions = { discountedPrice: 1 };
    if (sort) {
      const [key, order] = sort.split(":");
      sortOptions = {};
      sortOptions[key] = order === "asc" ? 1 : -1;
    }

    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    const pipeline = [
      { $match: searchFilter },
      { $sort: sortOptions },
      { $skip: skip },
      { $limit: limitNumber },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: "$category" },
      {
        $project: {
          _id: 1,
          productName: 1,
          image: 1,
          price: 1,
          discountedPrice: 1,
          oldPrice: 1,
          categoryId: "$category._id",
          categoryName: "$category.name",
          languageId: 1,
        },
      },
    ];

    const allProducts = await products.aggregate(pipeline);
    const totalCount = await products.countDocuments(searchFilter);
    const totalPages = Math.ceil(totalCount / limitNumber);

    return res.status(200).json({
      success: true,
      data: allProducts,
      page: pageNumber,
      totalPages,
      totalProducts: totalCount,
    });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ success: false, message: error.message });
  }
};


const getProduct = async (req, res) => {
  try {
    const isProductAvailableInCart = await cart.aggregate([
      {
        $match: { productId: new mongoose.Types.ObjectId(req.params.id) },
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
          quantity: "$quantity",
        },
      },
      {
        $project: {
          productDetails: 0,
        },
      },
    ]);



    if (!isProductAvailableInCart.length) {
      const singleProduct = await products.findById(req.params.id);
   
      console.log(singleProduct)
      if (!singleProduct) {
        return res
          .status(404)
          .json({ success: false, message: "Product is not available!" });
      }

      return res.status(200).json({
        success: true,
        data: { ...singleProduct.toObject(), quantity: 1 },
        message: "Product fetched successfully!",
      });
    }

    return res
      .status(200)
      .json({
        success: true,
        data: isProductAvailableInCart,
        message: "Product fetched successfully!",
      });
  } catch (error) {
    console.error("Error fetching product:", error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProduct,
};
