import {
  getAllUsers,
  getUserByEmail,
  updateUserRole,
  updateUserStatus,
} from "../models/userModel.js";

export const getAllUsersController = async (req, res) => {
  const result = await getAllUsers();
  res.send(result);
};
export const getUserByEmailController = async (req, res) => {
  const email = req.params.email;
  const result = await getUserByEmail(email);
  res.send(result);
};

export const saveUserController = async (req, res) => {
  try {
    if (req.body?.status !== "Requested") {
      return res.status(400).send({ message: "Unsupported account request." });
    }

    const user = await getUserByEmail(req.user.email);
    if (!user) {
      return res.status(404).send({ message: "User account was not found." });
    }
    if (user.role !== "user") {
      return res.status(409).send({ message: "This account already has an assigned role." });
    }
    const result = await updateUserStatus(req.user.email, "Requested");
    return res.send(result);
  } catch (error) {
    console.error("Unable to update user request:", error);
    return res.status(500).send({ message: "Unable to submit the account request." });
  }
};

export const updateUserRoleController = async (req, res) => {
  try {
    const email = req.params.email;
    const role = req.body?.role;
    const allowedRoles = ["user", "surveyor", "admin", "pro-user"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).send({ message: "Invalid user role." });
    }
    if (email.toLowerCase() === req.user.email.toLowerCase()) {
      return res.status(409).send({ message: "You cannot change your own role." });
    }

    const result = await updateUserRole(email, {
      role,
      status: "Verified",
      pro: role === "pro-user" ? "yes" : "no",
    });
    if (result.modifiedCount === 0) {
      return res
        .status(404)
        .send({ message: "User not found or no changes made." });
    }
    return res.send({ message: "User role updated successfully.", result });
  } catch (error) {
    console.error("Unable to update user role:", error);
    return res.status(500).send({ message: "Unable to update user role." });
  }
};
