import { Schema, model } from "mongoose";
import { TSalary } from "./salary.interface";

const salarySchema = new Schema<TSalary>(
  {
    salaryAmount: {
      type: Number,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    salaryDate: {
      type: Date,
      required: true,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Query Middleware to exclude soft-deleted records
salarySchema.pre("find", function (next) {
  this.find({ isDeleted: { $ne: true } });
  next();
});

salarySchema.pre("findOne", function (next) {
  this.find({ isDeleted: { $ne: true } });
  next();
});

export const Salary = model<TSalary>("Salary", salarySchema);
