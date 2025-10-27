const category = require("../models/Category");
const language = require("../models/languages");
const products = require("../models/products");
const mongoose = require("mongoose");

const getAllFilters = async (req, res) => {
  try {
    const allFilters = await products.aggregate([
      {
        $match: {
          discountedPrice: { $gte: 10, $lte: 100 },
        },
      },

      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "categories",
        },
      },

      {
        $unwind: "$categories",
      },

      {
        $lookup: {
          from: "languages",
          localField: "languageId",
          foreignField: "_id",
          as: "languages",
        },
      },

      {
        $unwind: "$languages",
      },

      {
        $group: {
          _id: {
            categoryName: "$categories.name",
          },

          products: {
            $push: {
              productId: "$_id",
              productName: "$productName",
            },
          },

          allLanguages: {
            $addToSet: {
              languageId: "$languages._id",
              languageName: "$languages.name",
            },
          },
        },
      },

      {
        $group: {
          _id: null,
          categories: {
            $push: {
              categoryName: "$_id.categoryName",
              products: "$products",
            },
          },

          languages: {
            $addToSet: "$allLanguages",
          },
        },
      },

      {
        $project: {
          _id: 0,
          categories: 1,
          languages: {
            $reduce: {
              input: "$languages",
              initialValue: [],
              in: { $setUnion: ["$$value", "$$this"] },
            },
          },
        },
      },
    ]);

    if (!allFilters) {
      return res
        .status(400)
        .json({ success: false, message: "Categories are not available!" });
    }

    return res.status(200).json({
      success: true,
      data: allFilters,
      message: "Products based on categories fetched successfully!",
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};




const filterProducts = async (req, res) => {
  try {
    let { selectedProducts } = req.query;

    if (!selectedProducts) {
      selectedProducts = [];
    } else if (typeof selectedProducts === "string") {
      selectedProducts = selectedProducts.split(",");
    } else if (!Array.isArray(selectedProducts)) {
      selectedProducts = [selectedProducts];
    }

    selectedProducts = selectedProducts.filter((id) =>
      mongoose.Types.ObjectId.isValid(id)
    );

    console.log("Cleaned selectedProducts:", selectedProducts);

    const matchStage = {};

    if (selectedProducts.length > 0) {
      matchStage._id = {
        $in: selectedProducts.map((id) => new mongoose.Types.ObjectId(id)),
      };
    }

    const pipeline = [
      { $match: matchStage },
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
          oldPrice: 1,
          categoryId: "$category._id",
          categoryName: "$category.name",
        },
      },
    ];

    const filteredProducts = await products.aggregate(pipeline);

    if (!filteredProducts.length) {
      return res.status(404).json({
        success: false,
        message: "No products found for selected filters!",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Filtered products fetched successfully!",
      data: filteredProducts,
    });
  } catch (error) {
    console.error("❌ Filter Error:", error);
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { filterProducts };

const createCategories = async (req, res) => {
  try {
    const { name } = req.body;

    const addedCategory = await category.create({
      name,
    });

    if (!addedCategory) {
      return res.status(400).json({
        success: false,
        message: "Category is not created successfully!",
      });
    }

    return res
      .status(201)
      .json({ success: true, message: "Category created successfully!" });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const addLanguages = async (req, res) => {
  try {
    const { name } = req.body;

    const addedLanguage = await language.create({
      name,
    });

    if (!addedLanguage) {
      return res
        .status(400)
        .json({ success: false, message: "language not added!" });
    }

    return res
      .status(201)
      .json({ success: true, message: "Language added successfully!" });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllFilters,
  createCategories,
  addLanguages,
  filterProducts,
};
