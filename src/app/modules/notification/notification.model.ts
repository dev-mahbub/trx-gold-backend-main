import { Schema, model } from "mongoose";
import { TNotification } from "./notification.interface";

const notificationSchema = new Schema<TNotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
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
  },
  {
    timestamps: true,
  }
);

// Query Middleware to exclude soft-deleted records
notificationSchema.pre("find", function (next) {
  this.find({ isDeleted: { $ne: true } });
  next();
});

notificationSchema.pre("findOne", function (next) {
  this.find({ isDeleted: { $ne: true } });
  next();
});

export const Notification = model<TNotification>(
  "Notification",
  notificationSchema
);
