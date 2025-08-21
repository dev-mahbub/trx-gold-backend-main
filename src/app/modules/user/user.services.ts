/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  TEmailVerify,
  TLogin,
  TUser,
  TchangePassword,
  TresendCode,
  Ttoken,
} from "./user.interface";
import { User } from "./user.model";
import { AppError } from "../../errors/appErrors";
import mongoose, { ClientSession, Document } from "mongoose";
import httpStatus from "http-status";
import jwt, { Secret } from "jsonwebtoken";
import bcrypt from "bcrypt";
import QueryBuilder from "../../builder/QueryBuilder";
import generateValidationCode from "../verification/verification.utils";
import moment from "moment";
import config from "../../config";
import { Verification } from "../verification/verification.model";
import { generateUserId, sendEmail } from "./user.utils";
import { Worker } from "../worker/worker.model";

// create user
const CreateUserIntoDB = async (payload: TUser) => {
  // Start with the user existence check and validation code generation in parallel
  const [alreadyExist, validationCode] = await Promise.all([
    User.findOne({ email: payload.email }).lean(), // Use lean() to skip unnecessary hydration
    generateValidationCode(),
  ]);

  if (alreadyExist) {
    throw new AppError(httpStatus.BAD_REQUEST, "User already exists");
  }

  // Parallelize hashing of the validation code and reference check (if any)
  const [encriptedCode, validRefeff] = await Promise.all([
    bcrypt.hash(validationCode, Number(config.bcrypt_salt_rounds)),
    payload.reference
      ? Worker.findOne({ inviteID: payload.reference }).lean()
      : Promise.resolve(null),
  ]);

  if (payload.reference && !validRefeff) {
    throw new AppError(httpStatus.BAD_REQUEST, "Reference is not valid");
  }

  // Adjust the reference only if it is valid
  if (validRefeff) {
    payload.reference = validRefeff.inviteID;
  }

  // Set the expiry time
  const expiredTime = moment().add(30, "minutes").toISOString();

  // Create a token and the userId
  const token = jwt.sign(
    { email: payload.email, code: encriptedCode, expiredTime },
    config.jwt_code_secret as any,
    { expiresIn: "30m" }
  );

  // Generate userId (assuming this is another async operation)
  payload.userId = await generateUserId(payload);

  // Create the user and validation code in parallel
  const [userResult] = await Promise.all([
    User.create(payload),
    Verification.create({
      email: payload.email,
      code: validationCode, // Save plain code for sending email
      expiredTime: expiredTime,
    }),
  ]);

  if (userResult?._id) {
    try {
      // Send the email asynchronously to avoid blocking the main flow
      sendEmail(validationCode, payload.email)
        .then(() => {
          console.log("Email successfully sent.");
        })
        .catch((error) => {
          console.error("Error sending email:", error);
          throw new AppError(
            httpStatus.INTERNAL_SERVER_ERROR,
            "Failed to send validation email"
          );
        });
    } catch (error) {
      console.error("Error:", error);
      throw error;
    }
  }

  return token;
};

// email verificaiotn new

const emailVerifyIntoDB = async (
  payload: TEmailVerify
): Promise<{
  updateUserStatus:
    | (Document<unknown, unknown, TUser> &
        TUser & { _id: mongoose.Types.ObjectId })
    | null;
}> => {
  let session: ClientSession | null = null;
  try {
    // Check if transactions are supported by verifying if the connection is a replica set
    const isReplicaSet = (mongoose.connection as any)?.client?.topology?.s
      ?.options?.replicaSet;

    if (isReplicaSet) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    const secretKey: Secret = config.jwt_code_secret || "fallbackSecret";

    // Decode and verify the token to get the email and hashed code
    const user = jwt.verify(payload.token, secretKey) as {
      email: string;
      code: string; // The code is stored as a hashed string in the token
      expiredTime: string;
    };

    const userEmail = user.email;
    const hashedCode = user.code;

    // Retrieve user data and verification data from the database
    const userdata = await User.findOne({ email: userEmail })
      .select("-password")
      .session(session || null);

    const verifyFromDB = await Verification.findOne({ email: userEmail })
      .sort({ _id: -1 })
      .session(session || null);

    if (!userdata || !verifyFromDB) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "User or verification data not found"
      );
    }

    const isCodeValid = await bcrypt.compare(
      payload.code.toString(),
      hashedCode
    );

    if (!isCodeValid) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Verification code is incorrect"
      );
    }

    const expiredTime = moment(verifyFromDB.expiredTime as any);
    const currentTime = moment();

    if (expiredTime.isBefore(currentTime)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Verification code has expired"
      );
    }

    const updateUserStatus = await User.findOneAndUpdate(
      { email: userdata.email },
      {
        $set: {
          isVerified: true,
          accountStatus: "active",
        },
      },
      {
        new: true,
        upsert: true,
      }
    ).session(session || null);

    await Verification.deleteMany({ email: userEmail }).session(
      session || null
    );

    if (session) {
      await session.commitTransaction();
      session.endSession();
    }

    return {
      updateUserStatus,
    };
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }
    throw error;
  }
};

// otp when user will forgot password New
const otpCodeVerify = async (
  payload: TEmailVerify
): Promise<{ token: string }> => {
  let session: ClientSession | null = null;

  try {
    // Start a session for transaction
    session = await mongoose.startSession();
    session.startTransaction();

    // Verify token and extract email and code
    const secretKey: Secret = config.jwt_code_secret || "fallbackSecret";
    const decodedToken = jwt.verify(payload.token, secretKey) as {
      email: string;
      code: string;
    };
    const userEmail = decodedToken.email;
    const storedHashedCode = decodedToken.code;

    // Retrieve user and verification data from the database
    const user = await User.findOne({ email: userEmail })
      .select("-password")
      .session(session);
    const verification = await Verification.findOne({
      email: userEmail,
    }).session(session);

    // Check if user and verification data exist
    if (!user || !verification) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "User or verification data not found"
      );
    }

    // Verify if the OTP code matches
    const isCodeValid = await bcrypt.compare(
      payload.code.toString(),
      storedHashedCode
    );
    const expiredTime = moment(verification.expiredTime as any);
    const currentTime = moment();

    if (!isCodeValid) {
      throw new AppError(httpStatus.BAD_REQUEST, "Wrong OTP");
    }

    if (expiredTime.isBefore(currentTime)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Verification code has expired"
      );
    }

    // Delete all verification documents for the same email
    await Verification.deleteMany({ email: userEmail }).session(session);

    // Generate a new validation code and its expiration time
    const newValidationCode = await generateValidationCode();
    const encryptedCode = await bcrypt.hash(
      newValidationCode,
      Number(config.bcrypt_salt_rounds)
    );
    const newExpirationTime = moment().add(30, "minutes");

    // Save the new verification data
    await Verification.create(
      [
        {
          email: userEmail,
          code: newValidationCode,
          expiredTime: newExpirationTime,
        },
      ],
      { session }
    );

    // Generate a new token for password update
    const newToken = jwt.sign(
      {
        email: userEmail,
        code: encryptedCode,
        expiredTime: newExpirationTime,
      },
      config.jwt_code_secret as string,
      { expiresIn: "30m" } // Token valid for 5 minutes
    );

    // Commit the transaction and end the session
    await session.commitTransaction();
    session.endSession();

    return { token: newToken };
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }
    throw error;
  }
};

// resend code new

const resendCodeIntoDB = async (
  payload: TresendCode
): Promise<{ token: string }> => {
  let session: ClientSession | null = null;

  // Check if the current MongoDB instance supports transactions
  const isReplicaSet = (mongoose.connection as any)?.client?.topology?.s
    ?.options?.replicaSet;

  if (isReplicaSet) {
    session = await mongoose.startSession();
    session.startTransaction();
  }
  try {
    // Check if user exists
    const user = await User.findOne({ email: payload.email }).session(
      session || null
    );
    if (!user) {
      throw new AppError(httpStatus.BAD_REQUEST, " Email is not registered");
    }

    // Check if verification limit has been reached today
    const today = moment().startOf("day");
    const verificationsToday = await Verification.find({
      email: payload.email,
      createdAt: { $gte: today.toDate() },
    }).session(session || null);

    if (verificationsToday.length >= 5) {
      throw new AppError(
        httpStatus.TOO_MANY_REQUESTS,
        "Verification limit reached for today"
      );
    }

    // Generate a new plain code and hash it for storing in the database
    const plainCode = await generateValidationCode();
    const encryptedCode = await bcrypt.hash(
      plainCode,
      Number(config.bcrypt_salt_rounds)
    );

    // Set the expiration time for the code
    const expirationTime = moment().add(30, "minutes").toISOString();

    // Create a verification entry in the database
    await Verification.create(
      [
        {
          email: payload.email,
          code: plainCode, // Store the plain code for later verification
          expiredTime: expirationTime,
        },
      ],
      { session: session || null }
    );

    // Create a token with the email, hashed code, and expiration time
    const token = jwt.sign(
      { email: user.email, code: encryptedCode, expiredTime: expirationTime },
      config.jwt_code_secret as Secret,
      { expiresIn: "30m" } // Token expires in 5 minutes
    );

    // Commit the transaction if it was started
    if (session) {
      await session.commitTransaction();
    }

    // Send the email with the plain code
    try {
      await sendEmail(plainCode, payload.email);
    } catch (emailError) {
      console.error("Error sending email:", emailError);
      throw new AppError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Failed to send verification email"
      );
    }

    return { token };
  } catch (error) {
    if (session) {
      await session.abortTransaction();
    }
    console.error("Error in resendCodeIntoDB:", error);
    throw error;
  } finally {
    if (session) {
      session.endSession();
    }
  }
};

// change Passwrd New

const changePasswrdIntoDB = async (
  payload: TchangePassword
): Promise<{ updateUserStatus: mongoose.Document | null }> => {
  let session: ClientSession | null = null;

  // Check if the current MongoDB instance supports transactions
  const isReplicaSet = (mongoose.connection as any)?.client?.topology?.s
    ?.options?.replicaSet;

  if (isReplicaSet) {
    session = await mongoose.startSession();
    session.startTransaction();
  }

  try {
    const secretKey: Secret = config.jwt_code_secret || "fallbackSecret";
    const decodedToken = jwt.verify(payload.token, secretKey) as {
      email: string;
      code: string; // This should be a string (hashed code)
    };

    const userEmail = decodedToken.email;
    const hashedCodeFromToken = decodedToken.code; // The hashed OTP from the token

    // Retrieve user data and verification data from the database
    const user = await User.findOne({ email: userEmail }).session(
      session || null
    );
    const verification = await Verification.findOne({
      email: userEmail,
    }).session(session || null);

    // Check if user data and verification data exist
    if (user && verification) {
      // Ensure the payload.code is treated as a string
      const isCodeValid = await bcrypt.compare(
        payload.code.toString(),
        hashedCodeFromToken
      );

      if (!isCodeValid) {
        throw new AppError(httpStatus.BAD_REQUEST, "Wrong OTP");
      }

      // Check if the verification code has expired
      const expiredTime = moment(verification.expiredTime as any);
      const currentTime = moment();

      if (expiredTime.isBefore(currentTime)) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          "Verification code has expired"
        );
      }

      // Proceed with password change logic
      const encryptedPassword = await bcrypt.hash(
        payload.password,
        Number(config.bcrypt_salt_rounds)
      );

      const updateUserStatus = await User.findOneAndUpdate(
        { email: userEmail },
        { $set: { password: encryptedPassword } },
        { new: true, upsert: true }
      ).session(session || null);

      // Delete all verification documents for this user
      await Verification.deleteMany({ email: userEmail }).session(
        session || null
      );

      // Commit the transaction if it was started
      if (session) {
        await session.commitTransaction();
      }

      return { updateUserStatus };
    } else {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "User or verification data not found"
      );
    }
  } catch (error) {
    // Abort the transaction if it was started
    if (session) {
      await session.abortTransaction();
    }
    console.error("Error in changePasswrdIntoDB:", error);
    throw error;
  } finally {
    // End the session if it was started
    if (session) {
      session.endSession();
    }
  }
};

const LoginFromDB = async (payload: TLogin) => {
  const validuser = await User.findOne({ email: payload.email });
  if (validuser?.isVerified === false) {
    throw new AppError(httpStatus.FORBIDDEN, "Email not verified");
  }

  if (validuser) {
    const validPass = await bcrypt.compare(
      payload.password,
      validuser.password
    );

    if (validPass) {
      const token = jwt.sign(
        { email: validuser.email, role: validuser.role },
        `${config.jwt_access_secret}`,
        { expiresIn: "1d" }
      );
      return token;
    } else {
      throw new AppError(httpStatus.BAD_REQUEST, "password not Match");
    }
  } else {
    throw new AppError(httpStatus.NOT_FOUND, "user not Valid");
  }
};
const getUserInfoFromDB = async (payload: Ttoken) => {
  const secretKey: Secret = process.env.JWT_ACCESS_SECRET || "fallbackSecret";
  const user = jwt.verify(payload.token, secretKey) as { email: string };
  const userEmail = user.email;
  const userdata = await User.findOne({ email: userEmail }).select("-password");
  if (userdata) {
    return userdata;
  } else {
    throw new AppError(httpStatus.BAD_REQUEST, "Not Valid User");
  }
};

const getAllUserFormDB = async (query: Record<string, unknown>) => {
  const { filterQuery } = query;
  const filters: Record<string, unknown> = { role: { $in: ["user"] } }; // Initial filter for user role

  if (filterQuery) {
    filters.accountStatus = filterQuery; // Add accountStatus filter if present
  }

  const userQuery = new QueryBuilder(
    User.find(filters).select(
      "_id firstName lastName email image phone gender accountStatus reference country createdAt bkashNumber"
    ), // Select specific fields
    query
  )
    .search(["email", "firstName", "lastName"])
    .filter()
    .sort()
    .paginate()
    .fields();

  let result: any = await userQuery.modelQuery;
  const totalCount = await User.find({
    role: { $in: ["user"] },
  }).countDocuments();

  if (!result.length) {
    throw new AppError(httpStatus.BAD_REQUEST, "No User Found In Database");
  }

  // Format the 'createdAt' date using moment.js
  result = result.map((user: any) => {
    const userObj = user.toObject();
    // Convert the Mongoose document to a plain object
    const data = {
      ...userObj, // Spread the plain object
      joinDate: moment(userObj.createdAt).format("h:mm A DD MMM YYYY"),
      name: `${userObj?.firstName} ${userObj?.lastName}`, // Format the createdAt field
    };
    return data;
  });

  return { data: result, totalCount };
};

const updateuserIntoDB = async (id: string, payload: Partial<TUser>) => {
  const { password, email, reference, ...updateableData } = payload;

  const modifiedUpdatedData: Record<string, unknown> = {
    ...updateableData,
  };

  const result = await User.findByIdAndUpdate(id, modifiedUpdatedData, {
    new: true,
    runValidators: true,
  });
  if (!result) {
    throw new AppError(httpStatus.BAD_REQUEST, "User not found");
  }
  return result;
};

const deleteUserFromDB = async (id: string) => {
  const deletedUser = await User.findByIdAndUpdate(
    id,
    { isDeleted: true },
    { new: true }
  );

  if (!deletedUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to delete User");
  }

  return deletedUser;
};

const updateuserPictureIntoDB = async (id: string, payload: string) => {
  const result = await User.findByIdAndUpdate(
    id,
    { image: payload },
    {
      new: true,
      runValidators: true,
    }
  );
  if (!result) {
    throw new AppError(httpStatus.BAD_REQUEST, "User not found");
  }
  return result;
};

export const UserService = {
  CreateUserIntoDB,
  LoginFromDB,
  getUserInfoFromDB,
  getAllUserFormDB,
  updateuserIntoDB,
  deleteUserFromDB,
  updateuserPictureIntoDB,
  emailVerifyIntoDB,
  resendCodeIntoDB,
  changePasswrdIntoDB,
  otpCodeVerify,
};
