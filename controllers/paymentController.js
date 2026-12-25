import {
  confirmAndSavePayment,
  createPaymentIntent,
  getAllPayments,
} from "../models/paymentModel.js";

export const createPaymentIntentController = async (req, res) => {
  try {
    const paymentIntent = await createPaymentIntent(req.user.email);
    return res.send(paymentIntent);
  } catch (error) {
    console.error("Unable to create payment intent:", error);
    return res.status(500).send({ message: "Unable to start payment." });
  }
};

export const createPaymentController = async (req, res) => {
  try {
    const paymentIntentId = String(req.body?.paymentIntentId || "");
    if (!paymentIntentId) {
      return res.status(400).send({ message: "Payment intent ID is required." });
    }
    const result = await confirmAndSavePayment(paymentIntentId, req.user.email);
    return res.send({ paymentResult: result });
  } catch (error) {
    if (error.code === "PAYMENT_NOT_VERIFIED") {
      return res.status(402).send({ message: error.message });
    }
    if (error.code === "PAYMENT_USER_NOT_FOUND") {
      return res.status(404).send({ message: error.message });
    }
    console.error("Unable to confirm payment:", error);
    return res.status(500).send({ message: "Unable to confirm payment." });
  }
};

export const getAllPaymentsController = async (req, res) => {
  try {
    const payments = await getAllPayments();
    return res.send(payments);
  } catch (error) {
    console.error("Unable to fetch payments:", error);
    return res.status(500).send({ message: "Unable to fetch payments." });
  }
};
