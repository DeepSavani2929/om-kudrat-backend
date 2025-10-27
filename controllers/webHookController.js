
  const mongoose = require("mongoose");
  const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
  const cart = require("../models/cart.js");
  const order = require("../models/orderSchema.js");

  const webHookForPayment = async (req, res) => {
    console.log("dsvdsv")
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      const metadata = paymentIntent.metadata;

      if (!metadata || !metadata.userId ) {
        return res.status(400).json({
          success: false,
          message: "Required metadata missing in PaymentIntent",
        });
      }

      const userId = metadata.userId;

      try {

        const cartItems = await cart.aggregate([
          { $match: { userId: new mongoose.Types.ObjectId(userId) } },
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
          { $project: { productDetails: 0 } },
        ]);

        console.log(cartItems)

        if (cartItems.length > 0) {
          const newOrder = new order({
            userId,
            items: cartItems.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              image: item.image,
              discountedPrice: item.discountedPrice,
              price: item.price,
              quantity: item.quantity,
            })),
            totalAmount: cartItems.reduce(
              (acc, item) => acc + item.discountedPrice * item.quantity,
              0
            ),
            paymentIntentId: paymentIntent.id,
            status: "completed",
          });

          await newOrder.save();

          console.log(userId)
          await cart.deleteMany({ userId });

          return res.status(200).json({
            success: true,
            message: "Order created and cart cleared successfully",
          });
        } else {
          return res.status(400).json({
            success: false,
            message: "No items in cart to create order",
          });
        }
      } catch (err) {
        console.error(err);
        return res
          .status(500)
          .json({ success: false, message: "Internal server error" });
      }
    } else {
      res.status(200).send({ received: true });
    }
  };

  module.exports = webHookForPayment;