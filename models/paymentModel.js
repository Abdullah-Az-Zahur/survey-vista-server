import client from "../config/db.js";
import Stripe from "stripe";
const paymentCollection = client.db("survey1DB").collection("payments");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

export const createPaymentIntent = async (email) => {
  const paymentIntent = await stripe.paymentIntents.create({
    amount: 1000,
    currency: "usd",
    automatic_payment_methods: { enabled: true },
    metadata: { email, membership: "pro" },
  });
  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
  };
};

export const confirmAndSavePayment = async (paymentIntentId, email) => {
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (
    paymentIntent.status !== "succeeded" ||
    paymentIntent.metadata.email !== email ||
    paymentIntent.metadata.membership !== "pro"
  ) {
    const error = new Error("Payment could not be verified.");
    error.code = "PAYMENT_NOT_VERIFIED";
    throw error;
  }

  const usersCollection = client.db("survey1DB").collection("users");
  const userUpdate = await usersCollection.updateOne(
    { email },
    { $set: { pro: "yes", role: "pro-user", Timestamp: Date.now() } }
  );
  if (userUpdate.matchedCount !== 1) {
    const error = new Error("The account could not be updated after payment.");
    error.code = "PAYMENT_USER_NOT_FOUND";
    throw error;
  }

  const existingPayment = await paymentCollection.findOne({
    transactionId: paymentIntent.id,
  });
  if (existingPayment) {
    return { payment: existingPayment, alreadyProcessed: true };
  }

  const payment = {
    email,
    price: paymentIntent.amount / 100,
    currency: paymentIntent.currency,
    pro: "yes",
    transactionId: paymentIntent.id,
    date: new Date(paymentIntent.created * 1000),
  };
  const paymentResult = await paymentCollection.insertOne(payment);
  return { payment: { ...payment, _id: paymentResult.insertedId } };
};

export const getAllPayments = async () => {
  const result = await paymentCollection.find().toArray();
  return result;
};
