"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Withdraw = void 0;
const mongoose_1 = require("mongoose");
const user_constant_1 = require("../user/user.constant");
const withdrawSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true, // Index for userId to speed up queries involving user reference
    },
    withdrawDate: {
        type: Date,
        required: false,
        index: true, // Index for quicker lookups by withdrawal date
    },
    withdrawalAmount: {
        type: Number,
        required: true,
    },
    approvalStatus: {
        type: String,
        enum: {
            values: user_constant_1.WITHDRAW_STATUS,
            message: "{VALUE} is not a valid status",
        },
        default: "pending",
        index: true, // Index for approval status for faster filtering
    },
    paymentMethod: {
        type: String,
        required: false,
        default: "manualy",
    },
    accountNumber: {
        type: String,
        required: false,
        default: "no account",
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true, // Index to speed up filtering of soft-deleted records
    },
}, {
    timestamps: true,
});
// Query Middleware
withdrawSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Filter out deleted withdrawals
    next();
});
withdrawSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Filter out deleted withdrawals
    next();
});
exports.Withdraw = (0, mongoose_1.model)("Withdraw", withdrawSchema);
