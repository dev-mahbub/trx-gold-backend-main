"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Worker = void 0;
const mongoose_1 = require("mongoose");
const user_constant_1 = require("../user/user.constant");
const workerSchema = new mongoose_1.Schema({
    inviteID: {
        type: String,
        required: false,
        index: true, // Index for faster lookup by inviteID
    },
    workerLevel: {
        type: String,
        required: false,
        default: "Level 1",
        index: true, // Index for worker level
    },
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        index: true, // Index for userId to speed up queries involving user reference
    },
    accountStatus: {
        type: String,
        enum: {
            values: user_constant_1.ACCOUNT_STATUS,
            message: "{VALUE} is not a valid status",
        },
        default: "active",
        required: false,
        index: true, // Index for account status for quick filtering
    },
    commistionActive: {
        type: Boolean,
        default: false,
    },
    commisionPercent: {
        type: Number,
        required: false,
        default: 0,
    },
    isVerified: {
        type: Boolean,
        default: false,
        index: true, // Index for verification status for filtering
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true, // Index to speed up soft deletes filtering
    },
}, {
    timestamps: true,
});
// Query Middleware
workerSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Filter out deleted workers
    next();
});
workerSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Filter out deleted workers
    next();
});
exports.Worker = (0, mongoose_1.model)("Worker", workerSchema);
