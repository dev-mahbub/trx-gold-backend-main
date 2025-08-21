"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserProfit = void 0;
const mongoose_1 = require("mongoose");
const userProfitSchema = new mongoose_1.Schema({
    depositId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Deposit",
        index: true,
    },
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        index: true,
    },
    profitCratedDate: {
        type: Date,
        required: true,
        index: true,
    },
    userProfitAmount: {
        type: Number,
        required: true,
    },
    workerCommisitionAmount: {
        type: Number,
        required: true,
    },
    reference: {
        type: String,
        required: false,
        default: "",
        index: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true,
    },
    commistionActive: {
        type: Boolean,
        required: true,
    },
}, {
    timestamps: true,
});
// Query Middleware
userProfitSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Exclude deleted records
    next();
});
userProfitSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } }); // Exclude deleted records
    next();
});
exports.UserProfit = (0, mongoose_1.model)("UserProfit", userProfitSchema);
