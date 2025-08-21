"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Verification = void 0;
const mongoose_1 = require("mongoose");
const verificationSchema = new mongoose_1.Schema({
    email: {
        type: String,
        required: true,
        index: true, // Index for faster lookup by email
    },
    code: {
        type: Number,
        required: true,
    },
    expiredTime: {
        type: Date,
        required: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});
// Query Middleware
verificationSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
verificationSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
// Create index for expiredTime to optimize queries related to expiration
verificationSchema.index({ expiredTime: 1 });
exports.Verification = (0, mongoose_1.model)("Verification", verificationSchema);
