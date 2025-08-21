import { Schema, model } from "mongoose";
import { TUserProfit } from "./userProfit.interface";

const userProfitSchema = new Schema<TUserProfit>(
  {
    depositId: {
      type: Schema.Types.ObjectId,
      ref: "Deposit",
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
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
  },
  {
    timestamps: true,
  }
);

// Query Middleware
userProfitSchema.pre("find", function (next) {
  this.find({ isDeleted: { $ne: true } }); // Exclude deleted records
  next();
});

userProfitSchema.pre("findOne", function (next) {
  this.find({ isDeleted: { $ne: true } }); // Exclude deleted records
  next();
});

export const UserProfit = model<TUserProfit>("UserProfit", userProfitSchema);
