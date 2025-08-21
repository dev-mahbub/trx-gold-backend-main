import { Schema, model } from "mongoose";
import { TVerificaiton } from "./verification.interface";

const verificationSchema = new Schema<TVerificaiton>(
  {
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
  },
  {
    timestamps: true,
  }
);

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

export const Verification = model<TVerificaiton>(
  "Verification",
  verificationSchema
);
