import mongoose, { Schema, Document } from 'mongoose';

export interface IWishlist extends Document {
  user: mongoose.Types.ObjectId | string;
  products: (mongoose.Types.ObjectId | string)[];
  updatedAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const WishlistModel =
  mongoose.models.Wishlist || mongoose.model<IWishlist>('Wishlist', wishlistSchema);
