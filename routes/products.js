const router = require("express").Router();
const { getAllProducts, createProduct, getProduct } = require("../controllers/products");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
   cb(null, path.join(__dirname, '../public/images'))
  },

  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  },
});

const upload = multer({ storage: storage });

router.post("/createProduct", upload.single("image"), createProduct);

router.get("/getProducts", getAllProducts);
router.get("/getProduct/:id", getProduct);

module.exports = router;
