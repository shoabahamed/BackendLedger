import userModel from "../models/user.model.ts";
import jwt from "jsonwebtoken";
import * as emailService from "../services/email.service.ts";
import tokenBlackListModel from "../models/blackList.model.ts";
import type { Request, Response } from "express";

/**
 * - user register controller
 * - POST /api/auth/register
 */
const userRegisterController = async (req: Request, res: Response) => {
  const { email, password, name } = req.body;

  const isExists = await userModel.findOne({
    email: email,
  });

  if (isExists) {
    return res.status(422).json({
      message: "User already exists with this email",
      status: "failed",
    });
  }

  const user = await userModel.create({
    email,
    password,
    name,
  });

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || '', {
    expiresIn: "3d",
  });

  res.cookie("token", token);
  res.status(201).json({
    user: {
      _id: user._id,
      email: user.email,
      name: user.name,
    },
    token,
  });

  // await emailService.sendRegistrationEmail(email, name);
};

/**
 * - User Login Controller
 * - POST /api/auth/login
 */

const userLoginController = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await userModel.findOne({ email }).select("+password");

  if (!user) {
    return res.status(401).json({
      message: "Email or password is Invalid",
    });
  }

  const isValidPassword = await user.comparePassword(password);

  if (!isValidPassword) {
    return res.status(401).json({
      message: "Email or password is Invalid",
    });
  }

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || '', {
    expiresIn: "3d",
  });

  res.cookie("token", token);
  res.status(200).json({
    user: {
      _id: user._id,
      email: user.email,
      name: user.name,
    },
    token,
  });
};

const userLogoutController = async (req: Request, res: Response) => {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(200).json({
      message: "User logged out sucessfully",
    });
  }

  res.clearCookie("token");

  await tokenBlackListModel.create({
    token: token,
  });

  res.status(200).json({ message: "User logged out successfully" });
};

export { userRegisterController, userLoginController, userLogoutController };