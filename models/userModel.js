import client from "../config/db.js";

const usersCollection = client.db("survey1DB").collection("users");
let emailIndexPromise;

export const ensureUserEmailIndex = () => {
  if (!emailIndexPromise) {
    emailIndexPromise = usersCollection.createIndex(
      { email: 1 },
      {
        unique: true,
        partialFilterExpression: { email: { $type: "string" } },
      }
    );
  }
  return emailIndexPromise;
};
export const getAllUsers = async () => {
  return await usersCollection
    .find({}, { projection: { passwordHash: 0 } })
    .toArray();
};

export const getUserByEmail = async (email) => {
  return await usersCollection.findOne(
    { email },
    { projection: { passwordHash: 0 } }
  );
};

export const getUserForAuthentication = async (email) => {
  return await usersCollection.findOne({ email });
};

export const createPasswordUser = async (user) => {
  await usersCollection.insertOne({
    ...user,
    role: "user",
    status: "Verified",
    pro: "no",
    createdAt: new Date(),
  });
  return getUserByEmail(user.email);
};

export const saveGoogleUser = async (user) => {
  await usersCollection.updateOne(
    { email: user.email },
    {
      $set: {
        displayName: user.displayName,
        photoURL: user.photoURL,
        provider: "google",
      },
      $setOnInsert: {
        role: "user",
        status: "Verified",
        pro: "no",
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
  return getUserByEmail(user.email);
};

export const updateUserStatus = async (email, status) => {
  return await usersCollection.updateOne({ email }, { $set: { status } });
};

export const updateUserRole = async (email, user) => {
  const query = { email };
  const updateDoc = {
    $set: { ...user, Timestamp: Date.now() },
  };
  return await usersCollection.updateOne(query, updateDoc);
};
