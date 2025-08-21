"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Notification = void 0;
const mongoose_1 = require("mongoose");
const notificationSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        index: true, // Index for quick lookups by userId
    },
    subject: {
        type: String,
        required: false,
        default: "",
    },
    isSeen: {
        type: Boolean,
        required: false,
        default: false,
        index: true, // Index to quickly filter seen/unseen notifications
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true, // Index to speed up filtering of soft-deleted records
    },
    notifyAdmin: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});
// Query Middleware to exclude soft-deleted records
notificationSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
notificationSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
exports.Notification = (0, mongoose_1.model)("Notification", notificationSchema);
