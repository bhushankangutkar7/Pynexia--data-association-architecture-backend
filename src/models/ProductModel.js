import mongoose from "mongoose";
import systemClock from '../utils/SystemClock.js';
import genNextSequence from "../utils/GenNextSequence.js";

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: Number,
      required: true,
      unique: true,
      default: 0,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
  },
  { 
    timestamps: {
      currentTime: () => systemClock.now(),
    }, 
  },
);

productSchema.pre('validate', async function () {
  if (this.isNew && !this.productId) {
    this.productId = await genNextSequence('productId', this.$session());
  };
});

productSchema.pre(/^find|countDocuments/, async function () {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  };
});

productSchema.set('toJSON', { 
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

productSchema.set('toObject', { 
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

const Product = mongoose.model("Product", productSchema);

export default Product;
