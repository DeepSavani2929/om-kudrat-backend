const { getAllFilters, addLanguages, createCategories, filterProducts} = require("../controllers/categories")

const router = require("express").Router()

router.post("/createCategories", createCategories)
router.post("/addLanguages", addLanguages)
router.get("/getAllFilters", getAllFilters)
router.get("/getFilteredProducts", filterProducts)

module.exports = router