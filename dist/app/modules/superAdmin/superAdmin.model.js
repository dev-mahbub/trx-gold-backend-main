"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SuperAdmin = void 0;
const mongoose_1 = require("mongoose");
const superAdminSchema = new mongoose_1.Schema({
    isSiteActive: {
        type: Boolean,
        default: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
});
// Query Middleware to exclude deleted documents
superAdminSchema.pre("find", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
superAdminSchema.pre("findOne", function (next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});
// You might want to add an additional middleware for `findOneAndUpdate` if you're using it.
superAdminSchema.pre("findOneAndUpdate", function (next) {
    this.set({ isDeleted: { $ne: true } });
    next();
});
exports.SuperAdmin = (0, mongoose_1.model)("SuperAdmin", superAdminSchema);
