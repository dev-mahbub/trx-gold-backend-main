"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const user_model_1 = require("./user.model");
const appErrors_1 = require("../../errors/appErrors");
const mongoose_1 = __importDefault(require("mongoose"));
const http_status_1 = __importDefault(require("http-status"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const QueryBuilder_1 = __importDefault(require("../../builder/QueryBuilder"));
const verification_utils_1 = __importDefault(require("../verification/verification.utils"));
const moment_1 = __importDefault(require("moment"));
const config_1 = __importDefault(require("../../config"));
const verification_model_1 = require("../verification/verification.model");
const user_utils_1 = require("./user.utils");
const worker_model_1 = require("../worker/worker.model");
// create user
const CreateUserIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    // Start with the user existence check and validation code generation in parallel
    const [alreadyExist, validationCode] = yield Promise.all([
        user_model_1.User.findOne({ email: payload.email }).lean(), // Use lean() to skip unnecessary hydration
        (0, verification_utils_1.default)(),
    ]);
    if (alreadyExist) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User already exists");
    }
    // Parallelize hashing of the validation code and reference check (if any)
    const [encriptedCode, validRefeff] = yield Promise.all([
        bcrypt_1.default.hash(validationCode, Number(config_1.default.bcrypt_salt_rounds)),
        payload.reference
            ? worker_model_1.Worker.findOne({ inviteID: payload.reference }).lean()
            : Promise.resolve(null),
    ]);
    if (payload.reference && !validRefeff) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Reference is not valid");
    }
    // Adjust the reference only if it is valid
    if (validRefeff) {
        payload.reference = validRefeff.inviteID;
    }
    // Set the expiry time
    const expiredTime = (0, moment_1.default)().add(30, "minutes").toISOString();
    // Create a token and the userId
    const token = jsonwebtoken_1.default.sign({ email: payload.email, code: encriptedCode, expiredTime }, config_1.default.jwt_code_secret, { expiresIn: "30m" });
    // Generate userId (assuming this is another async operation)
    payload.userId = yield (0, user_utils_1.generateUserId)(payload);
    // Create the user and validation code in parallel
    const [userResult] = yield Promise.all([
        user_model_1.User.create(payload),
        verification_model_1.Verification.create({
            email: payload.email,
            code: validationCode, // Save plain code for sending email
            expiredTime: expiredTime,
        }),
    ]);
    if (userResult === null || userResult === void 0 ? void 0 : userResult._id) {
        try {
            // Send the email asynchronously to avoid blocking the main flow
            (0, user_utils_1.sendEmail)(validationCode, payload.email)
                .then(() => {
                console.log("Email successfully sent.");
            })
                .catch((error) => {
                console.error("Error sending email:", error);
                throw new appErrors_1.AppError(http_status_1.default.INTERNAL_SERVER_ERROR, "Failed to send validation email");
            });
        }
        catch (error) {
            console.error("Error:", error);
            throw error;
        }
    }
    return token;
});
// email verificaiotn new
const emailVerifyIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    let session = null;
    try {
        // Check if transactions are supported by verifying if the connection is a replica set
        const isReplicaSet = (_e = (_d = (_c = (_b = (_a = mongoose_1.default.connection) === null || _a === void 0 ? void 0 : _a.client) === null || _b === void 0 ? void 0 : _b.topology) === null || _c === void 0 ? void 0 : _c.s) === null || _d === void 0 ? void 0 : _d.options) === null || _e === void 0 ? void 0 : _e.replicaSet;
        if (isReplicaSet) {
            session = yield mongoose_1.default.startSession();
            session.startTransaction();
        }
        const secretKey = config_1.default.jwt_code_secret || "fallbackSecret";
        // Decode and verify the token to get the email and hashed code
        const user = jsonwebtoken_1.default.verify(payload.token, secretKey);
        const userEmail = user.email;
        const hashedCode = user.code;
        // Retrieve user data and verification data from the database
        const userdata = yield user_model_1.User.findOne({ email: userEmail })
            .select("-password")
            .session(session || null);
        const verifyFromDB = yield verification_model_1.Verification.findOne({ email: userEmail })
            .sort({ _id: -1 })
            .session(session || null);
        if (!userdata || !verifyFromDB) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User or verification data not found");
        }
        const isCodeValid = yield bcrypt_1.default.compare(payload.code.toString(), hashedCode);
        if (!isCodeValid) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Verification code is incorrect");
        }
        const expiredTime = (0, moment_1.default)(verifyFromDB.expiredTime);
        const currentTime = (0, moment_1.default)();
        if (expiredTime.isBefore(currentTime)) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Verification code has expired");
        }
        const updateUserStatus = yield user_model_1.User.findOneAndUpdate({ email: userdata.email }, {
            $set: {
                isVerified: true,
                accountStatus: "active",
            },
        }, {
            new: true,
            upsert: true,
        }).session(session || null);
        yield verification_model_1.Verification.deleteMany({ email: userEmail }).session(session || null);
        if (session) {
            yield session.commitTransaction();
            session.endSession();
        }
        return {
            updateUserStatus,
        };
    }
    catch (error) {
        if (session) {
            yield session.abortTransaction();
            session.endSession();
        }
        throw error;
    }
});
// otp when user will forgot password New
const otpCodeVerify = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    let session = null;
    try {
        // Start a session for transaction
        session = yield mongoose_1.default.startSession();
        session.startTransaction();
        // Verify token and extract email and code
        const secretKey = config_1.default.jwt_code_secret || "fallbackSecret";
        const decodedToken = jsonwebtoken_1.default.verify(payload.token, secretKey);
        const userEmail = decodedToken.email;
        const storedHashedCode = decodedToken.code;
        // Retrieve user and verification data from the database
        const user = yield user_model_1.User.findOne({ email: userEmail })
            .select("-password")
            .session(session);
        const verification = yield verification_model_1.Verification.findOne({
            email: userEmail,
        }).session(session);
        // Check if user and verification data exist
        if (!user || !verification) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User or verification data not found");
        }
        // Verify if the OTP code matches
        const isCodeValid = yield bcrypt_1.default.compare(payload.code.toString(), storedHashedCode);
        const expiredTime = (0, moment_1.default)(verification.expiredTime);
        const currentTime = (0, moment_1.default)();
        if (!isCodeValid) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Wrong OTP");
        }
        if (expiredTime.isBefore(currentTime)) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Verification code has expired");
        }
        // Delete all verification documents for the same email
        yield verification_model_1.Verification.deleteMany({ email: userEmail }).session(session);
        // Generate a new validation code and its expiration time
        const newValidationCode = yield (0, verification_utils_1.default)();
        const encryptedCode = yield bcrypt_1.default.hash(newValidationCode, Number(config_1.default.bcrypt_salt_rounds));
        const newExpirationTime = (0, moment_1.default)().add(30, "minutes");
        // Save the new verification data
        yield verification_model_1.Verification.create([
            {
                email: userEmail,
                code: newValidationCode,
                expiredTime: newExpirationTime,
            },
        ], { session });
        // Generate a new token for password update
        const newToken = jsonwebtoken_1.default.sign({
            email: userEmail,
            code: encryptedCode,
            expiredTime: newExpirationTime,
        }, config_1.default.jwt_code_secret, { expiresIn: "30m" } // Token valid for 5 minutes
        );
        // Commit the transaction and end the session
        yield session.commitTransaction();
        session.endSession();
        return { token: newToken };
    }
    catch (error) {
        if (session) {
            yield session.abortTransaction();
            session.endSession();
        }
        throw error;
    }
});
// resend code new
const resendCodeIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    let session = null;
    // Check if the current MongoDB instance supports transactions
    const isReplicaSet = (_e = (_d = (_c = (_b = (_a = mongoose_1.default.connection) === null || _a === void 0 ? void 0 : _a.client) === null || _b === void 0 ? void 0 : _b.topology) === null || _c === void 0 ? void 0 : _c.s) === null || _d === void 0 ? void 0 : _d.options) === null || _e === void 0 ? void 0 : _e.replicaSet;
    if (isReplicaSet) {
        session = yield mongoose_1.default.startSession();
        session.startTransaction();
    }
    try {
        // Check if user exists
        const user = yield user_model_1.User.findOne({ email: payload.email }).session(session || null);
        if (!user) {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, " Email is not registered");
        }
        // Check if verification limit has been reached today
        const today = (0, moment_1.default)().startOf("day");
        const verificationsToday = yield verification_model_1.Verification.find({
            email: payload.email,
            createdAt: { $gte: today.toDate() },
        }).session(session || null);
        if (verificationsToday.length >= 5) {
            throw new appErrors_1.AppError(http_status_1.default.TOO_MANY_REQUESTS, "Verification limit reached for today");
        }
        // Generate a new plain code and hash it for storing in the database
        const plainCode = yield (0, verification_utils_1.default)();
        const encryptedCode = yield bcrypt_1.default.hash(plainCode, Number(config_1.default.bcrypt_salt_rounds));
        // Set the expiration time for the code
        const expirationTime = (0, moment_1.default)().add(30, "minutes").toISOString();
        // Create a verification entry in the database
        yield verification_model_1.Verification.create([
            {
                email: payload.email,
                code: plainCode, // Store the plain code for later verification
                expiredTime: expirationTime,
            },
        ], { session: session || null });
        // Create a token with the email, hashed code, and expiration time
        const token = jsonwebtoken_1.default.sign({ email: user.email, code: encryptedCode, expiredTime: expirationTime }, config_1.default.jwt_code_secret, { expiresIn: "30m" } // Token expires in 5 minutes
        );
        // Commit the transaction if it was started
        if (session) {
            yield session.commitTransaction();
        }
        // Send the email with the plain code
        try {
            yield (0, user_utils_1.sendEmail)(plainCode, payload.email);
        }
        catch (emailError) {
            console.error("Error sending email:", emailError);
            throw new appErrors_1.AppError(http_status_1.default.INTERNAL_SERVER_ERROR, "Failed to send verification email");
        }
        return { token };
    }
    catch (error) {
        if (session) {
            yield session.abortTransaction();
        }
        console.error("Error in resendCodeIntoDB:", error);
        throw error;
    }
    finally {
        if (session) {
            session.endSession();
        }
    }
});
// change Passwrd New
const changePasswrdIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    let session = null;
    // Check if the current MongoDB instance supports transactions
    const isReplicaSet = (_e = (_d = (_c = (_b = (_a = mongoose_1.default.connection) === null || _a === void 0 ? void 0 : _a.client) === null || _b === void 0 ? void 0 : _b.topology) === null || _c === void 0 ? void 0 : _c.s) === null || _d === void 0 ? void 0 : _d.options) === null || _e === void 0 ? void 0 : _e.replicaSet;
    if (isReplicaSet) {
        session = yield mongoose_1.default.startSession();
        session.startTransaction();
    }
    try {
        const secretKey = config_1.default.jwt_code_secret || "fallbackSecret";
        const decodedToken = jsonwebtoken_1.default.verify(payload.token, secretKey);
        const userEmail = decodedToken.email;
        const hashedCodeFromToken = decodedToken.code; // The hashed OTP from the token
        // Retrieve user data and verification data from the database
        const user = yield user_model_1.User.findOne({ email: userEmail }).session(session || null);
        const verification = yield verification_model_1.Verification.findOne({
            email: userEmail,
        }).session(session || null);
        // Check if user data and verification data exist
        if (user && verification) {
            // Ensure the payload.code is treated as a string
            const isCodeValid = yield bcrypt_1.default.compare(payload.code.toString(), hashedCodeFromToken);
            if (!isCodeValid) {
                throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Wrong OTP");
            }
            // Check if the verification code has expired
            const expiredTime = (0, moment_1.default)(verification.expiredTime);
            const currentTime = (0, moment_1.default)();
            if (expiredTime.isBefore(currentTime)) {
                throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Verification code has expired");
            }
            // Proceed with password change logic
            const encryptedPassword = yield bcrypt_1.default.hash(payload.password, Number(config_1.default.bcrypt_salt_rounds));
            const updateUserStatus = yield user_model_1.User.findOneAndUpdate({ email: userEmail }, { $set: { password: encryptedPassword } }, { new: true, upsert: true }).session(session || null);
            // Delete all verification documents for this user
            yield verification_model_1.Verification.deleteMany({ email: userEmail }).session(session || null);
            // Commit the transaction if it was started
            if (session) {
                yield session.commitTransaction();
            }
            return { updateUserStatus };
        }
        else {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User or verification data not found");
        }
    }
    catch (error) {
        // Abort the transaction if it was started
        if (session) {
            yield session.abortTransaction();
        }
        console.error("Error in changePasswrdIntoDB:", error);
        throw error;
    }
    finally {
        // End the session if it was started
        if (session) {
            session.endSession();
        }
    }
});
const LoginFromDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const validuser = yield user_model_1.User.findOne({ email: payload.email });
    if ((validuser === null || validuser === void 0 ? void 0 : validuser.isVerified) === false) {
        throw new appErrors_1.AppError(http_status_1.default.FORBIDDEN, "Email not verified");
    }
    if (validuser) {
        const validPass = yield bcrypt_1.default.compare(payload.password, validuser.password);
        if (validPass) {
            const token = jsonwebtoken_1.default.sign({ email: validuser.email, role: validuser.role }, `${config_1.default.jwt_access_secret}`, { expiresIn: "1d" });
            return token;
        }
        else {
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "password not Match");
        }
    }
    else {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "user not Valid");
    }
});
const getUserInfoFromDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const secretKey = process.env.JWT_ACCESS_SECRET || "fallbackSecret";
    const user = jsonwebtoken_1.default.verify(payload.token, secretKey);
    const userEmail = user.email;
    const userdata = yield user_model_1.User.findOne({ email: userEmail }).select("-password");
    if (userdata) {
        return userdata;
    }
    else {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Not Valid User");
    }
});
const getAllUserFormDB = (query) => __awaiter(void 0, void 0, void 0, function* () {
    const { filterQuery } = query;
    const filters = { role: { $in: ["user"] } }; // Initial filter for user role
    if (filterQuery) {
        filters.accountStatus = filterQuery; // Add accountStatus filter if present
    }
    const userQuery = new QueryBuilder_1.default(user_model_1.User.find(filters).select("_id firstName lastName email image phone gender accountStatus reference country createdAt bkashNumber"), // Select specific fields
    query)
        .search(["email", "firstName", "lastName"])
        .filter()
        .sort()
        .paginate()
        .fields();
    let result = yield userQuery.modelQuery;
    const totalCount = yield user_model_1.User.find({
        role: { $in: ["user"] },
    }).countDocuments();
    if (!result.length) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "No User Found In Database");
    }
    // Format the 'createdAt' date using moment.js
    result = result.map((user) => {
        const userObj = user.toObject();
        // Convert the Mongoose document to a plain object
        const data = Object.assign(Object.assign({}, userObj), { joinDate: (0, moment_1.default)(userObj.createdAt).format("h:mm A DD MMM YYYY"), name: `${userObj === null || userObj === void 0 ? void 0 : userObj.firstName} ${userObj === null || userObj === void 0 ? void 0 : userObj.lastName}` });
        return data;
    });
    return { data: result, totalCount };
});
const updateuserIntoDB = (id, payload) => __awaiter(void 0, void 0, void 0, function* () {
    const { password, email, reference } = payload, updateableData = __rest(payload, ["password", "email", "reference"]);
    const modifiedUpdatedData = Object.assign({}, updateableData);
    const result = yield user_model_1.User.findByIdAndUpdate(id, modifiedUpdatedData, {
        new: true,
        runValidators: true,
    });
    if (!result) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User not found");
    }
    return result;
});
const deleteUserFromDB = (id) => __awaiter(void 0, void 0, void 0, function* () {
    const deletedUser = yield user_model_1.User.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
    if (!deletedUser) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Failed to delete User");
    }
    return deletedUser;
});
const updateuserPictureIntoDB = (id, payload) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield user_model_1.User.findByIdAndUpdate(id, { image: payload }, {
        new: true,
        runValidators: true,
    });
    if (!result) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User not found");
    }
    return result;
});
exports.UserService = {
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
