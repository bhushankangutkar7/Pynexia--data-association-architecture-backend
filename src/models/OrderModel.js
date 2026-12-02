import mongoose from "mongoose";
import systemClock from '../utils/SystemClock.js';
import genNextSequence from "../utils/GenNextSequence.js";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: Number,
      required: true,
      unique: true,
      default: 0,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one product.",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { 
    timestamps: {
      currentTime: () => systemClock.now(),
    }, 
  },
);

orderSchema.pre('validate', async function () {
  if (this.isNew && !this.orderId) {
    this.orderId = await genNextSequence('orderId', this.$session());
  };
});

orderSchema.pre(/^find|countDocuments/, async function () {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  };
});

orderSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

orderSchema.set('toObject', { 
  virtuals: true ,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

const Order = mongoose.model("Order", orderSchema);

export default Order;
