import mongoose from "mongoose";
import systemClock from '../utils/SystemClock.js';
import genNextSequence from "../utils/GenNextSequence.js";

const categorySchema = new mongoose.Schema(
  {
    categoryId: {
      type: Number,
      required: true,
      unique: true,
      default: 0,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    deletedAt: {
      type: Date,
      default: null,
    },    
  },
  { 
    timestamps: {
      currentTime: () => systemClock.now(),
    }
  },
);

categorySchema.virtual("products", {
  ref: "Product",
  localField: "_id",
  foreignField: "categoryId",
});

categorySchema.pre('validate', async function () {
  if (this.isNew && !this.categoryId) {
    this.categoryId = await genNextSequence('categoryId', this.$session());
  };
});

categorySchema.pre(/^find|countDocuments/, async function () {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  };
});

categorySchema.set('toJSON', { 
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

categorySchema.set('toObject', { 
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

const Category = mongoose.model("Category", categorySchema);

export default Category;
