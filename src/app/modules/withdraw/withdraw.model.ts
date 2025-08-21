import { Schema, model } from "mongoose";
import { TWithdraw } from "./withdraw.interface";
import { WITHDRAW_STATUS } from "../user/user.constant";

const withdrawSchema = new Schema<TWithdraw>(
  {
    userId: {
      type: Schema.Types.ObjectId,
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
        values: WITHDRAW_STATUS,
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
  },
  {
    timestamps: true,
  }
);

// Query Middleware
withdrawSchema.pre("find", function (next) {
  this.find({ isDeleted: { $ne: true } }); // Filter out deleted withdrawals
  next();
});

withdrawSchema.pre("findOne", function (next) {
  this.find({ isDeleted: { $ne: true } }); // Filter out deleted withdrawals
  next();
});

export const Withdraw = model<TWithdraw>("Withdraw", withdrawSchema);
