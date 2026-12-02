import bcrypt from "bcrypt";
import mongoose from "mongoose";
import systemClock from "../utils/SystemClock.js";
import genNextSequence from "../utils/GenNextSequence.js";

const userSchema = new mongoose.Schema(
  {
    userId:{
      type: Number,
      required: true,
      unique: true,
      default: 0,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
  },
  { 
    timestamps: {
      currentTime: () => systemClock.now(),
    }, 
  },
);

userSchema.virtual("orders", {
  ref: "Order",
  localField: "_id",
  foreignField: "userId",
});

userSchema.pre('validate', async function () {
  if (this.isNew && !this.userId) {
    this.userId = await genNextSequence('userId', this.$session());
  };
});

userSchema.pre("save", async function hashPassword() {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.pre(/^find|countDocuments/, async function () {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  };
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

userSchema.set('toObject', { 
  virtuals: true ,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }  
});

const User = mongoose.model("User", userSchema);

export default User;
